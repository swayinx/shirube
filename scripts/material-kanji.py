#!/usr/bin/env python3
"""Validate OpenJLPT-derived kanji candidates and write an offline report."""

from __future__ import annotations

import hashlib
import gzip
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "docs/material/kanji"
UPSTREAM = DATA / "upstream"
LEVELS = ("N5", "N4", "N3", "N2", "N1")
JM_DIR = UPSTREAM / "jmdict-ng"
JM_ARCHIVE = JM_DIR / "JMdict_e_NG.gz"
COMMON_TAGS = {"ichi1", "news1", "spec1", "spec2", "gai1"}


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def is_kanji(char: str) -> bool:
    if len(char) != 1:
        return False
    name = unicodedata.name(char, "")
    return name.startswith(("CJK UNIFIED IDEOGRAPH-", "CJK COMPATIBILITY IDEOGRAPH-"))


def source_char(card: dict) -> str:
    # Matches OpenJLPT's scripts/build-kanji.ts source-card normalization.
    return card["front"].replace("・", "").strip()[:1]


def load_jmdict_candidates(characters: set[str], manifest: dict) -> dict[str, list[dict]]:
    expected_hash = hashlib.sha256(JM_ARCHIVE.read_bytes()).hexdigest()
    if expected_hash != manifest["sha256"]:
        raise ValueError("SHA-256 distinto para JMdict NG")
    if JM_ARCHIVE.stat().st_size != manifest["gzipBytes"]:
        raise ValueError("Tamaño distinto para JMdict NG")

    found: dict[str, dict[tuple[str, str], dict]] = {char: {} for char in characters}
    version = created = None
    with gzip.open(JM_ARCHIVE, "rb") as source:
        for event, entry in ET.iterparse(source, events=("start", "end")):
            if event == "start" and entry.tag == "JMdict":
                version, created = entry.attrib.get("version"), entry.attrib.get("created")
                continue
            if event != "end" or entry.tag != "entry":
                continue

            sequence = int(entry.findtext("ent_seq") or 0)
            readings = []
            for reading_node in entry.findall("r_ele"):
                reading = reading_node.findtext("reb")
                if not reading or reading_node.find("re_nokanji") is not None:
                    continue
                restrictions = {node.text for node in reading_node.findall("re_restr") if node.text}
                priorities = {node.text for node in reading_node.findall("re_pri") if node.text}
                readings.append((reading, restrictions, priorities))

            for word_node in entry.findall("k_ele"):
                word = word_node.findtext("keb")
                if not word:
                    continue
                affected = set(word) & characters
                if not affected:
                    continue
                word_priorities = {node.text for node in word_node.findall("ke_pri") if node.text}
                for reading, restrictions, reading_priorities in readings:
                    if restrictions and word not in restrictions:
                        continue
                    tags = sorted(word_priorities | reading_priorities)
                    for char in affected:
                        candidate = {
                            "word": word,
                            "reading": reading,
                            "jmdictId": sequence,
                            "wordLevel": None,
                            "source": "JMdict NG",
                            "priorityTags": tags,
                        }
                        key = (word, reading)
                        previous = found[char].get(key)
                        if previous is None or _candidate_rank(candidate) < _candidate_rank(previous):
                            found[char][key] = candidate
            entry.clear()

    if (version, created) != (manifest["version"], manifest["created"]):
        raise ValueError(f"JMdict NG versión/fecha inesperada: {version}/{created}")

    result = {}
    for char, candidates in found.items():
        ranked = sorted(candidates.values(), key=_candidate_rank)
        result[char] = ranked[:3]
    return result


def _candidate_rank(candidate: dict) -> tuple:
    tags = set(candidate["priorityTags"])
    nf = [int(tag[2:]) for tag in tags if re.fullmatch(r"nf\d+", tag)]
    return (
        0 if tags & COMMON_TAGS else 1,
        min(nf, default=999),
        len(candidate["word"]),
        candidate["word"],
        candidate["reading"],
        candidate["jmdictId"],
    )


