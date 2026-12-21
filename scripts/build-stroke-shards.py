#!/usr/bin/env python3
"""Compila glifos KanjiVG en shards JSON cuantizados (0..100) organizados por nivel del curso.

Esquema de salida: shirube.stroke-shards.v2
- kana.json (Hiragana y Katakana)
- strokes-f.json (Fundamentos)
- strokes-n5.json .. strokes-n1.json (nivel más temprano en docs/completitud/items.json)
- strokes-extra.json (kanji fuera del catálogo actual)
- index.json con viewBox=100, hashes sha256 y mapa compacto shardChars para resolución O(1).
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE_DIRS = [
    ROOT / 'prototipo-ui/assets/sources/kanjivg-hiragana',
    ROOT / 'prototipo-ui/assets/sources/kanjivg-katakana',
    ROOT / 'prototipo-ui/assets/sources/kanjivg-kanji',
]
ITEMS_PATH = ROOT / 'docs/completitud/items.json'
OUT_DIR = ROOT / 'public/strokes'

SOURCE_VIEWBOX = 109.0
TARGET_VIEWBOX = 100
SCALE = TARGET_VIEWBOX / SOURCE_VIEWBOX

STAGE_TO_SHARD: list[tuple[str, str]] = [
    ('Fundamentos', 'strokes-f.json'),
    ('N5', 'strokes-n5.json'),
    ('N4', 'strokes-n4.json'),
    ('N3', 'strokes-n3.json'),
    ('N2', 'strokes-n2.json'),
    ('N1', 'strokes-n1.json'),
]
ALL_SHARD_NAMES = ['kana.json', *(s for _, s in STAGE_TO_SHARD), 'strokes-extra.json']

# Casos conocidos donde Kyōkashotai / manuscrito difiere de fuentes impresas Gothic/Minchō
PRINT_DIFF_NOTES: dict[str, str] = {
    'き': 'En escritura a mano (Kyōkashotai), el trazo 3 y el lazo inferior (trazo 4) quedan separados.',
    'さ': 'En escritura a mano (Kyōkashotai), el trazo 2 y la curva inferior (trazo 3) van separados.',
    'そ': 'Se escribe de un solo trazo continuo en zigzag antes de la curva inferior.',
    'り': 'Se escribe con dos trazos claramente separados (el primero termina con hane corto, el segundo con harai).',
    'ふ': 'En manuscrito los cuatro trazos están separados, aunque algunas fuentes los unan.',
    'ら': 'El punto superior va claramente separado de la curva inferior.',
}

# Mapeo de kvg:type (bloque CJK Strokes U+31C0-U+31EF) a pista breve de terminación/forma
TERMINATION_MAP: dict[str, str] = {
    '㇐': 'Horizontal de izquierda a derecha (tome: parada firme)',
    '㇑': 'Vertical de arriba a abajo (tome: parada firme)',
    '㇒': 'Barrido diagonal hacia abajo-izquierda (harai: soltar progresivo)',
    '㇏': 'Barrido diagonal hacia abajo-derecha (harai: soltar progresivo)',
    '㇔': 'Punto corto (tome)',
    '㇀': 'Trazo ascendente hacia la derecha (harai)',
    '㇚': 'Vertical con gancho hacia la izquierda (hane)',
    '㇙': 'Vertical con gancho hacia la derecha (hane)',
    '㇟': 'Curva vertical hacia la derecha con gancho arriba (hane)',
    '㇄': 'Vertical que gira a la derecha (tome)',
    '㇕': 'Horizontal y giro vertical abajo (tome)',
    '㇆': 'Horizontal, giro vertical y gancho (hane)',
    '㇇': 'Horizontal con diagonal izquierda (harai)',
    '㇊': 'Horizontal, vertical, horizontal y gancho (hane)',
    '㇉': 'Vertical, horizontal, vertical y gancho (hane)',
    '㇋': 'Trazo compuesto en ángulo con barrido (harai)',
    '㇌': 'Trazo compuesto con gancho (hane)',
    '㇍': 'Diagonal y horizontal',
    '㇎': 'Curva en S con gancho (hane)',
}

CMD_RE = re.compile(r'([MmLlHhVvCcSsQqTtAaZz])|(-?\d*\.?\d+(?:[eE][-+]?\d+)?)')


def quantize_val(v: float, scale: float = SCALE) -> int:
    return int(round(v * scale))


def fmt_int(n: int) -> str:
    return str(int(n))


def fmt_pair(x: int, y: int) -> str:
    return f'{x},{y}'


def quantize_svg_path(d: str, scale: float = SCALE) -> str:
    """Cuantiza un path SVG de 0..109 a enteros 0..100 evitando deriva acumulada en relativos."""
    tokens = [m.group(0) for m in CMD_RE.finditer(d)]
    out: list[str] = []
    idx = 0
    cmd = ''
    # Posición exacta en coordenadas fuente (0..109)
    cx, cy = 0.0, 0.0
    sx, sy = 0.0, 0.0
    # Posición cuantizada actual en coordenadas destino (0..100)
    qcx, qcy = 0, 0
    qsx, qsy = 0, 0

    def next_num() -> float:
        nonlocal idx
        val = float(tokens[idx])
        idx += 1
        return val

    def has_num() -> bool:
        return idx < len(tokens) and not tokens[idx].isalpha()

    while idx < len(tokens):
        if tokens[idx].isalpha():
            cmd = tokens[idx]
            idx += 1
        if not cmd:
            break
        is_rel = cmd.islower()
        op = cmd.upper()

        if op == 'M':
            first = True
            while has_num():
                rx = next_num()
                ry = next_num()
                nx = rx + (cx if is_rel else 0.0)
                ny = ry + (cy if is_rel else 0.0)
                qx = quantize_val(nx, scale)
                qy = quantize_val(ny, scale)
                if first:
                    if is_rel and out:
                        out.append(f'm{qx - qcx},{qy - qcy}')
                    else:
                        out.append(f'M{qx},{qy}')
                    sx, sy = nx, ny
                    qsx, qsy = qx, qy
                    first = False
                else:
                    if is_rel:
                        out.append(f'l{qx - qcx},{qy - qcy}')
                    else:
                        out.append(f'L{qx},{qy}')
                cx, cy = nx, ny
                qcx, qcy = qx, qy
        elif op == 'L':
            args: list[str] = []
            while has_num():
                nx = next_num() + (cx if is_rel else 0.0)
                ny = next_num() + (cy if is_rel else 0.0)
                qx = quantize_val(nx, scale)
                qy = quantize_val(ny, scale)
                args.append(fmt_pair(qx - qcx, qy - qcy) if is_rel else fmt_pair(qx, qy))
                cx, cy = nx, ny
                qcx, qcy = qx, qy
            if args:
                out.append(('l' if is_rel else 'L') + ' '.join(args))
        elif op == 'H':
            args = []
            while has_num():
                nx = next_num() + (cx if is_rel else 0.0)
                qx = quantize_val(nx, scale)
                args.append(fmt_int(qx - qcx) if is_rel else fmt_int(qx))
                cx = nx
                qcx = qx
            if args:
                out.append(('h' if is_rel else 'H') + ' '.join(args))
        elif op == 'V':
            args = []
            while has_num():
                ny = next_num() + (cy if is_rel else 0.0)
                qy = quantize_val(ny, scale)
                args.append(fmt_int(qy - qcy) if is_rel else fmt_int(qy))
                cy = ny
                qcy = qy
            if args:
                out.append(('v' if is_rel else 'V') + ' '.join(args))
        elif op == 'C':
            args = []
            while has_num():
                x1 = next_num() + (cx if is_rel else 0.0)
                y1 = next_num() + (cy if is_rel else 0.0)
                x2 = next_num() + (cx if is_rel else 0.0)
                y2 = next_num() + (cy if is_rel else 0.0)
                nx = next_num() + (cx if is_rel else 0.0)
                ny = next_num() + (cy if is_rel else 0.0)
                qx1, qy1 = quantize_val(x1, scale), quantize_val(y1, scale)
                qx2, qy2 = quantize_val(x2, scale), quantize_val(y2, scale)
                qx, qy = quantize_val(nx, scale), quantize_val(ny, scale)
                if is_rel:
                    args.append(
                        f'{qx1 - qcx},{qy1 - qcy} {qx2 - qcx},{qy2 - qcy} {qx - qcx},{qy - qcy}'
                    )
                else:
                    args.append(f'{qx1},{qy1} {qx2},{qy2} {qx},{qy}')
                cx, cy = nx, ny
                qcx, qcy = qx, qy
            if args:
                out.append(('c' if is_rel else 'C') + ' '.join(args))
        elif op == 'S' or op == 'Q':
            args = []
            while has_num():
                x1 = next_num() + (cx if is_rel else 0.0)
                y1 = next_num() + (cy if is_rel else 0.0)
                nx = next_num() + (cx if is_rel else 0.0)
                ny = next_num() + (cy if is_rel else 0.0)
                qx1, qy1 = quantize_val(x1, scale), quantize_val(y1, scale)
                qx, qy = quantize_val(nx, scale), quantize_val(ny, scale)
                if is_rel:
                    args.append(f'{qx1 - qcx},{qy1 - qcy} {qx - qcx},{qy - qcy}')
                else:
                    args.append(f'{qx1},{qy1} {qx},{qy}')
                cx, cy = nx, ny
                qcx, qcy = qx, qy
            if args:
                out.append(cmd + ' '.join(args))
        elif op == 'T':
            args = []
            while has_num():
                nx = next_num() + (cx if is_rel else 0.0)
                ny = next_num() + (cy if is_rel else 0.0)
                qx, qy = quantize_val(nx, scale), quantize_val(ny, scale)
                args.append(fmt_pair(qx - qcx, qy - qcy) if is_rel else fmt_pair(qx, qy))
                cx, cy = nx, ny
                qcx, qcy = qx, qy
            if args:
                out.append(('t' if is_rel else 'T') + ' '.join(args))
        elif op == 'A':
            args = []
            while has_num():
                rx = next_num()
                ry = next_num()
                rot = next_num()
                large = int(next_num())
                sweep = int(next_num())
                nx = next_num() + (cx if is_rel else 0.0)
                ny = next_num() + (cy if is_rel else 0.0)
                qrx = quantize_val(rx, scale)
                qry = quantize_val(ry, scale)
                qx, qy = quantize_val(nx, scale), quantize_val(ny, scale)
                qrot = int(round(rot))
                if is_rel:
                    args.append(f'{qrx},{qry} {qrot} {large},{sweep} {qx - qcx},{qy - qcy}')
                else:
                    args.append(f'{qrx},{qry} {qrot} {large},{sweep} {qx},{qy}')
                cx, cy = nx, ny
                qcx, qcy = qx, qy
            if args:
                out.append(('a' if is_rel else 'A') + ' '.join(args))
        elif op == 'Z':
            out.append('Z')
            cx, cy = sx, sy
            qcx, qcy = qsx, qsy
        else:
            while has_num():
                next_num()

    return ''.join(out)


def parse_path_points(d: str) -> list[tuple[float, float]]:
    """Convierte un path SVG (M/L/H/V/C/S/Q) en una polilínea densa."""
    tokens = [m.group(0) for m in CMD_RE.finditer(d)]
    pts: list[tuple[float, float]] = []
    idx = 0
    cmd = ''
    cx, cy = 0.0, 0.0
    sx, sy = 0.0, 0.0
    last_ctrl: tuple[float, float] | None = None

    def next_num() -> float:
        nonlocal idx
        val = float(tokens[idx])
        idx += 1
        return val

    def has_num() -> bool:
        return idx < len(tokens) and not tokens[idx].isalpha()

    while idx < len(tokens):
        if tokens[idx].isalpha():
            cmd = tokens[idx]
            idx += 1
        is_rel = cmd.islower()
        op = cmd.upper()

        if op == 'M':
            first = True
            while has_num():
                x = next_num() + (cx if is_rel else 0.0)
                y = next_num() + (cy if is_rel else 0.0)
                cx, cy = x, y
                if first:
                    sx, sy = x, y
                    first = False
                    op = 'L'
                pts.append((cx, cy))
            last_ctrl = None
        elif op == 'L':
            while has_num():
                cx = next_num() + (cx if is_rel else 0.0)
                cy = next_num() + (cy if is_rel else 0.0)
                pts.append((cx, cy))
            last_ctrl = None
        elif op == 'H':
            while has_num():
                cx = next_num() + (cx if is_rel else 0.0)
                pts.append((cx, cy))
            last_ctrl = None
        elif op == 'V':
            while has_num():
                cy = next_num() + (cy if is_rel else 0.0)
                pts.append((cx, cy))
            last_ctrl = None
        elif op == 'C':
            while has_num():
                x1 = next_num() + (cx if is_rel else 0.0)
                y1 = next_num() + (cy if is_rel else 0.0)
                x2 = next_num() + (cx if is_rel else 0.0)
                y2 = next_num() + (cy if is_rel else 0.0)
                x = next_num() + (cx if is_rel else 0.0)
                y = next_num() + (cy if is_rel else 0.0)
                for step in range(1, 9):
                    t = step / 8.0
                    u = 1.0 - t
                    px = u**3 * cx + 3 * u**2 * t * x1 + 3 * u * t**2 * x2 + t**3 * x
                    py = u**3 * cy + 3 * u**2 * t * y1 + 3 * u * t**2 * y2 + t**3 * y
                    pts.append((px, py))
                last_ctrl = (x2, y2)
                cx, cy = x, y
        elif op == 'S':
            while has_num():
                x1 = (2 * cx - last_ctrl[0]) if last_ctrl else cx
                y1 = (2 * cy - last_ctrl[1]) if last_ctrl else cy
                x2 = next_num() + (cx if is_rel else 0.0)
                y2 = next_num() + (cy if is_rel else 0.0)
                x = next_num() + (cx if is_rel else 0.0)
                y = next_num() + (cy if is_rel else 0.0)
                for step in range(1, 9):
                    t = step / 8.0
                    u = 1.0 - t
                    px = u**3 * cx + 3 * u**2 * t * x1 + 3 * u * t**2 * x2 + t**3 * x
                    py = u**3 * cy + 3 * u**2 * t * y1 + 3 * u * t**2 * y2 + t**3 * y
                    pts.append((px, py))
                last_ctrl = (x2, y2)
                cx, cy = x, y
        elif op == 'Q':
            while has_num():
                x1 = next_num() + (cx if is_rel else 0.0)
                y1 = next_num() + (cy if is_rel else 0.0)
                x = next_num() + (cx if is_rel else 0.0)
                y = next_num() + (cy if is_rel else 0.0)
                for step in range(1, 7):
                    t = step / 6.0
                    u = 1.0 - t
                    px = u**2 * cx + 2 * u * t * x1 + t**2 * x
                    py = u**2 * cy + 2 * u * t * y1 + t**2 * y
                    pts.append((px, py))
                last_ctrl = (x1, y1)
                cx, cy = x, y
        elif op == 'Z':
            pts.append((sx, sy))
            cx, cy = sx, sy
            last_ctrl = None
        else:
            while has_num():
                next_num()

    return pts


def resample_polyline_int(
    pts: list[tuple[float, float]], n: int = 16, scale: float = SCALE
) -> list[list[int]]:
    """Re-muestrea una polilínea a N puntos equidistantes cuantizados a enteros 0..100."""
    if not pts:
        return []
    if len(pts) == 1:
        return [[quantize_val(pts[0][0], scale), quantize_val(pts[0][1], scale)]]

    dists = [0.0]
    for i in range(1, len(pts)):
        dx = pts[i][0] - pts[i - 1][0]
        dy = pts[i][1] - pts[i - 1][1]
        dists.append(dists[-1] + math.hypot(dx, dy))

    total = dists[-1]
    if total < 1e-5:
        p = [quantize_val(pts[0][0], scale), quantize_val(pts[0][1], scale)]
        return [list(p) for _ in range(n)]

    out: list[list[int]] = []
    seg_idx = 0
    for k in range(n):
        target = (total * k) / (n - 1)
        while seg_idx < len(dists) - 2 and dists[seg_idx + 1] < target:
            seg_idx += 1
        d0, d1 = dists[seg_idx], dists[seg_idx + 1]
        span = max(1e-9, d1 - d0)
        alpha = max(0.0, min(1.0, (target - d0) / span))
        x = pts[seg_idx][0] + alpha * (pts[seg_idx + 1][0] - pts[seg_idx][0])
        y = pts[seg_idx][1] + alpha * (pts[seg_idx + 1][1] - pts[seg_idx][1])
        out.append([quantize_val(x, scale), quantize_val(y, scale)])
    return out


def quantize_existing_glyph(glyph: dict[str, Any], source_viewbox: float) -> dict[str, Any]:
    """Cuantiza un glifo ya compilado (p.ej. v1 en 0..109) a enteros 0..100."""
    scale = TARGET_VIEWBOX / source_viewbox
    new_strokes: list[dict[str, Any]] = []
    for st in glyph.get('strokes', []):
        raw_d = str(st.get('d') or '').strip()
        qd = quantize_svg_path(raw_d, scale) if raw_d else ''
        raw_median = st.get('median') or []
        if raw_median:
            q_median = [
                [quantize_val(float(p[0]), scale), quantize_val(float(p[1]), scale)]
                for p in raw_median
            ]
        else:
            q_median = resample_polyline_int(parse_path_points(raw_d), 16, scale)
        sx = q_median[0][0] if q_median else quantize_val(float(st.get('startX', 54.0)), scale)
        sy = q_median[0][1] if q_median else quantize_val(float(st.get('startY', 54.0)), scale)
        new_strokes.append({
            'index': int(st.get('index', len(new_strokes) + 1)),
            'd': qd,
            'kvgType': st.get('kvgType', ''),
            'terminationHint': st.get('terminationHint', ''),
            'startX': sx,
            'startY': sy,
            'median': q_median,
        })

    out: dict[str, Any] = {
        'char': glyph['char'],
        'codeHex': glyph.get('codeHex') or f'{ord(glyph["char"]):05x}',
        'strokes': new_strokes,
    }
    if glyph.get('elements'):
        out['elements'] = list(glyph['elements'])[:6]
    if glyph['char'] in PRINT_DIFF_NOTES:
        out['printDiffNote'] = PRINT_DIFF_NOTES[glyph['char']]
    elif glyph.get('printDiffNote'):
        out['printDiffNote'] = glyph['printDiffNote']
    return out


def parse_kanjivg_file(svg_path: Path) -> dict[str, Any] | None:
    hex_code = svg_path.stem.lower()
    if '-' in hex_code:
        hex_code = hex_code.split('-')[0]
    try:
        cp = int(hex_code, 16)
    except ValueError:
        return None
    char = chr(cp)
    raw = svg_path.read_text(encoding='utf-8')
    root = ET.fromstring(raw)

    strokes: list[dict[str, Any]] = []
    elements: list[str] = []

    kvg_element_key = '{http://kanjivg.tagaini.net}element'
    kvg_radical_key = '{http://kanjivg.tagaini.net}radical'
    kvg_type_key = '{http://kanjivg.tagaini.net}type'

    for elem in root.iter():
        tag_name = elem.tag.split('}')[-1]
        if tag_name == 'g':
            el_val = elem.attrib.get(kvg_element_key)
            if el_val and el_val not in elements and el_val != char:
                rad = elem.attrib.get(kvg_radical_key)
                label = f'{el_val} (radical)' if rad else el_val
                if label not in elements:
                    elements.append(label)
        elif tag_name == 'path':
            d = (elem.attrib.get('d') or '').strip()
            if not d:
                continue
            pts = parse_path_points(d)
            median = resample_polyline_int(pts, 16, SCALE)
            qd = quantize_svg_path(d, SCALE)
            sx = median[0][0] if median else 50
            sy = median[0][1] if median else 50
            kvg_type = elem.attrib.get(kvg_type_key, '')
            strokes.append({
                'index': len(strokes) + 1,
                'd': qd,
                'kvgType': kvg_type,
                'terminationHint': TERMINATION_MAP.get(kvg_type, ''),
                'startX': sx,
                'startY': sy,
                'median': median,
            })

    if not strokes:
        return None

    payload: dict[str, Any] = {
        'char': char,
        'codeHex': hex_code.zfill(5),
        'strokes': strokes,
    }
    if elements:
        payload['elements'] = elements[:6]
    if char in PRINT_DIFF_NOTES:
        payload['printDiffNote'] = PRINT_DIFF_NOTES[char]
    return payload


def load_earliest_kanji_shard_map(items_path: Path) -> dict[str, str]:
    """Mapea cada kanji al shard del nivel más temprano donde aparece en el catálogo."""
    stage_order = {stage: idx for idx, (stage, _) in enumerate(STAGE_TO_SHARD)}
    stage_shard = dict(STAGE_TO_SHARD)
    best_rank: dict[str, int] = {}

    if not items_path.exists():
        return {}

    doc = json.loads(items_path.read_text(encoding='utf-8'))
    for it in doc.get('items', []):
        stage = it.get('stage')
        if stage not in stage_order:
            continue
        rank = stage_order[stage]
        candidates: list[str] = list(it.get('taughtKanji') or [])
        jp = str(it.get('jp') or '')
        for ch in jp:
            cp = ord(ch)
            if 0x3400 <= cp <= 0x4DBF or 0x4E00 <= cp <= 0x9FFF:
                candidates.append(ch)
        for ch in candidates:
            if not ch:
                continue
            prev = best_rank.get(ch)
            if prev is None or rank < prev:
                best_rank[ch] = rank

    return {ch: stage_shard[STAGE_TO_SHARD[rank][0]] for ch, rank in best_rank.items()}


def load_existing_glyphs(out_dir: Path) -> tuple[dict[str, dict[str, Any]], float]:
    """Carga glifos existentes de v1 o v2 (sin perder ningún kanji) y devuelve su viewBox."""
    index_path = out_dir / 'index.json'
    source_vb = SOURCE_VIEWBOX
    glyphs: dict[str, dict[str, Any]] = {}
    if not index_path.exists():
        return glyphs, source_vb
    meta = json.loads(index_path.read_text(encoding='utf-8'))
    if meta.get('schema') == 'shirube.stroke-shards.v2':
        source_vb = float(meta.get('viewBox', TARGET_VIEWBOX))
    for shard_name in sorted(meta.get('shards', {}).keys()):
        p = out_dir / shard_name
        if not p.exists():
            continue
        data = json.loads(p.read_text(encoding='utf-8'))
        for ch, glyph in data.items():
            glyphs[ch] = glyph
    return glyphs, source_vb


def collect_shards_v2(
    source_dirs: list[Path],
    items_path: Path,
    out_dir: Path,
    from_existing: bool,
) -> dict[str, dict[str, Any]]:
    glyphs: dict[str, dict[str, Any]] = {}

    if from_existing:
        existing, existing_vb = load_existing_glyphs(out_dir)
        for ch, raw_glyph in existing.items():
            glyphs[ch] = quantize_existing_glyph(raw_glyph, existing_vb)

    # Superponer SVGs locales (si existen y aportan glifos actualizados)
    for sdir in source_dirs:
        if not sdir.exists():
            continue
        for svg_path in sorted(sdir.glob('*.svg')):
            parsed = parse_kanjivg_file(svg_path)
            if parsed:
                glyphs[parsed['char']] = parsed

    char_to_level_shard = load_earliest_kanji_shard_map(items_path)
    shards: dict[str, dict[str, Any]] = {name: {} for name in ALL_SHARD_NAMES}

    for ch in sorted(glyphs.keys(), key=ord):
        cp = ord(ch)
        if 0x3040 <= cp <= 0x30FF:
            target = 'kana.json'
        else:
            target = char_to_level_shard.get(ch, 'strokes-extra.json')
        shards[target][ch] = glyphs[ch]

    return shards


def verify_integrity(out_dir: Path = OUT_DIR) -> int:
    index_path = out_dir / 'index.json'
    if not index_path.exists():
        print(f'ERROR: falta {index_path}', file=sys.stderr)
        return 1
    meta = json.loads(index_path.read_text(encoding='utf-8'))
    if meta.get('schema') != 'shirube.stroke-shards.v2':
        print(f'ERROR: esquema inesperado {meta.get("schema")} (se esperaba shirube.stroke-shards.v2)', file=sys.stderr)
        return 1
    if meta.get('viewBox') != TARGET_VIEWBOX:
        print(f'ERROR: viewBox inesperado {meta.get("viewBox")} (se esperaba {TARGET_VIEWBOX})', file=sys.stderr)
        return 1
    shards_meta = meta.get('shards', {})
    if not shards_meta:
        print('ERROR: index.json no contiene shards', file=sys.stderr)
        return 1
    total = 0
    for name, expected in shards_meta.items():
        p = out_dir / name
        if not p.exists():
            print(f'ERROR: falta shard {p}', file=sys.stderr)
            return 1
        data = p.read_bytes()
        sha = hashlib.sha256(data).hexdigest()
        if sha != expected.get('sha256'):
            print(f'ERROR: sha256 distinto en {name}', file=sys.stderr)
            return 1
        parsed = json.loads(data.decode('utf-8'))
        if len(parsed) != int(expected.get('count', -1)):
            print(f'ERROR: conteo distinto en {name}', file=sys.stderr)
            return 1
        total += len(parsed)
    print(f'OK: {len(shards_meta)} shards KanjiVG v2 verificados (viewBox={TARGET_VIEWBOX}, {total} glifos).')
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description='Construye o verifica shards JSON v2 de trazos KanjiVG (0..100 por nivel).')
    parser.add_argument('--check', action='store_true', help='Verifica determinismo contra fuentes.')
    parser.add_argument('--verify-integrity', action='store_true', help='Verifica sha256, esquema v2 y conteo en public/strokes/.')
    parser.add_argument('--from-existing-shards', action='store_true', help='Preserva todos los glifos ya presentes en public/strokes/ y los cuantiza/re-shardea a v2.')
    parser.add_argument('--items-path', type=Path, default=ITEMS_PATH)
    parser.add_argument('--source-dir', type=Path, action='append', help='Directorio adicional de SVGs KanjiVG.')
    args = parser.parse_args()

    if args.verify_integrity:
        return verify_integrity()

    dirs = list(DEFAULT_SOURCE_DIRS)
    if args.source_dir:
        dirs.extend(args.source_dir)

    shards = collect_shards_v2(dirs, args.items_path, OUT_DIR, from_existing=args.from_existing_shards)
    index_entries: dict[str, dict[str, Any]] = {}
    shard_chars: dict[str, str] = {}
    total_glyphs = 0
    total_raw = 0
    total_gz = 0

    for name in ALL_SHARD_NAMES:
        content = shards.get(name, {})
        encoded = json.dumps(content, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        sha = hashlib.sha256(encoded).hexdigest()
        gz_len = len(gzip.compress(encoded, compresslevel=9))
        total_glyphs += len(content)
        total_raw += len(encoded)
        total_gz += gz_len
        index_entries[name] = {
            'count': len(content),
            'bytes': len(encoded),
            'gzipBytes': gz_len,
            'sha256': sha,
        }
        shard_chars[name] = ''.join(content.keys())

        target = OUT_DIR / name
        if args.check:
            if not target.exists() or target.read_bytes() != encoded:
                print(f'ERROR: shard desactualizado o faltante {target}', file=sys.stderr)
                return 1
        else:
            OUT_DIR.mkdir(parents=True, exist_ok=True)
            target.write_bytes(encoded)

    index_payload = json.dumps(
        {
            'schema': 'shirube.stroke-shards.v2',
            'viewBox': TARGET_VIEWBOX,
            'license': 'CC-BY-SA-3.0 (KanjiVG)',
            'totalGlyphs': total_glyphs,
            'shards': index_entries,
            'shardChars': shard_chars,
        },
        ensure_ascii=False,
        separators=(',', ':'),
    ).encode('utf-8') + b'\n'

    index_path = OUT_DIR / 'index.json'
    if args.check:
        if not index_path.exists() or index_path.read_bytes() != index_payload:
            print(f'ERROR: index.json desactualizado en {index_path}', file=sys.stderr)
            return 1
        print(f'OK: {len(index_entries)} shards KanjiVG v2 verificados ({total_glyphs} glifos).')
    else:
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        index_path.write_bytes(index_payload)
        print(
            f'Generados {len(index_entries)} shards v2 en {OUT_DIR} '
            f'({total_glyphs} glifos, raw={total_raw/1024:.1f} KiB, gzip={total_gz/1024:.1f} KiB, '
            f'index={len(index_payload)/1024:.1f} KiB).'
        )
        for name in ALL_SHARD_NAMES:
            info = index_entries[name]
            print(
                f'  {name:18s} count={info["count"]:4d}  '
                f'raw={info["bytes"]/1024:7.1f} KiB  gzip={info["gzipBytes"]/1024:6.1f} KiB'
            )
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
