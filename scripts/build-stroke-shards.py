#!/usr/bin/env python3
"""Compila SVGs KanjiVG en shards JSON compactos (kana + 32 shards de kanji) con medianas y pistas MEXT."""
from __future__ import annotations

import argparse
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
OUT_DIR = ROOT / 'public/strokes'

# Casos conocidos donde Kyōkashotai / manuscrito difiere de fuentes impresas Gothic/Minchō
PRINT_DIFF_NOTES: dict[str, str] = {
    'き': 'En escritura a mano (Kyōkashotai), el trazo 3 y el lazo inferior (trazo 4) quedan separados.',
    'さ': 'En escritura a mano (Kyōkashotai), el trazo 2 y la curva inferior (trazo 3) van separados.',
    'そ': 'Se escribe de un solo trazo continuo en zigzag antes de la curva inferior.',
    'り': 'Se escribe con dos trazos claramente separados (el primero termina con hane corto, el segundo con harai).',
    'ふ': 'En manuscrito los cuatro trazos están separados, aunque algunas fuentes los unan.',
    'ら': 'El punto superior va claramente separado de la curva inferior.'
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
    '㇏': 'Barrido hacia abajo-derecha (harai)'
}

CMD_RE = re.compile(r'([MmLlHhVvCcSsQqTtAaZz])|(-?\d*\.?\d+(?:[eE][-+]?\d+)?)')


def parse_path_points(d: str) -> list[tuple[float, float]]:
    """Convierte un path SVG (M/L/H/V/C/S/Q) en una polilínea densa en coordenadas 0..109."""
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


def resample_polyline(pts: list[tuple[float, float]], n: int = 16) -> list[list[float]]:
    """Re-muestrea una polilínea a N puntos equidistantes redondeados a 2 decimales."""
    if not pts:
        return []
    if len(pts) == 1:
        return [[round(pts[0][0], 2), round(pts[0][1], 2)]]

    dists = [0.0]
    for i in range(1, len(pts)):
        dx = pts[i][0] - pts[i - 1][0]
        dy = pts[i][1] - pts[i - 1][1]
        dists.append(dists[-1] + math.hypot(dx, dy))

    total = dists[-1]
    if total < 1e-5:
        return [[round(pts[0][0], 2), round(pts[0][1], 2)] for _ in range(n)]

    out: list[list[float]] = []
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
        out.append([round(x, 2), round(y, 2)])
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
            median = resample_polyline(pts, 16)
            sx = round(median[0][0], 2) if median else 54.0
            sy = round(median[0][1], 2) if median else 54.0
            kvg_type = elem.attrib.get(kvg_type_key, '')
            strokes.append({
                'index': len(strokes) + 1,
                'd': d,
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


def collect_shards(source_dirs: list[Path]) -> dict[str, dict[str, Any]]:
    kana_map: dict[str, Any] = {}
    kanji_buckets: dict[int, dict[str, Any]] = {i: {} for i in range(32)}

    for sdir in source_dirs:
        if not sdir.exists():
            continue
        for svg_path in sorted(sdir.glob('*.svg')):
            parsed = parse_kanjivg_file(svg_path)
            if not parsed:
                continue
            cp = ord(parsed['char'])
            # Hiragana (3040-309F) y Katakana (30A0-30FF) van en kana.json
            if 0x3040 <= cp <= 0x30FF:
                kana_map[parsed['char']] = parsed
            else:
                bucket = cp % 32
                kanji_buckets[bucket][parsed['char']] = parsed

    shards: dict[str, dict[str, Any]] = {'kana.json': kana_map}
    for bucket, data in kanji_buckets.items():
        shards[f'kanji-{bucket:02x}.json'] = data
    return shards


def verify_integrity() -> int:
    index_path = OUT_DIR / 'index.json'
    if not index_path.exists():
        print(f'ERROR: falta {index_path}', file=sys.stderr)
        return 1
    meta = json.loads(index_path.read_text(encoding='utf-8'))
    shards_meta = meta.get('shards', {})
    if len(shards_meta) != 33:
        print(f'ERROR: se esperaban 33 shards y hay {len(shards_meta)}', file=sys.stderr)
        return 1
    total = 0
    for name, expected in shards_meta.items():
        p = OUT_DIR / name
        if not p.exists():
            print(f'ERROR: falta shard {p}', file=sys.stderr)
            return 1
        data = p.read_bytes()
        sha = hashlib.sha256(data).hexdigest()
        if sha != expected.get('sha256'):
            print(f'ERROR: sha256 distinto en {name}', file=sys.stderr)
            return 1
        total += int(expected.get('count', 0))
    print(f'OK: 33 shards KanjiVG verificados por integridad ({total} glifos).')
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description='Construye o verifica shards JSON de trazos KanjiVG.')
    parser.add_argument('--check', action='store_true', help='Verifica determinismo contra SVGs fuente.')
    parser.add_argument('--verify-integrity', action='store_true', help='Verifica sha256 y conteo de los 33 shards en public/strokes/.')
    parser.add_argument('--source-dir', type=Path, action='append', help='Directorio adicional de SVGs KanjiVG.')
    args = parser.parse_args()

    if args.verify_integrity:
        return verify_integrity()

    dirs = list(DEFAULT_SOURCE_DIRS)
    if args.source_dir:
        dirs.extend(args.source_dir)

    shards = collect_shards(dirs)
    index_entries: dict[str, dict[str, Any]] = {}
    total_glyphs = 0

    for name, content in sorted(shards.items()):
        encoded = json.dumps(content, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        sha = hashlib.sha256(encoded).hexdigest()
        total_glyphs += len(content)
        index_entries[name] = {'count': len(content), 'bytes': len(encoded), 'sha256': sha}

        target = OUT_DIR / name
        if args.check:
            if not target.exists():
                print(f'ERROR: falta shard {target}', file=sys.stderr)
                return 1
            if target.read_bytes() != encoded:
                print(f'ERROR: shard desactualizado {target}', file=sys.stderr)
                return 1
        else:
            OUT_DIR.mkdir(parents=True, exist_ok=True)
            target.write_bytes(encoded)

    index_payload = json.dumps(
        {
            'schema': 'shirube.stroke-shards.v1',
            'license': 'CC-BY-SA-3.0 (KanjiVG)',
            'totalGlyphs': total_glyphs,
            'shards': index_entries,
        },
        ensure_ascii=False,
        indent=2,
    ).encode('utf-8') + b'\n'

    index_path = OUT_DIR / 'index.json'
    if args.check:
        if not index_path.exists() or index_path.read_bytes() != index_payload:
            print(f'ERROR: index.json desactualizado en {index_path}', file=sys.stderr)
            return 1
        print(f'OK: {len(shards)} shards KanjiVG verificados ({total_glyphs} glifos).')
    else:
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        index_path.write_bytes(index_payload)
        print(f'Generados {len(shards)} shards en {OUT_DIR} ({total_glyphs} glifos).')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
