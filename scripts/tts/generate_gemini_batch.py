#!/usr/bin/env python3
"""Generador por lotes reanudable de audio japonés con Gemini 3.8 TTS.

Empaqueta múltiples ítems con ``<long pause>`` usando ``speechMetadata.style``
(sin meter instrucciones en ``text``), deduplica por ``(lane, speaker, tts_input)``,
separa por silencio con validación de duración y masteriza a Opus -16 LUFS.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.text_normalizer import count_moras  # noqa: E402
MANIFEST_PATH = REPO_ROOT / "output/tts/manifest.jsonl"
SHARDS_DIR = REPO_ROOT / "src/generated/stage-shards"
OUT_ROOT = REPO_ROOT / "output/tts/gemini_batch"
RAW_DIR = OUT_ROOT / "raw_batches"
AUDIO_DIR = OUT_ROOT / "audio"
PROGRESS_PATH = OUT_ROOT / "progress.jsonl"
FAILED_SPLITS_PATH = OUT_ROOT / "failed_splits.jsonl"
BATCH_LOG_PATH = OUT_ROOT / "batches.jsonl"
SECRETS_PATH = Path.home() / ".config/secrets/gemini-aistudio.env"

STAGES_ORDER = ["Fundamentos", "N5", "N4", "N3", "N2", "N1"]
DEFAULT_VOICE = "ja-jp-csagent-8"
DEFAULT_RPM_SLEEP_S = 22.0
SHORT_CHAR_LIMIT = 12

STYLE_BY_KIND = {
    "A_mora": "Calm, clear, crisp isolated syllable articulation",
    "B_short": "Warm, gentle, relaxed, clear natural pace",
    "B_sentence": "Warm, gentle, relaxed, natural conversational clarity",
}

DURATION_BOUNDS = {
    "A_mora": (0.10, 2.00),
    "B_short": (0.09, 4.50),
    "B_sentence": (0.25, 15.00),
}

NOISE_CANDIDATES = (-36, -34, -38, -32, -40)
MIN_SIL_CANDIDATES = (1.10, 0.95, 0.85, 0.75, 0.65, 0.55)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def load_api_key(env_var: str = "GEMINI_API_KEY") -> str:
    env_key = os.environ.get(env_var, "").strip()
    if env_key:
        return env_key
    if not SECRETS_PATH.exists():
        raise FileNotFoundError(f"No se encontró {SECRETS_PATH}")
    for line in SECRETS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            if k.strip() == env_var:
                key = v.strip().strip('"').strip("'")
                if key:
                    return key
    raise ValueError(f"{env_var} vacío en {SECRETS_PATH}")


def load_manifest() -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    rows: list[dict[str, Any]] = []
    by_id: dict[str, dict[str, Any]] = {}
    for line in MANIFEST_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        item = json.loads(line)
        rows.append(item)
        by_id[item["id"]] = item
    return rows, by_id


def collect_stage_ids(stage: str, by_id: dict[str, dict[str, Any]]) -> list[str]:
    shard_path = SHARDS_DIR / f"catalog-{stage}.json"
    if not shard_path.exists():
        return []
    data = json.loads(shard_path.read_text(encoding="utf-8"))
    found: list[str] = []
    seen: set[str] = set()

    def walk(obj: Any) -> None:
        if isinstance(obj, str):
            if obj in by_id and obj not in seen:
                seen.add(obj)
                found.append(obj)
        elif isinstance(obj, list):
            for el in obj:
                walk(el)
        elif isinstance(obj, dict):
            for val in obj.values():
                walk(val)

    walk(data)
    return found


def build_stage_map(rows: list[dict[str, Any]], by_id: dict[str, dict[str, Any]]) -> tuple[list[str], dict[str, str]]:
    ordered: list[str] = []
    stage_of: dict[str, str] = {}
    for st in STAGES_ORDER:
        for item_id in collect_stage_ids(st, by_id):
            if item_id not in stage_of:
                stage_of[item_id] = st
                ordered.append(item_id)
    for st in STAGES_ORDER:
        audio_shard = SHARDS_DIR / f"audio-{st}.json"
        if not audio_shard.exists():
            continue
        data = json.loads(audio_shard.read_text(encoding="utf-8"))
        entries = data.get("entries") or {}
        if not isinstance(entries, dict):
            continue
        for item_id in entries:
            row = by_id.get(item_id)
            if not row or item_id in stage_of or not row.get("audio_path") or row["lane"] == "C_dialogue":
                continue
            stage_of[item_id] = st
            ordered.append(item_id)
    for r in rows:
        item_id = r["id"]
        if item_id in stage_of or not r.get("audio_path") or r["lane"] == "C_dialogue":
            continue
        low = item_id.lower()
        if item_id.startswith(("vowel-", "kana-", "fund-")):
            st = "Fundamentos"
        elif "n5" in low:
            st = "N5"
        elif "n4" in low:
            st = "N4"
        elif "n3" in low:
            st = "N3"
        elif "n2" in low:
            st = "N2"
        elif "n1" in low:
            st = "N1"
        else:
            st = "Otros"
        stage_of[item_id] = st
        ordered.append(item_id)
    return ordered, stage_of


def load_progress() -> dict[str, dict[str, Any]]:
    done: dict[str, dict[str, Any]] = {}
    if not PROGRESS_PATH.exists():
        return done
    for line in PROGRESS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        rec = json.loads(line)
        done[rec["id"]] = rec
    return done


def append_jsonl(path: Path, records: list[dict[str, Any]]) -> None:
    if not records:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as fh:
        for rec in records:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")


def item_kind(item: dict[str, Any]) -> str:
    if item["lane"] == "A_mora":
        return "A_mora"
    txt = (item.get("tts_input") or item.get("display_text") or "").strip()
    return "B_short" if len(txt) <= SHORT_CHAR_LIMIT else "B_sentence"


def item_tts_text(item: dict[str, Any]) -> str:
    return (item.get("tts_input") or item.get("display_text") or "").strip()


def batch_hash_id(stage: str, kind: str, ids: list[str]) -> str:
    digest = hashlib.sha256("|".join(ids).encode("utf-8")).hexdigest()[:10]
    return f"{stage}_{kind}_{len(ids)}_{digest}"


def chunk_items(items: list[dict[str, Any]], size: int) -> list[list[dict[str, Any]]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def call_gemini_tts(api_key: str, model: str, text: str, style: str, voice: str = DEFAULT_VOICE) -> tuple[bytes, str, dict[str, Any]]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {
                        "text": text,
                        "speechMetadata": {"style": style},
                    }
                ],
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice},
                }
            },
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:1500]
        if exc.code == 429:
            raise QuotaExhaustedError(f"HTTP 429 ({model}): {body}") from exc
        raise RuntimeError(f"HTTP {exc.code} ({model}): {body}") from exc

    candidates = data.get("candidates") or []
    if not candidates:
        raise RuntimeError(f"Sin candidates ({model}): {json.dumps(data, ensure_ascii=False)[:800]}")
    parts = (candidates[0].get("content") or {}).get("parts") or []
    for part in parts:
        inline = part.get("inlineData") or part.get("inline_data")
        if inline and inline.get("data"):
            audio_bytes = base64.b64decode(inline["data"])
            mime = inline.get("mimeType") or inline.get("mime_type") or "audio/L16;rate=24000"
            return audio_bytes, mime, data.get("usageMetadata") or {}
    raise RuntimeError(f"Sin inlineData de audio ({model}): {json.dumps(data, ensure_ascii=False)[:800]}")


class QuotaExhaustedError(RuntimeError):
    """Lanzado ante HTTP 429 para guardar progreso y salir limpiamente."""


def parse_sample_rate(mime_type: str, default: int = 24000) -> int:
    match = re.search(r"rate=(\d+)", mime_type)
    return int(match.group(1)) if match else default


def write_wav_normalized(audio_bytes: bytes, mime_type: str, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    lower = mime_type.lower()
    if "l16" in lower or "pcm" in lower:
        rate = parse_sample_rate(mime_type, 24000)
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(rate)
            wf.writeframes(audio_bytes)
        out_path.write_bytes(buf.getvalue())
        return
    ext = ".wav" if "wav" in lower else ".mp3" if "mpeg" in lower or "mp3" in lower else ".bin"
    tmp_path = out_path.with_suffix(f".raw{ext}")
    tmp_path.write_bytes(audio_bytes)
    try:
        if ext == ".wav":
            tmp_path.replace(out_path)
        else:
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(tmp_path), "-ar", "24000", "-ac", "1", str(out_path)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
    finally:
        if tmp_path.exists():
            tmp_path.unlink()


def probe_duration_s(media_path: Path) -> float:
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    val = proc.stdout.strip()
    return float(val) if val else 0.0


def detect_speech_segments(wav_path: Path, total_dur: float, noise_db: int, min_silence_s: float) -> list[tuple[float, float]]:
    proc = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(wav_path),
            "-af",
            f"silencedetect=noise={noise_db}dB:d={min_silence_s}",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    silences: list[tuple[float, float]] = []
    cur_start: float | None = None
    for line in proc.stderr.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.]+)", line)
        if m_start:
            cur_start = float(m_start.group(1))
            continue
        m_end = re.search(r"silence_end:\s*([0-9.]+)", line)
        if m_end and cur_start is not None:
            silences.append((cur_start, float(m_end.group(1))))
            cur_start = None
    if cur_start is not None:
        silences.append((cur_start, total_dur))

    segments: list[tuple[float, float]] = []
    pos = 0.0
    for s_start, s_end in silences:
        if s_start - pos >= 0.08:
            segments.append((pos, s_start))
        pos = s_end
    if total_dur - pos >= 0.08:
        segments.append((pos, total_dur))
    return segments


def pearson_r(xs: list[float], ys: list[float]) -> float:
    n = len(xs)
    if n < 2 or len(ys) != n:
        return 1.0
    mx = sum(xs) / n
    my = sum(ys) / n
    vx = sum((x - mx) ** 2 for x in xs)
    vy = sum((y - my) ** 2 for y in ys)
    if vx <= 1e-12 or vy <= 1e-12:
        return 1.0
    cov = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    return cov / math.sqrt(vx * vy)


def validate_segments_against_items(
    batch_items: list[dict[str, Any]], durs: list[float]
) -> tuple[bool, dict[str, Any]]:
    """Valida s/mora por ítem y correlación de Pearson para prevenir desalineación silenciosa."""
    moras_list = [max(1, count_moras(it.get("expected_kana") or item_tts_text(it))) for it in batch_items]
    bad_pace: list[dict[str, Any]] = []
    for it, m, d in zip(batch_items, moras_list, durs):
        spm = d / m
        lo, hi = (0.06, 0.45) if m >= 5 else (0.05, 0.65)
        if spm < lo or spm > hi:
            bad_pace.append({"id": it.get("id"), "moras": m, "dur_s": round(d, 3), "spm": round(spm, 3)})
    if bad_pace:
        return False, {"reason": "item_pace_out_of_bounds", "bad_items": bad_pace[:5]}

    if len(batch_items) >= 10:
        mean_m = sum(moras_list) / len(moras_list)
        std_m = math.sqrt(sum((m - mean_m) ** 2 for m in moras_list) / len(moras_list))
        if std_m >= 1.0:
            r_val = pearson_r([float(m) for m in moras_list], durs)
            if r_val < 0.65:
                return False, {"reason": "low_duration_mora_correlation", "pearson_r": round(r_val, 3), "std_moras": round(std_m, 3)}
            return True, {"pearson_r": round(r_val, 3)}
    return True, {}


def find_exact_segments(
    wav_path: Path, expected: int, kind: str, batch_items: list[dict[str, Any]] | None = None
) -> tuple[list[tuple[float, float]] | None, dict[str, Any]]:
    total_dur = probe_duration_s(wav_path)
    min_d, max_d = DURATION_BOUNDS[kind]
    best_debug: dict[str, Any] = {"expected": expected, "total_dur_s": round(total_dur, 3), "attempts": []}

    for noise_db in NOISE_CANDIDATES:
        for min_sil in MIN_SIL_CANDIDATES:
            segs = detect_speech_segments(wav_path, total_dur, noise_db=noise_db, min_silence_s=min_sil)
            if len(segs) == expected:
                durs = [e - s for s, e in segs]
                bad = [round(d, 3) for d in durs if d < min_d or d > max_d]
                if not bad:
                    extra_meta: dict[str, Any] = {}
                    if batch_items and kind != "A_mora":
                        ok_align, extra_meta = validate_segments_against_items(batch_items, durs)
                        if not ok_align:
                            best_debug["attempts"].append(
                                {"noise_db": noise_db, "min_sil": min_sil, "count": len(segs), **extra_meta}
                            )
                            continue
                    return segs, {
                        "noise_db": noise_db,
                        "min_sil": min_sil,
                        "total_dur_s": round(total_dur, 3),
                        "min_seg_s": round(min(durs), 3),
                        "max_seg_s": round(max(durs), 3),
                        **extra_meta,
                    }
                best_debug["attempts"].append(
                    {"noise_db": noise_db, "min_sil": min_sil, "count": len(segs), "out_of_bounds": bad[:6]}
                )
            elif len(best_debug["attempts"]) < 12:
                best_debug["attempts"].append({"noise_db": noise_db, "min_sil": min_sil, "count": len(segs)})
    return None, best_debug


def master_segment_to_opus(
    raw_wav: Path, start_s: float, end_s: float, total_dur: float, out_opus: Path
) -> float:
    out_opus.parent.mkdir(parents=True, exist_ok=True)
    pad_start = max(0.0, start_s - 0.05)
    pad_end = min(total_dur, end_s + 0.07)
    af_trim_norm = (
        "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB:start_silence=0.08,"
        "areverse,"
        "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB:start_silence=0.08,"
        "areverse,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-ss",
        f"{pad_start:.3f}",
        "-to",
        f"{pad_end:.3f}",
        "-i",
        str(raw_wav),
        "-af",
        af_trim_norm,
        "-ar",
        "24000",
        "-ac",
        "1",
        "-c:a",
        "libopus",
        "-b:a",
        "28k",
        str(out_opus),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    dur = probe_duration_s(out_opus)
    if dur < 0.06:
        cmd_fallback = [
            "ffmpeg",
            "-y",
            "-ss",
            f"{pad_start:.3f}",
            "-to",
            f"{pad_end:.3f}",
            "-i",
            str(raw_wav),
            "-af",
            "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar",
            "24000",
            "-ac",
            "1",
            "-c:a",
            "libopus",
            "-b:a",
            "28k",
            str(out_opus),
        ]
        subprocess.run(cmd_fallback, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        dur = probe_duration_s(out_opus)
    return dur


def default_batch_size(kind: str, override: int | None) -> int:
    if override and override > 0:
        return override
    if kind == "A_mora":
        return 35
    if kind == "B_short":
        return 35
    return 20


def load_failed_splits() -> list[dict[str, Any]]:
    if not FAILED_SPLITS_PATH.exists():
        return []
    out: list[dict[str, Any]] = []
    for line in FAILED_SPLITS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            out.append(json.loads(line))
    return out


def master_batch(
    raw_wav: Path,
    batch_items: list[dict[str, Any]],
    segs: list[tuple[float, float]],
    total_dur: float,
    model: str,
    stage: str,
    kind: str,
    batch_id: str,
    aliases_by_canon: dict[str, list[dict[str, Any]]],
    stage_of: dict[str, str],
    voice: str = DEFAULT_VOICE,
) -> tuple[list[dict[str, Any]], int]:
    records: list[dict[str, Any]] = []
    alias_count = 0

    def _job(item: dict[str, Any], seg: tuple[float, float]) -> tuple[dict[str, Any], float, Path]:
        out_opus = AUDIO_DIR / f"{item['id']}.opus"
        dur = master_segment_to_opus(raw_wav, seg[0], seg[1], total_dur, out_opus)
        return item, dur, out_opus

    with ThreadPoolExecutor(max_workers=6) as pool:
        futs = [pool.submit(_job, item, seg) for item, seg in zip(batch_items, segs)]
        for fut in as_completed(futs):
            item, dur, out_opus = fut.result()
            rec = {
                "id": item["id"],
                "stage": stage_of.get(item["id"], stage),
                "lane": item["lane"],
                "kind": kind,
                "display_text": item["display_text"],
                "tts_input": item_tts_text(item),
                "model": model,
                "voice": voice,
                "audio_file": f"audio/{out_opus.name}",
                "duration_ms": int(round(dur * 1000)),
                "batch_id": batch_id,
                "alias_of": None,
                "created_at": utc_now(),
            }
            records.append(rec)
            for alias in aliases_by_canon.get(item["id"], []):
                alias_opus = AUDIO_DIR / f"{alias['id']}.opus"
                shutil.copy2(out_opus, alias_opus)
                records.append(
                    {
                        "id": alias["id"],
                        "stage": stage_of.get(alias["id"], stage),
                        "lane": alias["lane"],
                        "kind": item_kind(alias),
                        "display_text": alias["display_text"],
                        "tts_input": item_tts_text(alias),
                        "model": model,
                        "voice": voice,
                        "audio_file": f"audio/{alias_opus.name}",
                        "duration_ms": int(round(dur * 1000)),
                        "batch_id": batch_id,
                        "alias_of": item["id"],
                        "created_at": utc_now(),
                    }
                )
                alias_count += 1
    return records, alias_count


def main() -> int:
    parser = argparse.ArgumentParser(description="Generador por lotes Gemini 3.8 TTS para Shirube")
    parser.add_argument("--stage", default="Fundamentos", choices=[*STAGES_ORDER, "all"])
    parser.add_argument("--lane", default="all", choices=["A_mora", "B_vocab_sentence", "all"])
    parser.add_argument("--kind", default="all", choices=["A_mora", "B_short", "B_sentence", "all"])
    parser.add_argument(
        "--model",
        default="gemini-3.8-flash-tts",
        choices=["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"],
    )
    parser.add_argument("--voice", default=DEFAULT_VOICE)
    parser.add_argument("--api-key-env", default="GEMINI_API_KEY")
    parser.add_argument("--max-requests", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=None)
    parser.add_argument("--rpm-sleep", type=float, default=DEFAULT_RPM_SLEEP_S)
    parser.add_argument("--only-ids", type=Path, default=None, help="Archivo .jsonl o texto plano (1 ID por línea) para regenerar solo esos IDs")
    parser.add_argument("--resplit-only", action="store_true")
    args = parser.parse_args()

    only_ids: set[str] | None = None
    if args.only_ids:
        only_ids = set()
        for line in args.only_ids.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            if line.startswith("{"):
                obj = json.loads(line)
                if obj.get("id"):
                    only_ids.add(str(obj["id"]))
            else:
                only_ids.add(line)

    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    rows, by_id = load_manifest()
    ordered_ids, stage_of = build_stage_map(rows, by_id)
    progress = load_progress()

    # Mapa global de deduplicación: (lane, speaker, tts_input) -> canonical item
    canon_by_key: dict[tuple[str, str, str], dict[str, Any]] = {}
    aliases_by_canon: dict[str, list[dict[str, Any]]] = {}
    canon_ids_ordered: list[str] = []

    for item_id in ordered_ids:
        item = by_id[item_id]
        if not item.get("audio_path") or item["lane"] == "C_dialogue":
            continue
        key = (item["lane"], item.get("speaker") or "A", item_tts_text(item))
        if key not in canon_by_key:
            canon_by_key[key] = item
            aliases_by_canon[item_id] = []
            canon_ids_ordered.append(item_id)
        else:
            aliases_by_canon[canon_by_key[key]["id"]].append(item)

    # Modo --resplit-only: reintenta cortar raw_batches existentes sin gastar RPD
    if args.resplit_only:
        pending_failed = load_failed_splits()
        repaired = 0
        still_failed: list[dict[str, Any]] = []
        for entry in pending_failed:
            bid = entry["batch_id"]
            raw_wav = RAW_DIR / f"{bid}.wav"
            ids = entry["item_ids"]
            if all(i in progress for i in ids):
                continue
            if not raw_wav.exists():
                still_failed.append(entry)
                continue
            batch_items = [by_id[i] for i in ids]
            kind = entry["kind"]
            segs, meta = find_exact_segments(raw_wav, len(batch_items), kind, batch_items=batch_items)
            if segs is None:
                entry["debug"] = meta
                still_failed.append(entry)
                print(f"[RESPLIT FAIL] {bid} -> {meta.get('attempts', [])[:4]}")
                continue
            total_dur = probe_duration_s(raw_wav)
            recs, alias_cnt = master_batch(
                raw_wav, batch_items, segs, total_dur, entry["model"], entry["stage"], kind, bid, aliases_by_canon, stage_of, voice=entry.get("voice", args.voice)
            )
            append_jsonl(PROGRESS_PATH, recs)
            for r in recs:
                progress[r["id"]] = r
            repaired += len(recs)
            print(f"[RESPLIT OK] {bid} -> {len(batch_items)} canónicos + {alias_cnt} aliases | {meta}")
        FAILED_SPLITS_PATH.write_text(
            "".join(json.dumps(e, ensure_ascii=False) + "\n" for e in still_failed),
            encoding="utf-8",
        )
        print(f"RESPLIT SUMMARY: repaired_clips={repaired}, remaining_failed_batches={len(still_failed)}")
        return 0

    # Planificar lotes pendientes en orden pedagógico
    target_stages = STAGES_ORDER + ["Otros"] if args.stage == "all" else [args.stage]
    kind_order = ["A_mora", "B_short", "B_sentence"]
    planned_batches: list[tuple[str, str, list[dict[str, Any]]]] = []

    for st in target_stages:
        for kind in kind_order:
            group: list[dict[str, Any]] = []
            for item_id in canon_ids_ordered:
                item = by_id[item_id]
                if stage_of.get(item_id) != st:
                    continue
                if args.lane != "all" and item["lane"] != args.lane:
                    continue
                if args.kind != "all" and kind != args.kind:
                    continue
                if item_kind(item) != kind:
                    continue
                if only_ids is not None:
                    if item_id not in only_ids:
                        continue
                elif item_id in progress:
                    continue
                group.append(item)
            if not group:
                continue
            bsize = default_batch_size(kind, args.batch_size)
            for ch in chunk_items(group, bsize):
                planned_batches.append((st, kind, ch))

    if not planned_batches:
        print("No hay lotes pendientes para los filtros seleccionados.")
        return 0

    api_key = load_api_key(args.api_key_env)
    requests_sent = 0
    total_new_clips = 0
    total_new_aliases = 0
    failed_batches = 0

    print(
        f"Plan: {len(planned_batches)} lotes pendientes | model={args.model} | "
        f"max_requests={args.max_requests} | already_done={len(progress)}"
    )

    for idx, (st, kind, batch_items) in enumerate(planned_batches):
        if requests_sent >= args.max_requests:
            break
        ids = [it["id"] for it in batch_items]
        bid = batch_hash_id(st, kind, ids)
        raw_wav = RAW_DIR / f"{bid}.wav"
        texts = [item_tts_text(it) for it in batch_items]
        separator = " <long pause> " if kind == "A_mora" else " <long pause> <long pause> "
        joined_text = separator.join(texts)
        style = STYLE_BY_KIND[kind]

        if raw_wav.exists() and raw_wav.stat().st_size > 10_000:
            mime = "audio/wav"
            usage = {}
            print(f"[{idx+1}] REUSE {bid} ({len(batch_items)} ítems)")
        else:
            if requests_sent > 0 and args.rpm_sleep > 0:
                print(f"    esperando {args.rpm_sleep:.0f}s (control 3 RPM)...")
                time.sleep(args.rpm_sleep)
            try:
                audio_b, mime, usage = call_gemini_tts(api_key, args.model, joined_text, style, args.voice)
                requests_sent += 1
            except QuotaExhaustedError as exc:
                print(f"[STOP 429] {exc}")
                print(
                    f"SUMMARY: requests_sent={requests_sent}, new_clips={total_new_clips}, "
                    f"aliases={total_new_aliases}, failed_batches={failed_batches}, total_done={len(progress)}"
                )
                return 0
            write_wav_normalized(audio_b, mime, raw_wav)

        total_dur = probe_duration_s(raw_wav)
        segs, meta = find_exact_segments(raw_wav, len(batch_items), kind, batch_items=batch_items)
        if segs is None:
            failed_batches += 1
            fail_rec = {
                "batch_id": bid,
                "stage": st,
                "kind": kind,
                "model": args.model,
                "voice": args.voice,
                "count": len(batch_items),
                "item_ids": ids,
                "texts": texts,
                "raw_wav": str(raw_wav.relative_to(OUT_ROOT)),
                "debug": meta,
                "created_at": utc_now(),
            }
            append_jsonl(FAILED_SPLITS_PATH, [fail_rec])
            append_jsonl(
                BATCH_LOG_PATH,
                [{"batch_id": bid, "stage": st, "kind": kind, "model": args.model, "status": "split_mismatch", "count": len(batch_items), "raw_dur_s": round(total_dur, 2), "usage": usage, "created_at": utc_now()}],
            )
            print(f"[SPLIT MISMATCH] {bid} ({total_dur:.2f}s) esperado={len(batch_items)} | attempts={meta.get('attempts', [])[:4]}")
            if failed_batches >= 2:
                print("[SAFETY STOP] 2 lotes con split_mismatch; detengo antes de gastar más RPD.")
                break
            continue

        recs, alias_cnt = master_batch(
            raw_wav, batch_items, segs, total_dur, args.model, st, kind, bid, aliases_by_canon, stage_of, voice=args.voice
        )
        append_jsonl(PROGRESS_PATH, recs)
        for r in recs:
            progress[r["id"]] = r
        append_jsonl(
            BATCH_LOG_PATH,
            [{"batch_id": bid, "stage": st, "kind": kind, "model": args.model, "status": "ok", "count": len(batch_items), "aliases": alias_cnt, "raw_dur_s": round(total_dur, 2), "split": meta, "usage": usage, "created_at": utc_now()}],
        )
        total_new_clips += len(recs)
        total_new_aliases += alias_cnt
        print(
            f"[OK] {bid} ({total_dur:.2f}s, {args.model}) -> "
            f"{len(batch_items)} canónicos + {alias_cnt} aliases | {meta}"
        )

    print(
        f"SUMMARY: requests_sent={requests_sent}, new_clips={total_new_clips}, "
        f"aliases={total_new_aliases}, failed_batches={failed_batches}, total_done={len(progress)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
