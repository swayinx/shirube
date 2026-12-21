#!/usr/bin/env python3
"""Enriquece prosody-index.json con patrones de acento canónicos de Kanjium.

Descarga accents.txt oficial de Kanjium (CC BY-SA 3.0) en /tmp/kanjium-accents.txt,
cruza las entradas de public/audio/prosody-index.json usando jp y reading de
src/audio/manifest.json, actualiza accentKernel con el primer patrón canónico y
promueve source a 'kanjium'. Guarda el resultado en public/audio/prosody-index.json
y src/audio/prosody-index.json y elimina el archivo temporal.
"""

from __future__ import annotations

import json
import re
import urllib.request
from collections import Counter
from pathlib import Path

KANJIUM_URL = (
    "https://raw.githubusercontent.com/mifunetoshiro/kanjium/master/"
    "data/source_files/raw/accents.txt"
)
TMP_ACCENTS_PATH = Path("/tmp/kanjium-accents.txt")
ROOT = Path(__file__).resolve().parent.parent
PUBLIC_PROSODY_PATH = ROOT / "public/audio/prosody-index.json"
SRC_PROSODY_PATH = ROOT / "src/audio/prosody-index.json"
MANIFEST_PATH = ROOT / "src/audio/manifest.json"
ITEMS_PATH = ROOT / "docs/completitud/items.json"

SMALL_KANA = set("ゃゅょぁぃぅぇぉャュョァィゥェォ")


def split_moras(kana: str) -> list[str]:
    clean = re.sub(r"[\s。、．，,.!?！？・/「」『』()（）\-～〜]", "", kana)
    moras: list[str] = []
    for ch in clean:
        if ch in SMALL_KANA and moras:
            moras[-1] += ch
        else:
            moras.append(ch)
    return moras


def to_hiragana(text: str) -> str:
    """Convierte katakana básico a hiragana conservando el resto de caracteres."""
    return "".join(
        chr(ord(ch) - 0x60) if 0x30A1 <= ord(ch) <= 0x30F6 else ch
        for ch in text
    )


def is_kana_only(text: str) -> bool:
    """Devuelve True si el texto contiene únicamente kana y marcas de prolongación."""
    if not text:
        return False
    return all(
        (0x3040 <= ord(ch) <= 0x309F)
        or (0x30A0 <= ord(ch) <= 0x30FF)
        or ch in "ー・"
        for ch in text
    )


def parse_first_pattern(pattern_field: str) -> int | None:
    """Extrae el primer patrón numérico de acento (ignorando etiquetas tipo '(副)')."""
    first = pattern_field.split(",")[0].strip()
    match = re.search(r"(\d+)$", first)
    return int(match.group(1)) if match else None


def load_kanjium(path: Path) -> tuple[dict[tuple[str, str], int], dict[str, int], dict[str, set[int]]]:
    """Construye índices exactos y por lectura desde accents.txt de Kanjium."""
    exact_map: dict[tuple[str, str], int] = {}
    kana_exact_map: dict[str, int] = {}
    reading_kernels: dict[str, set[int]] = {}

    with path.open(encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.rstrip("\r\n")
            if not line:
                continue
            parts = line.split("\t")
            if len(parts) != 3:
                continue
            surface, reading, pattern_str = parts
            kernel = parse_first_pattern(pattern_str)
            if kernel is None:
                continue

            eff_reading = to_hiragana(reading if reading else surface)
            exact_map.setdefault((surface, eff_reading), kernel)
            if not reading or is_kana_only(surface):
                kana_exact_map.setdefault(to_hiragana(surface), kernel)
            reading_kernels.setdefault(eff_reading, set()).add(kernel)

    return exact_map, kana_exact_map, reading_kernels


def main() -> None:
    """Ejecuta descarga, cruce con Kanjium, persistencia dual y limpieza."""
    urllib.request.urlretrieve(KANJIUM_URL, TMP_ACCENTS_PATH)
    try:
        exact_map, kana_exact_map, reading_kernels = load_kanjium(TMP_ACCENTS_PATH)
    finally:
        TMP_ACCENTS_PATH.unlink(missing_ok=True)

    prosody = json.loads(PUBLIC_PROSODY_PATH.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    manifest_entries: dict[str, dict] = manifest["entries"]
    prosody_entries: dict[str, dict] = prosody["entries"]

    if ITEMS_PATH.exists():
        items_doc = json.loads(ITEMS_PATH.read_text(encoding="utf-8"))
        for it in items_doc.get("items", []):
            aid = it.get("audioAssetId") or it.get("id")
            if not aid or aid in prosody_entries:
                continue
            rk = to_hiragana(str(it.get("readingKana") or ""))
            moras = split_moras(rk)
            if moras:
                prosody_entries[aid] = {
                    "moras": moras,
                    "accentKernel": 0,
                    "devoicedIndices": [],
                    "source": "estimated",
                    "jp": it.get("jp", ""),
                    "reading": rk,
                }

    transitions: Counter[tuple[str, str]] = Counter()
    match_kinds: Counter[str] = Counter()

    for entry_id, entry in prosody_entries.items():
        prev_source = str(entry.get("source", "estimated"))
        meta = manifest_entries.get(entry_id, {})
        jp = str(meta.get("jp") or entry.get("jp") or "")
        reading_hira = to_hiragana(str(meta.get("reading") or entry.get("reading") or ""))

        matched_kernel: int | None = None
        if (jp, reading_hira) in exact_map:
            matched_kernel = exact_map[(jp, reading_hira)]
            match_kinds["exact_jp_reading"] += 1
        elif is_kana_only(jp):
            jp_hira = to_hiragana(jp)
            if jp_hira in kana_exact_map:
                matched_kernel = kana_exact_map[jp_hira]
                match_kinds["kana_exact"] += 1
            elif reading_hira in reading_kernels and len(reading_kernels[reading_hira]) == 1:
                matched_kernel = next(iter(reading_kernels[reading_hira]))
                match_kinds["kana_unique_reading"] += 1

        if matched_kernel is not None:
            entry["accentKernel"] = matched_kernel
            entry["source"] = "kanjium"
            transitions[(prev_source, "kanjium")] += 1
        else:
            transitions[(prev_source, prev_source)] += 1
        entry.pop("jp", None)
        entry.pop("reading", None)

    prosody["entriesCount"] = len(prosody_entries)

    serialized = json.dumps(prosody, ensure_ascii=False, indent=2) + "\n"
    PUBLIC_PROSODY_PATH.write_text(serialized, encoding="utf-8")
    SRC_PROSODY_PATH.write_text(serialized, encoding="utf-8")

    final_sources = Counter(v.get("source") for v in prosody_entries.values())
    print(f"Total entradas: {len(prosody_entries)}")
    print(f"Fuentes finales: {dict(final_sources)}")
    print(f"Transiciones: { {f'{a}->{b}': n for (a, b), n in transitions.items()} }")
    print(f"Tipos de coincidencia: {dict(match_kinds)}")


if __name__ == "__main__":
    main()
