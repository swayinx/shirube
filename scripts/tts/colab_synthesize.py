#!/usr/bin/env python3
"""Síntesis en Google Colab A100 con Aratako/Irodori-TTS-v5-Small (MIT).

Etapas:
  - audition: genera 6 seeds Pure Voice Design para Voz A y Voz B, y construye
              ``ref_A_60s.wav`` / ``ref_B_60s.wav`` concatenando 12–15 enunciados
              con ~150 ms de silencio natural (sin NR agresivo ni trim brusco).
  - benchmark-mf: compara 20 clips entre ``v5-Small`` y ``v5-Small-MF`` (4 pasos)
                  usando EXCLUSIVAMENTE ``--ref-wav`` (nunca ``--voice-caption``).
  - batch: sintetiza Carril B y Carril C de forma reanudable con ``progress.jsonl``
           y checkpoints a Google Drive cada 200 clips.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
MODEL_BASE = "Aratako/Irodori-TTS-v5-Small"
MODEL_MF = "Aratako/Irodori-TTS-v5-Small-MF"

VOICE_A_CAPTION = (
    "20代前半の東京出身の日本人女性。教育的で明瞭、落ち着いた自然な話し方。"
    "アニメ声ではなく、語学教材のナレーターのようなクリアな声質。"
)
VOICE_B_CAPTION = (
    "30代前後の日本人男性。丁寧で聞き取りやすく、自然な会話トーン。"
    "落ち着いた低めの声質で、語学教材の対話相手に適した明瞭な発音。"
)
DIALOGUE_STYLE_CAPTION = "自然で落ち着いた日常会話のトーン。明瞭な発音。"

AUDITION_SEEDS = (101, 202, 303, 404, 505, 606)
AUDITION_UTTERANCES: list[str] = [
    "こんにちは。今日も一緒に日本語を勉強しましょう。",
    "東京の学校へ毎日電車で通っています。",
    "すみません、駅の近くにおいしいカフェはありますか。",
    "会議は午後二時三十分から始まります。",
    "この言葉の意味は、文脈によって少し変わります。",
    "明日、雨が降るかもしれないので、傘を持って行きます。",
    "日本の文化や歴史について、もっと調べてみたいです。",
    "ゆっくり話していただけますか。もう一度お願いします。",
    "買い物の前に、メモを確認しておきましょう。",
    "週末は友達と映画を見て、それから夕食を食べました。",
    "新しいシステムを導入した結果、作業時間が短くなりました。",
    "ご質問があれば、いつでもお気軽にご連絡ください。",
    "朝ごはんを食べてから、少し散歩をするのが習慣です。",
    "この資料は、次のミーティングまでに見直してください。",
]

_SENTENCE_SPLIT_RE = re.compile(r"(?<=[。！？!?])\s*")


def validate_mf_args(use_mf: bool, ref_wav: Path | None, voice_caption: str | None) -> None:
    """Prohíbe ``--voice-caption`` con la variante MF y exige ``--ref-wav``."""
    if not use_mf:
        return
    if voice_caption:
        raise ValueError(
            "Aratako/Irodori-TTS-v5-Small-MF NO admite --voice-caption. "
            "Usa únicamente --ref-wav."
        )
    if ref_wav is None:
        raise ValueError(
            "Aratako/Irodori-TTS-v5-Small-MF requiere --ref-wav obligatorio."
        )


def read_wav_duration_ms(wav_path: Path) -> int:
    with wave.open(str(wav_path), "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate()
        return int(round((frames / max(1, rate)) * 1000))


def concatenate_wavs_with_silence(
    wav_paths: list[Path],
    output_path: Path,
    silence_ms_between: int | list[int] = 150,
) -> list[tuple[int, int]]:
    """Concatena WAVs PCM sin aplicar reducción de ruido ni recorte brusco.

    Devuelve la lista ``[(start_ms, end_ms), ...]`` exacta de cada segmento.
    """
    if not wav_paths:
        raise ValueError("Se requiere al menos un WAV para concatenar.")

    params = None
    segments_frames: list[bytes] = []
    durations_ms: list[int] = []
    for path in wav_paths:
        with wave.open(str(path), "rb") as wf:
            p = (wf.getnchannels(), wf.getsampwidth(), wf.getframerate())
            if params is None:
                params = p
            elif p != params:
                raise ValueError(f"Formato WAV incompatible en {path}: {p} != {params}")
            raw = wf.readframes(wf.getnframes())
            segments_frames.append(raw)
            durations_ms.append(int(round((wf.getnframes() / max(1, p[2])) * 1000)))

    assert params is not None
    nch, sampwidth, rate = params
    frame_bytes = nch * sampwidth

    if isinstance(silence_ms_between, int):
        pauses = [silence_ms_between] * max(0, len(wav_paths) - 1)
    else:
        pauses = list(silence_ms_between)

    spans = assemble_dialogue_turns(durations_ms, pauses)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(output_path), "wb") as out_wf:
        out_wf.setnchannels(nch)
        out_wf.setsampwidth(sampwidth)
        out_wf.setframerate(rate)
        for idx, raw in enumerate(segments_frames):
            out_wf.writeframes(raw)
            if idx < len(segments_frames) - 1:
                pause_ms = pauses[idx] if idx < len(pauses) else 0
                silence_frames = int(round((pause_ms / 1000.0) * rate))
                if silence_frames > 0:
                    out_wf.writeframes(b"\x00" * (silence_frames * frame_bytes))
    return [(s["start_ms"], s["end_ms"]) for s in spans]


def assemble_dialogue_turns(
    turn_durations_ms: list[int],
    pause_ms_list: list[int] | None = None,
    default_pause_ms: int = 450,
) -> list[dict[str, int]]:
    """Calcula ``start_ms`` y ``end_ms`` reales al ensamblar turnos de diálogo."""
    if not turn_durations_ms:
        return []
    spans: list[dict[str, int]] = []
    cursor_ms = 0
    for idx, dur_ms in enumerate(turn_durations_ms):
        if dur_ms < 0:
            raise ValueError(f"Duración negativa en turno {idx}: {dur_ms}")
        start_ms = cursor_ms
        end_ms = start_ms + dur_ms
        spans.append({"start_ms": start_ms, "end_ms": end_ms})
        if idx < len(turn_durations_ms) - 1:
            pause = (
                pause_ms_list[idx]
                if pause_ms_list is not None and idx < len(pause_ms_list)
                else default_pause_ms
            )
            cursor_ms = end_ms + max(0, pause)
        else:
            cursor_ms = end_ms
    return spans


def choose_turn_pause_ms(turn_text: str, turn_index: int) -> int:
    """Pausa natural determinista entre 350 y 650 ms según puntuación de cierre."""
    stripped = turn_text.strip()
    if stripped.endswith(("？", "?")):
        return 550
    if stripped.endswith(("。", "！", "!")):
        return 450 if turn_index % 2 == 0 else 500
    return 380


def split_long_monologue(text: str, max_chars: int = 240) -> list[str]:
    """Divide monólogos largos en límites limpios de oración."""
    sentences = [s.strip() for s in _SENTENCE_SPLIT_RE.split(text.strip()) if s.strip()]
    if not sentences:
        return [text.strip()] if text.strip() else []
    chunks: list[str] = []
    current = ""
    for sent in sentences:
        if current and len(current) + len(sent) > max_chars:
            chunks.append(current)
            current = sent
        else:
            current += sent
    if current:
        chunks.append(current)
    return chunks


def _load_manifest_jsonl(path: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def _load_progress(progress_path: Path) -> dict[str, dict[str, Any]]:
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


def _invoke_irodori(
    *,
    irodori_dir: Path,
    model_repo: str,
    text: str,
    output_wav: Path,
    seed: int,
    ref_wav: Path | None = None,
    voice_caption: str | None = None,
    style_caption: str | None = None,
    continuation_wav: Path | None = None,
    original_text: str | None = None,
    use_mf: bool = False,
    dry_run: bool = False,
) -> None:
    validate_mf_args(use_mf, ref_wav, voice_caption)
    output_wav.parent.mkdir(parents=True, exist_ok=True)

    cmd = [
        "uv",
        "run",
        "--project",
        str(irodori_dir),
        "python",
        "-m",
        "irodori_tts.infer",
        "--checkpoint",
        model_repo,
        "--text",
        text,
        "--output",
        str(output_wav),
        "--seed",
        str(seed),
    ]
    if use_mf:
        cmd.extend(["--num-steps", "4"])
    if ref_wav is not None:
        cmd.extend(["--ref-wav", str(ref_wav)])
    if voice_caption:
        cmd.extend(["--voice-caption", voice_caption])
    if style_caption:
        cmd.extend(["--style-caption", style_caption])
    if continuation_wav is not None:
        cmd.extend(["--continuation-wav", str(continuation_wav)])
    if original_text:
        cmd.extend(["--original-text", original_text])

    if dry_run:
        print(f"[DRY-RUN] {' '.join(cmd)}")
        return

    subprocess.run(cmd, check=True)


def _sync_checkpoint_to_drive(local_dir: Path, drive_dir: Path, count: int) -> None:
    ckpt_dir = drive_dir / "checkpoints" / f"batch_{count:05d}"
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    progress_src = drive_dir / "progress.jsonl"
    if progress_src.is_file():
        shutil.copy2(progress_src, ckpt_dir / "progress.jsonl")
    marker = ckpt_dir / "checkpoint.json"
    marker.write_text(
        json.dumps(
            {
                "count": count,
                "local_dir": str(local_dir),
                "saved_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


def stage_audition(args: argparse.Namespace) -> int:
    audition_dir = args.drive_dir / "audition"
    audition_dir.mkdir(parents=True, exist_ok=True)

    for label, caption in (("A", VOICE_A_CAPTION), ("B", VOICE_B_CAPTION)):
        for seed in AUDITION_SEEDS:
            out_wav = audition_dir / f"voice_{label}_seed_{seed}.wav"
            _invoke_irodori(
                irodori_dir=args.irodori_dir,
                model_repo=MODEL_BASE,
                text=AUDITION_UTTERANCES[0],
                output_wav=out_wav,
                seed=seed,
                voice_caption=caption,
                dry_run=args.dry_run,
            )

    if args.build_refs:
        for label, seed, caption in (
            ("A", args.seed_a, VOICE_A_CAPTION),
            ("B", args.seed_b, VOICE_B_CAPTION),
        ):
            seg_dir = audition_dir / f"ref_{label}_segments"
            seg_paths: list[Path] = []
            for idx, utterance in enumerate(AUDITION_UTTERANCES):
                seg_path = seg_dir / f"utt_{idx:02d}.wav"
                _invoke_irodori(
                    irodori_dir=args.irodori_dir,
                    model_repo=MODEL_BASE,
                    text=utterance,
                    output_wav=seg_path,
                    seed=seed,
                    voice_caption=caption,
                    dry_run=args.dry_run,
                )
                seg_paths.append(seg_path)
            ref_out = args.drive_dir / f"ref_{label}_60s.wav"
            if not args.dry_run:
                spans = concatenate_wavs_with_silence(seg_paths, ref_out, silence_ms_between=150)
                total_ms = spans[-1][1] if spans else 0
                print(f"[audition] Referencia {label} lista: {ref_out} ({total_ms / 1000:.1f}s)")
            else:
                print(f"[DRY-RUN] Concatenaría {len(seg_paths)} enunciados (+150ms) -> {ref_out}")

    print(f"[audition] OK -> {audition_dir}")
    return 0


def stage_benchmark_mf(args: argparse.Namespace) -> int:
    rows = [
        r
        for r in _load_manifest_jsonl(args.manifest)
        if r["lane"] == "B_vocab_sentence" and r.get("audio_path")
    ][:20]
    if not rows:
        print("[benchmark-mf] ERROR: no hay clips de Carril B en manifest.", file=sys.stderr)
        return 1

    validate_mf_args(True, args.ref_a, None)
    bench_dir = args.drive_dir / "benchmark_mf"
    bench_dir.mkdir(parents=True, exist_ok=True)
    report: list[dict[str, Any]] = []

    for row in rows:
        eid = row["id"]
        text = row["tts_input"]
        out_base = bench_dir / "base" / f"{eid}.wav"
        out_mf = bench_dir / "mf" / f"{eid}.wav"

        t0 = time.perf_counter()
        _invoke_irodori(
            irodori_dir=args.irodori_dir,
            model_repo=MODEL_BASE,
            text=text,
            output_wav=out_base,
            seed=args.seed_a,
            ref_wav=args.ref_a,
            use_mf=False,
            dry_run=args.dry_run,
        )
        t_base = time.perf_counter() - t0

        t1 = time.perf_counter()
        _invoke_irodori(
            irodori_dir=args.irodori_dir,
            model_repo=MODEL_MF,
            text=text,
            output_wav=out_mf,
            seed=args.seed_a,
            ref_wav=args.ref_a,
            use_mf=True,
            dry_run=args.dry_run,
        )
        t_mf = time.perf_counter() - t1

        report.append({"id": eid, "base_sec": round(t_base, 3), "mf_sec": round(t_mf, 3)})

    report_path = bench_dir / "benchmark_report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[benchmark-mf] OK -> {report_path} ({len(report)} clips comparados)")
    return 0


def _synthesize_dialogue(
    row: dict[str, Any],
    *,
    args: argparse.Namespace,
    raw_dir: Path,
    only_turn_idx: int | None = None,
) -> dict[str, Any]:
    eid = row["id"]
    turns = row.get("turns") or []
    turn_dir = raw_dir / "turns" / eid
    turn_dir.mkdir(parents=True, exist_ok=True)
    turn_wavs: list[Path] = []
    pauses: list[int] = []

    for idx, turn in enumerate(turns):
        t_wav = turn_dir / f"turn_{idx:02d}.wav"
        ref_wav = args.ref_a if turn.get("speaker", "A") == "A" else args.ref_b
        if only_turn_idx is None or idx == only_turn_idx or not t_wav.is_file():
            _invoke_irodori(
                irodori_dir=args.irodori_dir,
                model_repo=MODEL_MF if args.use_mf else MODEL_BASE,
                text=turn["tts_input"],
                output_wav=t_wav,
                seed=args.seed_a + idx,
                ref_wav=ref_wav,
                style_caption=DIALOGUE_STYLE_CAPTION,
                use_mf=args.use_mf,
                dry_run=args.dry_run,
            )
        turn_wavs.append(t_wav)
        if idx < len(turns) - 1:
            pauses.append(choose_turn_pause_ms(turn.get("display_text", ""), idx))

    out_wav = raw_dir / f"{eid}.wav"
    updated_turns = [dict(t) for t in turns]
    if not args.dry_run:
        spans = concatenate_wavs_with_silence(turn_wavs, out_wav, silence_ms_between=pauses)
        for t, (s_ms, e_ms) in zip(updated_turns, spans):
            t["start_ms"] = s_ms
            t["end_ms"] = e_ms
        duration_ms = spans[-1][1] if spans else 0
    else:
        duration_ms = 0

    return {
        "id": eid,
        "lane": row["lane"],
        "audio_hash": row["audio_hash"],
        "raw_wav": str(out_wav),
        "duration_ms": duration_ms,
        "turns": updated_turns,
        "status": "ok",
    }


def _synthesize_lane_b_item(
    row: dict[str, Any],
    *,
    args: argparse.Namespace,
    raw_dir: Path,
) -> dict[str, Any]:
    eid = row["id"]
    out_wav = raw_dir / f"{eid}.wav"
    text = row["tts_input"]
    model_repo = MODEL_MF if args.use_mf else MODEL_BASE
    chunks = split_long_monologue(text) if len(text) > 240 else [text]

    if len(chunks) == 1:
        _invoke_irodori(
            irodori_dir=args.irodori_dir,
            model_repo=model_repo,
            text=chunks[0],
            output_wav=out_wav,
            seed=args.seed_a,
            ref_wav=args.ref_a,
            use_mf=args.use_mf,
            dry_run=args.dry_run,
        )
    else:
        seg_dir = raw_dir / "monologues" / eid
        seg_wavs: list[Path] = []
        prev_wav: Path | None = None
        prev_text: str | None = None
        for idx, chunk in enumerate(chunks):
            seg_wav = seg_dir / f"part_{idx:02d}.wav"
            _invoke_irodori(
                irodori_dir=args.irodori_dir,
                model_repo=model_repo,
                text=chunk,
                output_wav=seg_wav,
                seed=args.seed_a + idx,
                ref_wav=args.ref_a,
                continuation_wav=prev_wav,
                original_text=prev_text,
                use_mf=args.use_mf,
                dry_run=args.dry_run,
            )
            seg_wavs.append(seg_wav)
            prev_wav = seg_wav
            prev_text = chunk
        if not args.dry_run:
            concatenate_wavs_with_silence(seg_wavs, out_wav, silence_ms_between=220)

    duration_ms = 0 if args.dry_run else read_wav_duration_ms(out_wav)
    return {
        "id": eid,
        "lane": row["lane"],
        "audio_hash": row["audio_hash"],
        "raw_wav": str(out_wav),
        "duration_ms": duration_ms,
        "turns": None,
        "status": "ok",
    }


def stage_batch(args: argparse.Namespace) -> int:
    rows = _load_manifest_jsonl(args.manifest)
    raw_dir = args.drive_dir / "raw_wav"
    progress_path = args.drive_dir / "progress.jsonl"
    raw_dir.mkdir(parents=True, exist_ok=True)

    if args.resynth_turn:
        dlg_id, idx_str = args.resynth_turn.rsplit(":", 1)
        turn_idx = int(idx_str)
        target = next((r for r in rows if r["id"] == dlg_id and r["lane"] == "C_dialogue"), None)
        if not target:
            print(f"[batch] ERROR: diálogo no encontrado: {dlg_id}", file=sys.stderr)
            return 1
        entry = _synthesize_dialogue(target, args=args, raw_dir=raw_dir, only_turn_idx=turn_idx)
        _append_progress(progress_path, entry)
        print(f"[batch] Resintetizado turno {turn_idx} de {dlg_id} -> {entry['raw_wav']}")
        return 0

    completed = _load_progress(progress_path) if args.resume else {}
    pending = [
        r
        for r in rows
        if r["lane"] in ("B_vocab_sentence", "C_dialogue")
        and r.get("audio_path") is not None
        and r["id"] not in completed
    ]
    if args.limit is not None:
        pending = pending[: args.limit]

    processed = 0
    for row in pending:
        if row["lane"] == "C_dialogue":
            entry = _synthesize_dialogue(row, args=args, raw_dir=raw_dir)
        else:
            entry = _synthesize_lane_b_item(row, args=args, raw_dir=raw_dir)
        _append_progress(progress_path, entry)
        processed += 1
        if processed % args.checkpoint_every == 0:
            _sync_checkpoint_to_drive(raw_dir, args.drive_dir, processed)
            print(f"[batch] Checkpoint guardado en Drive: {processed}/{len(pending)}")

    if processed > 0 and processed % args.checkpoint_every != 0:
        _sync_checkpoint_to_drive(raw_dir, args.drive_dir, processed)

    print(f"[batch] OK -> procesados={processed}, omitidos_por_resume={len(completed)}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Síntesis TTS en Colab A100 con Irodori-TTS v5-Small.")
    parser.add_argument("--stage", required=True, choices=("audition", "benchmark-mf", "batch"))
    parser.add_argument("--manifest", type=Path, default=REPO_ROOT / "output/tts/manifest.jsonl")
    parser.add_argument("--drive-dir", type=Path, default=Path("/content/drive/MyDrive/shirube-tts"))
    parser.add_argument("--irodori-dir", type=Path, default=Path("/content/Irodori-TTS"))
    parser.add_argument("--ref-a", type=Path, default=None)
    parser.add_argument("--ref-b", type=Path, default=None)
    parser.add_argument("--seed-a", type=int, default=AUDITION_SEEDS[0])
    parser.add_argument("--seed-b", type=int, default=AUDITION_SEEDS[1])
    parser.add_argument("--build-refs", action="store_true")
    parser.add_argument("--use-mf", action="store_true", help="Usar v5-Small-MF (requiere --ref-wav).")
    parser.add_argument("--checkpoint-every", type=int, default=200)
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--resynth-turn", default=None, help="Formato <dialogue_id>:<turn_idx>")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if args.ref_a is None:
        args.ref_a = args.drive_dir / "ref_A_60s.wav"
    if args.ref_b is None:
        args.ref_b = args.drive_dir / "ref_B_60s.wav"

    if args.stage == "audition":
        return stage_audition(args)
    if args.stage == "benchmark-mf":
        return stage_benchmark_mf(args)
    return stage_batch(args)


if __name__ == "__main__":
    raise SystemExit(main())
