#!/usr/bin/env python3
"""Puntúa automáticamente las 6 muestras de audición de Voz A y Voz B con Kotoba-Whisper."""

from __future__ import annotations

import argparse
import json
import math
import struct
import sys
import wave
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.colab_synthesize import AUDITION_SEEDS, AUDITION_UTTERANCES  # noqa: E402
from scripts.tts.text_normalizer import compute_kana_cer, count_moras, to_expected_kana  # noqa: E402


def _wav_stats(wav_path: Path) -> tuple[float, float]:
    with wave.open(str(wav_path), "rb") as wf:
        nch = wf.getnchannels()
        sw = wf.getsampwidth()
        rate = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    dur_s = n / max(1, rate)
    if sw == 2 and n > 0:
        samples = struct.unpack(f"<{n * nch}h", raw)
        mean_sq = sum(s * s for s in samples) / max(1, len(samples))
        rms_db = 20.0 * math.log10(max(1e-6, math.sqrt(mean_sq) / 32768.0))
    else:
        rms_db = -30.0
    return dur_s, rms_db


def _load_audio_16k(wav_path: Path):
    import subprocess
    import numpy as np  # type: ignore[import-not-found]

    proc = subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(wav_path), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        check=True,
        capture_output=True,
    )
    return np.frombuffer(proc.stdout, dtype=np.float32)


def main() -> int:
    parser = argparse.ArgumentParser(description="Selecciona mejor seed A y B desde audición.")
    parser.add_argument("--audition-dir", type=Path, default=Path("/content/shirube-tts/audition"))
    parser.add_argument("--out-json", type=Path, default=Path("/content/shirube-tts/best_seeds.json"))
    args = parser.parse_args()

    from faster_whisper import WhisperModel  # type: ignore[import-not-found]

    model = WhisperModel("kotoba-tech/kotoba-whisper-v2.0-faster", device="cuda", compute_type="float16")
    ref_text = AUDITION_UTTERANCES[0]
    ref_kana = to_expected_kana(ref_text, lane="B_vocab_sentence")
    moras = max(1, count_moras(ref_kana))

    results: dict[str, list[dict[str, Any]]] = {"A": [], "B": []}
    best: dict[str, int] = {}

    for label in ("A", "B"):
        scored: list[tuple[float, dict[str, Any]]] = []
        for seed in AUDITION_SEEDS:
            wav = args.audition_dir / f"voice_{label}_seed_{seed}.wav"
            if not wav.is_file():
                continue
            audio_16k = _load_audio_16k(wav)
            segs, _ = model.transcribe(audio_16k, language="ja", chunk_length=15, condition_on_previous_text=False)
            hyp = "".join(s.text for s in segs).strip()
            cer = compute_kana_cer(hyp, ref_kana)
            dur_s, rms_db = _wav_stats(wav)
            sec_per_mora = dur_s / moras
            pace_penalty = abs(sec_per_mora - 0.165)
            # Penalizar extremos de volumen.
            rms_penalty = 0.0 if -28.0 <= rms_db <= -10.0 else 0.05
            score = cer * 10.0 + pace_penalty + rms_penalty
            entry = {
                "seed": seed,
                "kana_cer": round(cer, 5),
                "dur_s": round(dur_s, 3),
                "sec_per_mora": round(sec_per_mora, 4),
                "rms_db": round(rms_db, 2),
                "hyp": hyp,
                "score": round(score, 5),
            }
            scored.append((score, entry))
            results[label].append(entry)
            print(f"[score] {label} seed={seed} CER={cer:.4f} spm={sec_per_mora:.3f} rms={rms_db:.1f}dB hyp={hyp}", flush=True)
        if not scored:
            raise RuntimeError(f"No se encontraron muestras de audición para voz {label}")
        scored.sort(key=lambda x: x[0])
        best[label] = int(scored[0][1]["seed"])

    payload = {"best_seed_a": best["A"], "best_seed_b": best["B"], "ref_kana": ref_kana, "details": results}
    args.out_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[score] BEST_A={best['A']} BEST_B={best['B']} -> {args.out_json}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
