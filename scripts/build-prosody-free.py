#!/usr/bin/env python3
"""Construye prosody-index.json mediante votación determinista de 3 fuentes libres.

Fuentes admitidas (compatibles con uso comercial y distribución cerrada):
  1. UniDic 3.1.0 (NINJAL, New BSD) — usa aType, aConType y aModType.
     Se excluyen explícitamente sub-diccionarios CC BY-NC-SA (cwj, csj, cc-by-nc-sa).
  2. OpenJTalk / NAIST-JDIC (BSD-3-Clause / pyopenjtalk MIT).
  3. Wiktionary JA vía Kaikki.org (CC BY-SA 4.0) — acentos de Tokio.

Regla de votación:
  - Consenso o mayoría (2/3, 3/3, 2/2 o fuente única si no hay otras).
  - Desacuerdo irreconciliable (empate 1-1 o 1-1-1): accentKernel = None y
    source = "conflict-null". Nunca se inventan acentos.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_PROSODY_PATH = ROOT / "src/audio/prosody-index.json"
DEFAULT_MANIFEST_PATH = ROOT / "src/audio/manifest.json"

SMALL_KANA = set("ゃゅょぁぃぅぇぉャュョァィゥェォゎヮ")
FORBIDDEN_LICENSE_MARKERS = ("cwj", "csj", "cc-by-nc-sa", "cc_by_nc_sa", "by-nc-sa", "kanjium")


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
    return "".join(
        chr(ord(ch) - 0x60) if 0x30A1 <= ord(ch) <= 0x30F6 else ch
        for ch in text
    )


def assert_allowed_source_path(path: Path, source_name: str) -> None:
    lowered = str(path).replace("\\", "/").lower()
    for marker in FORBIDDEN_LICENSE_MARKERS:
        if marker in lowered:
            raise ValueError(
                f"Ruta prohibida para {source_name} ('{marker}' detectado en '{path}'): "
                "se excluyen sub-diccionarios CC BY-NC-SA y Kanjium."
            )


def parse_accent_kernel(raw: str | int | None) -> int | None:
    """Extrae el primer núcleo tonal entero válido desde aType/OpenJTalk/Wiktionary."""
    if raw is None:
        return None
    if isinstance(raw, int):
        return raw if raw >= 0 else None
    text = str(raw).strip()
    if not text or text in {"*", "-", "?", "None"}:
        return None
    first = re.split(r"[,;/\s]+", text)[0]
    match = re.fullmatch(r"(\d+)", first)
    if match:
        return int(match.group(1))
    match = re.search(r"\[(\d+)\]", text)
    if match:
        return int(match.group(1))
    return None


def load_unidic(path: Path) -> dict[tuple[str, str], dict[str, Any]]:
    """Carga UniDic 3.1.0 CSV/TSV extrayendo aType, aConType y aModType."""
    assert_allowed_source_path(path, "UniDic")
    index: dict[tuple[str, str], dict[str, Any]] = {}
    with path.open(encoding="utf-8") as fh:
        sample = fh.read(2048)
        fh.seek(0)
        delimiter = "\t" if "\t" in sample.splitlines()[0] else ","
        first_line = sample.splitlines()[0].lower() if sample else ""
        has_header = "atype" in first_line or "orth" in first_line
        if has_header:
            reader = csv.DictReader(fh, delimiter=delimiter)
            for row in reader:
                meta_text = " ".join(str(v) for v in row.values()).lower()
                if any(m in meta_text for m in ("cc-by-nc-sa", "by-nc-sa")):
                    continue
                surface = (row.get("orth") or row.get("surface") or "").strip()
                reading = to_hiragana((row.get("pron") or row.get("kana") or row.get("reading") or surface).strip())
                a_type = (row.get("aType") or row.get("atype") or "").strip()
                a_con = (row.get("aConType") or row.get("acontype") or "").strip()
                a_mod = (row.get("aModType") or row.get("amodtype") or "").strip()
                kernel = parse_accent_kernel(a_type)
                if surface and reading and kernel is not None:
                    index.setdefault((surface, reading), {
                        "accentKernel": kernel,
                        "aType": a_type,
                        "aConType": a_con,
                        "aModType": a_mod,
                    })
        else:
            # Formato dic UniDic 3.1.0 (IPAdic/MeCab extended): cols 24=aType, 25=aConType, 26=aModType
            reader_rows = csv.reader(fh, delimiter=delimiter)
            for cols in reader_rows:
                if len(cols) < 25:
                    continue
                surface = cols[0].strip()
                reading = to_hiragana(cols[13].strip() if len(cols) > 13 and cols[13].strip() else surface)
                a_type = cols[24].strip() if len(cols) > 24 else ""
                a_con = cols[25].strip() if len(cols) > 25 else ""
                a_mod = cols[26].strip() if len(cols) > 26 else ""
                kernel = parse_accent_kernel(a_type)
                if surface and reading and kernel is not None:
                    index.setdefault((surface, reading), {
                        "accentKernel": kernel,
                        "aType": a_type,
                        "aConType": a_con,
                        "aModType": a_mod,
                    })
    return index


def load_openjtalk_file(path: Path) -> dict[tuple[str, str], int]:
    """Carga un TSV/JSONL pre-extraído con OpenJTalk/NAIST-JDIC (surface, reading, accentKernel)."""
    assert_allowed_source_path(path, "OpenJTalk/NAIST-JDIC")
    index: dict[tuple[str, str], int] = {}
    with path.open(encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("{"):
                obj = json.loads(line)
                surface = str(obj.get("surface") or obj.get("jp") or "").strip()
                reading = to_hiragana(str(obj.get("reading") or surface).strip())
                kernel = parse_accent_kernel(obj.get("accentKernel"))
            else:
                parts = line.split("\t")
                if len(parts) < 3:
                    continue
                surface = parts[0].strip()
                reading = to_hiragana((parts[1] or surface).strip())
                kernel = parse_accent_kernel(parts[2])
            if surface and reading and kernel is not None:
                index.setdefault((surface, reading), kernel)
    return index


def query_pyopenjtalk(surface: str, reading_hira: str) -> int | None:
    """Consulta opcional a pyopenjtalk si está instalado localmente (ej. en Colab)."""
    try:
        import pyopenjtalk  # type: ignore[import-not-found]
    except ImportError:
        return None
    njd = pyopenjtalk.run_frontend(surface)
    if not njd or len(njd) != 1:
        return None
    token = njd[0]
    pron = to_hiragana(str(token.get("pron") or token.get("read") or ""))
    if pron and reading_hira and pron != reading_hira:
        return None
    acc = token.get("acc")
    return int(acc) if isinstance(acc, int) and acc >= 0 else None


def load_kaikki_wiktionary(path: Path) -> dict[tuple[str, str], int]:
    """Carga JSONL de Kaikki.org (Wiktionary JA, CC BY-SA 4.0) filtrando acento de Tokio."""
    assert_allowed_source_path(path, "Kaikki/Wiktionary")
    index: dict[tuple[str, str], int] = {}
    with path.open(encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line:
                continue
            obj = json.loads(line)
            if obj.get("lang_code") not in (None, "ja"):
                continue
            word = str(obj.get("word") or "").strip()
            if not word:
                continue
            sounds = obj.get("sounds") or []
            for sound in sounds:
                tags = {str(t).lower() for t in (sound.get("tags") or [])}
                if tags and "tokyo" not in tags and "tokyō" not in tags and "standard" not in tags:
                    continue
                other = sound.get("other") or ""
                if "tokyo" in str(other).lower() or sound.get("accent") is not None:
                    reading = to_hiragana(str(sound.get("hira") or sound.get("reading") or word).strip())
                    raw_acc = sound.get("accent")
                    if raw_acc is None and isinstance(sound.get("raw_tags"), list):
                        for rt in sound["raw_tags"]:
                            parsed = parse_accent_kernel(rt)
                            if parsed is not None:
                                raw_acc = parsed
                                break
                    kernel = parse_accent_kernel(raw_acc)
                    if kernel is not None:
                        index.setdefault((word, reading), kernel)
    return index


def vote_pitch_accent(votes: dict[str, int | None]) -> tuple[int | None, str]:
    """Aplica regla determinista de votación sobre votos {fuente: núcleo | None}."""
    valid = {src: val for src, val in votes.items() if isinstance(val, int) and val >= 0}
    if not valid:
        return None, "conflict-null"

    counts = Counter(valid.values())
    top_kernel, top_count = counts.most_common(1)[0]
    total = len(valid)

    # Verificar si existe empate en el máximo
    ties = [k for k, c in counts.items() if c == top_count]
    if len(ties) > 1:
        return None, "conflict-null"

    if total == 3:
        if top_count == 3:
            return top_kernel, "free-consensus-3of3"
        if top_count == 2:
            return top_kernel, "free-majority-2of3"
        return None, "conflict-null"

    if total == 2:
        if top_count == 2:
            return top_kernel, "free-consensus-2of2"
        return None, "conflict-null"

    single_source = next(iter(valid.keys()))
    return top_kernel, f"free-single-{single_source}"


def build_prosody_entries(
    base_entries: dict[str, dict[str, Any]],
    manifest_entries: dict[str, dict[str, Any]],
    unidic_map: dict[tuple[str, str], dict[str, Any]],
    openjtalk_map: dict[tuple[str, str], int],
    kaikki_map: dict[tuple[str, str], int],
    use_pyopenjtalk: bool = False,
) -> tuple[dict[str, dict[str, Any]], Counter[str]]:
    out: dict[str, dict[str, Any]] = {}
    stats: Counter[str] = Counter()

    for entry_id, entry in base_entries.items():
        meta = manifest_entries.get(entry_id, {})
        jp = str(meta.get("jp") or entry.get("jp") or "").strip()
        reading_hira = to_hiragana(str(meta.get("reading") or entry.get("reading") or "").strip())
        moras = list(entry.get("moras") or split_moras(reading_hira))
        key = (jp, reading_hira)

        unidic_hit = unidic_map.get(key)
        ojt_kernel = openjtalk_map.get(key)
        if ojt_kernel is None and use_pyopenjtalk and jp:
            ojt_kernel = query_pyopenjtalk(jp, reading_hira)
        kaikki_kernel = kaikki_map.get(key)

        votes: dict[str, int | None] = {
            "unidic": unidic_hit["accentKernel"] if unidic_hit else None,
            "openjtalk": ojt_kernel,
            "kaikki": kaikki_kernel,
        }

        if any(v is not None for v in votes.values()):
            kernel, source = vote_pitch_accent(votes)
        else:
            kernel, source = None, "conflict-null"

        record: dict[str, Any] = {
            "moras": moras,
            "accentKernel": kernel,
            "devoicedIndices": list(entry.get("devoicedIndices") or []),
            "source": source,
        }
        if unidic_hit:
            if unidic_hit.get("aConType"):
                record["aConType"] = unidic_hit["aConType"]
            if unidic_hit.get("aModType"):
                record["aModType"] = unidic_hit["aModType"]
        out[entry_id] = record
        stats[source] += 1

    return out, stats


def run_self_test() -> int:
    # 1. Consenso 3/3
    assert vote_pitch_accent({"unidic": 0, "openjtalk": 0, "kaikki": 0}) == (
        0,
        "free-consensus-3of3",
    )
    # 2. Mayoría 2/3
    assert vote_pitch_accent({"unidic": 1, "openjtalk": 1, "kaikki": 2}) == (
        1,
        "free-majority-2of3",
    )
    assert vote_pitch_accent({"unidic": 2, "openjtalk": 0, "kaikki": 2}) == (
        2,
        "free-majority-2of3",
    )
    # 3. Desacuerdo irreconciliable → None + conflict-null
    assert vote_pitch_accent({"unidic": 0, "openjtalk": 1, "kaikki": 2}) == (
        None,
        "conflict-null",
    )
    assert vote_pitch_accent({"unidic": 0, "openjtalk": 1, "kaikki": None}) == (
        None,
        "conflict-null",
    )
    assert vote_pitch_accent({"unidic": None, "openjtalk": None, "kaikki": None}) == (
        None,
        "conflict-null",
    )
    # 4. Consenso 2/2 y fuente única
    assert vote_pitch_accent({"unidic": 2, "openjtalk": 2, "kaikki": None}) == (
        2,
        "free-consensus-2of2",
    )
    assert vote_pitch_accent({"unidic": 1, "openjtalk": None, "kaikki": None}) == (
        1,
        "free-single-unidic",
    )
    # 5. Exclusión estricta de sub-diccionarios CC BY-NC-SA y Kanjium
    for bad in ("data/unidic-cwj-3.1.0/lex.csv", "data/unidic-csj/lex.csv", "data/kanjium/accents.txt"):
        blocked = False
        try:
            assert_allowed_source_path(Path(bad), "UniDic")
        except ValueError:
            blocked = True
        assert blocked, f"Debe rechazar ruta prohibida: {bad}"

    # 6. Salida compatible con shirube.prosody-index.v1
    base_entries = {
        "w-ame-rain": {"moras": ["あ", "め"], "accentKernel": 0, "devoicedIndices": [], "source": "estimated"},
        "w-hashi": {"moras": ["は", "し"], "accentKernel": 0, "devoicedIndices": [], "source": "estimated"},
        "w-conflict": {"moras": ["か", "み"], "accentKernel": 0, "devoicedIndices": [], "source": "estimated"},
    }
    manifest_entries = {
        "w-ame-rain": {"jp": "雨", "reading": "あめ"},
        "w-hashi": {"jp": "橋", "reading": "はし"},
        "w-conflict": {"jp": "紙", "reading": "かみ"},
    }
    unidic_map = {
        ("雨", "あめ"): {"accentKernel": 1, "aType": "1", "aConType": "C1", "aModType": ""},
        ("橋", "はし"): {"accentKernel": 2, "aType": "2", "aConType": "C2", "aModType": ""},
        ("紙", "かみ"): {"accentKernel": 2, "aType": "2", "aConType": "C2", "aModType": ""},
    }
    openjtalk_map = {
        ("雨", "あめ"): 1,
        ("橋", "はし"): 2,
        ("紙", "かみ"): 1,
    }
    kaikki_map = {
        ("雨", "あめ"): 1,
        ("橋", "はし"): 0,
        ("紙", "かみ"): 0,
    }
    out, stats = build_prosody_entries(base_entries, manifest_entries, unidic_map, openjtalk_map, kaikki_map)
    assert out["w-ame-rain"]["accentKernel"] == 1
    assert out["w-ame-rain"]["source"] == "free-consensus-3of3"
    assert out["w-hashi"]["accentKernel"] == 2
    assert out["w-hashi"]["source"] == "free-majority-2of3"
    assert out["w-conflict"]["accentKernel"] is None
    assert out["w-conflict"]["source"] == "conflict-null"
    assert set(out["w-ame-rain"].keys()) >= {"moras", "accentKernel", "devoicedIndices", "source"}
    assert stats["free-consensus-3of3"] == 1
    assert stats["free-majority-2of3"] == 1
    assert stats["conflict-null"] == 1

    payload = {
        "schema": "shirube.prosody-index.v1",
        "entriesCount": len(out),
        "licenses": [
            "UniDic 3.1.0 (NINJAL, New BSD; sin sub-diccionarios CC BY-NC-SA)",
            "OpenJTalk / NAIST-JDIC (BSD-3-Clause)",
            "Wiktionary JA vía Kaikki.org (CC BY-SA 4.0)",
        ],
        "entries": out,
    }
    encoded = json.dumps(payload, ensure_ascii=False)
    reparsed = json.loads(encoded)
    assert reparsed["entriesCount"] == 3
    print("OK: build-prosody-free.py --self-test pasó (consenso 3/3, mayoría 2/3, conflict-null, bloqueo NC-SA/Kanjium).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Votante libre de pitch accent (UniDic + OpenJTalk + Kaikki).")
    parser.add_argument("--self-test", action="store_true", help="Ejecuta pruebas deterministas en memoria.")
    parser.add_argument("--dry-run", action="store_true", help="No escribe archivos de salida.")
    parser.add_argument("--unidic-path", type=Path, help="Ruta a CSV/TSV UniDic 3.1.0 (New BSD).")
    parser.add_argument("--openjtalk-path", type=Path, help="Ruta a TSV/JSONL OpenJTalk/NAIST-JDIC (BSD-3-Clause).")
    parser.add_argument("--kaikki-path", type=Path, help="Ruta a JSONL Kaikki.org Wiktionary JA (CC BY-SA 4.0).")
    parser.add_argument("--use-pyopenjtalk", action="store_true", help="Usa pyopenjtalk local si está instalado.")
    parser.add_argument("--prosody-index", type=Path, default=DEFAULT_PROSODY_PATH)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    parser.add_argument("--output", type=Path, help="Archivo JSON de salida.")
    args = parser.parse_args()

    if args.self_test:
        return run_self_test()

    unidic_map = load_unidic(args.unidic_path) if args.unidic_path else {}
    openjtalk_map = load_openjtalk_file(args.openjtalk_path) if args.openjtalk_path else {}
    kaikki_map = load_kaikki_wiktionary(args.kaikki_path) if args.kaikki_path else {}

    if not args.prosody_index.exists():
        print(f"ERROR: no existe {args.prosody_index}", file=sys.stderr)
        return 1

    prosody = json.loads(args.prosody_index.read_text(encoding="utf-8"))
    manifest = json.loads(args.manifest.read_text(encoding="utf-8")) if args.manifest.exists() else {"entries": {}}

    entries, stats = build_prosody_entries(
        prosody.get("entries", {}),
        manifest.get("entries", {}),
        unidic_map,
        openjtalk_map,
        kaikki_map,
        use_pyopenjtalk=args.use_pyopenjtalk,
    )

    result = {
        "schema": "shirube.prosody-index.v1",
        "entriesCount": len(entries),
        "licenses": [
            "UniDic 3.1.0 (NINJAL, New BSD; sin sub-diccionarios CC BY-NC-SA)",
            "OpenJTalk / NAIST-JDIC (BSD-3-Clause)",
            "Wiktionary JA vía Kaikki.org (CC BY-SA 4.0)",
        ],
        "entries": entries,
    }

    print(f"Entradas procesadas: {len(entries)} | Fuentes: {dict(stats)}")
    if args.dry_run or not args.output:
        print("Modo dry-run: no se escribieron archivos.")
        return 0

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Escrito: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
