#!/usr/bin/env python3
"""
Genera public/strokes/keisei.json cruzando las lecturas on'yomi de KANJIDIC2
(CC BY-SA 4.0) con los componentes (`elements`) de public/strokes/kanji-*.json.

Solo incluye kanji compuestos donde al menos un componente no-radical comparte
una o más lecturas on'yomi con el kanji completo.
"""
from __future__ import annotations

import gzip
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

KANJIDIC2_URL = 'https://www.edrdg.org/kanjidic/kanjidic2.xml.gz'
TMP_KANJIDIC2_GZ = Path('/tmp/kanjidic2.xml.gz')
STROKES_DIR = Path('public/strokes')
OUTPUT_PATH = STROKES_DIR / 'keisei.json'


def normalize_on_reading(reading: str) -> str:
    return re.sub(r'[\s\.\-]', '', reading.strip())


def download_kanjidic2(url: str, dest: Path) -> None:
    print(f'[keisei] Descargando {url} -> {dest}...', flush=True)
    req = urllib.request.Request(url, headers={'User-Agent': 'shirube-keisei-builder/1.0'})
    with urllib.request.urlopen(req, timeout=60) as resp, dest.open('wb') as out:
        while True:
            chunk = resp.read(65536)
            if not chunk:
                break
            out.write(chunk)
    print(f'[keisei] Descargado ({dest.stat().st_size // 1024} KB).', flush=True)


def parse_kanjidic2_onyomi(gz_path: Path) -> dict[str, set[str]]:
    on_map: dict[str, set[str]] = {}
    with gzip.open(gz_path, 'rb') as fh:
        for event, elem in ET.iterparse(fh, events=('end',)):
            if elem.tag != 'character':
                continue
            literal = elem.findtext('literal')
            if literal:
                readings: set[str] = set()
                for r in elem.findall('./reading_meaning/rmgroup/reading'):
                    if r.attrib.get('r_type') == 'ja_on' and r.text:
                        norm = normalize_on_reading(r.text)
                        if norm:
                            readings.add(norm)
                if readings:
                    on_map[literal] = readings
            elem.clear()
    print(f'[keisei] KANJIDIC2 parseado: {len(on_map)} kanji con on\'yomi.', flush=True)
    return on_map


def build_keisei_entries(on_map: dict[str, set[str]]) -> dict[str, dict[str, object]]:
    kanji_files = sorted(STROKES_DIR.glob('kanji-*.json'))
    entries: dict[str, dict[str, object]] = {}
    total_kanji = 0

    for kf in kanji_files:
        data = json.loads(kf.read_text(encoding='utf-8'))
        for ch, meta in data.items():
            total_kanji += 1
            ch_on = on_map.get(ch)
            if not ch_on or not isinstance(meta, dict):
                continue
            elements = meta.get('elements')
            if not isinstance(elements, list) or not elements:
                continue

            radicals: list[str] = []
            non_radicals: list[str] = []
            for raw_el in elements:
                if not isinstance(raw_el, str):
                    continue
                if raw_el.endswith(' (radical)'):
                    rad = raw_el[: -len(' (radical)')].strip()
                    if rad and rad != ch and rad not in radicals:
                        radicals.append(rad)
                else:
                    comp = raw_el.strip()
                    if comp and comp != ch and comp not in non_radicals:
                        non_radicals.append(comp)

            candidates: list[tuple[int, str, list[str]]] = []
            for comp in non_radicals:
                comp_on = on_map.get(comp)
                if not comp_on:
                    continue
                shared = sorted(ch_on & comp_on)
                if shared:
                    candidates.append((len(shared), comp, shared))

            if not candidates:
                continue

            # Elegimos el componente no-radical con más lecturas compartidas (en empate, el primero).
            _, best_phonetic, best_shared = max(candidates, key=lambda item: item[0])
            semantic = next((r for r in radicals if r != best_phonetic), radicals[0] if radicals else None)

            entry: dict[str, object] = {
                'phonetic': best_phonetic,
                'sharedOn': best_shared,
            }
            if semantic:
                entry['semantic'] = semantic
            entries[ch] = entry

    print(f'[keisei] Kanji inspeccionados: {total_kanji} -> keisei detectados: {len(entries)}.', flush=True)
    return entries


def main() -> int:
    try:
        download_kanjidic2(KANJIDIC2_URL, TMP_KANJIDIC2_GZ)
        on_map = parse_kanjidic2_onyomi(TMP_KANJIDIC2_GZ)
        entries = build_keisei_entries(on_map)
        payload = {
            'schema': 'shirube.keisei.v1',
            'source': 'KANJIDIC2 (EDRDG, CC BY-SA 4.0) + KanjiVG',
            'count': len(entries),
            'entries': entries,
        }
        OUTPUT_PATH.write_text(
            json.dumps(payload, ensure_ascii=False, separators=(',', ':')),
            encoding='utf-8',
        )
        size_kb = round(OUTPUT_PATH.stat().st_size / 1024, 2)
        print(f'[keisei] Escrito {OUTPUT_PATH} ({size_kb} KB, {len(entries)} entradas).', flush=True)
        return 0
    finally:
        if TMP_KANJIDIC2_GZ.exists():
            TMP_KANJIDIC2_GZ.unlink()
            print(f'[keisei] Limpiado {TMP_KANJIDIC2_GZ}.', flush=True)


if __name__ == '__main__':
    raise SystemExit(main())
