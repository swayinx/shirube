#!/usr/bin/env python3
"""Construye ``manifest.jsonl`` leyendo el catálogo real de Shirube.

Fuentes:
  - ``src/audio/manifest.json`` (entradas de audio por ID)
  - ``src/content/texts/*.json`` (diálogos multi-turno con speaker)
  - ``src/generated/stage-shards/catalog-*.json`` (enriquecimiento de furigana)

Salida: ``manifest.jsonl`` con el esquema exacto por línea:
  id, lane, display_text, display_furigana, tts_input, expected_kana,
  speaker, turns, audio_hash, audio_path
"""

from __future__ import annotations

import argparse
import glob
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.text_normalizer import (  # noqa: E402
    compute_audio_hash,
    is_sokuon_only,
    normalize_tts_input,
    to_expected_kana,
)

DEFAULT_MANIFEST = REPO_ROOT / "src/audio/manifest.json"
DEFAULT_TEXTS_DIR = REPO_ROOT / "src/content/texts"
DEFAULT_SHARDS_DIR = REPO_ROOT / "src/generated/stage-shards"
DEFAULT_OUTPUT = REPO_ROOT / "output/tts/manifest.jsonl"

LANE_A = "A_mora"
LANE_B = "B_vocab_sentence"
LANE_C = "C_dialogue"

_DLG_GROUP_RE = re.compile(r"^(dlg-[^-]+)-(\d+)$")
_KANA_ID_PREFIXES = ("kana-", "vowel-", "yoon-")
_REQUIRED_KEYS = (
    "id",
    "lane",
    "display_text",
    "display_furigana",
    "tts_input",
    "expected_kana",
    "speaker",
    "turns",
    "audio_hash",
    "audio_path",
)


def _load_furigana_index(shards_dir: Path) -> dict[str, str]:
    index: dict[str, str] = {}
    if not shards_dir.is_dir():
        return index
    for path_str in sorted(glob.glob(str(shards_dir / "catalog-*.json"))):
        if path_str.endswith("catalog-index.json"):
            continue
        data = json.loads(Path(path_str).read_text(encoding="utf-8"))
        for bucket in ("completenessItems", "promotedItems"):
            for item in data.get(bucket, []):
                if not isinstance(item, dict):
                    continue
                reading = str(item.get("reading") or "").strip()
                if not reading:
                    continue
                for key in (item.get("audioAssetId"), item.get("id")):
                    if key:
                        index[str(key)] = reading
    return index


def _map_speakers_ab(turns: list[dict[str, Any]]) -> list[str]:
    mapping: dict[str, str] = {}
    result: list[str] = []
    for idx, turn in enumerate(turns):
        raw_speaker = str(turn.get("speaker") or "").strip()
        if not raw_speaker:
            result.append("A" if idx % 2 == 0 else "B")
            continue
        if raw_speaker not in mapping:
            mapping[raw_speaker] = "A" if len(mapping) % 2 == 0 else "B"
        result.append(mapping[raw_speaker])
    return result


def _is_lane_a_entry(entry_id: str, display_text: str) -> bool:
    if entry_id.startswith(_KANA_ID_PREFIXES):
        return True
    if is_sokuon_only(display_text):
        return True
    return False


def _build_record(
    *,
    entry_id: str,
    lane: str,
    display_text: str,
    display_furigana: str,
    reading_hint: str | None = None,
    speaker: str = "A",
    turns: list[dict[str, Any]] | None = None,
    force_null_audio: bool = False,
) -> dict[str, Any]:
    if force_null_audio or (lane == LANE_A and is_sokuon_only(display_text)):
        tts_input = ""
        expected_kana = ""
        audio_path: str | None = None
    else:
        use_reading_source = (
            lane == LANE_B
            and entry_id.startswith("gram-pat-")
            and bool(reading_hint)
            and bool(re.search(r"[A-Za-z]", display_text))
        )
        tts_source = reading_hint if (use_reading_source and reading_hint) else display_text
        tts_input = "" if lane == LANE_C and turns else normalize_tts_input(tts_source, lane)
        expected_kana = (
            ""
            if lane == LANE_C and turns
            else to_expected_kana(tts_source, reading_hint=reading_hint, lane=lane)
        )
        safe_id = re.sub(r"[^A-Za-z0-9._-]+", "_", entry_id).strip("_")
        audio_path = f"audio/{safe_id}.opus"

    audio_hash = compute_audio_hash(lane, speaker, tts_input, turns)
    return {
        "id": entry_id,
        "lane": lane,
        "display_text": display_text,
        "display_furigana": display_furigana,
        "tts_input": tts_input,
        "expected_kana": expected_kana,
        "speaker": speaker,
        "turns": turns,
        "audio_hash": audio_hash,
        "audio_path": audio_path,
    }


