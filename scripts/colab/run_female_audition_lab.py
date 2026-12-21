#!/usr/bin/env python3
"""Audición femenina rápida (~2 min en Colab GPU) sobre 15 clips críticos.

Compara honoka, morioki y airi (みちのくあいり · estilo 標準, ACML 1.0):
  - 11 moras difíciles (あ う は へ を け つ ふ ら ん きゃ) vía frase portadora
    + ctc-forced-aligner (con fallback RMS) + normalización aloop (< 400 ms).
  - 4 palabras/oraciones reales de src/audio/manifest.json con QA kotoba-whisper.

Genera audition_report.json y audition-female.html sin tocar public/audio/.
"""

from __future__ import annotations

import argparse
import html
import json
import sys
import tempfile
import time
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
    hiragana_to_katakana,
    load_manifest_entries,
    normalize_wav_dual,
    synthesize_phrase,
)

REPO_ROOT = SCRIPT_DIR.parent.parent
DEFAULT_MANIFEST = REPO_ROOT / "src/audio/manifest.json"
CRITICAL_MORAS: list[tuple[str, str]] = [
    ("mora-a", "あ"),
    ("mora-u", "う"),
    ("mora-ha", "は"),
    ("mora-he", "へ"),
    ("mora-wo", "を"),
    ("mora-ke", "け"),
    ("mora-tsu", "つ"),
    ("mora-fu", "ふ"),
    ("mora-ra", "ら"),
    ("mora-n", "ん"),
    ("mora-kya", "きゃ"),
]


def _has_ascii_alpha(text: str) -> bool:
    return any("a" <= ch.lower() <= "z" for ch in text)


