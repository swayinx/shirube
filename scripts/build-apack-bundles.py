#!/usr/bin/env python3
"""Build and verify binary .apack v1 audio bundles (stdlib Python 3 only).

Format v1:
- 12-byte little-endian header:
  - 0..3:  ASCII "APCK"
  - 4..5:  uint16 version (1)
  - 6..7:  uint16 codec (1 = Ogg Opus, 2 = AAC-LC MP4)
  - 8..11: uint32 indexByteLength
- UTF-8 compact JSON index:
  - [[entryId, byteOffset, byteLength], ...]
  - byteOffset is relative to payload start (12 + indexByteLength)
- Raw concatenated clip bytes with no padding.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import struct
import sys
import tempfile
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

APACK_MAGIC = b"APCK"
APACK_VERSION = 1
APACK_HEADER_FMT = "<4sHHI"
APACK_HEADER_SIZE = struct.calcsize(APACK_HEADER_FMT)
CODEC_IDS: Dict[str, int] = {"opus": 1, "aac": 2}
CODEC_BY_ID: Dict[int, str] = {v: k for k, v in CODEC_IDS.items()}
CODEC_EXTENSIONS: Dict[str, Tuple[str, ...]] = {
    "opus": (".ogg", ".opus"),
    "aac": (".m4a", ".aac", ".mp4"),
}
MAX_PACK_BYTES = 24 * 1024 * 1024  # 24 MiB safety margin under Cloudflare 25 MiB limit


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def pack_apack_bytes(codec: str, clips: Sequence[Tuple[str, bytes]]) -> Tuple[bytes, List[str]]:
    if codec not in CODEC_IDS:
        raise ValueError(f"Unsupported codec {codec!r}; expected one of {tuple(CODEC_IDS)}")

    seen = set()
    index_tuples: List[List[object]] = []
    payload_parts: List[bytes] = []
    offset = 0

    for entry_id, data in clips:
        if not entry_id:
            raise ValueError("Clip entryId must be non-empty")
        if entry_id in seen:
            raise ValueError(f"Duplicate entryId {entry_id!r}")
        seen.add(entry_id)
        length = len(data)
        index_tuples.append([entry_id, offset, length])
        payload_parts.append(data)
        offset += length

    index_bytes = json.dumps(index_tuples, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    header = struct.pack(APACK_HEADER_FMT, APACK_MAGIC, APACK_VERSION, CODEC_IDS[codec], len(index_bytes))
    archive = b"".join([header, index_bytes, *payload_parts])
    return archive, [entry_id for entry_id, _ in clips]


def parse_apack_bytes(raw: bytes) -> Tuple[str, Dict[str, bytes]]:
    if len(raw) < APACK_HEADER_SIZE:
        raise ValueError(f"Truncated .apack header ({len(raw)} bytes)")

    magic, version, codec_id, index_len = struct.unpack_from(APACK_HEADER_FMT, raw, 0)
    if magic != APACK_MAGIC:
        raise ValueError(f"Bad .apack magic {magic!r}; expected {APACK_MAGIC!r}")
    if version != APACK_VERSION:
        raise ValueError(f"Unsupported .apack version {version}; expected {APACK_VERSION}")
    if codec_id not in CODEC_BY_ID:
        raise ValueError(f"Unknown .apack codec id {codec_id}")

    payload_start = APACK_HEADER_SIZE + index_len
    if index_len == 0 or payload_start > len(raw):
        raise ValueError(f"Invalid .apack indexByteLength {index_len} for buffer size {len(raw)}")

    index_obj = json.loads(raw[APACK_HEADER_SIZE:payload_start].decode("utf-8"))
    if not isinstance(index_obj, list):
        raise ValueError("Invalid .apack index: expected JSON array")

    payload = raw[payload_start:]
    payload_len = len(payload)
    entries: Dict[str, bytes] = {}

    for pos, item in enumerate(index_obj):
        if not isinstance(item, list) or len(item) != 3:
            raise ValueError(f"Invalid .apack index tuple at {pos}")
        entry_id, offset, length = item
        if not isinstance(entry_id, str) or not entry_id:
            raise ValueError(f"Invalid entryId at {pos}")
        if not isinstance(offset, int) or isinstance(offset, bool) or offset < 0:
            raise ValueError(f"Invalid byteOffset for {entry_id!r}")
        if not isinstance(length, int) or isinstance(length, bool) or length < 0:
            raise ValueError(f"Invalid byteLength for {entry_id!r}")
        if offset > payload_len or length > payload_len - offset:
            raise ValueError(
                f"Entry {entry_id!r} range [{offset}, {offset + length}) exceeds payload ({payload_len})"
            )
        if entry_id in entries:
            raise ValueError(f"Duplicate entryId {entry_id!r}")
        entries[entry_id] = payload[offset : offset + length]

    return CODEC_BY_ID[codec_id], entries


def collect_clips_from_dir(directory: Path, codec: str) -> List[Tuple[str, Path]]:
    exts = CODEC_EXTENSIONS[codec]
    files = sorted(
        p for p in directory.rglob("*") if p.is_file() and p.suffix.lower() in exts
    )
    if not files:
        raise ValueError(f"No {codec} audio files ({', '.join(exts)}) found in {directory}")
    seen: Dict[str, Path] = {}
    clips: List[Tuple[str, Path]] = []
    for file_path in files:
        entry_id = file_path.stem
        if entry_id in seen:
            raise ValueError(
                f"Duplicate entryId {entry_id!r} from {seen[entry_id]} and {file_path}"
            )
        seen[entry_id] = file_path
        clips.append((entry_id, file_path))
    return clips


def load_batch_specs(input_path: Path, codec: str, pack_id_override: Optional[str]) -> List[Tuple[str, List[Tuple[str, Path]]]]:
    if input_path.is_dir():
        pack_id = pack_id_override or input_path.name or "audio-pack"
        return [(pack_id, collect_clips_from_dir(input_path, codec))]

    if input_path.is_file() and input_path.suffix.lower() == ".json":
        base_dir = input_path.parent
        raw_spec = json.loads(input_path.read_text(encoding="utf-8"))
        batches: List[Tuple[str, List[Tuple[str, Path]]]] = []

        if isinstance(raw_spec, dict) and "packs" in raw_spec and isinstance(raw_spec["packs"], list):
            items: Iterable[object] = raw_spec["packs"]
        elif isinstance(raw_spec, list):
            items = raw_spec
        elif isinstance(raw_spec, dict):
            items = [{"packId": k, "files": v} for k, v in raw_spec.items()]
        else:
            raise ValueError("Batch JSON must be a list of pack objects or a {packId: [files]} map")

        for item in items:
            if not isinstance(item, dict) or "packId" not in item or "files" not in item:
                raise ValueError(f"Invalid batch entry: {item!r}")
            pack_id = str(item["packId"]).strip()
            file_list = item["files"]
            if not pack_id or not isinstance(file_list, list) or not file_list:
                raise ValueError(f"Batch entry {pack_id!r} must have a non-empty files list")

            clips: List[Tuple[str, Path]] = []
            seen = set()
            for entry in file_list:
                if isinstance(entry, str):
                    p = Path(entry)
                    resolved = p if p.is_absolute() else (base_dir / p)
                    entry_id = resolved.stem
                elif isinstance(entry, dict) and "path" in entry:
                    p = Path(str(entry["path"]))
                    resolved = p if p.is_absolute() else (base_dir / p)
                    entry_id = str(entry.get("id") or resolved.stem)
                else:
                    raise ValueError(f"Invalid file reference in pack {pack_id!r}: {entry!r}")
                if not resolved.is_file():
                    raise FileNotFoundError(f"Missing clip file {resolved} for pack {pack_id!r}")
                if entry_id in seen:
                    raise ValueError(f"Duplicate entryId {entry_id!r} in pack {pack_id!r}")
                seen.add(entry_id)
                clips.append((entry_id, resolved))
            batches.append((pack_id, clips))

        return batches

    raise ValueError(f"Input path must be a directory or JSON batch file: {input_path}")


def verify_pack_file(
    pack_path: Path,
    expected_codec: str,
    expected_sha256: str,
    expected_clip_hashes: Dict[str, str],
) -> None:
    raw = pack_path.read_bytes()
    actual_sha = sha256_bytes(raw)
    if actual_sha != expected_sha256:
        raise ValueError(f"{pack_path.name}: archive sha256 mismatch ({actual_sha} != {expected_sha256})")

    parsed_codec, parsed_entries = parse_apack_bytes(raw)
    if parsed_codec != expected_codec:
        raise ValueError(f"{pack_path.name}: codec mismatch ({parsed_codec} != {expected_codec})")
    if set(parsed_entries.keys()) != set(expected_clip_hashes.keys()):
        raise ValueError(f"{pack_path.name}: entry set mismatch during verification")

    for entry_id, expected_hash in expected_clip_hashes.items():
        actual_hash = sha256_bytes(parsed_entries[entry_id])
        if actual_hash != expected_hash:
            raise ValueError(f"{pack_path.name}: clip {entry_id!r} sha256 mismatch")


def build_bundles(
    input_path: Path,
    codec: str,
    output_dir: Path,
    pack_id_override: Optional[str] = None,
    manifest_path: Optional[Path] = None,
    max_bytes: int = MAX_PACK_BYTES,
    verify: bool = False,
) -> Dict[str, object]:
    if max_bytes <= 0 or max_bytes > MAX_PACK_BYTES:
        raise ValueError(f"max_bytes must be within (0, {MAX_PACK_BYTES}]")

    output_dir.mkdir(parents=True, exist_ok=True)
    batches = load_batch_specs(input_path, codec, pack_id_override)
    manifest_packs: List[Dict[str, object]] = []

    for pack_id, clip_paths in batches:
        clip_bytes_list: List[Tuple[str, bytes]] = []
        clip_hashes: Dict[str, str] = {}
        for entry_id, file_path in clip_paths:
            data = file_path.read_bytes()
            clip_bytes_list.append((entry_id, data))
            clip_hashes[entry_id] = sha256_bytes(data)

        archive, entry_ids = pack_apack_bytes(codec, clip_bytes_list)
        if len(archive) > max_bytes:
            raise ValueError(
                f"Pack {pack_id!r} size {len(archive)} bytes exceeds limit {max_bytes} bytes"
            )

        digest = sha256_bytes(archive)
        file_name = f"{pack_id}.{codec}.{digest[:12]}.apack"
        out_path = output_dir / file_name
        out_path.write_bytes(archive)

        if verify:
            verify_pack_file(out_path, codec, digest, clip_hashes)

        manifest_packs.append(
            {
                "packId": pack_id,
                "codec": codec,
                "fileName": file_name,
                "sha256": digest,
                "bytes": len(archive),
                "clipCount": len(entry_ids),
                "entries": entry_ids,
            }
        )

    manifest: Dict[str, object] = {
        "version": APACK_VERSION,
        "codec": codec,
        "packs": manifest_packs,
    }
    target_manifest = manifest_path or (output_dir / "apack-manifest.json")
    target_manifest.parent.mkdir(parents=True, exist_ok=True)
    target_manifest.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return manifest


def run_self_test() -> None:
    with tempfile.TemporaryDirectory(prefix="apack-selftest-") as tmp:
        tmp_path = Path(tmp)
        in_opus = tmp_path / "opus_src"
        in_aac = tmp_path / "aac_src"
        out_dir = tmp_path / "out"
        in_opus.mkdir()
        in_aac.mkdir()

        (in_opus / "vowel-a.ogg").write_bytes(b"OggS-clip-a-0123456789")
        (in_opus / "kana-ka.ogg").write_bytes(b"OggS-clip-ka-abcdef")
        (in_aac / "vowel-a.m4a").write_bytes(b"\x00\x00\x00\x18ftypM4A -a")
        (in_aac / "kana-ka.m4a").write_bytes(b"\x00\x00\x00\x18ftypM4A -ka")

        m_opus = build_bundles(in_opus, "opus", out_dir, pack_id_override="fundamentos", verify=True)
        m_aac = build_bundles(in_aac, "aac", out_dir, pack_id_override="fundamentos", verify=True)
        assert m_opus["packs"][0]["clipCount"] == 2
        assert m_aac["packs"][0]["clipCount"] == 2

        # Verify oversize rejection
        oversize_failed = False
        try:
            build_bundles(in_opus, "opus", out_dir, pack_id_override="tiny-limit", max_bytes=16, verify=False)
        except ValueError:
            oversize_failed = True
        assert oversize_failed, "Expected oversized pack to raise ValueError"

        # Verify corrupted header rejection
        corrupt_failed = False
        try:
            parse_apack_bytes(b"NOPE\x01\x00\x01\x00\x02\x00\x00\x00[]")
        except ValueError:
            corrupt_failed = True
        assert corrupt_failed, "Expected bad magic to raise ValueError"

    print("OK: build-apack-bundles.py self-test passed (opus, aac, verify, oversize, corrupt).")


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Build and verify .apack v1 binary audio bundles.")
    parser.add_argument("--input", type=Path, help="Input directory of audio clips or JSON batch specification.")
    parser.add_argument("--codec", choices=("opus", "aac"), help="Target audio codec.")
    parser.add_argument("--output", type=Path, help="Output directory for generated .apack files.")
    parser.add_argument("--pack-id", dest="pack_id", default=None, help="Optional packId override for directory input.")
    parser.add_argument("--manifest", type=Path, default=None, help="Optional manifest JSON output path.")
    parser.add_argument("--max-bytes", dest="max_bytes", type=int, default=MAX_PACK_BYTES, help="Max allowed pack size in bytes (<= 24 MiB).")
    parser.add_argument("--verify", action="store_true", help="Re-read and verify every generated .apack archive.")
    parser.add_argument("--self-test", dest="self_test", action="store_true", help="Run built-in self-test.")
    args = parser.parse_args(argv)

    if args.self_test:
        run_self_test()
        return 0

    if not args.input or not args.codec or not args.output:
        parser.error("--input, --codec, and --output are required unless --self-test is used.")

    manifest = build_bundles(
        input_path=args.input,
        codec=args.codec,
        output_dir=args.output,
        pack_id_override=args.pack_id,
        manifest_path=args.manifest,
        max_bytes=args.max_bytes,
        verify=args.verify,
    )
    print(json.dumps(manifest, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
