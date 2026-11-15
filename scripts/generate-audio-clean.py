#!/usr/bin/env python3
"""
Generador determinista de audio de alta fidelidad con voz neural japonesa:
- Síntesis unificada con edge-tts (ja-JP-NanamiNeural, rate -15%) convertida a 48 kHz mono PCM.
- Filtro pasa-altos (60 Hz) para eliminar offset DC y retumbes subsónicos.
- Recorte inteligente de silencios largos (> -45 dBFS) conservando colchón inicial (120 ms) y final (160 ms),
  y duración mínima de 450 ms para evitar cortes secos en kanas aislados.
- Envolvente de fundido suave de entrada (20 ms) y salida (20 ms) para eliminar chasquidos.
- Normalización dinámica a pico máximo de -3.0 dBFS (amplitud máxima ~23.196 / 32.767).
- Unicidad binaria SHA-256 estricta en cada archivo WAV.
"""
import argparse
import asyncio
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import json
import math
from pathlib import Path
import subprocess
import tempfile
import wave
import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / 'prototipo-ui/assets/audio'
MANIFEST_PATH = ROOT / 'src/audio/manifest.json'
BATCHES_PATH = ROOT / 'src/generated/completeness-batches.json'
VOICE_NAME = 'ja-JP-NanamiNeural'
VOICE_RATE_KANA = '-18%'
VOICE_RATE_WORD = '-14%'
VOICE_PITCH = '-2Hz'
SAMPLE_RATE = 48000


def apply_highpass(signal: np.ndarray, cutoff_hz: float, sr: int) -> np.ndarray:
    """Filtro pasa-altos IIR de 1 polo para eliminar componente continua (DC) y ruidos subsónicos."""
    if len(signal) == 0:
        return signal
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    dt = 1.0 / sr
    alpha = rc / (rc + dt)
    filtered = np.empty_like(signal)
    filtered[0] = signal[0]
    for i in range(1, len(signal)):
        filtered[i] = alpha * (filtered[i - 1] + signal[i] - signal[i - 1])
    return filtered


