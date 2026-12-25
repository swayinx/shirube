#!/usr/bin/env python3
"""Integra los clips generados con Gemini 3.8 TTS (output/tts/gemini_batch/)
en public/audio/ y src/audio/manifest.json, reemplazando archivos legacy."""

from __future__ import annotations

import hashlib
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
BATCH_ROOT = REPO_ROOT / "output/tts/gemini_batch"
PROGRESS_PATH = BATCH_ROOT / "progress.jsonl"
PUBLIC_AUDIO = REPO_ROOT / "public/audio"
MANIFEST_PATH = REPO_ROOT / "src/audio/manifest.json"

LEGACY_BUNDLE_KEYS = (
    "bundleUrl",
    "bundleEntry",
    "apackOpusUrl",
    "apackAacUrl",
    "apackEntry",
    "apackSha256",
    "apackPackId",
)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load_latest_progress() -> dict[str, dict[str, Any]]:
    if not PROGRESS_PATH.exists():
        raise FileNotFoundError(f"No existe {PROGRESS_PATH}")
    records: dict[str, dict[str, Any]] = {}
    for line in PROGRESS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        rec = json.loads(line)
        records[rec["id"]] = rec
    return records


def main() -> int:
    PUBLIC_AUDIO.mkdir(parents=True, exist_ok=True)
    records = load_latest_progress()
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    entries: dict[str, dict[str, Any]] = manifest.setdefault("entries", {})

    integrated = 0
    replaced_wav = 0
    created_entries = 0
    missing_src: list[str] = []

    for item_id, rec in records.items():
        src = BATCH_ROOT / rec["audio_file"]
        if not src.exists() or src.stat().st_size == 0:
            missing_src.append(item_id)
            continue

        dest = PUBLIC_AUDIO / f"{item_id}.opus"
        shutil.copy2(src, dest)

        old_wav = PUBLIC_AUDIO / f"{item_id}.wav"
        if old_wav.exists():
            old_wav.unlink()
            replaced_wav += 1

        digest = sha256_file(dest)
        existed = item_id in entries
        entry = entries.get(item_id) or {
            "id": item_id,
            "jp": rec.get("display_text") or "",
            "reading": rec.get("tts_input") or "",
            "romaji": "",
        }
        if not existed:
            created_entries += 1

        for key in LEGACY_BUNDLE_KEYS:
            entry.pop(key, None)

        voice = rec.get("voice") or "ja-jp-csagent-8"
        model = rec.get("model") or "gemini-3.8-flash-tts"
        entry["id"] = item_id
        entry["file"] = f"public/audio/{item_id}.opus"
        entry["audio_path"] = f"audio/{item_id}.opus"
        entry["audio_hash"] = digest[:12]
        entry["sha256"] = digest
        entry["durationMs"] = int(rec.get("duration_ms") or 0)
        entry["origin"] = "sintesis-local"
        entry["reviewStatus"] = "sin revisar"
        entry["license"] = f"Google Gemini 3.8 TTS ({voice} · Tokio 23 años · Opus 24kHz -16 LUFS)"
        entry["generatorNote"] = f"Gemini {model} · {voice} · 24kHz mono 28kbps Opus -16 LUFS"
        entries[item_id] = entry
        integrated += 1

    if missing_src:
        raise RuntimeError(f"Faltan {len(missing_src)} archivos fuente en {BATCH_ROOT}: {missing_src[:10]}")

    files_generated_count = 0
    for entry in entries.values():
        fpath = (entry.get("file") or "").strip()
        if fpath and (REPO_ROOT / fpath).is_file():
            files_generated_count += 1

    manifest["generatedAt"] = datetime.now(timezone.utc).isoformat()
    manifest["filesGeneratedCount"] = files_generated_count
    manifest["newlyWrittenInLastRun"] = integrated
    manifest["entriesCount"] = len(entries)

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    opus_count = sum(1 for p in PUBLIC_AUDIO.iterdir() if p.is_file() and p.suffix == ".opus")
    wav_count = sum(1 for p in PUBLIC_AUDIO.iterdir() if p.is_file() and p.suffix == ".wav")
    print(
        f"INTEGRATED: {integrated} clips ({created_entries} entradas nuevas) | "
        f"replaced_wav={replaced_wav} | filesGeneratedCount={files_generated_count} | "
        f"entriesCount={len(entries)} | public/audio opus={opus_count}, wav={wav_count}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