def main() -> int:
    manifest = read_json(UPSTREAM / "source-manifest.json")
    if manifest["repository"] != "https://github.com/evanclan/OpenJLPT":
        raise ValueError("Repositorio fuente inesperado")
    if manifest["commit"] != "0d1d3410bec90bd4098a7c72de820543cb4f707c":
        raise ValueError("El snapshot no coincide con el commit fijado")

    for relative, expected in manifest["local_sha256"].items():
        actual = hashlib.sha256((UPSTREAM / relative).read_bytes()).hexdigest()
        if actual != expected:
            raise ValueError(f"SHA-256 distinto: upstream/{relative}")
    for path, digest in manifest["upstream_sha256"].items():
        if len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest):
            raise ValueError(f"SHA-256 fuente inválido: {path}")

    jm_manifest = read_json(JM_DIR / "manifest.json")
    if jm_manifest["source"] != "JMdict NG (Japanese-English)" or jm_manifest["license"] != "CC BY-SA 4.0":
        raise ValueError("Metadatos/licencia de JMdict NG inesperados")

    vocab_records = read_json(UPSTREAM / "vocab/relationships.json")
    vocab_by_word: dict[str, list[dict]] = {}
    seen_vocab_ids: set[str] = set()
    vocab_without_jmdict = 0
    for item in vocab_records:
        if not item.get("word") or not item.get("reading"):
            raise ValueError("Relación de vocabulario sin palabra o lectura")
        if not isinstance(item.get("jmdict_id"), int):
            vocab_without_jmdict += 1
            continue
        if item["id"] in seen_vocab_ids:
            raise ValueError(f"ID de vocabulario repetido: {item['id']}")
        seen_vocab_ids.add(item["id"])
        vocab_by_word.setdefault(item["word"], []).append(item)

    levels: dict[str, list[dict]] = {}
    all_chars: dict[str, str] = {}
    summary = []
    cumulative = 0
    missing_reading_links: list[str] = []
    total_word_links = 0
    openjlpt_gap: dict[str, dict] = {}

    # Fundamentos has no mandatory kanji set; kanji may be introduced as exposure.
    summary.append({"level": "F", "new": 0, "cumulative": 0, "mandatory": False})

    for level in LEVELS:
        slug = level.lower()
        waller_rows = read_json(UPSTREAM / f"waller/kanji-eng-{slug}.json")
        kanji_rows = read_json(UPSTREAM / f"kanji/{slug}.json")
        waller_chars = [source_char(row) for row in waller_rows]
        if any(not is_kanji(char) for char in waller_chars):
            raise ValueError(f"Fila Waller {level}: hay una tarjeta que no es un kanji único")
        if len(set(waller_chars)) != len(waller_chars):
            raise ValueError(f"Fila Waller {level}: caracteres repetidos dentro de la banda")

        rows_by_char = {}
        for row in kanji_rows:
            char = row.get("character", "")
            if not is_kanji(char):
                raise ValueError(f"Fila OpenJLPT {level}: carácter inválido {char!r}")
            if char in rows_by_char:
                raise ValueError(f"Fila OpenJLPT {level}: carácter duplicado {char}")
            if row.get("level") != level:
                raise ValueError(f"Nivel inconsistente para {char}: {row.get('level')}")
            rows_by_char[char] = row

        assigned = {char for char, row in rows_by_char.items() if not row.get("supplementary")}
        if assigned != set(waller_chars):
            missing = sorted(set(waller_chars) - assigned)
            extra = sorted(assigned - set(waller_chars))
            raise ValueError(f"Waller/OpenJLPT no coinciden en {level}: faltan={missing}, sobran={extra}")

        records = []
        supplementary = 0
        for char, row in sorted(rows_by_char.items(), key=lambda item: ord(item[0])):
            if char in all_chars:
                raise ValueError(f"Kanji asignado a más de una banda: {char} ({all_chars[char]}, {level})")
            all_chars[char] = level
            supplementary += bool(row.get("supplementary"))
            links = []
            for word in row.get("words", []):
                matched = vocab_by_word.get(word, [])
                if not matched:
                    missing_reading_links.append(f"{char}:{word}")
                    continue
                for vocab in matched:
                    links.append({
                        "word": vocab["word"],
                        "reading": vocab["reading"],
                        "wordLevel": vocab["level"],
                        "jmdictId": vocab["jmdict_id"],
                    })
            links.sort(key=lambda link: (LEVELS.index(link["wordLevel"]), len(link["word"]), link["word"], link["reading"]))
            total_word_links += len(links)
            if not links:
                openjlpt_gap[char] = {"character": char, "level": level, "openJlptWordForms": row.get("words", [])}
            records.append({
                "character": char,
                "level": level,
                "assignmentSource": (
                    "OpenJLPT supplementary rule; no historical Waller band"
                    if row.get("supplementary")
                    else "OpenJLPT/Waller; editorial approximation"
                ),
                "supplementary": bool(row.get("supplementary")),
                "onyomi": row.get("onyomi", []),
                "kunyomi": row.get("kunyomi", []),
                "wordReadingCandidates": links,
            })

        levels[level] = records
        new_count = len(records)
        cumulative += new_count
        summary.append({
            "level": level,
            "sourceRows": len(waller_rows),
            "sourceUnique": len(set(waller_chars)),
            "openJlptRows": len(kanji_rows),
            "supplementaryRows": supplementary,
            "new": new_count,
            "cumulative": cumulative,
            "mandatory": False,
        })

    if cumulative != len(all_chars):
        raise ValueError("El acumulado no coincide con el inventario deduplicado")
    if len(vocab_records) != len({(v["id"], v["word"], v["reading"]) for v in vocab_records}):
        raise ValueError("Relaciones palabra/lectura repetidas")
    if vocab_without_jmdict != 4:
        raise ValueError(f"Cambió el número documentado de registros sin JMdict: {vocab_without_jmdict}")

    gap_by_level = {level: sum(item["level"] == level for item in openjlpt_gap.values()) for level in LEVELS}
    if len(openjlpt_gap) != 550 or gap_by_level != {"N5": 0, "N4": 0, "N3": 0, "N2": 3, "N1": 547}:
        raise ValueError(f"Cambió el déficit OpenJLPT documentado: {len(openjlpt_gap)}; {gap_by_level}")
    if any(item["openJlptWordForms"] for item in openjlpt_gap.values()):
        raise ValueError("El vacío OpenJLPT ya no corresponde a kanji sin word forms enlazados")

    direct_candidates = load_jmdict_candidates(set(openjlpt_gap), jm_manifest)
    candidates_by_char = []
    unresolved = []
    records_by_char = {record["character"]: record for rows in levels.values() for record in rows}
    for char in sorted(openjlpt_gap):
        candidates = direct_candidates[char]
        record = records_by_char[char]
        if candidates:
            record["wordReadingCandidates"] = candidates
            candidates_by_char.append({"character": char, "level": record["level"], "candidates": candidates})
        else:
            unresolved.append({"character": char, "level": record["level"], "reason": "No se encontró una entrada JMdict NG con grafía que contenga el carácter y lectura compatible."})
    direct_coverage = len(candidates_by_char)
    direct_links = sum(len(item["candidates"]) for item in candidates_by_char)
    if direct_coverage != 545 or len(unresolved) != 5:
        raise ValueError(f"Cobertura JMdict NG distinta de la documentada: cubiertos={direct_coverage}; pendientes={len(unresolved)}")
    unresolved_by_level = {
        level: [item["character"] for item in unresolved if item["level"] == level]
        for level in LEVELS
    }
    unresolved_listing = "; ".join(
        f"{level}: {'、'.join(chars)}" for level, chars in unresolved_by_level.items() if chars
    )

    filtered = {
        "status": "candidatos mecánicos; no revisados",
        "source": jm_manifest,
        "baselineOpenJlptGap": {"total": len(openjlpt_gap), "byLevel": gap_by_level},
        "coveredCharacters": direct_coverage,
        "remainingCharacters": len(unresolved),
        "candidateLinks": direct_links,
        "selectionRule": jm_manifest["selection"],
        "byCharacter": candidates_by_char,
        "unresolved": unresolved,
    }
    (DATA / "jmdict-candidatos.json").write_text(json.dumps(filtered, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    output = {
        "status": "candidato; no revisado",
        "source": {
            "repository": manifest["repository"],
            "commit": manifest["commit"],
            "license": "CC BY-SA 4.0",
            "attribution": "OpenJLPT; Jonathan Waller para asignaciones; JMdict/EDRDG para palabra, lectura y jmdictId; KANJIDIC2/EDRDG para lecturas de kanji.",
            "additionalLexicon": {"name": jm_manifest["source"], "version": jm_manifest["version"], "created": jm_manifest["created"], "license": jm_manifest["license"], "sha256": jm_manifest["sha256"]},
        },
        "bands": summary,
        "characters": levels,
        "openJlptReadingGap": {"total": len(openjlpt_gap), "byLevel": gap_by_level, "noOpenJlptWordForms": len(openjlpt_gap)},
        "jmdictNgCoverage": {"coveredCharacters": direct_coverage, "candidateLinks": direct_links, "remaining": unresolved},
        "limitations": {
            "jlpt": "Las bandas son aproximaciones editoriales; el JLPT no publica listas oficiales exhaustivas vigentes.",
            "supplementary": "La categoría y nivel suplementarios son una regla del constructor de OpenJLPT, no una etiqueta histórica de Waller ni una asignación oficial JLPT.",
            "readings": "Los 550 vacíos de relaciones originales se deben a que OpenJLPT no enlazó palabras para esos kanji, no a una falta de banda. JMdict NG aporta hasta tres pares mecánicos de grafía/lectura compatibles por carácter; no les asigna banda JLPT y no son candidatos revisados ni lecturas exhaustivas.",
        },
    }
    (DATA / "inventario.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    lines = [
        "# Inventario candidato de kanji",
        "",
        f"Snapshot [OpenJLPT]({manifest['repository']}) en `{manifest['commit']}`; licencia del derivado: CC BY-SA 4.0. Estado: candidato, no revisado por humanos.",
        "",
        "Las asignaciones N5–N1 siguen listas comunitarias de Jonathan Waller y son aproximaciones editoriales, no requisitos oficiales JLPT. Fundamentos tiene cero kanji obligatorios; se permite exposición cuando el material lo justifique.",
        "",
        "| Banda | Filas Waller | Filas OpenJLPT | Suplementarios | Nuevos deduplicados | Acumulados |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
        "| F | — | — | — | 0 | 0 |",
    ]
    for row in summary[1:]:
        lines.append(f"| {row['level']} | {row['sourceRows']} | {row['openJlptRows']} | {row['supplementaryRows']} | {row['new']} | {row['cumulative']} |")
    lines += [
        "",
        f"Total: **{cumulative} caracteres únicos**. Las filas fuente suman {sum(r['sourceRows'] for r in summary[1:])}; OpenJLPT añade {sum(r['supplementaryRows'] for r in summary[1:])} caracteres suplementarios. No se detectaron repeticiones entre bandas fuente ni en el inventario producido.",
        "",
        f"Se conservaron {len(vocab_records)} registros mínimos de palabra/lectura y {total_word_links} relaciones kanji-palabra con ID JMdict. {len(missing_reading_links)} enlaces de palabra no tuvieron relación de lectura disponible y se omitieron; el inventario JSON conserva solo candidatos relacionados con JMdict.",
        "",
        f"Déficit de relación en OpenJLPT: **{len(openjlpt_gap)} kanji** sin palabras enlazadas ({gap_by_level['N2']} N2 y {gap_by_level['N1']} N1). Todos conservan su banda editorial; el vacío es vocabulario/lectura candidato, no una banda faltante.",
        f"Ampliación con JMdict NG oficial, versión {jm_manifest['version']} ({jm_manifest['created']}), CC BY-SA 4.0: {direct_coverage} de esos {len(openjlpt_gap)} caracteres tienen hasta tres pares palabra/lectura compatibles ({direct_links} relaciones); quedan **{len(unresolved)} pendientes**: {unresolved_listing}. No se infiere banda JLPT para esas palabras.",
        "La selección mecánica prioriza etiquetas JMdict `ichi1`, `news1`, `spec1`, `spec2`, `gai1`; luego el rango `nfXX`, grafía más corta, grafía, lectura e ID. La lectura debe permitir la grafía según `re_restr`; solo se guardan palabra, lectura, ID y etiquetas de prioridad. Sin sentidos ni frases y sin revisión humana.",
        "",
        "OpenJLPT elige hasta ocho palabras por carácter entre su vocabulario, ordenadas por banda más fácil y longitud; no representan todas las lecturas ni una selección humana.",
        f"Los {vocab_without_jmdict} registros sin `jmdict_id` se excluyeron de las relaciones de lectura. Los enlaces sin candidato JMdict encontrados son: {', '.join(missing_reading_links) or 'ninguno'}.",
        "",
        "La categoría `supplementary` la crea el script de OpenJLPT: incluye caracteres jōyō que no aparecen en Waller y los asigna a la banda más fácil del vocabulario OpenJLPT que los contiene, o a N1 si no encuentra una palabra. No es una etiqueta histórica ni oficial.",
        "",
        "Procedencia: `upstream/README.md`, `NOTICE.md`, `LICENSE`, `meta.json`, `build-kanji.ts`, snapshots Waller y kanji. `source-manifest.json` valida offline esos snapshots; `upstream/jmdict-ng/manifest.json` fija URL, fecha, versión, licencia y SHA-256 del archivo oficial completo usado para extraer las relaciones adicionales. Para OpenJLPT se guardó solo `id`, `word`, `reading`, `level` y `jmdict_id`; para JMdict NG solo palabra, lectura, ID y etiquetas de prioridad. No se incluyeron frases ni datos Tatoeba, ni el corpus CEJC.",
        "",
        "Para regenerar y validar offline: `python3 scripts/material-kanji.py`.",
        "",
        "La atribución y licencia derivada se documentan en `README.md`; los términos completos upstream se conservan bajo `upstream/`.",
        "",
    ]
    (DATA / "INVENTARIO.md").write_text("\n".join(lines), encoding="utf-8")
    print(
        f"OK: {len(all_chars)} kanji únicos; déficit OpenJLPT={len(openjlpt_gap)} "
        f"(N2={gap_by_level['N2']}, N1={gap_by_level['N1']}); "
        f"JMdict NG cubre {direct_coverage}/550 con {direct_links} relaciones; "
        f"pendientes={len(unresolved)} ({unresolved_listing}); hashes/licencias/bandas validados."
    )
    for row in summary:
        print(f"{row['level']}: nuevos={row['new']} acumulados={row['cumulative']}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (KeyError, OSError, TypeError, ValueError, json.JSONDecodeError) as exc:
        raise SystemExit(f"ERROR: {exc}")
