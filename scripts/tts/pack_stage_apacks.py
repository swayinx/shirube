#!/usr/bin/env python3
"""Orquestador de empaquetado dual-codec .apack (Opus + AAC-LC) por etapa.

Agrupa los clips `.opus` de `public/audio/` por etapa (`Fundamentos`, `N5`..`N1`),
transcodifica a AAC-LC 48 kbps mono 24 kHz (`.m4a`) con `ffmpeg`, invoca
`scripts/build-apack-bundles.py --verify` y actualiza `src/audio/manifest.json`
con `apackOpusUrl`, `apackAacUrl`, `apackOpusSha256`, `apackAacSha256`, `apackEntry`
y `apackPackId`.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
PUBLIC_AUDIO = REPO_ROOT / "public/audio"
PACKS_DIR = PUBLIC_AUDIO / "packs"
MANIFEST_PATH = REPO_ROOT / "src/audio/manifest.json"
SHARDS_DIR = REPO_ROOT / "src/generated/stage-shards"
BUILDER = REPO_ROOT / "scripts/build-apack-bundles.py"

STAGES = ("Fundamentos", "N5", "N4", "N3", "N2", "N1")
MAX_PACK_BYTES = 24 * 1024 * 1024


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load_stage_membership() -> dict[str, str]:
    owner: dict[str, str] = {}
    for stage in STAGES:
        p = SHARDS_DIR / f"audio-{stage}.json"
        if not p.is_file():
            continue
        data = json.loads(p.read_text(encoding="utf-8"))
        entries = data.get("entries", data)
        if isinstance(entries, dict):
            for eid in entries:
                owner.setdefault(eid, stage)
    return owner


def transcode_opus_to_m4a(opus_path: Path, m4a_path: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(opus_path),
            "-ar",
            "24000",
            "-ac",
            "1",
            "-c:a",
            "aac",
            "-b:a",
            "48k",
            "-movflags",
            "+faststart",
            str(m4a_path),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def run_apack_builder(input_dir: Path, codec: str, out_dir: Path, pack_id: str) -> tuple[Path, str]:
    proc = subprocess.run(
        [
            sys.executable,
            str(BUILDER),
            "--input",
            str(input_dir),
            "--codec",
            codec,
            "--output",
            str(out_dir),
            "--pack-id",
            pack_id,
            "--max-bytes",
            str(MAX_PACK_BYTES),
            "--verify",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    meta = json.loads(proc.stdout)
    packs = meta.get("packs") or []
    if not packs:
        raise RuntimeError(f"build-apack-bundles.py no emitió packs para {pack_id} ({codec})")
    pack_info = packs[0]
    pack_file = out_dir / pack_info["file"]
    if not pack_file.is_file():
        raise FileNotFoundError(f"Pack esperado no encontrado: {pack_file}")
    size = pack_file.stat().st_size
    if size > MAX_PACK_BYTES:
        raise RuntimeError(f"Pack {pack_file.name} supera 24 MiB ({size} bytes)")
    return pack_file, str(pack_info.get("sha256") or sha256_file(pack_file))


def main() -> int:
    parser = argparse.ArgumentParser(description="Empaqueta clips .opus en bundles .apack dual-codec por etapa")
    parser.add_argument("--verify", action="store_true", help="Verifica integridad de los packs generados (siempre activo en builder)")
    parser.add_argument("--prune-loose", action="store_true", help="Elimina los .opus sueltos de public/audio/ tras empaquetar")
    parser.add_argument("--rebuild-shards", action="store_true", help="Ejecuta npm run prepare:course al finalizar")
    args = parser.parse_args()

    PACKS_DIR.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    entries: dict[str, dict[str, Any]] = manifest.get("entries", {})
    stage_of = load_stage_membership()

    grouped: dict[str, list[str]] = {}
    for eid, entry in entries.items():
        if entry.get("audio_path") is None:
            continue
        f = str(entry.get("file") or "")
        if not f.endswith(".opus"):
            continue
        opus_path = PUBLIC_AUDIO / f"{eid}.opus"
        if not opus_path.is_file():
            continue
        stage = stage_of.get(eid, "Fundamentos")
        grouped.setdefault(stage, []).append(eid)

    if not grouped:
        print("No hay archivos .opus en public/audio/ para empaquetar.")
        return 0

    pruned = 0
    with tempfile.TemporaryDirectory(prefix="shirube_apack_") as tmpdir:
        tmp = Path(tmpdir)
        for stage, ids in sorted(grouped.items()):
            slug = stage.lower()
            opus_stage_dir = tmp / f"{slug}_opus"
            aac_stage_dir = tmp / f"{slug}_aac"
            opus_stage_dir.mkdir(parents=True, exist_ok=True)
            aac_stage_dir.mkdir(parents=True, exist_ok=True)

            def _prep(eid: str) -> None:
                src = PUBLIC_AUDIO / f"{eid}.opus"
                shutil.copy2(src, opus_stage_dir / f"{eid}.opus")
                transcode_opus_to_m4a(src, aac_stage_dir / f"{eid}.m4a")

            with ThreadPoolExecutor(max_workers=6) as pool:
                list(pool.map(_prep, ids))

            pack_id = f"{slug}-gemini"
            opus_pack, opus_sha = run_apack_builder(opus_stage_dir, "opus", PACKS_DIR, pack_id)
            aac_pack, aac_sha = run_apack_builder(aac_stage_dir, "aac", PACKS_DIR, pack_id)

            for eid in ids:
                entry = entries[eid]
                entry["apackOpusUrl"] = f"/audio/packs/{opus_pack.name}"
                entry["apackAacUrl"] = f"/audio/packs/{aac_pack.name}"
                entry["apackOpusSha256"] = opus_sha
                entry["apackAacSha256"] = aac_sha
                entry["apackSha256"] = opus_sha
                entry["apackEntry"] = eid
                entry["apackPackId"] = pack_id
                if args.prune_loose:
                    p = PUBLIC_AUDIO / f"{eid}.opus"
                    if p.is_file():
                        p.unlink()
                        pruned += 1
                    entry["file"] = ""

            print(
                f"[PACK OK] {stage}: {len(ids)} clips -> "
                f"{opus_pack.name} ({opus_pack.stat().st_size/1024:.1f} KiB) + "
                f"{aac_pack.name} ({aac_pack.stat().st_size/1024:.1f} KiB)"
            )

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"DONE: {len(grouped)} etapas empaquetadas (pruned_loose={pruned})")
    if args.rebuild_shards:
        subprocess.run(["npm", "run", "prepare:course"], cwd=str(REPO_ROOT), check=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
