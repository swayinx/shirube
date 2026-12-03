#!/usr/bin/env python3
"""
Pipeline Colab GPU: Síntesis VOICEVOX + Inyección Pitch Accent Kanjium + Verificación F0/RMS/Whisper.

Voz fija definitiva (Christian, 2026-11-13):
- VOICEVOX Core 0.17.1 · 九州そら (ノーマル, speaker_id=16) · Perfil Estudio Cálida
- speed_scale=1.05, pitch_scale=0.0, intonation_scale=0.95 (1 mora) / 1.08 (multi-mora)
- pre_phoneme_length=0.10, post_phoneme_length=0.14
- DSP: highpass=75, EQ +1.2dB@280Hz, EQ -1.5dB@6.8kHz, soxr 48kHz, fade 6ms/20ms, -3.0 dBFS
"""
from __future__ import annotations

import datetime
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import wave
from pathlib import Path
from typing import Any

SPEAKER_ID = 16
SPEED_SCALE = 1.05
PITCH_SCALE = 0.0
INTONATION_SINGLE_MORA = 0.95
INTONATION_PHRASE = 1.08
PRE_PHONEME_LEN = 0.10
POST_PHONEME_LEN = 0.14
MIN_SINGLE_MORA_CONSONANT = 0.048
MIN_SINGLE_MORA_VOWEL = 0.175
SAMPLE_RATE = 48000
TARGET_PEAK_LINEAR = 10 ** (-3.0 / 20.0)
MAX_TAR_BYTES = 18 * 1024 * 1024  # < 20 MiB (Cloudflare Static Assets Free limit is 25 MiB)

AF_CHAIN = (
    'highpass=f=75,'
    'equalizer=f=280:t=q:w=1.2:g=1.2,'
    'equalizer=f=6800:t=q:w=1.8:g=-1.5,'
    'aresample=48000:resampler=soxr'
)

VV_WHL_URL = (
    'https://github.com/VOICEVOX/voicevox_core/releases/download/0.17.1/'
    'voicevox_core-0.17.1-cp310-abi3-manylinux_2_34_x86_64.whl'
)
VV_VVM_URL = 'https://github.com/VOICEVOX/voicevox_vvm/releases/download/0.17.1/2.vvm'
VV_ORT_URL = 'https://github.com/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.17.3/voicevox_onnxruntime-linux-x64-cuda-1.17.3.tgz'
VV_DICT_URL = 'https://downloads.sourceforge.net/project/open-jtalk/Dictionary/open_jtalk_dic-1.11/open_jtalk_dic_utf_8-1.11.tar.gz'


def log(msg: str) -> None:
    print(f'[colab-audio] {msg}', flush=True)


def run_cmd(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True)


def ensure_deps() -> Path:
    vv_root = Path('/content/vv')
    missing = []
    for mod in ('voicevox_core', 'librosa', 'soundfile', 'transformers', 'accelerate'):
        try:
            __import__(mod)
        except ImportError:
            missing.append(mod)

    if missing:
        log(f'Instalando paquetes: {missing}')
        pkgs = [m for m in missing if m != 'voicevox_core']
        if pkgs:
            if shutil.which('uv'):
                run_cmd(['uv', 'pip', 'install', '--system', *pkgs])
            else:
                run_cmd([sys.executable, '-m', 'pip', 'install', '-q', *pkgs])
        if 'voicevox_core' in missing:
            if shutil.which('uv'):
                run_cmd(['uv', 'pip', 'install', '--system', VV_WHL_URL])
            else:
                run_cmd([sys.executable, '-m', 'pip', 'install', '-q', VV_WHL_URL])

    if not list(vv_root.rglob('2.vvm')):
        vv_root.mkdir(parents=True, exist_ok=True)
        log('Descargando 2.vvm, OpenJTalk dict y voicevox_onnxruntime directamente...')
        run_cmd(['curl', '-fsSL', VV_VVM_URL, '-o', str(vv_root / '2.vvm')])
        run_cmd(['curl', '-fsSL', VV_ORT_URL, '-o', '/tmp/vv_ort.tgz'])
        run_cmd(['tar', '-xzf', '/tmp/vv_ort.tgz', '-C', str(vv_root)])
        run_cmd(['curl', '-fsSL', VV_DICT_URL, '-o', '/tmp/vv_dict.tgz'])
        run_cmd(['tar', '-xzf', '/tmp/vv_dict.tgz', '-C', str(vv_root)])
        Path('/tmp/vv_ort.tgz').unlink(missing_ok=True)
        Path('/tmp/vv_dict.tgz').unlink(missing_ok=True)
    return vv_root


