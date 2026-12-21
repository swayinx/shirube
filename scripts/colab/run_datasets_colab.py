#!/usr/bin/env python3
"""Runner CPU (~5 min en Colab) para construir datasets libres de Shirube.

Descarga fuentes libres verificadas y ejecuta:
  1. scripts/build-prosody-free.py -> prosody-index.json
  2. scripts/build-smart-distractors.py -> smart-distractors.json
"""

from __future__ import annotations

import argparse
import gzip
import json
import re
import shutil
import subprocess
import sys
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
BUILD_PROSODY_SCRIPT = REPO_ROOT / "scripts/build-prosody-free.py"
BUILD_DISTRACTORS_SCRIPT = REPO_ROOT / "scripts/build-smart-distractors.py"
DEFAULT_MANIFEST = REPO_ROOT / "src/audio/manifest.json"

KAIKKI_URLS = [
    "https://kaikki.org/dictionary/Japanese/ja-extract.jsonl.gz",
    "https://kaikki.org/dictionary/downloads/ja/ja-extract.jsonl.gz",
]
YENCKEN_STROKE_URL = "https://lars.yencken.org/datasets/kanji-confusion/jyouyou__strokeEditDistance.csv"
YENCKEN_RADICAL_URL = "https://lars.yencken.org/datasets/kanji-confusion/jyouyou__yehAndLiRadical.csv"
SIMILAR_KANJI_URL = "https://raw.githubusercontent.com/siikamiika/similar-kanji/master/kanji.tgz_similars.ut8"
KRADFILE_URL = "http://ftp.edrdg.org/pub/Nihongo/kradfile.gz"


def download_file(url: str, dest: Path, timeout_s: int = 300) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.is_file() and dest.stat().st_size > 0:
        print(f"[datasets] Ya existe: {dest}")
        return dest
    tmp = dest.with_suffix(dest.suffix + ".part")
    req = urllib.request.Request(url, headers={"User-Agent": "shirube-datasets/1.0"})
    print(f"[datasets] Descargando {url} ...")
    with urllib.request.urlopen(req, timeout=timeout_s) as resp, tmp.open("wb") as out:
        shutil.copyfileobj(resp, out, length=1024 * 1024)
    tmp.replace(dest)
    return dest


def download_kaikki(raw_dir: Path, out_jsonl: Path) -> Path:
    gz_path = raw_dir / "ja-extract.jsonl.gz"
    last_err: Exception | None = None
    for url in KAIKKI_URLS:
        try:
            download_file(url, gz_path, timeout_s=600)
            break
        except Exception as exc:
            last_err = exc
    if not gz_path.is_file():
        raise RuntimeError(f"No se pudo descargar Kaikki ja-extract.jsonl.gz: {last_err}")

    if not out_jsonl.is_file():
        print(f"[datasets] Descomprimiendo {gz_path} -> {out_jsonl} ...")
        with gzip.open(gz_path, "rb") as src, out_jsonl.open("wb") as dst:
            shutil.copyfileobj(src, dst, length=1024 * 1024)
    return out_jsonl


def build_yencken_confusion_json(stroke_csv: Path, radical_csv: Path, out_json: Path) -> Path:
    """Fusiona ambos CSV de Lars Yencken (CC BY 3.0) en formato JSON {src: {dst: score}}."""
    merged: dict[str, dict[str, float]] = defaultdict(dict)
    for csv_path in (stroke_csv, radical_csv):
        for raw_line in csv_path.read_text(encoding="utf-8", errors="replace").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = re.split(r"[,\t]+", line)
            if len(parts) < 3:
                continue
            src, dst = parts[0].strip(), parts[1].strip()
            if len(src) != 1 or len(dst) != 1 or src == dst:
                continue
            try:
                val = float(parts[2])
            except ValueError:
                continue
            merged[src][dst] = max(merged[src].get(dst, 0.0), val)
    out_json.write_text(json.dumps(merged, ensure_ascii=False), encoding="utf-8")
    return out_json


def convert_similar_kanji_ut8_to_json(src_path: Path, out_json: Path) -> Path:
    """Convierte kanji.tgz_similars.ut8 (MIT) a JSON {kanji: [similares...]}."""
    data: dict[str, list[str]] = {}
    for raw_line in src_path.read_text(encoding="utf-8", errors="replace").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if ":" in line:
            left, right = line.split(":", 1)
            key = left.strip()
            vals = [ch for ch in re.split(r"[\s,]+", right.strip()) if len(ch) == 1 and ch != key]
        else:
            parts = line.split()
            if len(parts) < 2:
                continue
            key = parts[0]
            vals = [p for p in parts[1:] if len(p) == 1 and p != key]
        if len(key) == 1 and vals:
            data[key] = vals
    out_json.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return out_json


def decode_kradfile_euc_jp(gz_path: Path, out_txt: Path) -> Path:
    """Descomprime kradfile.gz y decodifica estrictamente en euc_jp (nunca kradfile-u.gz)."""
    raw = gzip.decompress(gz_path.read_bytes())
    text = raw.decode("euc_jp")
    out_txt.write_text(text, encoding="utf-8")
    return out_txt


