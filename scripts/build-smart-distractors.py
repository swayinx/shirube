#!/usr/bin/env python3
"""Genera distractores visuales y estructurales libres (top-K por kanji y banda JLPT).

Fuentes permitidas (compatibles con uso comercial):
  1. Lars Yencken kanji-confusion (CC BY 3.0)
  2. siikamiika/similar-kanji (MIT)
  3. KRADFILE básico (CC BY-SA 4.0) — Jaccard ponderado por IDF sobre radicales
  4. KanjiVG kvg:type (CC BY-SA 3.0) — similitud de Levenshtein sobre tipos de trazo

Excluye explícitamente mwil/wanikani-userscripts (GPL-3.0).
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_ITEMS_PATH = ROOT / "docs/completitud/items.json"
DEFAULT_STROKES_DIR = ROOT / "public/strokes"

STAGE_ORDER = ["Fundamentos", "N5", "N4", "N3", "N2", "N1"]
STAGE_RANK = {name: idx for idx, name in enumerate(STAGE_ORDER)}

EXCLUDED_SOURCES = ["mwil/wanikani-userscripts (GPL-3.0)"]
FORBIDDEN_MARKERS = ("wanikani", "gpl-3", "gpl3", "gpl_3")

WEIGHT_CONFUSION = 0.40
WEIGHT_SIMILAR = 0.25
WEIGHT_KRAD_IDF = 0.20
WEIGHT_KVG_TYPE = 0.15


def assert_allowed_path(path: Path, label: str) -> None:
    lowered = str(path).replace("\\", "/").lower()
    for marker in FORBIDDEN_MARKERS:
        if marker in lowered:
            raise ValueError(
                f"Ruta prohibida para {label} ('{marker}' en '{path}'): "
                "se excluye mwil/wanikani-userscripts (GPL-3.0)."
            )


def levenshtein_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def normalized_levenshtein_similarity(a: str, b: str) -> float:
    if not a or not b:
        return 0.0
    max_len = max(len(a), len(b))
    return max(0.0, 1.0 - (levenshtein_distance(a, b) / max_len))


def compute_radical_idf(krad_map: dict[str, set[str]]) -> dict[str, float]:
    total = max(1, len(krad_map))
    df: Counter[str] = Counter()
    for rads in krad_map.values():
        for r in rads:
            df[r] += 1
    return {r: math.log((total + 1.0) / (count + 1.0)) + 1.0 for r, count in df.items()}


def weighted_jaccard(a: set[str], b: set[str], idf: dict[str, float]) -> float:
    if not a or not b:
        return 0.0
    inter = sum(idf.get(r, 1.0) for r in (a & b))
    union = sum(idf.get(r, 1.0) for r in (a | b))
    return inter / union if union > 0 else 0.0


def load_confusion_file(path: Path) -> dict[str, dict[str, float]]:
    """Carga Lars Yencken kanji-confusion (CC BY 3.0) en TSV/JSON."""
    assert_allowed_path(path, "kanji-confusion")
    raw = path.read_text(encoding="utf-8")
    out: dict[str, dict[str, float]] = defaultdict(dict)
    if path.suffix.lower() == ".json":
        data = json.loads(raw)
        for src, vals in data.items():
            if isinstance(vals, dict):
                for dst, score in vals.items():
                    if dst != src:
                        out[src][dst] = float(score)
            elif isinstance(vals, list):
                n = max(1, len(vals))
                for idx, dst in enumerate(vals):
                    if isinstance(dst, str) and dst != src:
                        out[src][dst] = (n - idx) / n
        return dict(out)

    for line in raw.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = re.split(r"[\t,]+", line)
        if len(parts) >= 3:
            src, dst = parts[0].strip(), parts[1].strip()
            try:
                score = float(parts[2])
            except ValueError:
                continue
            if len(src) == 1 and len(dst) == 1 and src != dst:
                out[src][dst] = max(out[src].get(dst, 0.0), score)
    return dict(out)


def load_similar_kanji_file(path: Path) -> dict[str, dict[str, float]]:
    """Carga siikamiika/similar-kanji (MIT) en JSON."""
    assert_allowed_path(path, "similar-kanji")
    data = json.loads(path.read_text(encoding="utf-8"))
    out: dict[str, dict[str, float]] = defaultdict(dict)
    for src, vals in data.items():
        if isinstance(vals, list):
            for idx, item in enumerate(vals):
                if isinstance(item, str) and item != src:
                    out[src][item] = 1.0 / (1.0 + idx * 0.15)
                elif isinstance(item, dict):
                    dst = str(item.get("kan") or item.get("kanji") or "")
                    score = float(item.get("score") or item.get("sim") or (1.0 / (1.0 + idx * 0.15)))
                    if dst and dst != src:
                        out[src][dst] = score
        elif isinstance(vals, dict):
            for dst, score in vals.items():
                if dst != src:
                    out[src][dst] = float(score)
    return dict(out)


def load_kradfile(path: Path) -> dict[str, set[str]]:
    """Carga KRADFILE básico (CC BY-SA 4.0) en formato `漢 : rad1 rad2 ...`."""
    assert_allowed_path(path, "KRADFILE")
    out: dict[str, set[str]] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or ":" not in line:
            continue
        left, right = line.split(":", 1)
        kanji = left.strip()
        rads = {r for r in right.strip().split() if r}
        if len(kanji) == 1 and rads:
            out[kanji] = rads
    return out


def load_kvg_types_from_strokes(strokes_dir: Path) -> dict[str, str]:
    """Lee secuencias kvg:type desde shards strokes-*.json (o kanji-*.json) en public/strokes/."""
    assert_allowed_path(strokes_dir, "KanjiVG")
    seq_map: dict[str, str] = {}
    if not strokes_dir.exists():
        return seq_map
    index_path = strokes_dir / "index.json"
    shard_names: list[str] = []
    if index_path.exists():
        meta = json.loads(index_path.read_text(encoding="utf-8"))
        shard_names = [n for n in meta.get("shards", {}).keys() if n != "kana.json"]
    else:
        shard_names = [p.name for p in sorted(strokes_dir.glob("*.json")) if p.name not in {"index.json", "kana.json", "keisei.json"}]

    for name in shard_names:
        p = strokes_dir / name
        if not p.exists():
            continue
        data = json.loads(p.read_text(encoding="utf-8"))
        for ch, glyph in data.items():
            if not ch or 0x3040 <= ord(ch) <= 0x30FF:
                continue
            types = "".join(str(st.get("kvgType") or "") for st in glyph.get("strokes", []))
            if types:
                seq_map[ch] = types
    return seq_map


def load_kanji_stage_bands(items_path: Path) -> dict[str, str]:
    """Devuelve el nivel más temprano del catálogo (Fundamentos..N1) para cada kanji."""
    best: dict[str, int] = {}
    if not items_path.exists():
        return {}
    doc = json.loads(items_path.read_text(encoding="utf-8"))
    for it in doc.get("items", []):
        stage = it.get("stage")
        if stage not in STAGE_RANK:
            continue
        rank = STAGE_RANK[stage]
        candidates = list(it.get("taughtKanji") or [])
        for ch in str(it.get("jp") or ""):
            cp = ord(ch)
            if 0x3400 <= cp <= 0x4DBF or 0x4E00 <= cp <= 0x9FFF:
                candidates.append(ch)
        for ch in candidates:
            if ch and (ch not in best or rank < best[ch]):
                best[ch] = rank
    return {ch: STAGE_ORDER[r] for ch, r in best.items()}


def normalize_score_map(scores: dict[str, float]) -> dict[str, float]:
    if not scores:
        return {}
    max_val = max(scores.values())
    if max_val <= 0:
        return {k: 0.0 for k in scores}
    return {k: v / max_val for k, v in scores.items()}


def build_distractors(
    kanji_bands: dict[str, str],
    confusion_map: dict[str, dict[str, float]],
    similar_map: dict[str, dict[str, float]],
    krad_map: dict[str, set[str]],
    kvg_types: dict[str, str],
    top_k: int = 8,
    same_or_earlier_only: bool = True,
) -> dict[str, Any]:
    idf = compute_radical_idf(krad_map)
    rad_to_kanji: dict[str, set[str]] = defaultdict(set)
    for k, rads in krad_map.items():
        if k in kanji_bands:
            for r in rads:
                rad_to_kanji[r].add(k)

    target_kanji = sorted(kanji_bands.keys(), key=lambda ch: (STAGE_RANK[kanji_bands[ch]], ord(ch)))
    entries: dict[str, dict[str, Any]] = {}

    for src in target_kanji:
        src_band = kanji_bands[src]
        src_rank = STAGE_RANK[src_band]
        conf_norm = normalize_score_map(confusion_map.get(src, {}))
        sim_norm = normalize_score_map(similar_map.get(src, {}))

        # Reunir candidatos acotados al catálogo (sin O(N^2) innecesario en radicales raros)
        candidate_set: set[str] = set()
        for cand in conf_norm:
            if cand in kanji_bands and cand != src:
                candidate_set.add(cand)
        for cand in sim_norm:
            if cand in kanji_bands and cand != src:
                candidate_set.add(cand)
        src_rads = krad_map.get(src, set())
        for r in src_rads:
            for cand in rad_to_kanji.get(r, ()):
                if cand != src:
                    candidate_set.add(cand)
        if not candidate_set and src in kvg_types:
            for cand in target_kanji:
                if cand != src and cand in kvg_types:
                    candidate_set.add(cand)

        if same_or_earlier_only:
            filtered = {c for c in candidate_set if STAGE_RANK[kanji_bands[c]] <= src_rank}
            if len(filtered) >= min(3, top_k):
                candidate_set = filtered

        scored: list[tuple[float, str, list[str]]] = []
        src_kvg = kvg_types.get(src, "")
        for cand in candidate_set:
            signals: list[str] = []
            s_conf = conf_norm.get(cand, 0.0)
            if s_conf > 0:
                signals.append("confusion")
            s_sim = sim_norm.get(cand, 0.0)
            if s_sim > 0:
                signals.append("similar")
            s_krad = weighted_jaccard(src_rads, krad_map.get(cand, set()), idf)
            if s_krad > 0:
                signals.append("krad")
            s_kvg = normalized_levenshtein_similarity(src_kvg, kvg_types.get(cand, ""))
            if s_kvg >= 0.5 and src_kvg and kvg_types.get(cand):
                signals.append("kvg")
            total = (
                WEIGHT_CONFUSION * s_conf
                + WEIGHT_SIMILAR * s_sim
                + WEIGHT_KRAD_IDF * s_krad
                + WEIGHT_KVG_TYPE * s_kvg
            )
            if total > 0:
                scored.append((round(total, 4), cand, signals))

        scored.sort(key=lambda item: (-item[0], abs(STAGE_RANK[kanji_bands[item[1]]] - src_rank), ord(item[1])))
        top_items = [
            {"k": cand, "s": score, "b": kanji_bands[cand], "src": sigs}
            for score, cand, sigs in scored[:top_k]
        ]
        if top_items:
            entries[src] = {"band": src_band, "distractors": top_items}

    return {
        "schema": "shirube.smart-distractors.v1",
        "sources": [
            "Lars Yencken kanji-confusion (CC BY 3.0)",
            "siikamiika/similar-kanji (MIT)",
            "KRADFILE básico (CC BY-SA 4.0, Jaccard-IDF)",
            "KanjiVG kvg:type (CC BY-SA 3.0, Levenshtein)",
        ],
        "excludedSources": EXCLUDED_SOURCES,
        "count": len(entries),
        "entries": entries,
    }


def run_self_test() -> int:
    # 1. Bloqueo estricto de GPL-3.0 (wanikani-userscripts)
    blocked = False
    try:
        assert_allowed_path(Path("vendor/mwil-wanikani-userscripts/strokes.json"), "similar")
    except ValueError:
        blocked = True
    assert blocked, "Debe rechazar rutas wanikani / GPL-3.0"

    # 2. Levenshtein y Jaccard-IDF
    assert normalized_levenshtein_similarity("㇐㇑", "㇐㇑") == 1.0
    assert math.isclose(normalized_levenshtein_similarity("㇐㇑㇒", "㇐㇑㇏"), 2.0 / 3.0)
    idf = compute_radical_idf({"未": {"木", "一"}, "末": {"木", "一"}, "休": {"亻", "木"}, "体": {"亻", "本"}})
    assert idf["本"] > idf["木"], "Radical raro debe tener mayor IDF que radical frecuente"
    assert weighted_jaccard({"木", "一"}, {"木", "一"}, idf) == 1.0

    # 3. Combinación de las 4 señales + acotado por banda JLPT
    bands = {"未": "N3", "末": "N3", "木": "N5", "本": "N5", "休": "N5", "稀": "N1"}
    confusion = {"未": {"末": 0.9, "木": 0.4, "稀": 0.95}}
    similar = {"未": {"末": 0.95, "本": 0.5}}
    krad = {"未": {"木", "一"}, "末": {"木", "一"}, "木": {"木"}, "本": {"木", "一"}, "休": {"亻", "木"}, "稀": {"禾", "希"}}
    kvg = {"未": "㇐㇐㇑㇒㇏", "末": "㇐㇐㇑㇒㇏", "木": "㇐㇑㇒㇏", "本": "㇐㇑㇒㇏㇐", "休": "㇒㇑㇐㇑㇒㇏", "稀": "㇒㇐㇑"}

    result = build_distractors(bands, confusion, similar, krad, kvg, top_k=3, same_or_earlier_only=True)
    assert result["schema"] == "shirube.smart-distractors.v1"
    assert result["excludedSources"] == EXCLUDED_SOURCES
    top_mi = result["entries"]["未"]["distractors"]
    assert top_mi[0]["k"] == "末", f"Esperado '末' como distractor #1 de '未', obtenido {top_mi}"
    assert set(top_mi[0]["src"]) == {"confusion", "similar", "krad", "kvg"}
    # '稀' (N1) no debe entrar al acotar a banda <= N3 cuando hay >= 3 candidatos
    assert all(d["k"] != "稀" for d in top_mi), "No debe filtrar kanji de banda superior (N1) en N3"

    print("OK: build-smart-distractors.py --self-test pasó (4 señales, IDF, Levenshtein, banda JLPT, bloqueo GPL).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Genera distractores visuales/estructurales libres para kanji.")
    parser.add_argument("--self-test", action="store_true", help="Ejecuta pruebas en memoria sin descargas.")
    parser.add_argument("--items-path", type=Path, default=DEFAULT_ITEMS_PATH)
    parser.add_argument("--confusion-path", type=Path, help="Ruta a kanji-confusion (CC BY 3.0).")
    parser.add_argument("--similar-kanji-path", type=Path, help="Ruta a siikamiika/similar-kanji (MIT).")
    parser.add_argument("--kradfile-path", type=Path, help="Ruta a KRADFILE básico (CC BY-SA 4.0).")
    parser.add_argument("--strokes-dir", type=Path, default=DEFAULT_STROKES_DIR)
    parser.add_argument("--top-k", type=int, default=8)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    if args.self_test:
        return run_self_test()

    bands = load_kanji_stage_bands(args.items_path)
    confusion = load_confusion_file(args.confusion_path) if args.confusion_path else {}
    similar = load_similar_kanji_file(args.similar_kanji_path) if args.similar_kanji_path else {}
    krad = load_kradfile(args.kradfile_path) if args.kradfile_path else {}
    kvg = load_kvg_types_from_strokes(args.strokes_dir)

    payload = build_distractors(bands, confusion, similar, krad, kvg, top_k=args.top_k)
    print(f"Kanji con distractores: {payload['count']} / {len(bands)} (kvg={len(kvg)})")
    if args.dry_run or not args.output:
        print("Modo dry-run: no se escribieron archivos.")
        return 0

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Escrito: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