def find_vv_paths(vv_root: Path) -> tuple[Path, Path, Path]:
    ort = sorted(vv_root.rglob('libvoicevox_onnxruntime.so*'))[0]
    dic = sorted(vv_root.rglob('open_jtalk_dic_utf_8-1.11'))[0]
    vvm = sorted(vv_root.rglob('2.vvm'))[0]
    return ort, dic, vvm


def compute_mora_levels(count: int, kernel: int) -> list[str]:
    if count <= 0:
        return []
    if count == 1:
        return ['H' if kernel == 1 else 'L']
    levels: list[str] = []
    for i in range(count):
        pos = i + 1
        if kernel == 0:
            levels.append('L' if pos == 1 else 'H')
        elif kernel == 1:
            levels.append('H' if pos == 1 else 'L')
        else:
            if pos == 1:
                levels.append('L')
            elif pos <= kernel:
                levels.append('H')
            else:
                levels.append('L')
    return levels


def select_tts_text(item: dict[str, Any]) -> str:
    raw_jp = str(item.get('jp') or '').strip()
    raw_reading = str(item.get('readingKana') or item.get('reading') or '').strip()
    itype = str(item.get('type') or item.get('kind') or '')

    if itype == 'kanji':
        cand = raw_reading or raw_jp
    elif itype in ('gramática', 'gramatica', 'grammar'):
        # Preferir ejemplo real si jp contiene marcas de patrón o barras
        ctx = str(item.get('contextSentence') or '').strip()
        if ctx and any(ch in raw_jp for ch in ('／', '/', 'N ', 'V-', 'Adj', '「', '」')):
            cand = ctx
        else:
            cand = raw_reading or raw_jp
    else:
        cand = raw_jp or raw_reading

    if '/' in cand:
        cand = cand.split('/')[0].strip()
    cand = re.sub(r'[（(][^）)]*[）)]', '', cand).strip()
    cand = re.sub(r'[～〜\s]', '', cand)
    return cand or raw_reading


def apply_kanjium_accent(synth: Any, aq: Any, prosody_entry: dict[str, Any] | None) -> bool:
    """Inyecta accentKernel en audio_query y recalcula F0 de moras. Devuelve True si modificó."""
    if not prosody_entry or prosody_entry.get('source') != 'kanjium':
        return False
    kernel = prosody_entry.get('accentKernel')
    if kernel is None or not isinstance(kernel, int) or kernel < 0:
        return False
    if len(aq.accent_phrases) != 1:
        return False
    ap = aq.accent_phrases[0]
    n_moras = len(ap.moras)
    if n_moras < 2 or kernel > n_moras:
        return False
    # En VOICEVOX Core, ap.accent es NonZeroUsize (>= 1); heiban (kernel=0) en palabra aislada usa n_moras
    target_accent = n_moras if kernel == 0 else kernel
    if ap.accent == target_accent:
        return False

    ap.accent = target_accent
    if hasattr(synth, 'replace_mora_pitch'):
        aq.accent_phrases = synth.replace_mora_pitch(aq.accent_phrases, SPEAKER_ID)
    elif hasattr(synth, 'replace_mora_data'):
        aq.accent_phrases = synth.replace_mora_data(aq.accent_phrases, SPEAKER_ID)

    # Verificar que los pitches en log-F0 siguen la dirección H/L esperada; si no, reforzar suavemente
    ap2 = aq.accent_phrases[0]
    levels = compute_mora_levels(len(ap2.moras), kernel)
    voiced = [m.pitch for m in ap2.moras if m.pitch > 0.1]
    if voiced:
        base_pitch = sum(voiced) / len(voiced)
        h_vals = [m.pitch for m, lv in zip(ap2.moras, levels) if lv == 'H' and m.pitch > 0.1]
        l_vals = [m.pitch for m, lv in zip(ap2.moras, levels) if lv == 'L' and m.pitch > 0.1]
        if h_vals and l_vals and (sum(h_vals) / len(h_vals)) <= (sum(l_vals) / len(l_vals)):
            for m, lv in zip(ap2.moras, levels):
                if m.pitch > 0.1:
                    m.pitch = base_pitch + (0.16 if lv == 'H' else -0.14)
    return True


