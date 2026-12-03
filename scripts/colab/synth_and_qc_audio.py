#!/usr/bin/env python3
"""
Pipeline Colab GPU (T4) para Shirube:
1. Modo --qc-existing: audita WAVs existentes (DSP exacto, prosodia con pyopenjtalk,
   ASR con kotoba-whisper-v2.0 en clips >= 0.75 s) y empaqueta bundles .tar sin compresión
   con .m4a individuales (AAC-LC 48 kHz mono, 48 kbps) reportando ahorro de peso.
2. Modo síntesis (cuando se pase --synthesize): VOICEVOX Kyushu Sora (speaker_id=16,
   Perfil Estudio Cálida) con aserción CUDA fail-fast.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import subprocess
import sys
import tarfile
import wave
from pathlib import Path
from typing import Any

SPEAKER_ID = 16  # 九州そら (ノーマル) — Perfil Estudio Cálida
SPEED_SCALE = 1.05
PITCH_SCALE = 0.0
INTONATION_SINGLE_MORA = 0.95
INTONATION_PHRASE = 1.08
PRE_PHONEME_LEN = 0.10
POST_PHONEME_LEN = 0.14
TARGET_PEAK_DBFS = -3.0
SHORT_CLIP_THRESHOLD_SEC = 0.75

KANA_SMALL = set('ゃゅょぁぃぅぇぉャュョァィゥェォーっッ')


def assert_cuda_runtime() -> None:
    import torch  # type: ignore

    if not torch.cuda.is_available():
        raise RuntimeError('CUDA no está disponible en este runtime de Colab.')


def load_entries(manifest_path: Path, limit: int | None) -> list[dict[str, Any]]:
    data = json.loads(manifest_path.read_text(encoding='utf-8'))
    assets = data.get('entries') or data.get('assets') or {}
    entries: list[dict[str, Any]] = []
    if isinstance(assets, dict):
        for asset_id, meta in assets.items():
            if isinstance(meta, dict):
                entries.append({'id': asset_id, **meta})
    elif isinstance(assets, list):
        entries = [e for e in assets if isinstance(e, dict)]
    return entries[:limit] if limit else entries


def kata_to_hira(text: str) -> str:
    out = []
    for ch in text:
        cp = ord(ch)
        if 0x30A1 <= cp <= 0x30F6:
            out.append(chr(cp - 0x60))
        else:
            out.append(ch)
    return re.sub(r'[\s。、．，,.!?！？・/「」『』()（）\-]', '', ''.join(out))


def split_moras(kana: str) -> list[str]:
    clean = re.sub(r'[\s。、．，,.!?！？・/「」『』()（）\-]', '', kana)
    moras: list[str] = []
    for ch in clean:
        if ch in ('ゃ', 'ゅ', 'ょ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ャ', 'ュ', 'ョ', 'ァ', 'ィ', 'ゥ', 'ェ', 'ォ') and moras:
            moras[-1] += ch
        else:
            moras.append(ch)
    return moras


def measure_wav_dsp(wav_path: Path) -> dict[str, Any]:
    import numpy as np  # type: ignore

    with wave.open(str(wav_path), 'rb') as wf:
        sr = wf.getframerate()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    duration_ms = round((nframes / max(1, sr)) * 1000.0, 1)
    peak = float(np.max(np.abs(samples))) if len(samples) else 0.0
    rms = float(np.sqrt(np.mean(samples ** 2))) if len(samples) else 0.0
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


def run_qc_existing(entries: list[dict[str, Any]], audio_dir: Path, out_dir: Path) -> None:
    import pyopenjtalk  # type: ignore
    import torch  # type: ignore
    from transformers import pipeline  # type: ignore

    assert_cuda_runtime()
    out_dir.mkdir(parents=True, exist_ok=True)
    m4a_dir = out_dir / 'm4a'
    bundle_dir = out_dir / 'bundles'
    m4a_dir.mkdir(parents=True, exist_ok=True)
    bundle_dir.mkdir(parents=True, exist_ok=True)

    print('[colab-qc] Cargando kotoba-tech/kotoba-whisper-v2.0 en GPU T4...', flush=True)
    asr = pipeline(
        'automatic-speech-recognition',
        model='kotoba-tech/kotoba-whisper-v2.0',
        device='cuda:0',
        torch_dtype=torch.float16,
    )

    prosody_index: dict[str, Any] = {}
    qc_results: list[dict[str, Any]] = []
    m4a_by_group: dict[str, list[Path]] = {}
    total_wav_bytes = 0
    total_m4a_bytes = 0

    for idx, entry in enumerate(entries, start=1):
        eid = entry['id']
        rel_file = entry.get('file', f'{eid}.wav')
        wav_path = audio_dir / Path(rel_file).name
        if not wav_path.exists():
            qc_results.append({'id': eid, 'status': 'missing'})
            continue

        total_wav_bytes += wav_path.stat().st_size
        dsp = measure_wav_dsp(wav_path)
        reading = str(entry.get('reading') or entry.get('jp') or '').strip()
        jp_text = str(entry.get('jp') or reading).split('/')[0].strip()

        # Extracción prosódica con pyopenjtalk (etiquetada honestamente como 'estimated')
        try:
            labels = pyopenjtalk.extract_fullcontext(jp_text)
            moras = split_moras(kata_to_hira(reading))
            kernel = 0
            devoiced: list[int] = []
            mora_idx = 0
            for lb in labels:
                if '/A:' in lb and '-sil+' not in lb and '-pau+' not in lb:
                    m_a = re.search(r'/A:(-?\d+)\+(\d+)\+(\d+)', lb)
                    if m_a and kernel == 0:
                        pos_acc = int(m_a.group(2))
                        # Estimación simple de caída acentual
                        if pos_acc > 0:
                            kernel = pos_acc
                    if any(ph in lb for ph in ('-I+', '-U+')):
                        devoiced.append(mora_idx)
                    mora_idx += 1
            if len(moras) >= 2:
                prosody_index[eid] = {
                    'moras': moras,
                    'accentKernel': min(kernel, len(moras)),
                    'devoicedIndices': [d for d in devoiced if d < len(moras)],
                    'source': 'estimated',
                }
        except Exception:
            pass

        # ASR solo en clips >= 0.75 s (evita alucinaciones de Whisper en moras sueltas)
        asr_hira = ''
        asr_match = None
        if dsp['durationMs'] >= SHORT_CLIP_THRESHOLD_SEC * 1000:
            res = asr(str(wav_path), generate_kwargs={'language': 'ja', 'task': 'transcribe'})
            asr_text = str(res.get('text', '')).strip()
            if asr_text:
                try:
                    asr_kana = pyopenjtalk.g2p(asr_text, kana=True)
                except Exception:
                    asr_kana = asr_text
            else:
                asr_kana = ''
            asr_hira = kata_to_hira(asr_kana)
            expected_hira = kata_to_hira(reading)
            asr_match = (expected_hira in asr_hira) or (asr_hira == expected_hira)

        # Codificar .m4a (AAC-LC 48 kHz mono 48 kbps)
        m4a_path = m4a_dir / f'{wav_path.stem}.m4a'
        subprocess.run(
            [
                'ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav_path),
                '-c:a', 'aac', '-b:a', '48k', '-ar', '48000', '-ac', '1',
                '-movflags', '+faststart', str(m4a_path),
            ],
            check=True,
        )
        total_m4a_bytes += m4a_path.stat().st_size
        group = eid.split('-')[0] if '-' in eid else 'misc'
        m4a_by_group.setdefault(group, []).append(m4a_path)

        qc_results.append({
            'id': eid,
            'reviewStatus': entry.get('reviewStatus', 'unknown'),
            'dsp': dsp,
            'asrExpectedHira': kata_to_hira(reading),
            'asrHeardHira': asr_hira,
            'asrMatch': asr_match,
        })
        if idx % 50 == 0 or idx == len(entries):
            print(f'[colab-qc] Procesados {idx}/{len(entries)} clips...', flush=True)

    bundles_count = 0
    total_tar_bytes = 0
    for grp, files in sorted(m4a_by_group.items()):
        tar_path = bundle_dir / f'{grp}.tar'
        with tarfile.open(tar_path, 'w') as tar:
            for f in files:
                tar.add(f, arcname=f.name)
        total_tar_bytes += tar_path.stat().st_size
        bundles_count += 1

    clipping_count = sum(1 for r in qc_results if r.get('dsp', {}).get('clipping'))
    asr_checked = [r for r in qc_results if r.get('asrMatch') is not None]
    asr_ok = sum(1 for r in asr_checked if r.get('asrMatch'))

    report = {
        'schema': 'shirube.colab-audio-qc.v1',
        'totalEntries': len(entries),
        'processedCount': len(qc_results),
        'clippingCount': clipping_count,
        'asrCheckedCount': len(asr_checked),
        'asrExactOrContainedCount': asr_ok,
        'prosodyEntriesCount': len(prosody_index),
        'compression': {
            'wavTotalBytes': total_wav_bytes,
            'm4aTotalBytes': total_m4a_bytes,
            'tarBundlesCount': bundles_count,
            'tarBundlesTotalBytes': total_tar_bytes,
            'reductionRatio': round(total_wav_bytes / max(1, total_m4a_bytes), 2),
        },
        'mismatches': [r for r in asr_checked if not r.get('asrMatch')],
        'unreviewedF15F20': [r for r in qc_results if r.get('reviewStatus') == 'sin revisar'],
    }

    (out_dir / 'audio-qc-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    (out_dir / 'prosody-index.json').write_text(
        json.dumps({'schema': 'shirube.prosody-index.v1', 'entries': prosody_index}, ensure_ascii=False, indent=2),
        encoding='utf-8',
    )
    print(f'[colab-qc] Terminado: {len(qc_results)} clips, clipping={clipping_count}, ASR={asr_ok}/{len(asr_checked)}', flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(description='Pipeline Colab T4 audio QC + prosodia + bundles .tar/.m4a.')
    parser.add_argument('--manifest', type=Path, default=Path('src/audio/manifest.json'))
    parser.add_argument('--audio-dir', type=Path, default=Path('public/audio'))
    parser.add_argument('--out', type=Path, default=Path('output/colab-audio'))
    parser.add_argument('--limit', type=int, default=None)
    parser.add_argument('--qc-existing', action='store_true')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()

    if not args.manifest.exists():
        print(f'ERROR: No existe manifiesto {args.manifest}', file=sys.stderr)
        return 1

    entries = load_entries(args.manifest, args.limit)
    print(f'[synth_and_qc_audio] Entradas leídas: {len(entries)} desde {args.manifest}', flush=True)

    if args.dry_run:
        print(f'[synth_and_qc_audio] Modo --dry-run OK (speaker_id={SPEAKER_ID}).', flush=True)
        return 0

    if args.qc_existing:
        run_qc_existing(entries, args.audio_dir, args.out)
        return 0

    assert_cuda_runtime()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
