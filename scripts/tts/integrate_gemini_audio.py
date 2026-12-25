#!/usr/bin/env python3
"""Integra los clips generados con Gemini 3.8 TTS (output/tts/gemini_batch/)
en public/audio/ y src/audio/manifest.json, reemplazando archivos legacy."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
BATCH_ROOT = REPO_ROOT / "output/tts/gemini_batch"
PROGRESS_PATH = BATCH_ROOT / "progress.jsonl"
DIALOGUES_PROGRESS_PATH = BATCH_ROOT / "dialogues_progress.jsonl"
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


def load_latest_progress(include_dialogues: bool = False) -> dict[str, dict[str, Any]]:
    records: dict[str, dict[str, Any]] = {}
    if PROGRESS_PATH.exists():
        for line in PROGRESS_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            rec = json.loads(line)
            records[rec["id"]] = rec
    if include_dialogues and DIALOGUES_PROGRESS_PATH.exists():
        for line in DIALOGUES_PROGRESS_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            rec = json.loads(line)
            records[rec["id"]] = rec
    if not records:
        raise FileNotFoundError(f"Sin registros en {PROGRESS_PATH}")
    return records


def load_qa_passed_ids(qa_audit_path: Path | None) -> set[str]:
    passed: set[str] = set()
    if qa_audit_path is None or not qa_audit_path.is_file():
        return passed
    for line in qa_audit_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        rec = json.loads(line)
        if rec.get("id") and rec.get("passed") is True:
            passed.add(str(rec["id"]))
    return passed


def main() -> int:
    parser = argparse.ArgumentParser(description="Integra clips Gemini 3.8 TTS en public/audio/ y src/audio/manifest.json")
    parser.add_argument("--qa-audit", type=Path, default=None, help="qa_audit.jsonl para promover passed=true a revisado-fuente")
    parser.add_argument("--include-dialogues", action="store_true", help="Integra también dialogues_progress.jsonl (Carril C con turns)")
    parser.add_argument("--rebuild-shards", action="store_true", help="Ejecuta npm run prepare:course tras actualizar manifest")
    args = parser.parse_args()

    PUBLIC_AUDIO.mkdir(parents=True, exist_ok=True)
    records = load_latest_progress(include_dialogues=args.include_dialogues)
    qa_passed = load_qa_passed_ids(args.qa_audit)
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    entries: dict[str, dict[str, Any]] = manifest.setdefault("entries", {})

    integrated = 0
    replaced_wav = 0
    created_entries = 0
    reviewed_count = 0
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
            "reading": "",
            "romaji": "",
        }
        if not existed:
            created_entries += 1

        for key in LEGACY_BUNDLE_KEYS:
            entry.pop(key, None)

        voice = rec.get("voice") or "ja-jp-csagent-8"
        model = rec.get("model") or "gemini-3.8-flash-tts"
        entry["id"] = item_id
        entry["display_text"] = rec.get("display_text") or entry.get("jp") or ""
        entry["file"] = f"public/audio/{item_id}.opus"
        entry["audio_path"] = f"audio/{item_id}.opus"
        entry["audio_hash"] = digest[:12]
        entry["sha256"] = digest
        entry["durationMs"] = int(rec.get("duration_ms") or 0)
        entry["origin"] = "sintesis-local"
        if item_id in qa_passed:
            entry["reviewStatus"] = "revisado-fuente"
            reviewed_count += 1
        else:
            entry["reviewStatus"] = "sin revisar"
        entry["license"] = f"Google Gemini 3.8 TTS ({voice} · Tokio 23 años · Opus 24kHz -16 LUFS)"
        entry["generatorNote"] = f"Gemini {model} · {voice} · 24kHz mono 28kbps Opus -16 LUFS"
        if isinstance(rec.get("turns"), list):
            entry["turns"] = rec["turns"]
        entries[item_id] = entry
        integrated += 1

    # Garantizar paridad de kana-sokuon (sin audio aislado).
    sokuon = entries.get("kana-sokuon") or {
        "id": "kana-sokuon",
        "jp": "っ",
        "reading": "っ",
        "romaji": "",
    }
    for key in LEGACY_BUNDLE_KEYS:
        sokuon.pop(key, None)
    sokuon["id"] = "kana-sokuon"
    sokuon["jp"] = "っ"
    sokuon["file"] = ""
    sokuon["audio_path"] = None
    sokuon["durationMs"] = 0
    sokuon["sha256"] = ""
    sokuon["origin"] = "ninguno"
    sokuon["reviewStatus"] = "sin revisar"
    sokuon["license"] = "Sin audio aislado (sokuon)"
    entries["kana-sokuon"] = sokuon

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
        f"INTEGRATED: {integrated} clips ({created_entries} entradas nuevas, {reviewed_count} revisado-fuente) | "
        f"replaced_wav={replaced_wav} | filesGeneratedCount={files_generated_count} | "
        f"entriesCount={len(entries)} | public/audio opus={opus_count}, wav={wav_count}"
    )

    if args.rebuild_shards:
        subprocess.run(["npm", "run", "prepare:course"], cwd=str(REPO_ROOT), check=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
