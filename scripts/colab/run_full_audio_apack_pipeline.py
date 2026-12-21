#!/usr/bin/env python3
"""Pipeline completo reanudable de audio Shirube -> bundles .apack (Opus + AAC).

Características:
  - Checkpoint atómico por clip (--resume).
  - Separa moras aisladas (frase portadora + ctc-forced-aligner / fallback RMS + aloop)
    de palabras/oraciones/diálogos (2-pass loudnorm EBU R128).
  - QA automático con kotoba-tech/kotoba-whisper-v2.0-faster; si falla, reintenta
    vía /accent_phrases?is_kana=true en katakana y registra fallos residuales en qa_failures.json.
  - Codificación dual-codec (Opus 32k VBR .ogg + AAC-LC 64k .m4a).
  - Empaquetado final llamando a scripts/build-apack-bundles.py --verify (< 24 MiB/pack).
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
import time
from collections import defaultdict
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from aivis_colab_common import (
    DEFAULT_ENGINE_PORT,
    FEMALE_VOICES,
    KotobaWhisperQA,
    bootstrap_aivis_engine,
    build_mora_carrier,
    encode_dual_codec,
    ensure_cuda12_libs,
    ensure_voice_ready,
    extract_mora_with_aligner,
    is_isolated_mora_entry,
    load_manifest_entries,
    normalize_wav_dual,
    synthesize_phrase,
)

REPO_ROOT = SCRIPT_DIR.parent.parent
DEFAULT_MANIFEST = REPO_ROOT / "src/audio/manifest.json"
BUILD_APACK_SCRIPT = REPO_ROOT / "scripts/build-apack-bundles.py"


def _write_json_atomic(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(path)


def _load_checkpoint(path: Path) -> dict[str, Any]:
    if path.is_file():
        return json.loads(path.read_text(encoding="utf-8"))
    return {"completed": {}, "qaFailures": {}}


def _pack_group_for_id(entry_id: str) -> str:
    if entry_id.startswith(("vowel-", "kana-", "yoon-")):
        return "fundamentos-kana"
    if entry_id.startswith("fund-"):
        return "fundamentos"
    if entry_id.startswith("kanji-"):
        return "kanji"
    if entry_id.startswith("word-"):
        return "vocab"
    if entry_id.startswith("gram-"):
        return "gramatica"
    if entry_id.startswith(("dlg-", "read-")):
        return "dialogos-lectura"
    if entry_id.startswith("audio."):
        parts = entry_id.split(".")
        return f"{parts[0]}-{parts[1]}" if len(parts) > 1 else "audio"
    return "general"


def build_batch_spec(
    codec_dir: Path,
    ext: str,
    entry_ids: list[str],
    max_pack_bytes: int,
) -> dict[str, Any]:
    """Agrupa clips por prefijo y divide si exceden max_pack_bytes (< 24 MiB)."""
    grouped: dict[str, list[tuple[str, Path, int]]] = defaultdict(list)
    for eid in sorted(entry_ids):
        clip_path = codec_dir / f"{eid}{ext}"
        if not clip_path.is_file():
            continue
        grouped[_pack_group_for_id(eid)].append((eid, clip_path, clip_path.stat().st_size))

    packs: list[dict[str, Any]] = []
    for base_name in sorted(grouped.keys()):
        items = grouped[base_name]
        chunk: list[dict[str, str]] = []
        chunk_bytes = 0
        part = 1
        for eid, clip_path, size in items:
            if chunk and (chunk_bytes + size) > max_pack_bytes:
                pack_id = base_name if part == 1 and len(items) == len(chunk) else f"{base_name}-{part:02d}"
                packs.append({"packId": pack_id, "files": chunk})
                chunk = []
                chunk_bytes = 0
                part += 1
            chunk.append({"id": eid, "path": str(clip_path.resolve())})
            chunk_bytes += size
        if chunk:
            pack_id = base_name if part == 1 else f"{base_name}-{part:02d}"
            packs.append({"packId": pack_id, "files": chunk})
    return {"packs": packs}


def main() -> int:
    parser = argparse.ArgumentParser(description="Pipeline completo reanudable AivisSpeech -> .apack.")
    parser.add_argument("--voice", required=True, choices=tuple(FEMALE_VOICES.keys()))
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--out-dir", type=Path, default=REPO_ROOT / "output/apack-build")
    parser.add_argument("--work-dir", type=Path, default=Path("/tmp/aivis-colab"))
    parser.add_argument("--port", type=int, default=DEFAULT_ENGINE_PORT)
    parser.add_argument("--resume", action="store_true", help="Reanuda desde checkpoint.json.")
    parser.add_argument("--limit", type=int, default=None, help="Limita el número de clips (pruebas).")
    parser.add_argument("--skip-qa", action="store_true")
    parser.add_argument("--max-pack-mib", type=float, default=20.0, help="Tope por pack (<= 24 MiB).")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if args.max_pack_mib <= 0 or args.max_pack_mib > 24.0:
        parser.error("--max-pack-mib debe estar en (0, 24.0]")

    entries = load_manifest_entries(args.manifest)
    items = list(entries.items())
    if args.limit is not None:
        items = items[: args.limit]

    mora_count = sum(1 for eid, entry in items if is_isolated_mora_entry(eid, entry))
    phrase_count = len(items) - mora_count
    voice_spec = FEMALE_VOICES[args.voice]

    if args.dry_run:
        print(
            f"DRY-RUN pipeline completo | voz={voice_spec.key} ({voice_spec.speaker_name} · {voice_spec.style_name}) | "
            f"total={len(items)} (moras={mora_count}, frases={phrase_count})"
        )
        print(f"  out_dir: {args.out_dir}")
        print(f"  pack_script: {BUILD_APACK_SCRIPT} (exists={BUILD_APACK_SCRIPT.is_file()})")
        print(f"  max_pack_mib: {args.max_pack_mib}")
        return 0

    args.out_dir.mkdir(parents=True, exist_ok=True)
    opus_dir = args.out_dir / "opus"
    aac_dir = args.out_dir / "aac"
    apack_dir = args.out_dir / "apacks"
    checkpoint_path = args.out_dir / "checkpoint.json"
    qa_failures_path = args.out_dir / "qa_failures.json"

    checkpoint = _load_checkpoint(checkpoint_path) if args.resume else {"completed": {}, "qaFailures": {}}
    completed: dict[str, Any] = checkpoint["completed"]
    qa_failures: dict[str, Any] = checkpoint["qaFailures"]

    env = ensure_cuda12_libs(install_missing=True)
    proc = bootstrap_aivis_engine(args.work_dir, port=args.port, use_gpu=True, env=env)
    base_url = f"http://127.0.0.1:{args.port}"
    qa_runner = None if args.skip_qa else KotobaWhisperQA()

    try:
        speaker_id = ensure_voice_ready(base_url, voice_spec)
        print(f"[pipeline] Voz {voice_spec.key} lista (speaker_id={speaker_id}). Procesando {len(items)} clips ...")

        with tempfile.TemporaryDirectory(prefix="shirube-pipeline-") as tmp:
            tmp_dir = Path(tmp)
            for idx, (entry_id, entry) in enumerate(items, start=1):
                out_ogg = opus_dir / f"{entry_id}.ogg"
                out_m4a = aac_dir / f"{entry_id}.m4a"
                if args.resume and entry_id in completed and out_ogg.is_file() and out_m4a.is_file():
                    continue

                is_mora = is_isolated_mora_entry(entry_id, entry)
                jp_text = str(entry.get("jp") or "").strip()
                reading = str(entry.get("reading") or jp_text).strip()
                raw_wav = tmp_dir / "raw.wav"
                norm_wav = tmp_dir / "norm.wav"
                used_kana_retry = False
                align_info: dict[str, Any] | None = None
                qa_info: dict[str, Any] | None = None

                if is_mora:
                    carrier_text, target_kata = build_mora_carrier(reading)
                    carrier_wav = tmp_dir / "carrier.wav"
                    synthesize_phrase(base_url, speaker_id, carrier_text, carrier_wav)
                    align_info = extract_mora_with_aligner(
                        carrier_wav,
                        carrier_text,
                        target_kata,
                        raw_wav,
                    )
                    norm_info = normalize_wav_dual(raw_wav, norm_wav)
                else:
                    synth_text = jp_text or reading
                    synthesize_phrase(base_url, speaker_id, synth_text, raw_wav, is_kana=False)
                    norm_info = normalize_wav_dual(raw_wav, norm_wav)

                    if qa_runner is not None and reading:
                        qa_info = qa_runner.verify_clip(norm_wav, reading)
                        if not qa_info["passed"]:
                            used_kana_retry = True
                            synthesize_phrase(base_url, speaker_id, reading, raw_wav, is_kana=True)
                            norm_info = normalize_wav_dual(raw_wav, norm_wav)
                            qa_info = qa_runner.verify_clip(norm_wav, reading)
                            if not qa_info["passed"]:
                                qa_failures[entry_id] = qa_info

                encode_dual_codec(norm_wav, out_ogg, out_m4a)
                completed[entry_id] = {
                    "kind": "mora" if is_mora else "phrase",
                    "durationMs": norm_info["durationMs"],
                    "normMode": norm_info["mode"],
                    "kanaRetry": used_kana_retry,
                    "alignMethod": align_info["method"] if align_info else None,
                    "qaPassed": qa_info["passed"] if qa_info is not None else None,
                    "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                }
                _write_json_atomic(checkpoint_path, checkpoint)
                if qa_failures:
                    _write_json_atomic(qa_failures_path, qa_failures)

                if idx % 100 == 0 or idx == len(items):
                    print(f"[pipeline] Progreso {idx}/{len(items)} (qa_failures={len(qa_failures)})")
    finally:
        if proc.poll() is None:
            proc.terminate()

    max_pack_bytes = int(args.max_pack_mib * 1024 * 1024)
    all_ids = [eid for eid, _ in items]
    opus_spec = build_batch_spec(opus_dir, ".ogg", all_ids, max_pack_bytes)
    aac_spec = build_batch_spec(aac_dir, ".m4a", all_ids, max_pack_bytes)

    opus_spec_path = args.out_dir / "batch-opus.json"
    aac_spec_path = args.out_dir / "batch-aac.json"
    _write_json_atomic(opus_spec_path, opus_spec)
    _write_json_atomic(aac_spec_path, aac_spec)

    apack_dir.mkdir(parents=True, exist_ok=True)
    opus_manifest_path = apack_dir / "apack-manifest.opus.json"
    aac_manifest_path = apack_dir / "apack-manifest.aac.json"

    subprocess.run(
        [
            sys.executable,
            str(BUILD_APACK_SCRIPT),
            "--input",
            str(opus_spec_path),
            "--codec",
            "opus",
            "--output",
            str(apack_dir),
            "--manifest",
            str(opus_manifest_path),
            "--verify",
        ],
        check=True,
    )
    subprocess.run(
        [
            sys.executable,
            str(BUILD_APACK_SCRIPT),
            "--input",
            str(aac_spec_path),
            "--codec",
            "aac",
            "--output",
            str(apack_dir),
            "--manifest",
            str(aac_manifest_path),
            "--verify",
        ],
        check=True,
    )

    combined = {
        "version": 1,
        "voice": {
            "key": voice_spec.key,
            "speakerName": voice_spec.speaker_name,
            "styleName": voice_spec.style_name,
            "uuid": voice_spec.uuid,
            "credit": voice_spec.credit,
            "license": voice_spec.license,
        },
        "totalEntries": len(items),
        "qaFailuresCount": len(qa_failures),
        "opus": json.loads(opus_manifest_path.read_text(encoding="utf-8")),
        "aac": json.loads(aac_manifest_path.read_text(encoding="utf-8")),
    }
    combined_path = apack_dir / "apack-manifest.json"
    _write_json_atomic(combined_path, combined)
    print(f"[pipeline] Completado. Manifiesto combinado: {combined_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
