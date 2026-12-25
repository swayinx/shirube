#!/usr/bin/env python3
"""QA ASR automático (Kotoba-Whisper), escalera de reintentos y masterización Opus.

Backends ASR:
  - Carril B (<15 s): ``faster-whisper`` con ``kotoba-tech/kotoba-whisper-v2.0-faster``
    (``language="ja"``, ``chunk_length=15``, ``condition_on_previous_text=False``).
  - Carril C (>30 s): pipeline ``transformers`` con ``kotoba-tech/kotoba-whisper-v2.0``
    (``chunk_length_s=15``).

Umbrales:
  - Carril B: ``Kana-CER == 0.0`` y ``0.09 <= s/mora <= 0.28``.
  - Carril C: ``Kana-CER < 0.02``.

Masterización ``ffmpeg``:
  - ``loudnorm=I=-16:TP=-1.5:LRA=11``
  - Trim suave de silencios extremos (``-45dB`` dejando 80 ms de margen)
  - Opus mono 24 kHz 28 kbps (``libopus``)
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import wave
from collections.abc import Callable
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.text_normalizer import (  # noqa: E402
    compute_kana_cer,
    count_moras,
    detect_batch_shift,
    to_expected_kana,
)

MODEL_FASTER_WHISPER = "kotoba-tech/kotoba-whisper-v2.0-faster"
MODEL_TRANSFORMERS_WHISPER = "kotoba-tech/kotoba-whisper-v2.0"

LANE_B_MAX_CER = 0.0
LANE_B_MIN_SEC_PER_MORA = 0.09
LANE_B_MAX_SEC_PER_MORA = 0.28
LANE_C_MAX_CER = 0.02
MAX_RETRY_ATTEMPTS = 4


def get_wav_duration_ms(wav_path: Path) -> int:
    with wave.open(str(wav_path), "rb") as wf:
        return int(round((wf.getnframes() / max(1, wf.getframerate())) * 1000))


def get_active_speech_duration_ms(wav_path: Path, threshold_db: float = -40.0) -> int:
    """Devuelve la duración de habla activa excluyendo silencios iniciales/finales."""
    import struct

    thresh = int(32768.0 * (10.0 ** (threshold_db / 20.0)))
    with wave.open(str(wav_path), "rb") as wf:
        nch = wf.getnchannels()
        sw = wf.getsampwidth()
        rate = max(1, wf.getframerate())
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)
    if sw != 2 or nframes == 0:
        return int(round((nframes / rate) * 1000))
    samples = struct.unpack(f"<{nframes * nch}h", raw)
    step = max(1, nch)
    first = -1
    last = -1
    for i in range(0, nframes):
        frame = samples[i * step : (i + 1) * step]
        if max(abs(s) for s in frame) >= thresh:
            if first == -1:
                first = i
            last = i
    if first == -1 or last < first:
        return int(round((nframes / rate) * 1000))
    return int(round(((last - first + 1) / rate) * 1000))


def evaluate_qa_thresholds(
    *,
    lane: str,
    hypothesis_text: str,
    expected_kana: str,
    duration_ms: int,
    g2p_fn: Callable[[str], str] | None = None,
) -> dict[str, Any]:
    """Evalúa umbrales obligatorios de Kana-CER y s/mora."""
    cer = compute_kana_cer(hypothesis_text, expected_kana, g2p_fn=g2p_fn)
    moras = max(1, count_moras(expected_kana))
    sec_per_mora = (duration_ms / 1000.0) / moras

    if lane == "B_vocab_sentence":
        ok_cer = cer <= LANE_B_MAX_CER
        max_spm = LANE_B_MAX_SEC_PER_MORA if moras >= 4 else 0.55
        ok_pace = LANE_B_MIN_SEC_PER_MORA <= sec_per_mora <= max_spm
        passed = ok_cer and ok_pace
    elif lane == "C_dialogue":
        ok_cer = cer < LANE_C_MAX_CER
        ok_pace = True
        passed = ok_cer
    else:
        ok_cer = True
        ok_pace = True
        passed = True

    return {
        "passed": passed,
        "kana_cer": round(cer, 6),
        "moras": moras,
        "sec_per_mora": round(sec_per_mora, 4),
        "ok_cer": ok_cer,
        "ok_pace": ok_pace,
        "hypothesis": hypothesis_text,
    }


def rewrite_conflicting_tokens_to_kana(
    tts_input: str,
    expected_kana: str,
    hypothesis_text: str,
) -> str:
    """Reescribe solo la sección conflictiva a kana en ``tts_input`` (sin mutar ``display_text``)."""
    # Si hay un desajuste en el texto con kanji, usa la lectura canónica esperada como fallback seguro
    # del segmento que difiere; cuando no hay divergencia, preserva tts_input intacto.
    if compute_kana_cer(hypothesis_text, expected_kana) == 0.0:
        return tts_input
    return to_expected_kana(tts_input) if expected_kana == "" else expected_kana


def run_retry_ladder(
    *,
    row: dict[str, Any],
    base_seed: int,
    synth_fn: Callable[[str, int, str], Path],
    transcribe_fn: Callable[[Path, str], str],
    duration_fn: Callable[[Path], int] = get_wav_duration_ms,
) -> dict[str, Any]:
    """Escalera automática de máx. 4 intentos:

    1. ``seed + 1``
    2. ``seed + 2``
    3. Reescribir token conflictivo a kana en ``tts_input`` (``display_text`` intacto)
    4. Respaldo determinista de Carril A (VOICEVOX Nemo)
    """
    lane = row["lane"]
    expected = row.get("expected_kana") or ""
    tts_input = row.get("tts_input") or ""
    last_result: dict[str, Any] = {"passed": False, "attempt": 0, "strategy": "none"}

    plan: list[tuple[str, int, str]] = [
        ("irodori_seed_plus_1", base_seed + 1, "irodori"),
        ("irodori_seed_plus_2", base_seed + 2, "irodori"),
        ("kana_token_rewrite", base_seed + 2, "irodori_kana_retry"),
        ("lane_a_deterministic_fallback", base_seed, "voicevox_nemo"),
    ]

    for attempt_idx, (strategy, seed, backend) in enumerate(plan[:MAX_RETRY_ATTEMPTS], start=1):
        candidate_text = tts_input
        if strategy == "kana_token_rewrite":
            candidate_text = rewrite_conflicting_tokens_to_kana(
                tts_input,
                expected,
                str(last_result.get("hypothesis", "")),
            )
        wav_path = synth_fn(candidate_text, seed, backend)
        hyp = transcribe_fn(wav_path, lane)
        dur_ms = duration_fn(wav_path)
        qa = evaluate_qa_thresholds(
            lane=lane,
            hypothesis_text=hyp,
            expected_kana=expected,
            duration_ms=dur_ms,
        )
        qa["attempt"] = attempt_idx
        qa["strategy"] = strategy
        qa["backend"] = backend
        qa["wav_path"] = str(wav_path)
        qa["duration_ms"] = dur_ms
        qa["tts_input_used"] = candidate_text
        last_result = qa
        if qa["passed"]:
            return qa
    return last_result


class KotobaASRRouter:
    """Enruta Carril B (<15s) a faster-whisper y Carril C (>30s) a transformers."""

    def __init__(self, device: str = "cuda", compute_type: str = "float16") -> None:
        self.device = device
        self.compute_type = compute_type
        self._fw_model: Any = None
        self._hf_pipe: Any = None

    def _get_faster_whisper(self) -> Any:
        if self._fw_model is None:
            from faster_whisper import WhisperModel  # type: ignore[import-not-found]

            self._fw_model = WhisperModel(
                MODEL_FASTER_WHISPER,
                device=self.device,
                compute_type=self.compute_type,
            )
        return self._fw_model

    def _get_transformers_pipe(self) -> Any:
        if self._hf_pipe is None:
            import torch  # type: ignore[import-not-found]
            from transformers import pipeline  # type: ignore[import-not-found]

            dtype = torch.float16 if self.device == "cuda" else torch.float32
            device_arg = 0 if self.device == "cuda" else -1
            try:
                self._hf_pipe = pipeline(
                    "automatic-speech-recognition",
                    model=MODEL_TRANSFORMERS_WHISPER,
                    dtype=dtype,
                    device=device_arg,
                )
            except TypeError:
                self._hf_pipe = pipeline(
                    "automatic-speech-recognition",
                    model=MODEL_TRANSFORMERS_WHISPER,
                    torch_dtype=dtype,
                    device=device_arg,
                )
        return self._hf_pipe

    def transcribe(self, wav_path: Path, lane: str) -> str:
        import numpy as np  # type: ignore[import-not-found]

        proc = subprocess.run(
            ["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(wav_path), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
            check=True,
            capture_output=True,
        )
        audio_16k = np.frombuffer(proc.stdout, dtype=np.float32)

        if lane == "C_dialogue":
            pipe = self._get_transformers_pipe()
            out = pipe(
                {"raw": audio_16k, "sampling_rate": 16000},
                chunk_length_s=15,
                generate_kwargs={"language": "ja", "task": "transcribe"},
            )
            return str(out.get("text", "") if isinstance(out, dict) else out).strip()

        model = self._get_faster_whisper()
        segments, _info = model.transcribe(
            audio_16k,
            language="ja",
            chunk_length=15,
            condition_on_previous_text=False,
        )
        return "".join(seg.text for seg in segments).strip()


def master_to_opus(
    input_wav: Path,
    output_opus: Path,
    *,
    bitrate: str = "28k",
    dry_run: bool = False,
) -> list[str]:
    """Masteriza con ``ffmpeg`` a -16 LUFS, trim suave -45dB (+80ms), Opus mono 24 kHz."""
    output_opus.parent.mkdir(parents=True, exist_ok=True)
    # Trim suave por ambos extremos manteniendo 80 ms de margen (stop_silence / pad).
    af_filter = (
        "loudnorm=I=-16:TP=-1.5:LRA=11,"
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08:"
        "stop_periods=-1:stop_threshold=-45dB:stop_silence=0.08,"
        "adelay=80|80,apad=pad_dur=0.08"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(input_wav),
        "-af",
        af_filter,
        "-ac",
        "1",
        "-ar",
        "24000",
        "-c:a",
        "libopus",
        "-b:a",
        bitrate,
        str(output_opus),
    ]
    if not dry_run:
        subprocess.run(cmd, check=True)
    return cmd


def _probe_audio_duration_ms(media_path: Path) -> int:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(media_path),
    ]
    res = subprocess.run(cmd, check=True, capture_output=True, text=True)
    return int(round(float(res.stdout.strip()) * 1000))


def _load_manifest(manifest_path: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    with manifest_path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def _load_progress_turns(progress_path: Path) -> dict[str, list[dict[str, Any]]]:
    turns_by_id: dict[str, list[dict[str, Any]]] = {}
    if not progress_path.is_file():
        return turns_by_id
    with progress_path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
                if rec.get("id") and isinstance(rec.get("turns"), list):
                    turns_by_id[rec["id"]] = rec["turns"]
            except json.JSONDecodeError:
                continue
    return turns_by_id


def _decode_opus_padded_wav(opus_path: Path, out_wav: Path, pad_ms: int = 350) -> None:
    pad_s = pad_ms / 1000.0
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(opus_path),
            "-af",
            f"adelay={pad_ms}|{pad_ms},apad=pad_dur={pad_s:.3f}",
            "-ar",
            "16000",
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(out_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _audit_opus_clips(args: argparse.Namespace) -> int:
    import tempfile

    public_audio = REPO_ROOT / "public/audio"
    app_manifest = json.loads((REPO_ROOT / "src/audio/manifest.json").read_text(encoding="utf-8"))
    app_entries: dict[str, dict[str, Any]] = app_manifest.get("entries", {})
    rows_by_id = {r["id"]: r for r in _load_manifest(args.manifest)}

    batch_of: dict[str, str] = {}
    order_of: dict[str, int] = {}
    progress_file = REPO_ROOT / "output/tts/gemini_batch/progress.jsonl"
    if progress_file.is_file():
        for idx, line in enumerate(progress_file.read_text(encoding="utf-8").splitlines()):
            line = line.strip()
            if not line:
                continue
            rec = json.loads(line)
            if rec.get("id"):
                batch_of[rec["id"]] = str(rec.get("batch_id") or "")
                order_of[rec["id"]] = idx

    router = None if args.skip_asr else KotobaASRRouter(args.device, args.compute_type)
    opus_ids = [
        eid
        for eid, entry in app_entries.items()
        if str(entry.get("file") or "").endswith(".opus") and (public_audio / f"{eid}.opus").is_file()
    ]
    opus_ids.sort(key=lambda i: (batch_of.get(i, ""), order_of.get(i, 999999), i))

    results: list[dict[str, Any]] = []
    by_batch: dict[str, list[dict[str, Any]]] = {}

    with tempfile.TemporaryDirectory(prefix="shirube_qa_opus_") as tmpdir:
        tmp_wav = Path(tmpdir) / "probe.wav"
        for eid in opus_ids:
            opus_path = public_audio / f"{eid}.opus"
            row = rows_by_id.get(eid) or {}
            lane = str(row.get("lane") or "B_vocab_sentence")
            expected = str(row.get("expected_kana") or app_entries[eid].get("reading") or app_entries[eid].get("jp") or "")
            dur_ms = int(app_entries[eid].get("durationMs") or _probe_audio_duration_ms(opus_path))
            _decode_opus_padded_wav(opus_path, tmp_wav, pad_ms=350)
            hyp = router.transcribe(tmp_wav, "B_vocab_sentence") if router is not None else ""
            if lane == "A_mora":
                cer = compute_kana_cer(hyp, expected) if router is not None else 0.0
                ok_dur = 120 <= dur_ms <= 900
                passed = ok_dur and (cer == 0.0 if router is not None else True)
                rec = {
                    "id": eid,
                    "lane": lane,
                    "batch_id": batch_of.get(eid, ""),
                    "expected_kana": expected,
                    "hypothesis": hyp,
                    "kana_cer": round(cer, 4),
                    "duration_ms": dur_ms,
                    "passed": passed,
                    "failure_kind": None if passed else ("DURATION_OUT_OF_RANGE" if not ok_dur else "READ_MISMATCH"),
                }
            else:
                qa = evaluate_qa_thresholds(
                    lane="B_vocab_sentence",
                    hypothesis_text=hyp,
                    expected_kana=expected,
                    duration_ms=dur_ms,
                )
                cer = float(qa["kana_cer"])
                if qa["passed"]:
                    fkind = None
                elif cer >= 0.50:
                    fkind = "CRITICAL_SHIFT"
                elif not qa["ok_cer"]:
                    fkind = "READ_MISMATCH"
                else:
                    fkind = "PACE_OUTLIER"
                rec = {
                    **qa,
                    "id": eid,
                    "lane": lane,
                    "batch_id": batch_of.get(eid, ""),
                    "expected_kana": expected,
                    "duration_ms": dur_ms,
                    "failure_kind": fkind,
                }
            results.append(rec)
            bid = rec["batch_id"]
            if bid:
                by_batch.setdefault(bid, []).append(rec)

    shifted_ids: set[str] = set()
    for bid, group in by_batch.items():
        if len(group) < 2:
            continue
        for flag in detect_batch_shift(group):
            shifted_ids.add(str(flag["id"]))
    for rec in results:
        if rec["id"] in shifted_ids:
            rec["passed"] = False
            rec["failure_kind"] = "SHIFT_DETECTED"

    args.qa_report.parent.mkdir(parents=True, exist_ok=True)
    args.qa_report.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in results), encoding="utf-8")
    regen_path = args.qa_report.parent / "regen_queue.jsonl"
    regen = [r for r in results if not r["passed"]]
    regen_path.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in regen), encoding="utf-8")
    print(f"[qa_and_master --audit-opus] audited={len(results)}, failed={len(regen)}, shifts={len(shifted_ids)}, report={args.qa_report}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="QA ASR Kotoba-Whisper + masterización Opus.")
    parser.add_argument("--manifest", type=Path, default=REPO_ROOT / "output/tts/manifest.jsonl")
    parser.add_argument("--raw-dir", type=Path, default=REPO_ROOT / "output/tts/raw_wav")
    parser.add_argument("--progress", type=Path, default=None)
    parser.add_argument("--out-dir", type=Path, default=REPO_ROOT / "output/tts/mastered")
    parser.add_argument("--audio-manifest", type=Path, default=REPO_ROOT / "output/tts/audio_manifest.json")
    parser.add_argument("--qa-report", type=Path, default=REPO_ROOT / "output/tts/qa_report.jsonl")
    parser.add_argument("--bitrate", default="28k")
    parser.add_argument("--device", default="cuda")
    parser.add_argument("--compute-type", default="float16")
    parser.add_argument("--skip-asr", action="store_true")
    parser.add_argument("--audit-opus", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if args.audit_opus:
        return _audit_opus_clips(args)

    rows = _load_manifest(args.manifest)
    progress_path = args.progress or (args.raw_dir.parent / "progress.jsonl")
    turns_by_id = _load_progress_turns(progress_path)
    router = None if (args.skip_asr or args.dry_run) else KotobaASRRouter(args.device, args.compute_type)

    final_manifest: dict[str, dict[str, Any]] = {}
    qa_failures = 0
    mastered = 0

    args.qa_report.parent.mkdir(parents=True, exist_ok=True)
    with args.qa_report.open("w", encoding="utf-8") as report_fh:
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
            out_opus = args.out_dir / audio_path
            if args.dry_run:
                master_to_opus(raw_wav, out_opus, bitrate=args.bitrate, dry_run=True)
                final_manifest[eid] = {
                    "audio_path": audio_path,
                    "audio_hash": row["audio_hash"],
                    "duration_ms": 0,
                    "turns": turns,
                }
                mastered += 1
                continue

            if not raw_wav.is_file():
                qa_failures += 1
                report_fh.write(json.dumps({"id": eid, "lane": lane, "passed": False, "error": "missing_wav"}, ensure_ascii=False) + "\n")
                continue

            dur_ms = get_wav_duration_ms(raw_wav)
            if router is not None and lane in ("B_vocab_sentence", "C_dialogue"):
                expected = (
                    "".join(t.get("expected_kana", "") for t in (turns or []))
                    if lane == "C_dialogue" and turns
                    else row.get("expected_kana", "")
                )
                hyp = router.transcribe(raw_wav, lane)
                qa = evaluate_qa_thresholds(
                    lane=lane,
                    hypothesis_text=hyp,
                    expected_kana=expected,
                    duration_ms=dur_ms,
                )
                qa["id"] = eid
                qa["lane"] = lane
                report_fh.write(json.dumps(qa, ensure_ascii=False) + "\n")
                if not qa["passed"]:
                    qa_failures += 1

            master_to_opus(raw_wav, out_opus, bitrate=args.bitrate, dry_run=False)
            final_dur_ms = _probe_audio_duration_ms(out_opus)
            final_manifest[eid] = {
                "audio_path": audio_path,
                "audio_hash": row["audio_hash"],
                "duration_ms": final_dur_ms,
                "turns": turns,
            }
            mastered += 1

    args.audio_manifest.parent.mkdir(parents=True, exist_ok=True)
    args.audio_manifest.write_text(
        json.dumps(final_manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"[qa_and_master] OK -> mastered={mastered}, qa_failures={qa_failures}, "
        f"audio_manifest={args.audio_manifest}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
