#!/usr/bin/env python3
"""
Pipeline Colab GPU para síntesis masiva de audio N5–N1 de Shirube.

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
  - Bundles .tar sin compresión (USTAR): n5.tar, n4.tar, n3.tar, n2.tar, n1.tar
    con clips individuales .m4a (AAC-LC 48 kHz mono, 48 kbps, -movflags +faststart)
  - Prosodia pyopenjtalk: colab-prosody-n5-n1.json
  - Reporte QC DSP + ASR estratificado (kotoba-whisper-v2.0): colab-audio-n5-n1-qc.json
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import math
import random
import re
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
STAGES_ORDER = ('N5', 'N4', 'N3', 'N2', 'N1')

AF_CHAIN = (
    'highpass=f=75,'
    'equalizer=f=280:t=q:w=1.2:g=1.2,'
    'equalizer=f=6800:t=q:w=1.8:g=-1.5,'
    'aresample=48000:resampler=soxr'
)


def kata_to_hira(text: str) -> str:
    out = []
    for ch in text:
        cp = ord(ch)
        if 0x30A1 <= cp <= 0x30F6:
            out.append(chr(cp - 0x60))
        else:
            out.append(ch)
    return re.sub(r'[\s。、．，,.!?！？・/「」『』()（）\-]', '', ''.join(out))


def normalize_phonetic_hira(hira: str) -> str:
    """Normaliza vocales largas (ー, えい/おう) para comparación fonética ASR."""
    # Expandir ー según la vocal de la mora previa
    e_row = set('えけげせぜてでねへべぺめれぇ')
    o_row = set('おこごそぞとどのほぼぽもよろぉ')
    a_row = set('あかさたなはまやらわぁがざだばぱ')
    i_row = set('いきしちにひみりぃぎじぢびぴ')
    u_row = set('うくすつぬふむゆるぅぐずづぶぷ')
    out: list[str] = []
    for ch in hira:
        if ch == 'ー' and out:
            prev = out[-1]
            if prev in e_row:
                out.append('え')
            elif prev in o_row:
                out.append('お')
            elif prev in a_row:
                out.append('あ')
            elif prev in i_row:
                out.append('い')
            elif prev in u_row:
                out.append('う')
            continue
        out.append(ch)
    s = ''.join(out)
    # Normalizar diptongos largos ortográficos (えい -> ええ, おう -> おお)
    res: list[str] = []
    for i, ch in enumerate(s):
        if i > 0 and ch == 'い' and s[i - 1] in e_row:
            res.append('え')
        elif i > 0 and ch == 'う' and s[i - 1] in o_row:
            res.append('お')
        else:
            res.append(ch)
    return ''.join(res)


def split_moras(kana: str) -> list[str]:
    clean = re.sub(r'[\s。、．，,.!?！？・/「」『』()（）\-]', '', kana)
    small = set('ゃゅょぁぃぅぇぉャュョァィゥェォ')
    moras: list[str] = []
    for ch in clean:
        if ch in small and moras:
            moras[-1] += ch
        else:
            moras.append(ch)
    return moras


def select_tts_text(item: dict[str, Any]) -> str:
    """Devuelve texto japonés limpio y fonéticamente unívoco para VOICEVOX."""
    tts_override = str(item.get('ttsText') or '').strip()
    if tts_override:
        return tts_override

    kind = str(item.get('kind') or '')
    raw_jp = str(item.get('jp') or '').strip()
    raw_reading = str(item.get('reading') or '').strip()

    # Para kanji aislados, usar su lectura asignada para evitar ambigüedad on/kun en OpenJTalk.
    if kind == 'kanji' and raw_reading:
        candidate = raw_reading
    else:
        candidate = raw_jp or raw_reading

    if '/' in candidate:
        candidate = candidate.split('/')[0].strip()
    candidate = re.sub(r'[（(][^）)]*[）)]', '', candidate).strip()
    candidate = re.sub(r'\s+', '', candidate)
    if not candidate:
        candidate = raw_reading.split('/')[0].strip()
    return candidate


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


def postprocess_and_encode(
    raw_bytes: bytes,
    m4a_path: Path,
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

    subprocess.run(
        [
            'ffmpeg', '-y', '-loglevel', 'error',
            '-i', str(tmp_norm),
            '-c:a', 'aac', '-b:a', '48k', '-ar', str(SAMPLE_RATE), '-ac', '1',
            '-movflags', '+faststart',
            str(m4a_path),
        ],
        check=True,
    )

    # Medir DSP real del .m4a decodificado (AAC puede variar pico +-0.15 dB)
    dec_proc = subprocess.run(
        [
            'ffmpeg', '-loglevel', 'error',
            '-i', str(m4a_path),
            '-f', 's16le', '-acodec', 'pcm_s16le', '-ar', str(SAMPLE_RATE), '-ac', '1',
            'pipe:1',
        ],
        check=True,
        capture_output=True,
    )
    m4a_samples = np.frombuffer(dec_proc.stdout, dtype=np.int16).astype(np.float32) / 32768.0
    m4a_dsp = measure_pcm_dsp(m4a_samples, SAMPLE_RATE)

    for p in (tmp_in, tmp_flt, tmp_norm):
        p.unlink(missing_ok=True)

    m4a_bytes = m4a_path.read_bytes()
    return {
        'wavDsp': wav_dsp,
        'm4aDsp': m4a_dsp,
        'm4aBytes': len(m4a_bytes),
        'm4aSha256': hashlib.sha256(m4a_bytes).hexdigest(),
    }


def extract_prosody(pyopenjtalk: Any, tts_text: str, reading: str) -> dict[str, Any] | None:
    try:
        labels = pyopenjtalk.extract_fullcontext(tts_text)
        moras = split_moras(kata_to_hira(reading or tts_text))
        if not moras:
            return None
        kernel = 0
        devoiced: list[int] = []
        mora_idx = 0
        for lb in labels:
            if '/A:' in lb and '-sil+' not in lb and '-pau+' not in lb:
                m_a = re.search(r'/A:(-?\d+)\+(\d+)\+(\d+)', lb)
                if m_a and kernel == 0:
                    pos_acc = int(m_a.group(2))
                    if pos_acc > 0:
                        kernel = pos_acc
                if any(ph in lb for ph in ('-I+', '-U+')):
                    devoiced.append(mora_idx)
                mora_idx += 1
        return {
            'moras': moras,
            'accentKernel': min(kernel, len(moras)),
            'devoicedIndices': [d for d in devoiced if d < len(moras)],
            'source': 'pyopenjtalk',
        }
    except Exception:
        return None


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


def _decode_m4a_dsp(m4a_path: Path) -> dict[str, Any]:
    import numpy as np  # type: ignore

    dec_proc = subprocess.run(
        [
            'ffmpeg', '-loglevel', 'error',
            '-i', str(m4a_path),
            '-f', 's16le', '-acodec', 'pcm_s16le', '-ar', str(SAMPLE_RATE), '-ac', '1',
            'pipe:1',
        ],
        check=True,
        capture_output=True,
    )
    m4a_samples = np.frombuffer(dec_proc.stdout, dtype=np.int16).astype(np.float32) / 32768.0
    return measure_pcm_dsp(m4a_samples, SAMPLE_RATE)


def measure_m4a_file(m4a_path: Path) -> dict[str, Any]:
    m4a_dsp = _decode_m4a_dsp(m4a_path)
    for attempt in range(6):
        if m4a_dsp['peakDbfs'] <= DSP_PEAK_LIMIT_DBFS and not m4a_dsp['clipping']:
            break
        # Atenuar con margen creciente para que el overshoot AAC-LC quede <= -2.8 dBFS sin clipping
        delta_db = -3.6 - m4a_dsp['peakDbfs'] - (0.8 * attempt)
        tmp_fixed = m4a_path.with_suffix('.tmp.m4a')
        subprocess.run(
            [
                'ffmpeg', '-y', '-loglevel', 'error',
                '-i', str(m4a_path),
                '-af', f'volume={delta_db:.2f}dB',
                '-c:a', 'aac', '-b:a', '48k', '-ar', str(SAMPLE_RATE), '-ac', '1',
                '-movflags', '+faststart',
                str(tmp_fixed),
            ],
            check=True,
        )
        tmp_fixed.replace(m4a_path)
        m4a_dsp = _decode_m4a_dsp(m4a_path)

    m4a_bytes = m4a_path.read_bytes()
    return {
        'wavDsp': m4a_dsp,
        'm4aDsp': m4a_dsp,
        'm4aBytes': len(m4a_bytes),
        'm4aSha256': hashlib.sha256(m4a_bytes).hexdigest(),
    }


def run_batch(
    items: list[dict[str, Any]],
    vv_root: Path,
    out_dir: Path,
    asr_per_stage: int,
    workers: int,
    seed: int,
    repack_qc_only: bool = False,
) -> None:
    import pyopenjtalk  # type: ignore
    import torch  # type: ignore
    from transformers import pipeline  # type: ignore

    if not torch.cuda.is_available():
        raise RuntimeError('CUDA no está disponible en este runtime de Colab.')

    synth = None
    if not repack_qc_only:
        from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile  # type: ignore

        ort_path, dict_path, vvm_path = find_vv_paths(vv_root)
        print(f'[synth] VOICEVOX ORT={ort_path} DICT={dict_path} VVM={vvm_path}', flush=True)

        ort = Onnxruntime.load_once(filename=str(ort_path))
        ojt = OpenJtalk(str(dict_path))
        synth = Synthesizer(ort, ojt, acceleration_mode='AUTO')
        print(f'[synth] is_gpu_mode={synth.is_gpu_mode}', flush=True)
        with VoiceModelFile.open(str(vvm_path)) as model:
            synth.load_voice_model(model)

    out_dir.mkdir(parents=True, exist_ok=True)
    m4a_dir = out_dir / 'm4a'
    bundle_dir = out_dir / 'bundles'
    m4a_dir.mkdir(parents=True, exist_ok=True)
    bundle_dir.mkdir(parents=True, exist_ok=True)

    total = len(items)
    t0 = time.time()
    prosody_entries: dict[str, Any] = {}
    clip_records: dict[str, dict[str, Any]] = {}
    m4a_by_stage: dict[str, list[Path]] = {s: [] for s in STAGES_ORDER}

    with tempfile.TemporaryDirectory(prefix='shirube_vv_n5n1_') as tmp:
        tmp_dir = Path(tmp)
        futures: list[tuple[dict[str, Any], str, Path, Any]] = []
        resumed = 0

        with ThreadPoolExecutor(max_workers=workers) as pool:
            for idx, item in enumerate(items, start=1):
                asset_id = str(item.get('assetId') or item['id'])
                stage = str(item['stage'])
                tts_text = select_tts_text(item)
                reading = str(item.get('reading') or tts_text).strip()

                prosody = extract_prosody(pyopenjtalk, tts_text, reading)
                if prosody is not None:
                    prosody_entries[asset_id] = prosody

                m4a_path = m4a_dir / f'{asset_id}.m4a'
                m4a_by_stage.setdefault(stage, []).append(m4a_path)

                if m4a_path.exists() and m4a_path.stat().st_size > 512:
                    resumed += 1
                    fut = pool.submit(measure_m4a_file, m4a_path)
                else:
                    aq = build_audio_query(synth, asset_id, tts_text, POST_PHONEME_LEN)
                    raw_bytes = synth.synthesis(aq, SPEAKER_ID)
                    fut = pool.submit(postprocess_and_encode, raw_bytes, m4a_path, tmp_dir, f'c{idx}')
                futures.append((item, tts_text, m4a_path, fut))

                if idx % 200 == 0 or idx == total:
                    elapsed = round(time.time() - t0, 1)
                    print(f'[synth] Procesados {idx}/{total} (reused={resumed}, {elapsed}s)...', flush=True)

            print('[synth] Esperando finalización de DSP + AAC...', flush=True)
            for idx, (item, tts_text, m4a_path, fut) in enumerate(futures, start=1):
                asset_id = str(item.get('assetId') or item['id'])
                res = fut.result()
                clip_records[asset_id] = {
                    'id': item['id'],
                    'assetId': asset_id,
                    'stage': item['stage'],
                    'kind': item.get('kind'),
                    'ttsText': tts_text,
                    'reading': item.get('reading'),
                    'm4aPath': str(m4a_path),
                    **res,
                }
                if idx % 500 == 0 or idx == total:
                    print(f'[dsp] Verificados {idx}/{total}...', flush=True)

    # Empaquetar 5 bundles .tar sin compresión (formato USTAR para tar-bundle-loader.ts)
    bundle_stats: dict[str, Any] = {}
    total_m4a_bytes = 0
    total_tar_bytes = 0
    for stage in STAGES_ORDER:
        files = sorted(m4a_by_stage.get(stage, []), key=lambda p: p.name)
        tar_name = f'{stage.lower()}.tar'
        tar_path = bundle_dir / tar_name
        with tarfile.open(tar_path, 'w', format=tarfile.USTAR_FORMAT) as tar:
            for f in files:
                tar.add(f, arcname=f.name)
        tar_size = tar_path.stat().st_size
        stage_m4a_size = sum(f.stat().st_size for f in files)
        total_m4a_bytes += stage_m4a_size
        total_tar_bytes += tar_size
        bundle_stats[stage] = {
            'file': tar_name,
            'count': len(files),
            'm4aBytes': stage_m4a_size,
            'tarBytes': tar_size,
            'sha256': hashlib.sha256(tar_path.read_bytes()).hexdigest(),
        }
        print(f'[bundle] {tar_name}: {len(files)} clips, {tar_size / (1024 * 1024):.2f} MiB', flush=True)

    # QC DSP global sobre todos los clips
    dsp_failures: list[dict[str, Any]] = []
    max_wav_peak = -120.0
    max_m4a_peak = -120.0
    clipping_count = 0
    for asset_id, rec in clip_records.items():
        w_peak = rec['wavDsp']['peakDbfs']
        m_peak = rec['m4aDsp']['peakDbfs']
        max_wav_peak = max(max_wav_peak, w_peak)
        max_m4a_peak = max(max_m4a_peak, m_peak)
        if rec['wavDsp']['clipping'] or rec['m4aDsp']['clipping']:
            clipping_count += 1
        if m_peak > DSP_PEAK_LIMIT_DBFS or rec['m4aDsp']['clipping'] or rec['wavDsp']['clipping']:
            dsp_failures.append({
                'id': asset_id,
                'stage': rec['stage'],
                'wavPeakDbfs': w_peak,
                'm4aPeakDbfs': m_peak,
                'clipping': rec['m4aDsp']['clipping'] or rec['wavDsp']['clipping'],
            })

    # Muestra estratificada para QC ASR con kotoba-whisper-v2.0
    rng = random.Random(seed)
    asr_sample: list[dict[str, Any]] = []
    for stage in STAGES_ORDER:
        pool_stage = [
            rec for rec in clip_records.values()
            if rec['stage'] == stage and rec['m4aDsp']['durationMs'] >= 650.0
        ]
        if len(pool_stage) < asr_per_stage:
            pool_stage = [rec for rec in clip_records.values() if rec['stage'] == stage]
        chosen = rng.sample(pool_stage, min(asr_per_stage, len(pool_stage)))
        asr_sample.extend(chosen)

    print(f'[asr] Cargando kotoba-tech/kotoba-whisper-v2.0 para {len(asr_sample)} muestras...', flush=True)
    asr = pipeline(
        'automatic-speech-recognition',
        model='kotoba-tech/kotoba-whisper-v2.0',
        device='cuda:0',
        torch_dtype=torch.float16,
    )

    asr_results: list[dict[str, Any]] = []
    for idx, rec in enumerate(asr_sample, start=1):
        res = asr(rec['m4aPath'], generate_kwargs={'language': 'ja', 'task': 'transcribe'})
        asr_text = str(res.get('text', '')).strip()
        if asr_text:
            try:
                asr_kana = pyopenjtalk.g2p(asr_text, kana=True)
            except Exception:
                asr_kana = asr_text
        else:
            asr_kana = ''
        asr_hira = kata_to_hira(asr_kana)
        expected_hira = kata_to_hira(str(rec.get('reading') or rec['ttsText']))
        asr_norm = normalize_phonetic_hira(asr_hira)
        expected_norm = normalize_phonetic_hira(expected_hira)
        matched = (
            (bool(rec['ttsText']) and rec['ttsText'] in asr_text)
            or (bool(expected_norm) and (expected_norm in asr_norm or asr_norm == expected_norm))
        )
        asr_results.append({
            'id': rec['assetId'],
            'stage': rec['stage'],
            'kind': rec['kind'],
            'ttsText': rec['ttsText'],
            'durationMs': rec['m4aDsp']['durationMs'],
            'asrExpectedHira': expected_hira,
            'asrHeardText': asr_text,
            'asrHeardHira': asr_hira,
            'asrMatch': matched,
        })
        if idx % 25 == 0 or idx == len(asr_sample):
            print(f'[asr] Evaluados {idx}/{len(asr_sample)}...', flush=True)

    asr_ok = sum(1 for r in asr_results if r['asrMatch'])
    asr_by_stage = {
        s: {
            'checked': sum(1 for r in asr_results if r['stage'] == s),
            'matched': sum(1 for r in asr_results if r['stage'] == s and r['asrMatch']),
        }
        for s in STAGES_ORDER
    }

    prosody_doc = {
        'schema': 'shirube.prosody-index.v1',
        'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'entriesCount': len(prosody_entries),
        'entries': prosody_entries,
    }
    (out_dir / 'colab-prosody-n5-n1.json').write_text(
        json.dumps(prosody_doc, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )

    qc_report = {
        'schema': 'shirube.colab-audio-n5-n1-qc.v1',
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
            'codec': 'aac-lc 48kHz mono 48kbps -movflags +faststart',
            'targetPeakDbfs': -3.0,
        },
        'summary': {
            'totalItems': total,
            'synthesizedCount': len(clip_records),
            'prosodyEntriesCount': len(prosody_entries),
            'elapsedSeconds': round(time.time() - t0, 1),
            'totalM4aBytes': total_m4a_bytes,
            'totalTarBytes': total_tar_bytes,
        },
        'bundles': bundle_stats,
        'dspQc': {
            'checkedCount': len(clip_records),
            'peakLimitDbfs': DSP_PEAK_LIMIT_DBFS,
            'maxWavPeakDbfs': max_wav_peak,
            'maxM4aPeakDbfs': max_m4a_peak,
            'clippingCount': clipping_count,
            'failuresCount': len(dsp_failures),
            'failures': dsp_failures[:50],
        },
        'asrQc': {
            'model': 'kotoba-tech/kotoba-whisper-v2.0',
            'sampleCount': len(asr_results),
            'matchedCount': asr_ok,
            'matchRate': round(asr_ok / max(1, len(asr_results)), 4),
            'byStage': asr_by_stage,
            'mismatches': [r for r in asr_results if not r['asrMatch']],
        },
        'clipsMeta': {
            aid: {
                'stage': rec['stage'],
                'durationMs': rec['m4aDsp']['durationMs'],
                'sha256': rec['m4aSha256'],
                'm4aBytes': rec['m4aBytes'],
                'peakDbfs': rec['m4aDsp']['peakDbfs'],
            }
            for aid, rec in clip_records.items()
        },
    }
    (out_dir / 'colab-audio-n5-n1-qc.json').write_text(
        json.dumps(qc_report, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(
        f'[done] {len(clip_records)} clips | DSP failures={len(dsp_failures)} | '
        f'clipping={clipping_count} | ASR={asr_ok}/{len(asr_results)}',
        flush=True,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description='Síntesis Colab N5–N1 VOICEVOX + bundles .tar + QC.')
    parser.add_argument('--input', type=Path, default=Path('/content/missing-audio-n5-n1.json'))
    parser.add_argument('--vv-root', type=Path, default=Path('/content/vv'))
    parser.add_argument('--out', type=Path, default=Path('/content/out_n5_n1'))
    parser.add_argument('--asr-per-stage', type=int, default=25)
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--seed', type=int, default=20261127)
    parser.add_argument('--limit', type=int, default=None)
    parser.add_argument('--repack-qc-only', action='store_true')
    args = parser.parse_args()

    if not args.input.exists():
        print(f'ERROR: No existe {args.input}', file=sys.stderr)
        return 1

    items = json.loads(args.input.read_text(encoding='utf-8'))
    if args.limit:
        items = items[: args.limit]

    print(f'[init] Cargados {len(items)} ítems desde {args.input}', flush=True)
    run_batch(items, args.vv_root, args.out, args.asr_per_stage, args.workers, args.seed, args.repack_qc_only)
    sys.stdout.flush()
    sys.stderr.flush()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
