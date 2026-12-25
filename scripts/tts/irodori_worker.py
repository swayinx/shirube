#!/usr/bin/env python3
"""Worker persistente en GPU para Aratako/Irodori-TTS-v5-Small (carga el modelo 1 sola vez).

Se ejecuta con el Python del entorno ``/content/Irodori-TTS/.venv``:
  - ``audition``: 6 seeds Pure Voice Design para Voz A y Voz B.
  - ``build-refs``: 14 enunciados por voz concatenados con 150 ms de silencio natural.
  - ``batch``: Carril B y Carril C reanudables vía ``progress.jsonl`` + checkpoints cada 200 clips.
  - ``resynth``: re-síntesis dirigida (escalera de reintentos QA) para clips/turnos específicos.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import time
import wave
from pathlib import Path
from typing import Any

# Asegurar que /content/shirube y /content/Irodori-TTS estén en sys.path.
SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
for p in (str(REPO_ROOT), "/content/Irodori-TTS"):
    if p not in sys.path:
        sys.path.insert(0, p)

from scripts.tts.colab_synthesize import (  # noqa: E402
    AUDITION_SEEDS,
    AUDITION_UTTERANCES,
    DIALOGUE_STYLE_CAPTION,
    MODEL_BASE,
    VOICE_A_CAPTION,
    VOICE_B_CAPTION,
    choose_turn_pause_ms,
    concatenate_wavs_with_silence,
    read_wav_duration_ms,
    split_long_monologue,
)


def _load_jsonl(path: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def _load_completed(progress_path: Path) -> dict[str, dict[str, Any]]:
    done: dict[str, dict[str, Any]] = {}
    if not progress_path.is_file():
        return done
    with progress_path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
                if rec.get("id") and rec.get("status") == "ok":
                    done[rec["id"]] = rec
            except json.JSONDecodeError:
                continue
    return done


def _append_progress(progress_path: Path, entry: dict[str, Any]) -> None:
    progress_path.parent.mkdir(parents=True, exist_ok=True)
    with progress_path.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
        fh.flush()


def _save_checkpoint(drive_dir: Path, count: int) -> None:
    ckpt_dir = drive_dir / "checkpoints" / f"batch_{count:05d}"
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    progress_src = drive_dir / "progress.jsonl"
    if progress_src.is_file():
        shutil.copy2(progress_src, ckpt_dir / "progress.jsonl")
    (ckpt_dir / "checkpoint.json").write_text(
        json.dumps(
            {
                "count": count,
                "saved_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


def _create_runtime(checkpoint: str, model_precision: str, codec_precision: str, num_steps: int | None):
    from irodori_tts.audio_io import save_wav  # type: ignore[import-not-found]
    from irodori_tts.checkpoint import download_hf_checkpoint  # type: ignore[import-not-found]
    from irodori_tts.inference_runtime import (  # type: ignore[import-not-found]
        InferenceRuntime,
        RuntimeKey,
    )
    from irodori_tts.request import SamplingRequest  # type: ignore[import-not-found]

    print(f"[irodori_worker] Descargando/cargando {checkpoint} (precision={model_precision})...", flush=True)
    local_ckpt = download_hf_checkpoint(checkpoint)
    key = RuntimeKey(
        checkpoint=local_ckpt,
        model_device="cuda",
        model_precision=model_precision,
        codec_device="cuda",
        codec_precision=codec_precision,
        low_vram=False,
    )
    runtime = InferenceRuntime.from_key(key)
    print(f"[irodori_worker] Modelo listo en GPU.", flush=True)
    return runtime, SamplingRequest, save_wav, num_steps


def _synth_one(
    runtime: Any,
    SamplingRequest: Any,
    save_wav: Any,
    *,
    text: str,
    out_wav: Path,
    seed: int,
    num_steps: int | None = None,
    ref_wav: Path | None = None,
    voice_caption: str | None = None,
    style_caption: str | None = None,
    continuation_wav: Path | None = None,
    original_text: str | None = None,
    max_ref_seconds: float | None = 60.0,
) -> float:
    kwargs: dict[str, Any] = {
        "text": text,
        "seed": seed,
        "num_candidates": 1,
    }
    if num_steps is not None:
        kwargs["num_steps"] = num_steps
    if ref_wav is not None:
        kwargs["ref_wav"] = str(ref_wav)
        kwargs["max_ref_seconds"] = max_ref_seconds
    if voice_caption:
        kwargs["voice_caption"] = voice_caption
    if style_caption:
        kwargs["style_caption"] = style_caption
    if continuation_wav is not None:
        kwargs["continuation_wav"] = str(continuation_wav)
    if original_text:
        kwargs["original_text"] = original_text

    req = SamplingRequest(**kwargs)
    res = runtime.synthesize(req)
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    save_wav(out_wav, res.audio, res.sample_rate)
    return float(res.total_to_decode)


def _synth_batch(
    runtime: Any,
    SamplingRequest: Any,
    save_wav: Any,
    reqs: list[tuple[dict[str, Any], Path]],
    *,
    ref_wav: Path,
    num_steps: int | None,
    base_seed: int,
    max_ref_seconds: float = 60.0,
) -> list[int]:
    sr_list = []
    for row, _out in reqs:
        kwargs: dict[str, Any] = {
            "text": row["tts_input"],
            "seed": base_seed,
            "num_candidates": 1,
            "ref_wav": str(ref_wav),
            "max_ref_seconds": max_ref_seconds,
        }
        if num_steps is not None:
            kwargs["num_steps"] = num_steps
        sr_list.append(SamplingRequest(**kwargs))

    results = runtime.synthesize_batch(sr_list)
    durations: list[int] = []
    for (_row, out_wav), res in zip(reqs, results):
        out_wav.parent.mkdir(parents=True, exist_ok=True)
        save_wav(out_wav, res.audio, res.sample_rate)
        durations.append(read_wav_duration_ms(out_wav))
    return durations


def cmd_audition(args: argparse.Namespace) -> int:
    runtime, SamplingRequest, save_wav, num_steps = _create_runtime(
        args.checkpoint, args.model_precision, args.codec_precision, args.num_steps
    )
    audition_dir = args.drive_dir / "audition"
    audition_dir.mkdir(parents=True, exist_ok=True)
    sample_text = AUDITION_UTTERANCES[0]

    for label, caption in (("A", VOICE_A_CAPTION), ("B", VOICE_B_CAPTION)):
        for seed in AUDITION_SEEDS:
            out_wav = audition_dir / f"voice_{label}_seed_{seed}.wav"
            dt = _synth_one(
                runtime,
                SamplingRequest,
                save_wav,
                text=sample_text,
                out_wav=out_wav,
                seed=seed,
                num_steps=num_steps,
                voice_caption=caption,
            )
            print(f"[audition] {label} seed={seed} -> {out_wav.name} ({dt:.2f}s)", flush=True)
    return 0


def cmd_build_refs(args: argparse.Namespace) -> int:
    runtime, SamplingRequest, save_wav, num_steps = _create_runtime(
        args.checkpoint, args.model_precision, args.codec_precision, args.num_steps
    )
    audition_dir = args.drive_dir / "audition"
    for label, seed, caption in (
        ("A", args.seed_a, VOICE_A_CAPTION),
        ("B", args.seed_b, VOICE_B_CAPTION),
    ):
        seg_dir = audition_dir / f"ref_{label}_segments"
        seg_paths: list[Path] = []
        for idx, utt in enumerate(AUDITION_UTTERANCES):
            seg_path = seg_dir / f"utt_{idx:02d}.wav"
            dt = _synth_one(
                runtime,
                SamplingRequest,
                save_wav,
                text=utt,
                out_wav=seg_path,
                seed=seed,
                num_steps=num_steps,
                voice_caption=caption,
            )
            seg_paths.append(seg_path)
            print(f"[build-refs] {label} utt_{idx:02d} ({dt:.2f}s)", flush=True)
        ref_out = args.drive_dir / f"ref_{label}_60s.wav"
        spans = concatenate_wavs_with_silence(seg_paths, ref_out, silence_ms_between=150)
        total_ms = spans[-1][1] if spans else 0
        print(f"[build-refs] READY {ref_out} ({total_ms / 1000:.2f}s)", flush=True)
    return 0


def cmd_batch(args: argparse.Namespace) -> int:
    runtime, SamplingRequest, save_wav, num_steps = _create_runtime(
        args.checkpoint, args.model_precision, args.codec_precision, args.num_steps
    )
    rows = _load_jsonl(args.manifest)
    raw_dir = args.drive_dir / "raw_wav"
    raw_dir.mkdir(parents=True, exist_ok=True)
    progress_path = args.drive_dir / "progress.jsonl"
    completed = _load_completed(progress_path) if args.resume else {}

    pending_b = [
        r
        for r in rows
        if r["lane"] == "B_vocab_sentence"
        and r.get("audio_path") is not None
        and r["id"] not in completed
        and len(r.get("tts_input", "")) <= 240
    ]
    pending_b_long = [
        r
        for r in rows
        if r["lane"] == "B_vocab_sentence"
        and r.get("audio_path") is not None
        and r["id"] not in completed
        and len(r.get("tts_input", "")) > 240
    ]
    pending_c = [
        r
        for r in rows
        if r["lane"] == "C_dialogue"
        and r.get("audio_path") is not None
        and r["id"] not in completed
    ]

    if args.limit is not None:
        pending_b = pending_b[: args.limit]
        pending_b_long = []
        pending_c = []

    total_pending = len(pending_b) + len(pending_b_long) + len(pending_c)
    print(
        f"[batch] pending B_short={len(pending_b)}, B_long={len(pending_b_long)}, "
        f"C_dialogue={len(pending_c)}, skipped={len(completed)}, batch_size={args.batch_size}",
        flush=True,
    )

    processed = 0
    t_start = time.time()

    # 1. Carril B corto en micro-lotes (modelo cargado 1 vez).
    for i in range(0, len(pending_b), args.batch_size):
        chunk = pending_b[i : i + args.batch_size]
        req_pairs = [(row, raw_dir / f"{row['id']}.wav") for row in chunk]
        try:
            durations = _synth_batch(
                runtime,
                SamplingRequest,
                save_wav,
                req_pairs,
                ref_wav=args.ref_a,
                num_steps=num_steps,
                base_seed=args.seed_a,
                max_ref_seconds=args.max_ref_seconds,
            )
            for row, dur_ms in zip(chunk, durations):
                _append_progress(
                    progress_path,
                    {
                        "id": row["id"],
                        "lane": row["lane"],
                        "audio_hash": row["audio_hash"],
                        "raw_wav": str(raw_dir / f"{row['id']}.wav"),
                        "duration_ms": dur_ms,
                        "turns": None,
                        "status": "ok",
                    },
                )
                processed += 1
        except Exception as exc:
            print(f"[batch] WARN chunk fallback individual por error: {exc}", flush=True)
            for row in chunk:
                out_wav = raw_dir / f"{row['id']}.wav"
                try:
                    _synth_one(
                        runtime,
                        SamplingRequest,
                        save_wav,
                        text=row["tts_input"],
                        out_wav=out_wav,
                        seed=args.seed_a,
                        num_steps=num_steps,
                        ref_wav=args.ref_a,
                        max_ref_seconds=args.max_ref_seconds,
                    )
                    dur_ms = read_wav_duration_ms(out_wav)
                    _append_progress(
                        progress_path,
                        {
                            "id": row["id"],
                            "lane": row["lane"],
                            "audio_hash": row["audio_hash"],
                            "raw_wav": str(out_wav),
                            "duration_ms": dur_ms,
                            "turns": None,
                            "status": "ok",
                        },
                    )
                    processed += 1
                except Exception as item_exc:
                    print(f"[batch] ERROR item {row['id']}: {item_exc}", flush=True)
                    _append_progress(
                        progress_path,
                        {"id": row["id"], "lane": row["lane"], "status": "error", "error": str(item_exc)},
                    )

        elapsed = max(0.001, time.time() - t_start)
        if processed % 20 == 0 or processed == total_pending:
            rate = processed / elapsed
            eta_min = (total_pending - processed) / max(0.001, rate) / 60.0
            print(
                f"[batch] progress {processed}/{total_pending} ({rate:.2f} clips/s, ETA {eta_min:.1f} min)",
                flush=True,
            )
        if processed > 0 and (processed // args.checkpoint_every) > ((processed - len(chunk)) // args.checkpoint_every):
            _save_checkpoint(args.drive_dir, processed)
            print(f"[batch] Checkpoint guardado: {processed}", flush=True)

    # 2. Carril B largo (monólogos con continuation_wav + original_text).
    for row in pending_b_long:
        eid = row["id"]
        out_wav = raw_dir / f"{eid}.wav"
        seg_dir = raw_dir / "monologues" / eid
        parts = split_long_monologue(row["tts_input"])
        seg_wavs: list[Path] = []
        prev_wav: Path | None = None
        prev_text: str | None = None
        for idx, part_text in enumerate(parts):
            seg_wav = seg_dir / f"part_{idx:02d}.wav"
            _synth_one(
                runtime,
                SamplingRequest,
                save_wav,
                text=part_text,
                out_wav=seg_wav,
                seed=args.seed_a + idx,
                num_steps=num_steps,
                ref_wav=args.ref_a,
                continuation_wav=prev_wav,
                original_text=prev_text,
                max_ref_seconds=args.max_ref_seconds,
            )
            seg_wavs.append(seg_wav)
            prev_wav = seg_wav
            prev_text = part_text
        spans = concatenate_wavs_with_silence(seg_wavs, out_wav, silence_ms_between=220)
        _append_progress(
            progress_path,
            {
                "id": eid,
                "lane": row["lane"],
                "audio_hash": row["audio_hash"],
                "raw_wav": str(out_wav),
                "duration_ms": spans[-1][1] if spans else 0,
                "turns": None,
                "status": "ok",
            },
        )
        processed += 1
        print(f"[batch] B_long {eid} ({len(parts)} partes) -> OK ({processed}/{total_pending})", flush=True)

    # 3. Carril C (diálogos turno por turno con ref A / ref B y pausas 350–650 ms).
    for row in pending_c:
        eid = row["id"]
        turns = row.get("turns") or []
        turn_dir = raw_dir / "turns" / eid
        turn_dir.mkdir(parents=True, exist_ok=True)
        turn_wavs: list[Path] = []
        pauses: list[int] = []
        for idx, turn in enumerate(turns):
            t_wav = turn_dir / f"turn_{idx:02d}.wav"
            ref_wav = args.ref_a if turn.get("speaker", "A") == "A" else args.ref_b
            _synth_one(
                runtime,
                SamplingRequest,
                save_wav,
                text=turn["tts_input"],
                out_wav=t_wav,
                seed=args.seed_a + idx,
                num_steps=num_steps,
                ref_wav=ref_wav,
                style_caption=DIALOGUE_STYLE_CAPTION,
                max_ref_seconds=args.max_ref_seconds,
            )
            turn_wavs.append(t_wav)
            if idx < len(turns) - 1:
                pauses.append(choose_turn_pause_ms(turn.get("display_text", ""), idx))
        out_wav = raw_dir / f"{eid}.wav"
        spans = concatenate_wavs_with_silence(turn_wavs, out_wav, silence_ms_between=pauses)
        updated_turns = []
        for t, (s_ms, e_ms) in zip(turns, spans):
            ut = dict(t)
            ut["start_ms"] = s_ms
            ut["end_ms"] = e_ms
            updated_turns.append(ut)
        _append_progress(
            progress_path,
            {
                "id": eid,
                "lane": row["lane"],
                "audio_hash": row["audio_hash"],
                "raw_wav": str(out_wav),
                "duration_ms": spans[-1][1] if spans else 0,
                "turns": updated_turns,
                "status": "ok",
            },
        )
        processed += 1
        print(f"[batch] C_dialogue {eid} ({len(turns)} turnos) -> OK ({processed}/{total_pending})", flush=True)

    _save_checkpoint(args.drive_dir, processed)
    print(f"[batch] ALL_DONE processed={processed} elapsed_s={time.time() - t_start:.1f}", flush=True)
    return 0


def cmd_resynth(args: argparse.Namespace) -> int:
    """Re-sintetiza una lista JSONL de tareas [{id, text, seed, out_wav, speaker, style_caption?}]."""
    runtime, SamplingRequest, save_wav, num_steps = _create_runtime(
        args.checkpoint, args.model_precision, args.codec_precision, args.num_steps
    )
    jobs = _load_jsonl(args.jobs_jsonl)
    for idx, job in enumerate(jobs, start=1):
        ref_wav = args.ref_a if job.get("speaker", "A") == "A" else args.ref_b
        out_wav = Path(job["out_wav"])
        _synth_one(
            runtime,
            SamplingRequest,
            save_wav,
            text=job["text"],
            out_wav=out_wav,
            seed=int(job["seed"]),
            num_steps=num_steps,
            ref_wav=ref_wav,
            style_caption=job.get("style_caption"),
            max_ref_seconds=args.max_ref_seconds,
        )
        if idx % 20 == 0 or idx == len(jobs):
            print(f"[resynth] {idx}/{len(jobs)}", flush=True)
    print("[resynth] DONE", flush=True)
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Worker persistente Irodori-TTS v5-Small.")
    parser.add_argument("--mode", required=True, choices=("audition", "build-refs", "batch", "resynth"))
    parser.add_argument("--checkpoint", default=MODEL_BASE)
    parser.add_argument("--model-precision", default="bf16", choices=("fp32", "bf16"))
    parser.add_argument("--codec-precision", default="fp32", choices=("fp32", "bf16"))
    parser.add_argument("--num-steps", type=int, default=None)
    parser.add_argument("--manifest", type=Path, default=Path("/content/shirube-tts/manifest.jsonl"))
    parser.add_argument("--drive-dir", type=Path, default=Path("/content/shirube-tts"))
    parser.add_argument("--ref-a", type=Path, default=Path("/content/shirube-tts/ref_A_60s.wav"))
    parser.add_argument("--ref-b", type=Path, default=Path("/content/shirube-tts/ref_B_60s.wav"))
    parser.add_argument("--max-ref-seconds", type=float, default=60.0)
    parser.add_argument("--seed-a", type=int, default=AUDITION_SEEDS[0])
    parser.add_argument("--seed-b", type=int, default=AUDITION_SEEDS[1])
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--checkpoint-every", type=int, default=200)
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--jobs-jsonl", type=Path, default=None)
    args = parser.parse_args()

    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    if args.mode == "audition":
        return cmd_audition(args)
    if args.mode == "build-refs":
        return cmd_build_refs(args)
    if args.mode == "batch":
        return cmd_batch(args)
    if args.jobs_jsonl is None:
        raise ValueError("--jobs-jsonl es obligatorio en modo resynth")
    return cmd_resynth(args)


if __name__ == "__main__":
    raise SystemExit(main())
