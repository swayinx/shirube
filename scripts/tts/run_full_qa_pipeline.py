#!/usr/bin/env python3
"""Orquesta QA real (Kotoba-Whisper), escalera de 4 reintentos y masterización Opus -16 LUFS."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.colab_synthesize import (  # noqa: E402
    DIALOGUE_STYLE_CAPTION,
    choose_turn_pause_ms,
    concatenate_wavs_with_silence,
)
from scripts.tts.generate_moras_lane_a import (  # noqa: E402
    create_voicevox_nemo_synthesizer,
    synthesize_with_voicevox_nemo,
    validate_mora_wav,
)
from scripts.tts.qa_and_master import (  # noqa: E402
    KotobaASRRouter,
    MAX_RETRY_ATTEMPTS,
    _load_manifest,
    _load_progress_turns,
    _probe_audio_duration_ms,
    evaluate_qa_thresholds,
    get_active_speech_duration_ms,
    get_wav_duration_ms,
    master_to_opus,
    rewrite_conflicting_tokens_to_kana,
)


def _run_irodori_resynth(
    *,
    irodori_py: str,
    jobs: list[dict[str, Any]],
    jobs_path: Path,
    ref_a: Path,
    ref_b: Path,
    model_precision: str,
    codec_precision: str,
) -> None:
    if not jobs:
        return
    jobs_path.write_text("\n".join(json.dumps(j, ensure_ascii=False) for j in jobs) + "\n", encoding="utf-8")
    cmd = [
        irodori_py,
        str(REPO_ROOT / "scripts/tts/irodori_worker.py"),
        "--mode",
        "resynth",
        "--jobs-jsonl",
        str(jobs_path),
        "--ref-a",
        str(ref_a),
        "--ref-b",
        str(ref_b),
        "--model-precision",
        model_precision,
        "--codec-precision",
        codec_precision,
    ]
    subprocess.run(cmd, check=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="QA completo + 4 reintentos + master Opus.")
    parser.add_argument("--manifest", type=Path, default=Path("/content/shirube-tts/manifest.jsonl"))
    parser.add_argument("--drive-dir", type=Path, default=Path("/content/shirube-tts"))
    parser.add_argument("--raw-dir", type=Path, default=Path("/content/shirube-tts/raw_wav"))
    parser.add_argument("--out-dir", type=Path, default=Path("/content/shirube-tts/mastered"))
    parser.add_argument("--audio-manifest", type=Path, default=Path("/content/shirube-tts/audio_manifest.json"))
    parser.add_argument("--qa-report", type=Path, default=Path("/content/shirube-tts/qa_report.jsonl"))
    parser.add_argument("--irodori-py", default="/content/Irodori-TTS/.venv/bin/python")
    parser.add_argument("--model-precision", default="bf16")
    parser.add_argument("--codec-precision", default="fp32")
    parser.add_argument("--seed-a", type=int, default=101)
    parser.add_argument("--style-id", type=int, default=10005)
    parser.add_argument("--open-jtalk-dict", type=Path, default=Path("/content/voicevox_core/vvcore/dict/open_jtalk_dic_utf_8-1.11"))
    parser.add_argument("--vvm-path", type=Path, default=Path("/content/voicevox_core/n0.vvm"))
    parser.add_argument("--onnxruntime-path", type=Path, default=Path("/content/voicevox_core/vvcore/onnxruntime/lib/libvoicevox_onnxruntime.so.1.17.3"))
    args = parser.parse_args()

    rows = _load_manifest(args.manifest)
    turns_by_id = _load_progress_turns(args.drive_dir / "progress.jsonl")
    ref_a = args.drive_dir / "ref_A_60s.wav"
    ref_b = args.drive_dir / "ref_B_60s.wav"
    router = KotobaASRRouter(device="cuda", compute_type="float16")

    def _eval_row(row: dict[str, Any]) -> dict[str, Any]:
        eid = row["id"]
        lane = row["lane"]
        wav = args.raw_dir / f"{eid}.wav"
        if not wav.is_file():
            return {"id": eid, "lane": lane, "passed": False, "error": "missing_wav", "hypothesis": ""}
        dur_ms = get_active_speech_duration_ms(wav) if lane == "B_vocab_sentence" else get_wav_duration_ms(wav)
        if lane == "C_dialogue":
            turns = turns_by_id.get(eid) or row.get("turns") or []
            expected = "".join(t.get("expected_kana", "") for t in turns)
        else:
            expected = row.get("expected_kana", "")
        hyp = router.transcribe(wav, lane)
        qa = evaluate_qa_thresholds(lane=lane, hypothesis_text=hyp, expected_kana=expected, duration_ms=dur_ms)
        qa["id"] = eid
        qa["lane"] = lane
        return qa

    # Ronda inicial de QA sobre Carril B y C.
    eval_targets = [r for r in rows if r["lane"] in ("B_vocab_sentence", "C_dialogue") and r.get("audio_path")]
    qa_state: dict[str, dict[str, Any]] = {}
    failed_b: list[dict[str, Any]] = []
    failed_c: list[dict[str, Any]] = []

    print(f"[full_qa] Ronda 0 QA sobre {len(eval_targets)} clips (Carril B/C)...", flush=True)
    for idx, row in enumerate(eval_targets, start=1):
        qa = _eval_row(row)
        qa["attempt"] = 0
        qa["strategy"] = "initial"
        qa_state[row["id"]] = qa
        if not qa["passed"]:
            if row["lane"] == "B_vocab_sentence":
                failed_b.append(row)
            else:
                failed_c.append(row)
        if idx % 200 == 0 or idx == len(eval_targets):
            print(
                f"[full_qa] Ronda 0: {idx}/{len(eval_targets)} | fail_B={len(failed_b)} fail_C={len(failed_c)}",
                flush=True,
            )

    # Escalera de 4 intentos sobre Carril B fallidos.
    pending_b = failed_b
    for attempt_idx, (strategy, seed_offset) in enumerate(
        (
            ("irodori_seed_plus_1", 1),
            ("irodori_seed_plus_2", 2),
            ("kana_token_rewrite", 2),
            ("lane_a_deterministic_fallback", 0),
        )[:MAX_RETRY_ATTEMPTS],
        start=1,
    ):
        if not pending_b:
            break
        print(f"[full_qa] Reintento B #{attempt_idx} ({strategy}): {len(pending_b)} clips", flush=True)
        if strategy == "lane_a_deterministic_fallback":
            synth = create_voicevox_nemo_synthesizer(
                open_jtalk_dict_dir=args.open_jtalk_dict,
                vvm_path=args.vvm_path,
                onnxruntime_path=args.onnxruntime_path,
            )
            for row in pending_b:
                text_fb = row.get("expected_kana") or row.get("tts_input") or ""
                out_wav = args.raw_dir / f"{row['id']}.wav"
                synthesize_with_voicevox_nemo(
                    text=text_fb,
                    out_wav=out_wav,
                    style_id=args.style_id,
                    open_jtalk_dict_dir=args.open_jtalk_dict,
                    vvm_path=args.vvm_path,
                    onnxruntime_path=args.onnxruntime_path,
                    synth=synth,
                )
        else:
            jobs = []
            for row in pending_b:
                prev_hyp = str(qa_state[row["id"]].get("hypothesis", ""))
                text = row["tts_input"]
                if strategy == "kana_token_rewrite":
                    text = rewrite_conflicting_tokens_to_kana(text, row.get("expected_kana", ""), prev_hyp)
                jobs.append(
                    {
                        "id": row["id"],
                        "text": text,
                        "seed": args.seed_a + seed_offset,
                        "out_wav": str(args.raw_dir / f"{row['id']}.wav"),
                        "speaker": "A",
                    }
                )
            _run_irodori_resynth(
                irodori_py=args.irodori_py,
                jobs=jobs,
                jobs_path=args.drive_dir / f"retry_b_{attempt_idx}.jsonl",
                ref_a=ref_a,
                ref_b=ref_b,
                model_precision=args.model_precision,
                codec_precision=args.codec_precision,
            )

        still_failed: list[dict[str, Any]] = []
        for row in pending_b:
            qa = _eval_row(row)
            qa["attempt"] = attempt_idx
            qa["strategy"] = strategy
            qa_state[row["id"]] = qa
            if not qa["passed"]:
                still_failed.append(row)
        print(f"[full_qa] Tras reintento B #{attempt_idx}: recuperados={len(pending_b)-len(still_failed)}, restantes={len(still_failed)}", flush=True)
        pending_b = still_failed

    # Re-síntesis por turno en Carril C fallidos (solo el turno que falle QA).
    if failed_c:
        print(f"[full_qa] Revisando turnos de {len(failed_c)} diálogos fallidos...", flush=True)
        turn_jobs: list[dict[str, Any]] = []
        affected_dlgs: dict[str, list[tuple[int, dict[str, Any]]]] = {}
        for row in failed_c:
            eid = row["id"]
            turns = turns_by_id.get(eid) or row.get("turns") or []
            turn_dir = args.raw_dir / "turns" / eid
            bad_indices = []
            for t_idx, turn in enumerate(turns):
                t_wav = turn_dir / f"turn_{t_idx:02d}.wav"
                if not t_wav.is_file():
                    bad_indices.append((t_idx, turn))
                    continue
                hyp = router.transcribe(t_wav, "B_vocab_sentence")
                t_qa = evaluate_qa_thresholds(
                    lane="C_dialogue",
                    hypothesis_text=hyp,
                    expected_kana=turn.get("expected_kana", ""),
                    duration_ms=get_wav_duration_ms(t_wav),
                )
                if not t_qa["passed"]:
                    bad_indices.append((t_idx, turn))
                    turn_jobs.append(
                        {
                            "id": f"{eid}:t{t_idx}",
                            "text": turn.get("expected_kana") or turn["tts_input"],
                            "seed": args.seed_a + t_idx + 17,
                            "out_wav": str(t_wav),
                            "speaker": turn.get("speaker", "A"),
                            "style_caption": DIALOGUE_STYLE_CAPTION,
                        }
                    )
            if bad_indices:
                affected_dlgs[eid] = bad_indices
        if turn_jobs:
            _run_irodori_resynth(
                irodori_py=args.irodori_py,
                jobs=turn_jobs,
                jobs_path=args.drive_dir / "retry_c_turns.jsonl",
                ref_a=ref_a,
                ref_b=ref_b,
                model_precision=args.model_precision,
                codec_precision=args.codec_precision,
            )
        for row in failed_c:
            eid = row["id"]
            if eid not in affected_dlgs:
                continue
            turns = turns_by_id.get(eid) or row.get("turns") or []
            turn_dir = args.raw_dir / "turns" / eid
            turn_wavs = [turn_dir / f"turn_{i:02d}.wav" for i in range(len(turns))]
            pauses = [choose_turn_pause_ms(turns[i].get("display_text", ""), i) for i in range(max(0, len(turns) - 1))]
            spans = concatenate_wavs_with_silence(turn_wavs, args.raw_dir / f"{eid}.wav", silence_ms_between=pauses)
            updated = []
            for t, (s_ms, e_ms) in zip(turns, spans):
                ut = dict(t)
                ut["start_ms"] = s_ms
                ut["end_ms"] = e_ms
                updated.append(ut)
            turns_by_id[eid] = updated
            qa = _eval_row(row)
            qa["attempt"] = 1
            qa["strategy"] = "dialogue_turn_resynth"
            qa_state[eid] = qa

    # Masterización Opus -16 LUFS en paralelo (8 workers) + emisión de qa_report.jsonl y audio_manifest.json.
    print("[full_qa] Masterizando todos los clips a Opus 24 kHz mono -16 LUFS (8 workers)...", flush=True)
    args.qa_report.parent.mkdir(parents=True, exist_ok=True)
    final_manifest: dict[str, dict[str, Any]] = {}
    qa_records: list[dict[str, Any]] = []
    master_tasks: list[tuple[dict[str, Any], Path, Path, Any]] = []
    mastered = 0
    passed_count = 0
    failed_count = 0

    for row in rows:
        eid = row["id"]
        lane = row["lane"]
        audio_path = row.get("audio_path")
        turns = turns_by_id.get(eid) or row.get("turns")

        if audio_path is None:
            final_manifest[eid] = {
                "audio_path": None,
                "audio_hash": row["audio_hash"],
                "duration_ms": 0,
                "turns": turns,
            }
            continue

        raw_wav = args.raw_dir / f"{eid}.wav"
        if not raw_wav.is_file():
            failed_count += 1
            qa_records.append({"id": eid, "lane": lane, "passed": False, "error": "missing_wav"})
            continue

        if lane == "A_mora":
            qa = validate_mora_wav(raw_wav, fix_clicks=True)
            qa["id"] = eid
            qa["lane"] = lane
            qa["passed"] = bool(qa["valid"])
        else:
            qa = qa_state.get(eid, {"id": eid, "lane": lane, "passed": False})

        qa_records.append(qa)
        if qa.get("passed"):
            passed_count += 1
        else:
            failed_count += 1

        out_opus = args.out_dir / audio_path
        master_tasks.append((row, raw_wav, out_opus, turns))

    def _master_one(task: tuple[dict[str, Any], Path, Path, Any]) -> tuple[str, dict[str, Any]]:
        row, raw_wav, out_opus, turns = task
        master_to_opus(raw_wav, out_opus, bitrate="28k", dry_run=False)
        dur_ms = _probe_audio_duration_ms(out_opus)
        return (
            row["id"],
            {
                "audio_path": row["audio_path"],
                "audio_hash": row["audio_hash"],
                "duration_ms": dur_ms,
                "turns": turns,
            },
        )

    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(_master_one, t) for t in master_tasks]
        for fut in as_completed(futures):
            eid, entry = fut.result()
            final_manifest[eid] = entry
            mastered += 1
            if mastered % 500 == 0 or mastered == len(master_tasks):
                print(f"[full_qa] Masterizados {mastered}/{len(master_tasks)} clips...", flush=True)

    with args.qa_report.open("w", encoding="utf-8") as rfh:
        for qa in qa_records:
            rfh.write(json.dumps(qa, ensure_ascii=False) + "\n")

    args.audio_manifest.write_text(
        json.dumps(final_manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"[full_qa] ALL_DONE mastered={mastered} passed={passed_count} failed={failed_count} "
        f"audio_manifest={args.audio_manifest}",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
