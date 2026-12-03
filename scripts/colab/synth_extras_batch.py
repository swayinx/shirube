#!/usr/bin/env python3
"""
Pipeline Colab GPU para síntesis de audios extras de Shirube
(diálogos, casos de lectura, contracciones habladas y onomatopeyas).

Especificación fija de voz (decisión de Christian, 2026-11-13):
- Motor: VOICEVOX Core (`voicevox_core` + `open_jtalk_dic_utf_8-1.11` + `2.vvm`)
- Voz: 九州そら (ノーマル, speaker_id = 16) — Perfil Estudio Cálida
  - speed_scale = 1.05, pitch_scale = 0.0
  - intonation_scale = 0.95 (1 mora) / 1.08 (palabras/oraciones)
  - pre_phoneme_length = 0.10, post_phoneme_length = 0.14
  - 1 mora: consonant_length >= 0.048 s, vowel_length >= 0.175 s
  - multi-mora: consonantes r/n >= 0.028 s
- DSP:
  - ffmpeg: highpass=f=75, equalizer=f=280:t=q:w=1.2:g=1.2,
            equalizer=f=6800:t=q:w=1.8:g=-1.5, aresample=48000:resampler=soxr
  - Fade-in 6 ms, fade-out 20 ms, pico normalizado a -3.0 dBFS (48 kHz mono)
- Salida:
  - Bundle .tar sin compresión (USTAR): extras.tar con clips <id>.mp3
    (MP3 universal: libmp3lame, 48 kHz mono, 64 kbps)
  - Reporte QC DSP: colab-extras-audio-qc.json
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import math
import subprocess
import sys
import tarfile
import tempfile
import time
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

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
DSP_PEAK_LIMIT_DBFS = -2.8

AF_CHAIN = (
    'highpass=f=75,'
    'equalizer=f=280:t=q:w=1.2:g=1.2,'
    'equalizer=f=6800:t=q:w=1.8:g=-1.5,'
    'aresample=48000:resampler=soxr'
)


def build_audio_query(synth: Any, asset_id: str, text: str, post_pad: float) -> Any:
    aq = synth.create_audio_query(text, SPEAKER_ID)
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


def measure_pcm_dsp(samples: Any, sr: int) -> dict[str, Any]:
    import numpy as np  # type: ignore

    nframes = len(samples)
    duration_ms = round((nframes / max(1, sr)) * 1000.0, 1)
    peak = float(np.max(np.abs(samples))) if nframes else 0.0
    rms = float(np.sqrt(np.mean(samples ** 2))) if nframes else 0.0
    peak_dbfs = round(20.0 * math.log10(max(1e-7, peak)), 2)
    rms_dbfs = round(20.0 * math.log10(max(1e-7, rms)), 2)
    clipping = peak >= 0.999
    return {
        'sampleRate': sr,
        'durationMs': duration_ms,
        'peakDbfs': peak_dbfs,
        'rmsDbfs': rms_dbfs,
        'clipping': clipping,
    }


def _decode_mp3_dsp(mp3_path: Path) -> dict[str, Any]:
    import numpy as np  # type: ignore

    dec_proc = subprocess.run(
        [
            'ffmpeg', '-loglevel', 'error',
            '-i', str(mp3_path),
            '-f', 's16le', '-acodec', 'pcm_s16le', '-ar', str(SAMPLE_RATE), '-ac', '1',
            'pipe:1',
        ],
        check=True,
        capture_output=True,
    )
    mp3_samples = np.frombuffer(dec_proc.stdout, dtype=np.int16).astype(np.float32) / 32768.0
    return measure_pcm_dsp(mp3_samples, SAMPLE_RATE)


def postprocess_and_encode(
    raw_bytes: bytes,
    mp3_path: Path,
    tmp_dir: Path,
    tag: str,
) -> dict[str, Any]:
    import numpy as np  # type: ignore

    tmp_in = tmp_dir / f'{tag}_in.wav'
    tmp_flt = tmp_dir / f'{tag}_flt.wav'
    tmp_norm = tmp_dir / f'{tag}_norm.wav'
    tmp_in.write_bytes(raw_bytes)

    subprocess.run(
        [
            'ffmpeg', '-y', '-loglevel', 'error',
            '-i', str(tmp_in),
            '-af', AF_CHAIN,
            '-ar', str(SAMPLE_RATE),
            '-ac', '1',
            '-c:a', 'pcm_s16le',
            str(tmp_flt),
        ],
        check=True,
    )

    with wave.open(str(tmp_flt), 'rb') as wf:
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
    with wave.open(str(tmp_norm), 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(out_pcm.tobytes())

    wav_dsp = measure_pcm_dsp(out_pcm.astype(np.float32) / 32768.0, sr)

    # Codificar a MP3 universal (48 kHz mono, 64 kbps, libmp3lame)
    subprocess.run(
        [
            'ffmpeg', '-y', '-loglevel', 'error',
            '-i', str(tmp_norm),
            '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', str(SAMPLE_RATE), '-ac', '1',
            str(mp3_path),
        ],
        check=True,
    )

    mp3_dsp = _decode_mp3_dsp(mp3_path)
    # Ajustar si el encoder MP3 produce overshoot > -2.8 dBFS o clipping
    for attempt in range(6):
        if mp3_dsp['peakDbfs'] <= DSP_PEAK_LIMIT_DBFS and not mp3_dsp['clipping']:
            break
        delta_db = -3.4 - mp3_dsp['peakDbfs'] - (0.6 * attempt)
        tmp_adj = tmp_dir / f'{tag}_adj_{attempt}.wav'
        subprocess.run(
            [
                'ffmpeg', '-y', '-loglevel', 'error',
                '-i', str(tmp_norm),
                '-af', f'volume={delta_db:.2f}dB',
                '-ar', str(SAMPLE_RATE), '-ac', '1', '-c:a', 'pcm_s16le',
                str(tmp_adj),
            ],
            check=True,
        )
        subprocess.run(
            [
                'ffmpeg', '-y', '-loglevel', 'error',
                '-i', str(tmp_adj),
                '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', str(SAMPLE_RATE), '-ac', '1',
                str(mp3_path),
            ],
            check=True,
        )
        tmp_adj.unlink(missing_ok=True)
        mp3_dsp = _decode_mp3_dsp(mp3_path)

    for p in (tmp_in, tmp_flt, tmp_norm):
        p.unlink(missing_ok=True)

    mp3_bytes = mp3_path.read_bytes()
    return {
        'wavDsp': wav_dsp,
        'mp3Dsp': mp3_dsp,
        'mp3Bytes': len(mp3_bytes),
        'mp3Sha256': hashlib.sha256(mp3_bytes).hexdigest(),
    }


def find_vv_paths(vv_root: Path) -> tuple[Path, Path, Path]:
    ort_candidates = sorted(vv_root.rglob('libvoicevox_onnxruntime.so*'))
    if not ort_candidates:
        raise FileNotFoundError(f'No se encontró libvoicevox_onnxruntime.so en {vv_root}')
    ort_path = ort_candidates[0]

    dict_candidates = sorted(vv_root.rglob('open_jtalk_dic_utf_8-1.11'))
    if not dict_candidates:
        raise FileNotFoundError(f'No se encontró open_jtalk_dic_utf_8-1.11 en {vv_root}')
    dict_path = dict_candidates[0]

    vvm_candidates = sorted(vv_root.rglob('2.vvm'))
    if not vvm_candidates:
        raise FileNotFoundError(f'No se encontró 2.vvm en {vv_root}')
    vvm_path = vvm_candidates[0]
    return ort_path, dict_path, vvm_path


def run_batch(
    items: list[dict[str, Any]],
    vv_root: Path,
    out_dir: Path,
    workers: int,
) -> None:
    import torch  # type: ignore
    from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile  # type: ignore

    if not torch.cuda.is_available():
        raise RuntimeError('CUDA no está disponible en este runtime de Colab.')

    ort_path, dict_path, vvm_path = find_vv_paths(vv_root)
    print(f'[synth] VOICEVOX ORT={ort_path} DICT={dict_path} VVM={vvm_path}', flush=True)

    ort = Onnxruntime.load_once(filename=str(ort_path))
    ojt = OpenJtalk(str(dict_path))
    synth = Synthesizer(ort, ojt, acceleration_mode='AUTO')
    print(f'[synth] is_gpu_mode={synth.is_gpu_mode}', flush=True)
    with VoiceModelFile.open(str(vvm_path)) as model:
        synth.load_voice_model(model)

    out_dir.mkdir(parents=True, exist_ok=True)
    mp3_dir = out_dir / 'mp3'
    bundle_dir = out_dir / 'bundles'
    mp3_dir.mkdir(parents=True, exist_ok=True)
    bundle_dir.mkdir(parents=True, exist_ok=True)

    total = len(items)
    t0 = time.time()
    clip_records: dict[str, dict[str, Any]] = {}
    mp3_files: list[Path] = []

    with tempfile.TemporaryDirectory(prefix='shirube_vv_extras_') as tmp:
        tmp_dir = Path(tmp)
        futures: list[tuple[dict[str, Any], Path, Any]] = []

        with ThreadPoolExecutor(max_workers=workers) as pool:
            for idx, item in enumerate(items, start=1):
                item_id = str(item['id'])
                jp_text = str(item['jp']).strip()
                mp3_path = mp3_dir / f'{item_id}.mp3'
                mp3_files.append(mp3_path)

                aq = build_audio_query(synth, item_id, jp_text, POST_PHONEME_LEN)
                raw_bytes = synth.synthesis(aq, SPEAKER_ID)
                fut = pool.submit(postprocess_and_encode, raw_bytes, mp3_path, tmp_dir, f'e{idx}')
                futures.append((item, mp3_path, fut))

                if idx % 20 == 0 or idx == total:
                    elapsed = round(time.time() - t0, 1)
                    print(f'[synth] Sintetizados {idx}/{total} ({elapsed}s)...', flush=True)

            print('[synth] Esperando finalización de DSP + MP3...', flush=True)
            for item, mp3_path, fut in futures:
                item_id = str(item['id'])
                res = fut.result()
                clip_records[item_id] = {
                    'id': item_id,
                    'kind': item.get('kind'),
                    'stage': item.get('stage'),
                    'jp': item['jp'],
                    'reading': item.get('reading') or item['jp'],
                    'bundleEntry': item.get('bundleEntry') or f'{item_id}.mp3',
                    'mp3Path': str(mp3_path),
                    **res,
                }

    # Empaquetar extras.tar sin compresión (USTAR)
    tar_path = bundle_dir / 'extras.tar'
    sorted_files = sorted(mp3_files, key=lambda p: p.name)
    with tarfile.open(tar_path, 'w', format=tarfile.USTAR_FORMAT) as tar:
        for f in sorted_files:
            tar.add(f, arcname=f.name)

    tar_bytes = tar_path.stat().st_size
    total_mp3_bytes = sum(f.stat().st_size for f in sorted_files)
    tar_sha256 = hashlib.sha256(tar_path.read_bytes()).hexdigest()
    print(f'[bundle] extras.tar: {len(sorted_files)} clips, {tar_bytes / (1024 * 1024):.2f} MiB', flush=True)

    # QC DSP global
    dsp_failures: list[dict[str, Any]] = []
    max_wav_peak = -120.0
    max_mp3_peak = -120.0
    clipping_count = 0
    for item_id, rec in clip_records.items():
        w_peak = rec['wavDsp']['peakDbfs']
        m_peak = rec['mp3Dsp']['peakDbfs']
        max_wav_peak = max(max_wav_peak, w_peak)
        max_mp3_peak = max(max_mp3_peak, m_peak)
        if rec['wavDsp']['clipping'] or rec['mp3Dsp']['clipping']:
            clipping_count += 1
        if m_peak > DSP_PEAK_LIMIT_DBFS or rec['mp3Dsp']['clipping'] or rec['wavDsp']['clipping']:
            dsp_failures.append({
                'id': item_id,
                'kind': rec['kind'],
                'wavPeakDbfs': w_peak,
                'mp3PeakDbfs': m_peak,
                'clipping': rec['mp3Dsp']['clipping'] or rec['wavDsp']['clipping'],
            })

    qc_report = {
        'schema': 'shirube.colab-extras-audio-qc.v1',
        'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'voicePolicy': {
            'engine': 'voicevox_core',
            'speakerId': SPEAKER_ID,
            'speakerName': '九州そら (ノーマル)',
            'profile': 'Estudio Cálida',
            'speedScale': SPEED_SCALE,
            'pitchScale': PITCH_SCALE,
            'intonationSingleMora': INTONATION_SINGLE_MORA,
            'intonationPhrase': INTONATION_PHRASE,
            'prePhonemeLength': PRE_PHONEME_LEN,
            'postPhonemeLength': POST_PHONEME_LEN,
            'codec': 'libmp3lame 48kHz mono 64kbps',
            'targetPeakDbfs': -3.0,
        },
        'summary': {
            'totalItems': total,
            'synthesizedCount': len(clip_records),
            'elapsedSeconds': round(time.time() - t0, 1),
            'totalMp3Bytes': total_mp3_bytes,
            'tarBytes': tar_bytes,
            'tarSha256': tar_sha256,
        },
        'dspQc': {
            'checkedCount': len(clip_records),
            'peakLimitDbfs': DSP_PEAK_LIMIT_DBFS,
            'maxWavPeakDbfs': max_wav_peak,
            'maxMp3PeakDbfs': max_mp3_peak,
            'clippingCount': clipping_count,
            'failuresCount': len(dsp_failures),
            'failures': dsp_failures,
        },
        'items': {
            item_id: {
                'jp': rec['jp'],
                'reading': rec['reading'],
                'kind': rec['kind'],
                'stage': rec['stage'],
                'durationMs': rec['mp3Dsp']['durationMs'],
                'sha256': rec['mp3Sha256'],
                'mp3Bytes': rec['mp3Bytes'],
                'peakDbfs': rec['mp3Dsp']['peakDbfs'],
                'bundleEntry': rec['bundleEntry'],
            }
            for item_id, rec in clip_records.items()
        },
    }

    qc_path = out_dir / 'colab-extras-audio-qc.json'
    qc_path.write_text(
        json.dumps(qc_report, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(
        f'[done] {len(clip_records)} clips | DSP failures={len(dsp_failures)} | '
        f'clipping={clipping_count} | maxMp3Peak={max_mp3_peak} dBFS',
        flush=True,
    )
    if dsp_failures or clipping_count > 0:
        raise RuntimeError(f'QC DSP falló: {len(dsp_failures)} fallos, clipping={clipping_count}')


def main() -> int:
    parser = argparse.ArgumentParser(description='Síntesis Colab Extras VOICEVOX + MP3 + extras.tar + QC.')
    parser.add_argument('--input', type=Path, default=Path('/content/extras-audio-queue.json'))
    parser.add_argument('--vv-root', type=Path, default=Path('/content/vv'))
    parser.add_argument('--out', type=Path, default=Path('/content/out_extras'))
    parser.add_argument('--workers', type=int, default=4)
    args = parser.parse_args()

    if not args.input.exists():
        print(f'ERROR: No existe {args.input}', file=sys.stderr)
        return 1

    items = json.loads(args.input.read_text(encoding='utf-8'))
    print(f'[init] Cargados {len(items)} ítems desde {args.input}', flush=True)
    run_batch(items, args.vv_root, args.out, args.workers)
    sys.stdout.flush()
    sys.stderr.flush()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