def _collect_text_dialogues(texts_dir: Path) -> tuple[list[dict[str, Any]], set[str]]:
    records: list[dict[str, Any]] = []
    consumed_audio_refs: set[str] = set()
    if not texts_dir.is_dir():
        return records, consumed_audio_refs

    for path_str in sorted(glob.glob(str(texts_dir / "*.json"))):
        data = json.loads(Path(path_str).read_text(encoding="utf-8"))
        for passage in data.get("passages", []):
            raw_turns = passage.get("turns")
            if not isinstance(raw_turns, list) or not raw_turns:
                continue
            passage_id = str(passage.get("id") or "").strip()
            if not passage_id:
                continue
            ab_speakers = _map_speakers_ab(raw_turns)
            built_turns: list[dict[str, Any]] = []
            display_lines: list[str] = []
            for turn, spk in zip(raw_turns, ab_speakers):
                audio_ref = str(turn.get("audioRef") or "").strip()
                if audio_ref:
                    consumed_audio_refs.add(audio_ref)
                t_display = str(turn.get("transcript") or turn.get("audioText") or "").strip()
                t_hint = str(turn.get("reading") or turn.get("audioText") or "").strip() or None
                t_tts = normalize_tts_input(t_display, LANE_C)
                t_kana = to_expected_kana(t_display, reading_hint=t_hint, lane=LANE_C)
                built_turns.append(
                    {
                        "speaker": spk,
                        "display_text": t_display,
                        "tts_input": t_tts,
                        "expected_kana": t_kana,
                        "start_ms": 0,
                        "end_ms": 0,
                    }
                )
                display_lines.append(t_display)
            records.append(
                _build_record(
                    entry_id=passage_id,
                    lane=LANE_C,
                    display_text="\n".join(display_lines),
                    display_furigana="",
                    speaker="multi",
                    turns=built_turns,
                )
            )
    return records, consumed_audio_refs


def build_manifest_records(
    *,
    manifest_path: Path = DEFAULT_MANIFEST,
    texts_dir: Path = DEFAULT_TEXTS_DIR,
    shards_dir: Path = DEFAULT_SHARDS_DIR,
) -> list[dict[str, Any]]:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries: dict[str, dict[str, Any]] = manifest.get("entries", {})
    furigana_index = _load_furigana_index(shards_dir)

    records: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    # 1. Diálogos estructurados de src/content/texts/*.json -> Carril C.
    text_dialogues, consumed_refs = _collect_text_dialogues(texts_dir)
    for rec in text_dialogues:
        records.append(rec)
        seen_ids.add(rec["id"])

    # 2. Agrupar secuencias dlg-<prefix>-<idx> de manifest.json -> Carril C.
    dlg_groups: dict[str, list[tuple[int, str, dict[str, Any]]]] = defaultdict(list)
    remaining_entries: list[tuple[str, dict[str, Any]]] = []
    for entry_id, entry in entries.items():
        if entry_id in consumed_refs:
            continue
        match = _DLG_GROUP_RE.match(entry_id)
        if match:
            dlg_groups[match.group(1)].append((int(match.group(2)), entry_id, entry))
        else:
            remaining_entries.append((entry_id, entry))

    for group_id in sorted(dlg_groups.keys()):
        if group_id in seen_ids:
            continue
        group_items = sorted(dlg_groups[group_id], key=lambda item: item[0])
        built_turns: list[dict[str, Any]] = []
        display_lines: list[str] = []
        for idx, (_turn_num, _eid, entry) in enumerate(group_items):
            spk = "A" if idx % 2 == 0 else "B"
            t_display = str(entry.get("jp") or "").strip()
            t_hint = str(entry.get("reading") or "").strip() or None
            built_turns.append(
                {
                    "speaker": spk,
                    "display_text": t_display,
                    "tts_input": normalize_tts_input(t_display, LANE_C),
                    "expected_kana": to_expected_kana(t_display, reading_hint=t_hint, lane=LANE_C),
                    "start_ms": 0,
                    "end_ms": 0,
                }
            )
            display_lines.append(t_display)
        records.append(
            _build_record(
                entry_id=group_id,
                lane=LANE_C,
                display_text="\n".join(display_lines),
                display_furigana="",
                speaker="multi",
                turns=built_turns,
            )
        )
        seen_ids.add(group_id)

    # 3. Carril A (moras aisladas) y Carril B (vocabulario/kanji/oraciones).
    has_sokuon_entry = False
    for entry_id, entry in remaining_entries:
        if entry_id in seen_ids:
            continue
        display_text = str(entry.get("jp") or entry.get("reading") or "").strip()
        reading = str(entry.get("reading") or "").strip()
        furigana = furigana_index.get(entry_id) or reading
        if _is_lane_a_entry(entry_id, display_text):
            if is_sokuon_only(display_text):
                has_sokuon_entry = True
            records.append(
                _build_record(
                    entry_id=entry_id,
                    lane=LANE_A,
                    display_text=display_text,
                    display_furigana=furigana,
                    reading_hint=reading or None,
                    speaker="A",
                    turns=None,
                    force_null_audio=is_sokuon_only(display_text),
                )
            )
        else:
            records.append(
                _build_record(
                    entry_id=entry_id,
                    lane=LANE_B,
                    display_text=display_text,
                    display_furigana=furigana,
                    reading_hint=reading or None,
                    speaker="A",
                    turns=None,
                )
            )
        seen_ids.add(entry_id)

    # Garantizar regla explícita de sokuon sin audio aislado si no existía en manifest.json.
    if not has_sokuon_entry and "kana-sokuon" not in seen_ids:
        records.append(
            _build_record(
                entry_id="kana-sokuon",
                lane=LANE_A,
                display_text="っ",
                display_furigana="っ",
                speaker="A",
                turns=None,
                force_null_audio=True,
            )
        )

    validate_manifest_records(records)
    return records


