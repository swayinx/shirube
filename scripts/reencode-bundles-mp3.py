#!/usr/bin/env python3
"""Recodifica los bundles `.tar` de `public/audio/bundles/` de `.m4a` a `.mp3` universal (48kHz mono 64kbps) y actualiza `src/audio/manifest.json`."""
from __future__ import annotations

import json
import subprocess
import tarfile
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUNDLES_DIR = ROOT / 'public/audio/bundles'
MANIFEST_PATH = ROOT / 'src/audio/manifest.json'


def convert_one(args: tuple[Path, Path]) -> Path:
    src_m4a, dst_mp3 = args
    subprocess.run(
        [
            'ffmpeg', '-y', '-loglevel', 'error', '-i', str(src_m4a),
            '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '48000', '-ac', '1',
            str(dst_mp3),
        ],
        check=True,
    )
    return dst_mp3


def process_tar(tar_path: Path) -> int:
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        in_dir = tmp_dir / 'in'
        out_dir = tmp_dir / 'out'
        in_dir.mkdir()
        out_dir.mkdir()

        with tarfile.open(tar_path, 'r') as tar:
            tar.extractall(in_dir, filter='data')

        m4as = sorted(in_dir.glob('*.m4a'))
        if not m4as:
            return 0

        jobs = [(m, out_dir / f'{m.stem}.mp3') for m in m4as]
        with ThreadPoolExecutor(max_workers=4) as pool:
            mp3s = list(pool.map(convert_one, jobs))

        tmp_tar = tmp_dir / f'{tar_path.name}.new'
        with tarfile.open(tmp_tar, 'w') as tar:
            for mp3 in sorted(mp3s):
                tar.add(mp3, arcname=mp3.name)

        tar_path.write_bytes(tmp_tar.read_bytes())
        return len(mp3s)


def main() -> int:
    total = 0
    for tar_path in sorted(BUNDLES_DIR.glob('*.tar')):
        count = process_tar(tar_path)
        total += count
        print(f'[reencode-mp3] {tar_path.name}: {count} clips -> MP3 ({tar_path.stat().st_size / 1024:.1f} KB)')

    manifest = json.loads(MANIFEST_PATH.read_text(encoding='utf-8'))
    entries = manifest.get('entries', {})
    updated = 0
    for meta in entries.values():
        if isinstance(meta, dict) and meta.get('bundleUrl') and str(meta.get('bundleEntry', '')).endswith('.m4a'):
            meta['bundleEntry'] = str(meta['bundleEntry'])[:-4] + '.mp3'
            updated += 1

    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'[reencode-mp3] Total: {total} clips recodificados, {updated} entradas actualizadas en manifest.json.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