def build_audio_query(
    synth: Any,
    asset_id: str,
    text: str,
    post_pad: float,
    prosody_entry: dict[str, Any] | None = None,
) -> tuple[Any, bool]:
    aq = synth.create_audio_query(text, SPEAKER_ID)
    changed = apply_kanjium_accent(synth, aq, prosody_entry)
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
    return aq, changed


def postprocess_wav_bytes(raw_bytes: bytes, tmp_dir: Path, tag: str) -> tuple[bytes, int, dict[str, Any]]:
    import numpy as np

    tmp_in = tmp_dir / f'{tag}_in.wav'
    tmp_flt = tmp_dir / f'{tag}_flt.wav'
    tmp_out = tmp_dir / f'{tag}_out.wav'
    tmp_in.write_bytes(raw_bytes)
    run_cmd([
        'ffmpeg', '-y', '-loglevel', 'error',
        '-i', str(tmp_in), '-af', AF_CHAIN,
        '-ar', str(SAMPLE_RATE), '-ac', '1', '-c:a', 'pcm_s16le',
        str(tmp_flt),
    ])
    with wave.open(str(tmp_flt), 'rb') as wf:
        sr = wf.getframerate()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0

    fi = min(int(sr * 0.006), len(pcm) // 8)
    fo = min(int(sr * 0.020), len(pcm) // 4)
    if fi > 1:
        pcm[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    if fo > 1:
        pcm[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)

    peak = float(np.max(np.abs(pcm))) if len(pcm) else 0.0
    if peak > 1e-6:
        pcm = pcm * (TARGET_PEAK_LINEAR / peak)

    out_pcm = np.clip(np.round(pcm * 32767.0), -32767, 32767).astype(np.int16)
    with wave.open(str(tmp_out), 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(out_pcm.tobytes())

    norm_f32 = out_pcm.astype(np.float32) / 32768.0
    rms = float(np.sqrt(np.mean(norm_f32 ** 2))) if len(norm_f32) else 0.0
    peak_after = float(np.max(np.abs(norm_f32))) if len(norm_f32) else 0.0
    dsp = {
        'durationMs': int(round(len(out_pcm) / sr * 1000)),
        'rmsDbfs': round(20.0 * math.log10(max(1e-7, rms)), 2),
        'peakDbfs': round(20.0 * math.log10(max(1e-7, peak_after)), 2),
        'clipping': peak_after >= 0.999,
        'silence': rms < 1e-3,
    }
    wav_bytes = tmp_out.read_bytes()
    for p in (tmp_in, tmp_flt, tmp_out):
        p.unlink(missing_ok=True)
    return wav_bytes, dsp['durationMs'], dsp


def wav_to_mp3(wav_path: Path, mp3_path: Path) -> None:
    run_cmd([
        'ffmpeg', '-y', '-loglevel', 'error',
        '-i', str(wav_path),
        '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', str(SAMPLE_RATE), '-ac', '1',
        str(mp3_path),
    ])


def measure_f0_per_mora(wav_path: Path, aq: Any) -> list[float | None]:
    import librosa
    import numpy as np

    y, sr = librosa.load(str(wav_path), sr=SAMPLE_RATE, mono=True)
    f0, _, _ = librosa.pyin(y, fmin=80.0, fmax=550.0, sr=sr, frame_length=2048, hop_length=256)
    times = librosa.times_like(f0, sr=sr, hop_length=256)

    t = float(aq.pre_phoneme_length) / float(aq.speed_scale)
    mora_f0s: list[float | None] = []
    for ap in aq.accent_phrases:
        for m in ap.moras:
            dur = (float(m.consonant_length or 0.0) + float(m.vowel_length or 0.0)) / float(aq.speed_scale)
            v_start = t + float(m.consonant_length or 0.0) / float(aq.speed_scale)
            v_end = t + dur
            mask = (times >= v_start) & (times <= v_end) & (~np.isnan(f0))
            vals = f0[mask]
            mora_f0s.append(round(float(np.median(vals)), 1) if len(vals) > 0 else None)
            t = v_end
    return mora_f0s


def verify_f0_pattern(mora_f0s: list[float | None], kernel: int) -> dict[str, Any]:
    levels = compute_mora_levels(len(mora_f0s), kernel)
    h_vals = [f for f, lv in zip(mora_f0s, levels) if lv == 'H' and f is not None]
    l_vals = [f for f, lv in zip(mora_f0s, levels) if lv == 'L' and f is not None]
    if not h_vals or not l_vals:
        return {'checked': False, 'ok': True, 'moraF0s': mora_f0s, 'levels': levels}
    h_mean = sum(h_vals) / len(h_vals)
    l_mean = sum(l_vals) / len(l_vals)
    return {
        'checked': True,
        'ok': h_mean > l_mean,
        'hMeanHz': round(h_mean, 1),
        'lMeanHz': round(l_mean, 1),
        'moraF0s': mora_f0s,
        'levels': levels,
    }


def kata_to_hira(text: str) -> str:
    out = []
    for ch in text:
        cp = ord(ch)
        if 0x30A1 <= cp <= 0x30F6:
            out.append(chr(cp - 0x60))
        else:
            out.append(ch)
    return re.sub(r'[\s。、．，,.!?！？・/「」『』()（）\-]', '', ''.join(out))


def main() -> None:
    in_dir = Path('/content/audio_input')
    out_dir = Path('/content/audio_out')
    wav_out_dir = out_dir / 'wav'
    mp3_work_dir = out_dir / 'mp3_work'
    bundles_out_dir = out_dir / 'bundles'
    for d in (wav_out_dir, mp3_work_dir, bundles_out_dir):
        d.mkdir(parents=True, exist_ok=True)

    vv_root = ensure_deps()
    import torch
    from transformers import pipeline
    from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile

    ort_path, dict_path, vvm_path = find_vv_paths(vv_root)
    log(f'VOICEVOX paths: ORT={ort_path} DICT={dict_path} VVM={vvm_path}')
    ort = Onnxruntime.load_once(filename=str(ort_path))
    ojt = OpenJtalk(str(dict_path))
    synth = Synthesizer(ort, ojt, acceleration_mode='AUTO')
    log(f'VOICEVOX is_gpu_mode={synth.is_gpu_mode}')
    with VoiceModelFile.open(str(vvm_path)) as model:
        synth.load_voice_model(model)

    items_doc = json.loads((in_dir / 'items.json').read_text(encoding='utf-8'))
    manifest_doc = json.loads((in_dir / 'manifest.json').read_text(encoding='utf-8'))
    prosody_doc = json.loads((in_dir / 'prosody-index.json').read_text(encoding='utf-8'))
    manifest_entries: dict[str, dict[str, Any]] = manifest_doc.get('entries', {})
    prosody_entries: dict[str, dict[str, Any]] = prosody_doc.get('entries', {})

    # 0. Descomprimir bundles existentes en mp3_work_dir/<bundle_stem>/
    in_bundles_dir = in_dir / 'bundles'
    for tar_path in sorted(in_bundles_dir.glob('*.tar')):
        sub = mp3_work_dir / tar_path.stem
        sub.mkdir(parents=True, exist_ok=True)
        with tarfile.open(tar_path, 'r') as tf:
            tf.extractall(sub, filter='data')

    # 1. Prueba crítica word-ie
    with tempfile.TemporaryDirectory(prefix='vv_test_') as tmp:
        tmp_dir = Path(tmp)
        aq_ie, changed_ie = build_audio_query(synth, 'word-ie', 'いえ', POST_PHONEME_LEN, prosody_entries.get('word-ie'))
        raw_ie = synth.synthesis(aq_ie, SPEAKER_ID)
        wav_ie_bytes, _, _ = postprocess_wav_bytes(raw_ie, tmp_dir, 'test_ie')
        test_ie_path = tmp_dir / 'word-ie.wav'
        test_ie_path.write_bytes(wav_ie_bytes)
        f0_ie = measure_f0_per_mora(test_ie_path, aq_ie)
        res_ie = verify_f0_pattern(f0_ie, 2)
        log(f'Prueba word-ie (kernel=2): changed={changed_ie}, F0={f0_ie}, check={res_ie}')

    # 2. Determinar qué ítems sintetizar/regenerar
    item_by_aid: dict[str, dict[str, Any]] = {}
    for it in items_doc.get('items', []):
        aid = it.get('audioAssetId') or it['id']
        item_by_aid[aid] = it

    to_process: list[tuple[str, str, str, dict[str, Any] | None, str]] = []
    # Tuple: (asset_id, text, stage, item_meta, target_mode: 'wav' | 'bundle')

    # A) Nuevos ítems faltantes en manifest
    for aid, it in item_by_aid.items():
        if aid not in manifest_entries:
            txt = select_tts_text(it)
            to_process.append((aid, txt, it.get('stage', 'N1'), it, 'bundle'))

    # B) Existentes cuyo accent OpenJTalk difiere de Kanjium (o word-ie siempre)
    for aid, m_entry in manifest_entries.items():
        p_entry = prosody_entries.get(aid)
        if not p_entry or p_entry.get('source') != 'kanjium':
            continue
        it = item_by_aid.get(aid)
        txt = select_tts_text(it) if it else str(m_entry.get('jp') or m_entry.get('reading') or '')
        if not txt:
            continue
        aq_probe = synth.create_audio_query(txt, SPEAKER_ID)
        need_regen = (aid == 'word-ie')
        if len(aq_probe.accent_phrases) == 1:
            k = p_entry.get('accentKernel')
            n_m = len(aq_probe.accent_phrases[0].moras)
            if isinstance(k, int) and 0 <= k <= n_m and n_m >= 2:
                target_acc = n_m if k == 0 else k
                if aq_probe.accent_phrases[0].accent != target_acc:
                    need_regen = True
        if need_regen:
            mode = 'wav' if m_entry.get('file') else 'bundle'
            stg = it.get('stage', 'N5') if it else 'Fundamentos'
            if mode == 'bundle' and m_entry.get('bundleUrl'):
                bname = Path(m_entry['bundleUrl']).stem.upper()
                if bname in ('N5', 'N4', 'N3', 'N2', 'N1'):
                    stg = bname
                else:
                    stg = 'EXTRAS'
            to_process.append((aid, txt, stg, it, mode))

    log(f'Total clips a sintetizar/regenerar: {len(to_process)}')

    dsp_failures = 0
    f0_checks = []
    whisper_samples: list[tuple[str, str, Path]] = []
    manifest_updates: dict[str, Any] = {}

    with tempfile.TemporaryDirectory(prefix='vv_synth_') as tmp:
        tmp_dir = Path(tmp)
        for idx, (aid, txt, stg, it, mode) in enumerate(to_process, start=1):
            p_entry = prosody_entries.get(aid)
            aq, _ = build_audio_query(synth, aid, txt, POST_PHONEME_LEN, p_entry)
            raw_bytes = synth.synthesis(aq, SPEAKER_ID)
            wav_bytes, dur_ms, dsp = postprocess_wav_bytes(raw_bytes, tmp_dir, f'c_{idx}')

            if dsp['clipping'] or dsp['silence'] or dur_ms < 100:
                dsp_failures += 1

            tmp_wav = tmp_dir / f'{aid}.wav'
            tmp_wav.write_bytes(wav_bytes)

            # Verificar F0 en muestra estratificada Kanjium (60 clips + siempre word-ie)
            if p_entry and p_entry.get('source') == 'kanjium' and isinstance(p_entry.get('accentKernel'), int):
                if len(f0_checks) < 60 or aid == 'word-ie':
                    f0s = measure_f0_per_mora(tmp_wav, aq)
                    f0_res = verify_f0_pattern(f0s, p_entry['accentKernel'])
                    f0_checks.append({'id': aid, 'stage': stg, 'kernel': p_entry['accentKernel'], **f0_res})

            # Guardar muestra para Whisper ASR (60 clips estratificados + word-ie)
            if len(whisper_samples) < 60 or aid == 'word-ie':
                asr_wav = tmp_dir / f'asr_{aid}.wav'
                shutil.copy2(tmp_wav, asr_wav)
                expected_hira = kata_to_hira(str(it.get('readingKana') or txt) if it else txt)
                whisper_samples.append((aid, expected_hira, asr_wav))

            if mode == 'wav':
                out_wav = wav_out_dir / f'{aid}.wav'
                out_wav.write_bytes(wav_bytes)
                sha = hashlib.sha256(wav_bytes).hexdigest()
                manifest_updates[aid] = {
                    'id': aid,
                    'file': f'public/audio/{aid}.wav',
                    'durationMs': dur_ms,
                    'sha256': sha,
                    'origin': 'voz-verificada',
                    'reviewStatus': 'revisado-fuente',
                    'license': 'VOICEVOX:九州そら (ノーマル · Estudio Cálida 1.05x) · colab gpu',
                }
            else:
                bundle_key = stg.lower() if stg in ('N5', 'N4', 'N3', 'N2', 'N1') else 'extras'
                b_dir = mp3_work_dir / bundle_key
                b_dir.mkdir(parents=True, exist_ok=True)
                mp3_path = b_dir / f'{aid}.mp3'
                wav_to_mp3(tmp_wav, mp3_path)
                sha = hashlib.sha256(mp3_path.read_bytes()).hexdigest()
                manifest_updates[aid] = {
                    'id': aid,
                    'file': '',
                    'jp': it.get('jp', txt) if it else txt,
                    'reading': it.get('readingKana', txt) if it else txt,
                    'romaji': '',
                    'durationMs': dur_ms,
                    'sha256': sha,
                    'origin': 'voz-verificada',
                    'reviewStatus': 'revisado-fuente',
                    'license': 'VOICEVOX:九州そら (ノーマル · Estudio Cálida 1.05x) · colab bundle',
                    'bundleKey': bundle_key,
                    'bundleEntry': f'{aid}.mp3',
                }

            tmp_wav.unlink(missing_ok=True)
            if idx % 50 == 0 or idx == len(to_process):
                log(f'Progreso síntesis: {idx}/{len(to_process)}')

        # 3. Empaquetar bundles .tar (< 18 MiB cada uno)
        for b_dir in sorted(mp3_work_dir.iterdir()):
            if not b_dir.is_dir():
                continue
            files = sorted(b_dir.glob('*.mp3'))
            if not files:
                continue
            parts: list[list[Path]] = [[]]
            cur_sz = 0
            for fp in files:
                sz = fp.stat().st_size + 512
                if cur_sz + sz > MAX_TAR_BYTES and parts[-1]:
                    parts.append([])
                    cur_sz = 0
                parts[-1].append(fp)
                cur_sz += sz

            for p_idx, p_files in enumerate(parts):
                tar_name = f'{b_dir.name}.tar' if len(parts) == 1 else f'{b_dir.name}-p{p_idx + 1}.tar'
                tar_path = bundles_out_dir / tar_name
                with tarfile.open(tar_path, 'w') as tf:
                    for fp in p_files:
                        tf.add(fp, arcname=fp.name)
                bundle_url = f'/audio/bundles/{tar_name}'
                for fp in p_files:
                    aid = fp.stem
                    if aid in manifest_updates:
                        manifest_updates[aid]['bundleUrl'] = bundle_url
                log(f'Bundle {tar_name}: {len(p_files)} clips, {tar_path.stat().st_size / (1024*1024):.2f} MiB')

        # 4. Verificación ASR con openai/whisper-large-v3-turbo (16 kHz mono, condition_on_previous_text=False)
        log('Cargando openai/whisper-large-v3-turbo para verificación ASR...')
        asr_pipe = pipeline(
            'automatic-speech-recognition',
            model='openai/whisper-large-v3-turbo',
            torch_dtype=torch.float16,
            device=0,
        )
        asr_results = []
        import librosa
        for aid, exp_hira, asr_wav in whisper_samples:
            audio_16k, _ = librosa.load(str(asr_wav), sr=16000, mono=True)
            out = asr_pipe(
                {'array': audio_16k, 'sampling_rate': 16000},
                generate_kwargs={'language': 'ja', 'task': 'transcribe'},
            )
            asr_results.append({
                'id': aid,
                'expected': exp_hira,
                'transcript': str(out.get('text', '')).strip(),
            })

    f0_checked = [c for c in f0_checks if c.get('checked')]
    f0_passed = sum(1 for c in f0_checked if c.get('ok'))
    qc_report = {
        'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'totalProcessed': len(to_process),
        'dspFailures': dsp_failures,
        'wordIeTest': next((c for c in f0_checks if c['id'] == 'word-ie'), None),
        'f0CheckedCount': len(f0_checked),
        'f0PassedCount': f0_passed,
        'f0PassRatePct': round((f0_passed / max(1, len(f0_checked))) * 100.0, 2),
        'asrSampleCount': len(asr_results),
        'asrSamples': asr_results[:30],
    }
    (out_dir / 'pitch_f0_whisper_qc.json').write_text(
        json.dumps(qc_report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8'
    )
    (out_dir / 'manifest_updates.json').write_text(
        json.dumps(manifest_updates, ensure_ascii=False, indent=2) + '\n', encoding='utf-8'
    )
    log(f'COMPLETADO: {len(to_process)} clips, dspFailures={dsp_failures}, F0={f0_passed}/{len(f0_checked)}')


if __name__ == '__main__':
    main()