def validate_manifest_records(records: list[dict[str, Any]]) -> dict[str, int]:
    """Valida invariantes del contrato y devuelve conteos por carril."""
    seen: set[str] = set()
    counts: Counter[str] = Counter()
    null_audio_count = 0

    for idx, rec in enumerate(records):
        missing = [k for k in _REQUIRED_KEYS if k not in rec]
        if missing:
            raise ValueError(f"Fila {idx}: faltan campos obligatorios {missing}")
        eid = rec["id"]
        if not isinstance(eid, str) or not eid.strip():
            raise ValueError(f"Fila {idx}: id vacío o inválido")
        if eid in seen:
            raise ValueError(f"ID duplicado en manifest: {eid}")
        seen.add(eid)

        lane = rec["lane"]
        if lane not in (LANE_A, LANE_B, LANE_C):
            raise ValueError(f"{eid}: lane inválido {lane!r}")
        if lane == LANE_A and is_sokuon_only(rec["display_text"]) and rec["audio_path"] is not None:
            raise ValueError(f"{eid}: sokuon aislada debe tener audio_path=null")
        if rec["audio_path"] is None:
            null_audio_count += 1
        if lane == LANE_C and (not isinstance(rec["turns"], list) or len(rec["turns"]) == 0):
            raise ValueError(f"{eid}: Carril C requiere turns no vacío")
        counts[lane] += 1

    return {
        "total": len(records),
        LANE_A: counts[LANE_A],
        LANE_B: counts[LANE_B],
        LANE_C: counts[LANE_C],
        "null_audio": null_audio_count,
    }


def write_manifest_jsonl(records: list[dict[str, Any]], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as fh:
        for rec in records:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")


def main() -> int:
    parser = argparse.ArgumentParser(description="Genera manifest.jsonl para el pipeline TTS Shirube.")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--texts-dir", type=Path, default=DEFAULT_TEXTS_DIR)
    parser.add_argument("--shards-dir", type=Path, default=DEFAULT_SHARDS_DIR)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    records = build_manifest_records(
        manifest_path=args.manifest,
        texts_dir=args.texts_dir,
        shards_dir=args.shards_dir,
    )
    stats = validate_manifest_records(records)
    write_manifest_jsonl(records, args.output)
    print(
        f"[build_manifest] OK -> {args.output} | total={stats['total']} "
        f"| A_mora={stats[LANE_A]} | B_vocab_sentence={stats[LANE_B]} "
        f"| C_dialogue={stats[LANE_C]} | null_audio={stats['null_audio']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