def select_audition_clips(manifest_entries: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    """Selecciona los 11 clips de moras difíciles + 4 palabras/oraciones reales."""
    clips: list[dict[str, Any]] = []
    for clip_id, mora in CRITICAL_MORAS:
        carrier_text, target_kata = build_mora_carrier(mora)
        clips.append(
            {
                "id": clip_id,
                "kind": "mora",
                "jp": mora,
                "reading": mora,
                "carrierText": carrier_text,
                "targetKata": target_kata,
            }
        )

    fixed_ids = [
        ("word-watashi", "わたし"),
        ("gram-sent-koko-wa-eki", "ここはえき"),
        ("gram-sent-eki-e-iku", "えきへいく"),
    ]
    for entry_id, fallback_text in fixed_ids:
        entry = manifest_entries.get(entry_id)
        if entry:
            clips.append(
                {
                    "id": entry_id,
                    "kind": "phrase",
                    "jp": str(entry.get("jp") or fallback_text),
                    "reading": str(entry.get("reading") or fallback_text),
                }
            )
        else:
            clips.append(
                {
                    "id": entry_id,
                    "kind": "phrase",
                    "jp": fallback_text,
                    "reading": fallback_text,
                }
            )

    # Buscar una oración real N2/N3 (sin texto ASCII); fallback a diálogo/lectura real.
    sentence_entry: tuple[str, dict[str, Any]] | None = None
    for prefix in ("audio.n2.", "audio.n3.", "dlg-dialogo.N2.", "dlg-dialogo.N3.", "read-"):
        for eid, entry in manifest_entries.items():
            if not eid.startswith(prefix):
                continue
            jp = str(entry.get("jp") or "").strip()
            reading = str(entry.get("reading") or jp).strip()
            if jp and not _has_ascii_alpha(jp) and len(reading) >= 12:
                sentence_entry = (eid, entry)
                break
        if sentence_entry:
            break

    if sentence_entry is None:
        for eid, entry in manifest_entries.items():
            if eid.startswith("dlg-dialogo.") and not _has_ascii_alpha(str(entry.get("jp") or "")):
                if len(str(entry.get("reading") or "")) >= 12:
                    sentence_entry = (eid, entry)
                    break

    if sentence_entry is None:
        raise RuntimeError("No se encontró ninguna oración real adecuada en manifest.json")

    sent_id, sent_data = sentence_entry
    clips.append(
        {
            "id": sent_id,
            "kind": "phrase",
            "jp": str(sent_data.get("jp") or ""),
            "reading": str(sent_data.get("reading") or sent_data.get("jp") or ""),
        }
    )
    return clips


def render_audition_html(report: dict[str, Any], out_html: Path) -> None:
    voices: list[str] = report["voices"]
    rows: list[str] = []
    cache_bust = int(time.time())
    for clip in report["clips"]:
        cid = html.escape(clip["id"])
        jp = html.escape(clip["jp"])
        kind = html.escape(clip["kind"])
        cells: list[str] = [f"<td><strong>{jp}</strong><br><small>{cid} · {kind}</small></td>"]
        for voice in voices:
            res = report["results"].get(voice, {}).get(clip["id"], {})
            ogg_rel = html.escape(res.get("oggRel", ""))
            m4a_rel = html.escape(res.get("m4aRel", ""))
            dur = res.get("norm", {}).get("durationMs", "—")
            qa = res.get("qa")
            qa_badge = ""
            if qa is not None:
                ok = qa.get("passed", False)
                sim = qa.get("similarity", 0.0)
                tr = html.escape(str(qa.get("transcript") or ""))
                color = "#1b7f4b" if ok else "#b42318"
                label = "OK" if ok else "REVISAR"
                qa_badge = f'<div style="color:{color};font-size:12px;">QA {label} ({sim:.2f}): {tr}</div>'
            player = (
                f'<audio controls preload="none" style="width:210px;height:32px;">'
                f'<source src="{ogg_rel}?v={cache_bust}" type="audio/ogg; codecs=opus">'
                f'<source src="{m4a_rel}?v={cache_bust}" type="audio/mp4">'
                f"</audio>"
                if ogg_rel
                else "<span>—</span>"
            )
            cells.append(f"<td>{player}<div style='font-size:11px;color:#555;'>{dur} ms</div>{qa_badge}</td>")
        rows.append("<tr>" + "".join(cells) + "</tr>")

    header_cols = "".join(
        f"<th>{html.escape(v)}<br><small>{html.escape(FEMALE_VOICES[v].speaker_name)} · "
        f"{html.escape(FEMALE_VOICES[v].style_name)}</small></th>"
        for v in voices
    )
    credits = ", ".join(
        f"{v}: {FEMALE_VOICES[v].credit} ({FEMALE_VOICES[v].license})" for v in voices
    )
    doc = f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Audición Femenina Shirube (ACML 1.0)</title>
  <style>
    body {{ font-family: system-ui, sans-serif; margin: 24px; color: #1f2328; }}
    table {{ border-collapse: collapse; width: 100%; }}
    th, td {{ border: 1px solid #d0d7de; padding: 8px 10px; vertical-align: top; text-align: left; }}
    th {{ background: #f6f8fa; }}
    small {{ color: #57606a; }}
  </style>
</head>
<body>
  <h1>Audición Femenina — 15 clips críticos</h1>
  <p>AivisSpeech 1.3.1 GPU · Opus 32 kbps VBR + AAC-LC 64 kbps · Créditos: {html.escape(credits)}</p>
  <table>
    <thead><tr><th>Clip</th>{header_cols}</tr></thead>
    <tbody>
      {"".join(rows)}
    </tbody>
  </table>
</body>
</html>
"""
    out_html.write_text(doc, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Audición femenina rápida (3 voces x 15 clips).")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--out-dir", type=Path, default=REPO_ROOT / "output/audition-female")
    parser.add_argument("--work-dir", type=Path, default=Path("/tmp/aivis-colab"))
    parser.add_argument("--port", type=int, default=DEFAULT_ENGINE_PORT)
    parser.add_argument("--voices", default="honoka,morioki,airi", help="Lista separada por comas.")
    parser.add_argument("--skip-qa", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    voice_keys = [v.strip() for v in args.voices.split(",") if v.strip()]
    for key in voice_keys:
        if key not in FEMALE_VOICES:
            parser.error(f"Voz desconocida {key!r}. Válidas: {', '.join(FEMALE_VOICES)}")

    manifest_entries = load_manifest_entries(args.manifest)
    clips = select_audition_clips(manifest_entries)

    if args.dry_run:
        print(f"DRY-RUN audición femenina | voces={voice_keys} | total_clips={len(clips)}")
        for key in voice_keys:
            spec = FEMALE_VOICES[key]
            print(f"  - voz {key}: {spec.speaker_name} (estilo={spec.style_name}, uuid={spec.uuid})")
        for clip in clips:
            extra = f" carrier={clip['carrierText']}" if clip["kind"] == "mora" else ""
            print(f"  * [{clip['kind']}] {clip['id']}: {clip['jp']} ({clip['reading']}){extra}")
        return 0

    args.out_dir.mkdir(parents=True, exist_ok=True)
    env = ensure_cuda12_libs(install_missing=True)
    proc = bootstrap_aivis_engine(args.work_dir, port=args.port, use_gpu=True, env=env)
    base_url = f"http://127.0.0.1:{args.port}"
    qa_runner = None if args.skip_qa else KotobaWhisperQA()

    report: dict[str, Any] = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "voices": voice_keys,
        "clips": clips,
        "timingsSec": {},
        "results": {},
    }

    try:
        for voice_key in voice_keys:
            spec = FEMALE_VOICES[voice_key]
            t0 = time.monotonic()
            speaker_id = ensure_voice_ready(base_url, spec)
            print(f"[audition] Voz {voice_key} -> speaker_id={speaker_id}")
            voice_dir = args.out_dir / "clips" / voice_key
            voice_dir.mkdir(parents=True, exist_ok=True)
            voice_results: dict[str, Any] = {}

            with tempfile.TemporaryDirectory(prefix=f"audition-{voice_key}-") as tmp:
                tmp_dir = Path(tmp)
                for clip in clips:
                    cid = clip["id"]
                    raw_wav = tmp_dir / f"{cid}.raw.wav"
                    norm_wav = voice_dir / f"{cid}.wav"
                    out_ogg = voice_dir / f"{cid}.ogg"
                    out_m4a = voice_dir / f"{cid}.m4a"
                    align_info: dict[str, Any] | None = None

                    if clip["kind"] == "mora":
                        carrier_wav = tmp_dir / f"{cid}.carrier.wav"
                        synthesize_phrase(base_url, speaker_id, clip["carrierText"], carrier_wav)
                        align_info = extract_mora_with_aligner(
                            carrier_wav,
                            clip["carrierText"],
                            clip["targetKata"],
                            raw_wav,
                        )
                    else:
                        synthesize_phrase(base_url, speaker_id, clip["jp"], raw_wav)

                    norm_info = normalize_wav_dual(raw_wav, norm_wav)
                    encode_dual_codec(norm_wav, out_ogg, out_m4a)

                    qa_info = None
                    if qa_runner is not None and clip["kind"] == "phrase":
                        qa_info = qa_runner.verify_clip(norm_wav, clip["reading"], expected_jp=clip["jp"])
                        if not qa_info["passed"]:
                            print(
                                f"  [qa-warn] {voice_key}/{cid}: esperado={hiragana_to_katakana(clip['reading'])} "
                                f"obtenido={qa_info['transcript']}"
                            )

                    voice_results[cid] = {
                        "align": align_info,
                        "norm": norm_info,
                        "qa": qa_info,
                        "oggRel": str(out_ogg.relative_to(args.out_dir)),
                        "m4aRel": str(out_m4a.relative_to(args.out_dir)),
                    }

            report["results"][voice_key] = voice_results
            report["timingsSec"][voice_key] = round(time.monotonic() - t0, 2)
    finally:
        if proc.poll() is None:
            proc.terminate()

    report_path = args.out_dir / "audition_report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    html_path = args.out_dir / "audition-female.html"
    render_audition_html(report, html_path)
    print(f"[audition] Listo: {report_path} y {html_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