def extract_unidic_tsv(manifest_path: Path, out_tsv: Path) -> Path:
    """Extrae entradas UniDic vía fugashi sin incluir 'cwj' en la ruta de salida."""
    import fugashi  # type: ignore[import-not-found]

    tagger = fugashi.Tagger()
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = manifest.get("entries", {})
    seen: set[str] = set()
    lines = ["orth\tpron\taType\taConType\taModType"]
    for entry in entries.values():
        surface = str(entry.get("jp") or "").strip()
        if not surface or surface in seen:
            continue
        seen.add(surface)
        tokens = list(tagger(surface))
        if len(tokens) != 1:
            continue
        feat = tokens[0].feature
        a_type = str(getattr(feat, "aType", "") or "").strip()
        a_con = str(getattr(feat, "aConType", "") or "").strip()
        a_mod = str(getattr(feat, "aModType", "") or "").strip()
        pron = str(getattr(feat, "pron", "") or getattr(feat, "kana", "") or surface).strip()
        if a_type and a_type != "*":
            lines.append(f"{surface}\t{pron}\t{a_type}\t{a_con}\t{a_mod}")
    out_tsv.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"[datasets] UniDic TSV extraído: {len(lines) - 1} entradas -> {out_tsv}")
    return out_tsv


def main() -> int:
    parser = argparse.ArgumentParser(description="Construye prosody-index.json y smart-distractors.json en Colab CPU.")
    parser.add_argument("--out-dir", type=Path, default=REPO_ROOT / "output/datasets-free")
    parser.add_argument("--work-dir", type=Path, default=Path("/tmp/shirube-datasets"))
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--skip-install", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    prosody_out = args.out_dir / "prosody-index.json"
    distractors_out = args.out_dir / "smart-distractors.json"

    if args.dry_run:
        print("DRY-RUN datasets libres en Colab CPU")
        print(f"  build-prosody-free.py: {BUILD_PROSODY_SCRIPT} (exists={BUILD_PROSODY_SCRIPT.is_file()})")
        print(f"  build-smart-distractors.py: {BUILD_DISTRACTORS_SCRIPT} (exists={BUILD_DISTRACTORS_SCRIPT.is_file()})")
        print("  Fuentes:")
        for url in (*KAIKKI_URLS[:1], YENCKEN_STROKE_URL, YENCKEN_RADICAL_URL, SIMILAR_KANJI_URL, KRADFILE_URL):
            print(f"    - {url}")
        print(f"  Salidas: {prosody_out}, {distractors_out}")
        return 0

    if not args.skip_install:
        print("[datasets] Instalando fugashi, unidic y pyopenjtalk-plus ...")
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "-q", "fugashi", "unidic", "pyopenjtalk-plus"],
            check=True,
        )
        subprocess.run([sys.executable, "-m", "unidic", "download"], check=True)

    raw_dir = args.work_dir / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)
    args.out_dir.mkdir(parents=True, exist_ok=True)

    kaikki_jsonl = download_kaikki(raw_dir, args.work_dir / "kaikki-ja.jsonl")
    stroke_csv = download_file(YENCKEN_STROKE_URL, raw_dir / "jyouyou__strokeEditDistance.csv")
    radical_csv = download_file(YENCKEN_RADICAL_URL, raw_dir / "jyouyou__yehAndLiRadical.csv")
    similar_ut8 = download_file(SIMILAR_KANJI_URL, raw_dir / "kanji.tgz_similars.ut8")
    krad_gz = download_file(KRADFILE_URL, raw_dir / "kradfile.gz")

    yencken_json = build_yencken_confusion_json(
        stroke_csv, radical_csv, args.work_dir / "yencken-confusion.json"
    )
    similar_json = convert_similar_kanji_ut8_to_json(
        similar_ut8, args.work_dir / "similar-kanji.json"
    )
    krad_txt = decode_kradfile_euc_jp(krad_gz, args.work_dir / "kradfile-utf8.txt")
    # Nombre intencionalmente libre de 'cwj' para respetar el guardia de licencias.
    unidic_tsv = extract_unidic_tsv(args.manifest, args.work_dir / "unidic-3.1.0-free.tsv")

    subprocess.run(
        [
            sys.executable,
            str(BUILD_PROSODY_SCRIPT),
            "--unidic-path",
            str(unidic_tsv),
            "--kaikki-path",
            str(kaikki_jsonl),
            "--use-pyopenjtalk",
            "--manifest",
            str(args.manifest),
            "--output",
            str(prosody_out),
        ],
        check=True,
    )
    subprocess.run(
        [
            sys.executable,
            str(BUILD_DISTRACTORS_SCRIPT),
            "--confusion-path",
            str(yencken_json),
            "--similar-kanji-path",
            str(similar_json),
            "--kradfile-path",
            str(krad_txt),
            "--output",
            str(distractors_out),
        ],
        check=True,
    )

    prosody_doc = json.loads(prosody_out.read_text(encoding="utf-8"))
    source_counts = Counter(
        str(v.get("source") or "unknown") for v in prosody_doc.get("entries", {}).values()
    )
    distractors_doc = json.loads(distractors_out.read_text(encoding="utf-8"))
    print(f"[datasets] Prosodia: {prosody_doc.get('entriesCount', 0)} entradas | {dict(source_counts)}")
    print(f"[datasets] Conflictos (conflict-null): {source_counts.get('conflict-null', 0)}")
    print(f"[datasets] Distractores: {distractors_doc.get('count', 0)} kanji -> {distractors_out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