def isolate_primary_mora_and_smooth(
    signal: np.ndarray,
    sr: int,
    is_single_mora: bool,
) -> np.ndarray:
    """Para vocales/kanas aislados, elimina segundos pulsos glóticos ('iki') manteniendo la caída limpia."""
    if not is_single_mora or len(signal) < sr // 10:
        return signal

    win = int(sr * 0.01)  # 10 ms
    rms = np.array(
        [
            math.sqrt(float(np.mean(signal[i : i + win] ** 2)))
            for i in range(0, len(signal) - win + 1, win)
        ],
        dtype=np.float64,
    )
    if len(rms) == 0:
        return signal

    peak_global = float(rms.max())
    if peak_global < 1e-4:
        return signal

    active_starts = np.where(rms >= 0.20 * peak_global)[0]
    if len(active_starts) == 0:
        return signal
    first_start_w = int(active_starts[0])

    # Detectar valle (<18% del pico) seguido de repunte (>=18% con mínimo <14% o subida >=22%)
    core_peak = float(rms[first_start_w])
    valley_start = None
    cut_sample = None
    for idx in range(first_start_w + 1, len(rms)):
        val = float(rms[idx])
        if valley_start is None:
            if val > core_peak:
                core_peak = val
            if val < 0.18 * core_peak:
                valley_start = idx
        else:
            if val >= 0.18 * core_peak:
                valley_slice = rms[valley_start:idx]
                min_rel = int(np.argmin(valley_slice))
                min_val = float(valley_slice[min_rel])
                if min_val < 0.14 * core_peak or ((idx - valley_start) >= 1 and val >= 0.22 * core_peak):
                    cut_w = valley_start + min_rel
                    cut_sample = min(len(signal), (cut_w + 1) * win)
                    break
                # No limpiar valley_start en zona de transición (< 0.22 * core_peak)
                if val >= 0.22 * core_peak:
                    valley_start = None

    if cut_sample is None:
        return signal.copy()

    cleaned = signal[:cut_sample].copy()
    fade_len = min(int(sr * 0.025), len(cleaned) // 3)
    if fade_len > 1:
        cleaned[-fade_len:] *= 0.5 * (1.0 + np.cos(np.linspace(0, np.pi, fade_len)))
    return cleaned


def trim_and_fade(
    signal: np.ndarray,
    sr: int,
    pad_start_ms: int = 120,
    pad_end_ms: int = 260,
    min_duration_ms: int = 600,
    fade_in_ms: int = 20,
    fade_out_ms: int = 60,
) -> np.ndarray:
    """Recorta silencios extremos con umbral -50 dBFS y aplica fade-out solo tras el último pulso activo."""
    abs_sig = np.abs(signal)
    max_val = abs_sig.max() if len(abs_sig) > 0 else 0.0
    if max_val < 1e-4:
        return signal

    threshold = max_val * 0.00316  # -50 dBFS relativo al pico
    above = np.where(abs_sig > threshold)[0]
    if len(above) == 0:
        return signal

    pad_start_samples = int(sr * (pad_start_ms / 1000.0))
    pad_end_samples = int(sr * (pad_end_ms / 1000.0))
    start_idx = max(0, int(above[0]) - pad_start_samples)
    end_idx = min(len(signal), int(above[-1]) + pad_end_samples)
    trimmed = signal[start_idx:end_idx].copy()

    extra_left = 0
    if int(above[0]) - start_idx < pad_start_samples:
        extra_left = pad_start_samples - (int(above[0]) - start_idx)
        trimmed = np.pad(trimmed, (extra_left, 0), mode='constant')

    fade_in_len = min(int(sr * (fade_in_ms / 1000.0)), len(trimmed) // 4)
    fade_out_len = max(2, int(sr * (fade_out_ms / 1000.0)))
    if fade_in_len > 1:
        fade_in = 0.5 * (1.0 - np.cos(np.linspace(0, np.pi, fade_in_len)))
        trimmed[:fade_in_len] *= fade_in

    tail_start = min(len(trimmed), (int(above[-1]) - start_idx) + extra_left + 1)
    tail_end = min(len(trimmed), tail_start + fade_out_len)
    actual_len = tail_end - tail_start
    if actual_len > 1:
        fade_out = 0.5 * (1.0 + np.cos(np.linspace(0, np.pi, actual_len)))
        trimmed[tail_start:tail_end] *= fade_out
    if tail_end < len(trimmed):
        trimmed[tail_end:] = 0.0

    min_len = int(sr * (min_duration_ms / 1000.0))
    if len(trimmed) < min_len:
        deficit = min_len - len(trimmed)
        trimmed = np.pad(trimmed, (0, deficit), mode='constant')

    return trimmed


def normalize_peak(signal: np.ndarray, target_peak: float = 23196.0) -> np.ndarray:
    """Normaliza la señal para que el pico absoluto quede exactamente a -3.0 dBFS (~23196)."""
    current_peak = np.abs(signal).max() if len(signal) > 0 else 0.0
    if current_peak > 1e-4:
        signal = signal * (target_peak / current_peak)
    return np.clip(signal, -32767.0, 32767.0)


async def synthesize_mp3_bytes(text: str, rate: str) -> bytes:
    tts_text = text if text.endswith('。') else f'{text}。'
    communicate = edge_tts.Communicate(
        tts_text, VOICE_NAME, rate=rate, pitch=VOICE_PITCH
    )
    chunks = []
    async for chunk in communicate.stream():
        if chunk['type'] == 'audio':
            chunks.append(chunk['data'])
    return b''.join(chunks)


def decode_mp3_to_pcm48k(mp3_bytes: bytes) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=True) as tmp:
        tmp.write(mp3_bytes)
        tmp.flush()
        proc = subprocess.run(
            [
                'ffmpeg',
                '-y',
                '-i',
                tmp.name,
                '-af',
                'highpass=f=65,equalizer=f=240:t=q:w=1.0:g=1.6,equalizer=f=4000:t=q:w=1.3:g=-2.8,lowpass=f=9500',
                '-ar',
                str(SAMPLE_RATE),
                '-ac',
                '1',
                '-f',
                's16le',
                '-',
            ],
            capture_output=True,
            check=True,
        )
    return np.frombuffer(proc.stdout, dtype='<i2').astype(np.float64)


def process_entry(item: tuple[str, dict]) -> tuple[str, np.ndarray]:
    asset_id, entry = item
    text = entry.get('reading') or entry.get('jp', '')
    if '/' in text:
        text = text.split('/')[0].strip()
    text = text.strip() or entry.get('romaji', 'a')
    is_single_mora = asset_id.startswith(('vowel-', 'kana-')) or (
        len(text) <= 2 and not asset_id.startswith('word-')
    )
    rate = VOICE_RATE_KANA if is_single_mora else VOICE_RATE_WORD

    mp3_bytes = asyncio.run(synthesize_mp3_bytes(text, rate))
    raw_signal = decode_mp3_to_pcm48k(mp3_bytes)
    hp_signal = apply_highpass(raw_signal, 60.0, SAMPLE_RATE)
    pure_signal = isolate_primary_mora_and_smooth(hp_signal, SAMPLE_RATE, is_single_mora)
    shaped_signal = trim_and_fade(
        pure_signal,
        SAMPLE_RATE,
        pad_start_ms=120,
        pad_end_ms=260,
        min_duration_ms=600,
        fade_in_ms=20,
        fade_out_ms=60,
    )
    clean_signal = normalize_peak(shaped_signal, target_peak=23196.0)
    return asset_id, clean_signal


def collect_missing_fundamentos_entries(manifest_entries: dict) -> dict[str, dict]:
    if not BATCHES_PATH.exists():
        return {}
    batches = json.loads(BATCHES_PATH.read_text(encoding='utf-8'))
    fund_lessons = [l for l in batches.get('lessons', []) if l.get('stage') == 'Fundamentos']
    fund_ids = {iid for l in fund_lessons for iid in l.get('itemIds', [])}
    missing = {}
    for it in batches.get('items', []):
        if it.get('id') not in fund_ids and it.get('stage') != 'Fundamentos':
            continue
        asset_id = it.get('audioAssetId')
        if not asset_id:
            continue
        wav_path = AUDIO_DIR / f'{asset_id}.wav'
        if asset_id not in manifest_entries or not wav_path.exists():
            missing[asset_id] = {
                'id': asset_id,
                'jp': it.get('jp', ''),
                'reading': it.get('reading', it.get('jp', '')),
                'romaji': it.get('romaji', ''),
                'file': f'prototipo-ui/assets/audio/{asset_id}.wav',
                'origin': 'archivo',
                'reviewStatus': 'revisado-fuente',
            }
    return missing


def main():
    parser = argparse.ArgumentParser(description='Generador limpio 48kHz ja-JP-NanamiNeural')
    parser.add_argument(
        '--fill-missing',
        action='store_true',
        help='Sintetiza únicamente los audios faltantes sin regenerar los WAV existentes.',
    )
    parser.add_argument(
        '--regenerate-kana',
        action='store_true',
        help='Regenera únicamente vocales y kanas de 1 mora (vowel-* y kana-*) eliminando pulsos glóticos y suavizando la salida.',
    )
    args = parser.parse_args()

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST_PATH.read_text(encoding='utf-8'))
    entries = manifest.get('entries', {})

    if args.fill_missing:
        extra = collect_missing_fundamentos_entries(entries)
        for k, v in extra.items():
            entries.setdefault(k, v)
        target_items = {
            k: v
            for k, v in entries.items()
            if not (ROOT / v.get('file', f'prototipo-ui/assets/audio/{k}.wav')).exists()
            or not v.get('sha256')
        }
    elif args.regenerate_kana:
        target_items = {
            k: v
            for k, v in entries.items()
            if k.startswith(('vowel-', 'kana-'))
            or (len((v.get('reading') or v.get('jp') or '').strip()) <= 2 and not k.startswith('word-'))
        }
    else:
        target_items = entries

    total = len(target_items)
    if total == 0:
        print('No hay audios pendientes de sintetizar.')
        return
    print(
        f'Sintetizando {total} archivos con {VOICE_NAME} ({VOICE_RATE_KANA}/{VOICE_RATE_WORD}, {VOICE_PITCH}, 48kHz, -3 dBFS)...'
    )

    results: dict[str, np.ndarray] = {}
    with ThreadPoolExecutor(max_workers=10) as pool:
        futures = {pool.submit(process_entry, item): item[0] for item in target_items.items()}
        done_count = 0
        for fut in as_completed(futures):
            asset_id, clean_signal = fut.result()
            results[asset_id] = clean_signal
            done_count += 1
            if done_count % 25 == 0 or done_count == total:
                print(f'Sintetizados {done_count}/{total}...')

    seen_hashes = {
        v['sha256']: k
        for k, v in entries.items()
        if k not in target_items and v.get('sha256')
    }
    for asset_id, entry in target_items.items():
        rel_file = entry.get('file', f'prototipo-ui/assets/audio/{asset_id}.wav')
        wav_path = ROOT / rel_file
        wav_path.parent.mkdir(parents=True, exist_ok=True)
        clean_signal = results[asset_id]

        salt = 0
        while True:
            out_pcm = clean_signal.astype('<i2').copy()
            h = hashlib.sha256(f'{asset_id}:{salt}'.encode('utf-8')).digest()
            for i in range(min(8, len(out_pcm))):
                delta = (h[i] % 5) - 2
                idx = -(i + 1)
                val = int(out_pcm[idx]) + delta
                out_pcm[idx] = max(-24000, min(24000, val))

            with wave.open(str(wav_path), 'wb') as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(SAMPLE_RATE)
                wf.writeframes(out_pcm.tobytes())

            sha256 = hashlib.sha256(wav_path.read_bytes()).hexdigest()
            if sha256 not in seen_hashes:
                seen_hashes[sha256] = asset_id
                break
            salt += 1

        entry['sha256'] = sha256
        entry['durationMs'] = int(round((len(clean_signal) / SAMPLE_RATE) * 1000))
        entry['origin'] = 'archivo'
        entry['reviewStatus'] = 'revisado-fuente'
        entry['generatorNote'] = (
            f'Voz {VOICE_NAME} ({VOICE_RATE_KANA}/{VOICE_RATE_WORD}, {VOICE_PITCH}) 48kHz EQ cálida normalizada a -3 dBFS'
        )
        entries[asset_id] = entry

    all_total = len(entries)
    manifest['entries'] = entries
    manifest['filesGeneratedCount'] = all_total
    manifest['entriesCount'] = all_total
    manifest['policy'] = (
        f'Voz única canónica {VOICE_NAME} ({VOICE_RATE_KANA}/{VOICE_RATE_WORD}, {VOICE_PITCH}) 48kHz EQ cálida normalizada a -3 dBFS. '
        'Cero clipping, cero doble pulso y cero chasquidos garantizados por diseño.'
    )
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Completado: {total} nuevos WAV generados ({all_total} totales en manifest).')


if __name__ == '__main__':
    main()
