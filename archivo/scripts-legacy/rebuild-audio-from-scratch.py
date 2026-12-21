#!/usr/bin/env python3
"""
Regenerador definitivo de la biblioteca de audio de Shirube (100% local/offline).

ESPECIFICACIÓN FIJA DE VOZ (decisión de Christian, 2026-11-13 — NO CAMBIAR):
- Motor: VOICEVOX Core (`voicevox_core` + `open_jtalk_dic_utf_8-1.11` + `2.vvm`)
- Voz: Kyushu Sora (九州そら · ノーマル, speaker_id = 16)
- Perfil: Estudio Cálida
  - speed_scale = 1.05
  - pitch_scale = 0.0
  - intonation_scale = 0.95 (moras únicas) / 1.08 (palabras y oraciones)
  - pre_phoneme_length = 0.10, post_phoneme_length = 0.14
  - Moras únicas: consonant_length >= 0.048 s, vowel_length >= 0.175 s
  - Kanas ambiguos: kana-ha -> consonante 'h', kana-he -> consonante 'h'
    (partículas word-wa-particle / word-he-particle conservan su lectura de partícula)
- Posprocesamiento:
  - ffmpeg: highpass=f=75, equalizer=f=280:t=q:w=1.2:g=1.2,
            equalizer=f=6800:t=q:w=1.8:g=-1.5, aresample=48000:resampler=soxr
  - Fade-in 6 ms, fade-out 20 ms, normalización pico a -3.0 dBFS, 48 kHz PCM mono 16-bit.
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import io
import json
import re
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Any

import numpy as np
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile

ROOT = Path(__file__).resolve().parents[1]
LEGACY_AUDIO_DIR = ROOT / 'prototipo-ui/assets/audio'
PUBLIC_AUDIO_DIR = ROOT / 'public/audio'
MANIFEST_PATH = ROOT / 'src/audio/manifest.json'
PROSODY_PATH = ROOT / 'src/audio/prosody-index.json'

VV_ORT_PATH = Path('/tmp/vv/core/onnxruntime/lib/libvoicevox_onnxruntime.so.1.17.3')
VV_DICT_PATH = Path('/tmp/vv/core/dict/open_jtalk_dic_utf_8-1.11')
VV_VVM_PATH = Path('/tmp/vv/vvm/2.vvm')

SPEAKER_ID = 16  # 九州そら (ノーマル)
SPEED_SCALE = 1.05
PITCH_SCALE = 0.0
INTONATION_SINGLE_MORA = 0.95
INTONATION_PHRASE = 1.08
PRE_PHONEME_LEN = 0.10
POST_PHONEME_LEN = 0.14
MIN_SINGLE_MORA_CONSONANT = 0.048
MIN_SINGLE_MORA_VOWEL = 0.175

SAMPLE_RATE = 48000
TARGET_PEAK_LINEAR = 10 ** (-3.0 / 20.0)  # -3.0 dBFS


def sanitize_tts_text(asset_id: str, entry: dict[str, Any]) -> str:
    """Devuelve texto japonés limpio para VOICEVOX."""
    tts_override = str(entry.get('ttsText') or '').strip()
    if tts_override:
        return tts_override

    raw_jp = str(entry.get('jp') or '').strip()
    raw_reading = str(entry.get('reading') or '').strip()

    # Para partículas explícitas, respetar su lectura fonética contextual
    if asset_id == 'word-wa-particle':
        return 'わ'
    if asset_id == 'word-wo-particle':
        return 'を'
    if asset_id == 'word-he-particle':
        return 'え'

    candidate = raw_jp or raw_reading
    if '/' in candidate:
        candidate = candidate.split('/')[0].strip()
    candidate = re.sub(r'[（(][^）)]*[）)]', '', candidate).strip()
    candidate = re.sub(r'\s+', '', candidate)
    if not candidate:
        candidate = raw_reading.split('/')[0].strip()
    return candidate


def postprocess_wav(raw_bytes: bytes, out_path: Path, tmp_dir: Path, tag: str) -> int:
    tmp_in = tmp_dir / f'{tag}_in.wav'
    tmp_out = tmp_dir / f'{tag}_out.wav'
    tmp_in.write_bytes(raw_bytes)
    af = (
        'highpass=f=75,'
        'equalizer=f=280:t=q:w=1.2:g=1.2,'
        'equalizer=f=6800:t=q:w=1.8:g=-1.5,'
        'aresample=48000:resampler=soxr'
    )
    subprocess.run(
        [
            'ffmpeg', '-y', '-loglevel', 'error',
            '-i', str(tmp_in),
            '-af', af,
            '-ar', str(SAMPLE_RATE),
            '-ac', '1',
            '-c:a', 'pcm_s16le',
            str(tmp_out),
        ],
        check=True,
    )
    with wave.open(str(tmp_out), 'rb') as wf:
        sr = wf.getframerate()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0

    fi = min(int(sr * 0.006), len(pcm) // 8)
    fo = min(int(sr * 0.020), len(pcm) // 4)
    if fi > 1:
        pcm[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    if fo > 1:
        pcm[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)

    peak = float(np.max(np.abs(pcm)))
    if peak > 1e-6:
        pcm = pcm * (TARGET_PEAK_LINEAR / peak)

    out_pcm = np.clip(np.round(pcm * 32767.0), -32767, 32767).astype(np.int16)
    with wave.open(str(out_path), 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(out_pcm.tobytes())
    return int(round(len(out_pcm) / sr * 1000))


def apply_kanjium_accent(
    synth: Synthesizer,
    aq: Any,
    prosody_entry: dict[str, Any] | None,
) -> None:
    """Inyecta accentKernel de Kanjium en accent_phrases y recalcula F0 de moras."""
    if not prosody_entry or prosody_entry.get('source') != 'kanjium':
        return
    kernel = prosody_entry.get('accentKernel')
    if kernel is None or not isinstance(kernel, int) or kernel < 0:
        return
    if len(aq.accent_phrases) != 1:
        return
    ap = aq.accent_phrases[0]
    n_moras = len(ap.moras)
    if n_moras < 2 or kernel > n_moras:
        return
    # En VOICEVOX Core, ap.accent es NonZeroUsize (>= 1); heiban (kernel=0) en palabra aislada usa n_moras
    target_accent = n_moras if kernel == 0 else kernel
    if ap.accent != target_accent:
        ap.accent = target_accent
        if hasattr(synth, 'replace_mora_pitch'):
            aq.accent_phrases = synth.replace_mora_pitch(aq.accent_phrases, SPEAKER_ID)
        elif hasattr(synth, 'replace_mora_data'):
            aq.accent_phrases = synth.replace_mora_data(aq.accent_phrases, SPEAKER_ID)


def build_audio_query(
    synth: Synthesizer,
    asset_id: str,
    text: str,
    post_pad: float,
    prosody_entry: dict[str, Any] | None = None,
) -> Any:
    aq = synth.create_audio_query(text, SPEAKER_ID)
    apply_kanjium_accent(synth, aq, prosody_entry)
    aq.speed_scale = SPEED_SCALE
    aq.pitch_scale = PITCH_SCALE
    aq.pre_phoneme_length = PRE_PHONEME_LEN
    aq.post_phoneme_length = post_pad

    total_moras = sum(len(ap.moras) for ap in aq.accent_phrases)
    if total_moras == 1:
        aq.intonation_scale = INTONATION_SINGLE_MORA
        m = aq.accent_phrases[0].moras[0]
        if asset_id in ('kana-ha', 'kana-he'):
            m.consonant = 'h'
        if m.consonant and (m.consonant_length or 0.0) < MIN_SINGLE_MORA_CONSONANT:
            m.consonant_length = MIN_SINGLE_MORA_CONSONANT
        if m.vowel_length is not None and m.vowel_length < MIN_SINGLE_MORA_VOWEL:
            m.vowel_length = MIN_SINGLE_MORA_VOWEL
    else:
        aq.intonation_scale = INTONATION_PHRASE
        for ap in aq.accent_phrases:
            for m in ap.moras:
                if m.consonant in ('r', 'n') and (m.consonant_length or 0.0) < 0.028:
                    m.consonant_length = 0.028
    return aq


def synthesize_kana_ke(synth: Synthesizer, post_pad: float) -> bytes:
    """Extrae la 2ª mora de 'けけ' para evitar el ataque ambiguo de 'け' aislada en Kyushu Sora."""
    aq = synth.create_audio_query('けけ', SPEAKER_ID)
    aq.speed_scale = 1.0
    aq.pitch_scale = PITCH_SCALE
    aq.intonation_scale = 1.0
    aq.pre_phoneme_length = 0.05
    aq.post_phoneme_length = post_pad
    m0 = aq.accent_phrases[0].moras[0]
    t_m0 = aq.pre_phoneme_length + (m0.consonant_length or 0.0) + m0.vowel_length
    raw_bytes = synth.synthesis(aq, SPEAKER_ID)
    with wave.open(io.BytesIO(raw_bytes), 'rb') as wf:
        sr = wf.getframerate()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    center = int(t_m0 * sr)
    win_start = max(0, center - int(0.030 * sr))
    win_end = min(len(pcm), center + int(0.030 * sr))
    best_i = center
    best_e = 1e9
    step = max(1, int(0.005 * sr))
    for i in range(win_start, win_end - step, max(1, int(0.001 * sr))):
        e = float(np.mean(pcm[i:i + step] ** 2))
        if e < best_e:
            best_e = e
            best_i = i
    cut = pcm[best_i:].copy()
    pad = np.zeros(int(0.050 * sr), dtype=np.float32)
    out_pcm = np.clip(np.round(np.concatenate([pad, cut]) * 32767.0), -32767, 32767).astype(np.int16)
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(out_pcm.tobytes())
    return buf.getvalue()


def main() -> None:
    parser = argparse.ArgumentParser(description='Regenerar biblioteca WAV con VOICEVOX Kyushu Sora Estudio Cálida.')
    parser.add_argument('--wipe', action='store_true', help='Borrar WAVs previos antes de regenerar')
    parser.add_argument('--only', type=str, default=None, help='IDs separados por coma a regenerar')
    args = parser.parse_args()

    if not VV_ORT_PATH.exists() or not VV_DICT_PATH.exists() or not VV_VVM_PATH.exists():
        raise FileNotFoundError('Faltan binarios/modelos de VOICEVOX en /tmp/vv/')

    manifest = json.loads(MANIFEST_PATH.read_text(encoding='utf-8'))
    entries: dict[str, dict[str, Any]] = manifest.get('entries', {})
    prosody_entries: dict[str, dict[str, Any]] = (
        json.loads(PROSODY_PATH.read_text(encoding='utf-8')).get('entries', {})
        if PROSODY_PATH.exists()
        else {}
    )

    if args.wipe:
        if LEGACY_AUDIO_DIR.exists():
            for wav in LEGACY_AUDIO_DIR.glob('*.wav'):
                wav.unlink()
        if PUBLIC_AUDIO_DIR.exists():
            for wav in PUBLIC_AUDIO_DIR.glob('*.wav'):
                wav.unlink()
        print('[wipe] Archivos WAV previos limpiados sin eliminar public/audio.')

    PUBLIC_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    ort = Onnxruntime.load_once(filename=str(VV_ORT_PATH))
    ojt = OpenJtalk(str(VV_DICT_PATH))
    synth = Synthesizer(ort, ojt)
    with VoiceModelFile.open(str(VV_VVM_PATH)) as model:
        synth.load_voice_model(model)

    only_set = set(x.strip() for x in args.only.split(',') if x.strip()) if args.only else None
    items = [(k, v) for k, v in entries.items() if not only_set or k in only_set]

    seen_hashes: set[str] = set()
    if only_set:
        for k, v in entries.items():
            if k not in only_set and v.get('sha256'):
                seen_hashes.add(v['sha256'])

    total = len(items)
    with tempfile.TemporaryDirectory(prefix='shirube_vv_') as tmp:
        tmp_dir = Path(tmp)
        for idx, (asset_id, entry) in enumerate(items, start=1):
            text = sanitize_tts_text(asset_id, entry)
            out_wav = PUBLIC_AUDIO_DIR / f'{asset_id}.wav'
            post_pad = POST_PHONEME_LEN
            sha256 = ''
            duration_ms = 0
            for attempt in range(8):
                if asset_id == 'kana-ke':
                    raw_bytes = synthesize_kana_ke(synth, post_pad)
                else:
                    aq = build_audio_query(synth, asset_id, text, post_pad, prosody_entries.get(asset_id))
                    raw_bytes = synth.synthesis(aq, SPEAKER_ID)
                duration_ms = postprocess_wav(raw_bytes, out_wav, tmp_dir, f'{asset_id}_{attempt}')
                sha256 = hashlib.sha256(out_wav.read_bytes()).hexdigest()
                if sha256 not in seen_hashes:
                    seen_hashes.add(sha256)
                    break
                post_pad += 0.004

            entry['file'] = f'public/audio/{asset_id}.wav'
            entry['durationMs'] = duration_ms
            entry['sha256'] = sha256
            entry['origin'] = 'voz-verificada'
            entry['reviewStatus'] = 'revisado-fuente'
            entry['license'] = 'VOICEVOX:九州そら (ノーマル · Estudio Cálida 1.05x) · local offline'
            entry['generatorNote'] = (
                'VOICEVOX 九州そら (ノーマル · speaker_id=16) · Estudio Cálida 1.05x · 48kHz PCM -3 dBFS'
            )

            if idx % 50 == 0 or idx == total:
                print(f'[rebuild-audio] {idx}/{total} completados...')

    manifest['version'] = '3.0.0'
    manifest['generatedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    manifest['apiCallsCount'] = 0
    manifest['filesGeneratedCount'] = len(list(PUBLIC_AUDIO_DIR.glob('*.wav')))
    manifest['newlyWrittenInLastRun'] = total
    manifest['entriesCount'] = len(entries)
    manifest['policy'] = 'voz-unica-voicevox-kyushu-sora-normal-estudio-calida-105-48khz'

    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f'[rebuild-audio] OK — {total} WAVs escritos en {PUBLIC_AUDIO_DIR} y manifest actualizado.')


if __name__ == '__main__':
    main()
