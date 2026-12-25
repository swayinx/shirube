#!/usr/bin/env python3
"""Genera 10 muestras reales de Shirube con Gemini 3.8 Flash TTS (3 RPD)
y arma una página HTML comparativa contra el audio local existente."""

from __future__ import annotations

import base64
import html
import io
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
import wave
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
MANIFEST_PATH = REPO_ROOT / "output/tts/manifest.jsonl"
OUT_DIR = REPO_ROOT / "output/tts/gemini_test"
SECRETS_PATH = Path.home() / ".config/secrets/gemini-aistudio.env"
MODEL_ID = "gemini-3.8-flash-tts"
API_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL_ID}:generateContent"

MORA_IDS = ["kana-a", "kana-ha", "kana-he", "kana-n"]
VOCAB_IDS = ["word-arigatou", "word-sumimasen", "jlpt-n5-l-01", "jlpt-n3-l-01", "jlpt-n1-l-04"]
DIALOGUE_ID = "text.n3.d01.invitation-dialogue"


def load_api_key() -> str:
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key:
        return env_key
    if not SECRETS_PATH.exists():
        raise FileNotFoundError(f"No se encontró {SECRETS_PATH}")
    for line in SECRETS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            if k.strip() == "GEMINI_API_KEY":
                return v.strip().strip('"').strip("'")
    raise ValueError(f"GEMINI_API_KEY vacío en {SECRETS_PATH}")


def load_manifest_items() -> dict[str, dict[str, Any]]:
    rows: dict[str, dict[str, Any]] = {}
    for line in MANIFEST_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        item = json.loads(line)
        rows[item["id"]] = item
    return rows


def call_gemini_tts_contents(
    api_key: str, contents: list[dict[str, Any]], speech_config: dict[str, Any]
) -> tuple[bytes, str, dict[str, Any]]:
    payload = {
        "contents": contents,
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": speech_config,
        },
    }
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:1200]
        raise RuntimeError(f"HTTP {exc.code}: {body}") from exc

    candidates = data.get("candidates") or []
    if not candidates:
        raise RuntimeError(f"Sin candidates en respuesta: {json.dumps(data, ensure_ascii=False)[:800]}")
    parts = (candidates[0].get("content") or {}).get("parts") or []
    for part in parts:
        inline = part.get("inlineData") or part.get("inline_data")
        if inline and inline.get("data"):
            audio_bytes = base64.b64decode(inline["data"])
            mime = inline.get("mimeType") or inline.get("mime_type") or "audio/L16;rate=24000"
            return audio_bytes, mime, data.get("usageMetadata") or {}
    raise RuntimeError(f"No se encontró inlineData de audio: {json.dumps(data, ensure_ascii=False)[:800]}")


def call_gemini_tts(api_key: str, prompt_text: str, speech_config: dict[str, Any]) -> tuple[bytes, str, dict[str, Any]]:
    return call_gemini_tts_contents(api_key, [{"parts": [{"text": prompt_text}]}], speech_config)


def parse_sample_rate(mime_type: str, default: int = 24000) -> int:
    match = re.search(r"rate=(\d+)", mime_type)
    return int(match.group(1)) if match else default


def write_wav_normalized(audio_bytes: bytes, mime_type: str, out_path: Path) -> None:
    lower = mime_type.lower()
    if "l16" in lower or "pcm" in lower:
        rate = parse_sample_rate(mime_type, 24000)
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(rate)
            wf.writeframes(audio_bytes)
        out_path.write_bytes(buf.getvalue())
        return

    ext = ".wav" if "wav" in lower else ".mp3" if "mpeg" in lower or "mp3" in lower else ".bin"
    tmp_path = out_path.with_suffix(f".raw{ext}")
    tmp_path.write_bytes(audio_bytes)
    try:
        if ext == ".wav":
            tmp_path.replace(out_path)
        else:
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(tmp_path), "-ar", "24000", "-ac", "1", str(out_path)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
    finally:
        if tmp_path.exists():
            tmp_path.unlink()


def probe_duration_s(wav_path: Path) -> float:
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(wav_path),
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return float(proc.stdout.strip())


def detect_speech_segments(wav_path: Path, noise_db: int, min_silence_s: float) -> list[tuple[float, float]]:
    duration = probe_duration_s(wav_path)
    proc = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(wav_path),
            "-af",
            f"silencedetect=noise={noise_db}dB:d={min_silence_s}",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    silences: list[tuple[float, float]] = []
    cur_start: float | None = None
    for line in proc.stderr.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.]+)", line)
        if m_start:
            cur_start = float(m_start.group(1))
            continue
        m_end = re.search(r"silence_end:\s*([0-9.]+)", line)
        if m_end and cur_start is not None:
            silences.append((cur_start, float(m_end.group(1))))
            cur_start = None
    if cur_start is not None:
        silences.append((cur_start, duration))

    segments: list[tuple[float, float]] = []
    pos = 0.0
    for s_start, s_end in silences:
        if s_start - pos >= 0.08:
            segments.append((pos, s_start))
        pos = s_end
    if duration - pos >= 0.08:
        segments.append((pos, duration))
    return segments


def cut_tail_segments(wav_path: Path, ids: list[str], noise_db: int = -35, min_sil: float = 0.5) -> tuple[list[str], str]:
    total_dur = probe_duration_s(wav_path)
    segs = detect_speech_segments(wav_path, noise_db=noise_db, min_silence_s=min_sil)
    if len(segs) < len(ids):
        return [], f"Split insuficiente ({len(segs)} < {len(ids)})"
    chosen = segs[-len(ids):]
    files: list[str] = []
    for item_id, (start, end) in zip(ids, chosen):
        pad_start = max(0.0, start - 0.06)
        pad_end = min(total_dur, end + 0.08)
        out_name = f"{item_id}.wav"
        out_file = OUT_DIR / out_name
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(wav_path),
                "-ss",
                f"{pad_start:.3f}",
                "-to",
                f"{pad_end:.3f}",
                "-ar",
                "24000",
                "-ac",
                "1",
                str(out_file),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        files.append(out_name)
    skipped = len(segs) - len(ids)
    note = f"OK ({len(ids)} segmentos finales, noise={noise_db}dB, d={min_sil}s"
    if skipped:
        note += f", omitidos {skipped} iniciales"
    note += ")"
    return files, note


def try_split_batch(wav_path: Path, ids: list[str]) -> tuple[list[str], str]:
    expected = len(ids)
    total_dur = probe_duration_s(wav_path)
    for noise_db in (-38, -35, -42, -32):
        for min_sil in (0.9, 0.7, 1.2, 0.55, 0.45, 1.5, 0.35):
            segs = detect_speech_segments(wav_path, noise_db=noise_db, min_silence_s=min_sil)
            if len(segs) == expected:
                files: list[str] = []
                for item_id, (start, end) in zip(ids, segs):
                    pad_start = max(0.0, start - 0.06)
                    pad_end = min(total_dur, end + 0.08)
                    out_name = f"{item_id}.wav"
                    out_file = OUT_DIR / out_name
                    subprocess.run(
                        [
                            "ffmpeg",
                            "-y",
                            "-i",
                            str(wav_path),
                            "-ss",
                            f"{pad_start:.3f}",
                            "-to",
                            f"{pad_end:.3f}",
                            "-ar",
                            "24000",
                            "-ac",
                            "1",
                            str(out_file),
                        ],
                        check=True,
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                    )
                    files.append(out_name)
                return files, f"OK ({expected} segmentos, noise={noise_db}dB, d={min_sil}s)"
    return [], f"Split no exacto (esperados {expected}); se conserva lote completo"


def build_html(report: dict[str, Any]) -> str:
    rows_html: list[str] = []
    for entry in report["items"]:
        eid = html.escape(entry["id"])
        lane = html.escape(entry["lane"])
        display = html.escape(entry["display_text"]).replace("\n", "<br>")
        gemini_src = html.escape(entry["gemini_audio"]) if entry.get("gemini_audio") else ""
        local_src = f"/local/{html.escape(entry['local_audio'])}" if entry.get("local_audio") else ""
        gemini_dur = f"{entry['gemini_dur_s']:.2f}s" if entry.get("gemini_dur_s") is not None else "—"
        note = f'<div class="note">{html.escape(entry["note"])}</div>' if entry.get("note") else ""

        gemini_player = (
            f'<audio controls preload="metadata" src="/{gemini_src}"></audio>'
            if gemini_src
            else '<span class="muted">Ver audio completo del lote arriba</span>'
        )
        local_player = (
            f'<audio controls preload="metadata" src="{local_src}"></audio>'
            if local_src
            else '<span class="muted">Sin clip local</span>'
        )

        rows_html.append(
            f"""
            <article class="card">
              <div class="head">
                <span class="badge">{lane}</span>
                <code>{eid}</code>
                <span class="dur">Gemini: {gemini_dur}</span>
              </div>
              <div class="jp">{display}</div>
              {note}
              <div class="pair">
                <div>
                  <div class="lbl gemini">Gemini 3.8 Flash TTS</div>
                  {gemini_player}
                </div>
                <div>
                  <div class="lbl local">Local anterior (Irodori / VOICEVOX Nemo)</div>
                  {local_player}
                </div>
              </div>
            </article>
            """
        )

    batch_cards: list[str] = []
    for b in report["batches"]:
        bname = html.escape(b["title"])
        bfile = html.escape(b["file"])
        bdur = f"{b['duration_s']:.2f}s"
        bsplit = html.escape(b["split_status"])
        batch_cards.append(
            f"""
            <div class="batch">
              <div class="head"><strong>{bname}</strong><span class="dur">{bdur}</span></div>
              <div class="muted">{bsplit}</div>
              <audio controls preload="metadata" src="/{bfile}"></audio>
            </div>
            """
        )

    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Shirube — Comparativa Gemini 3.8 Flash TTS vs Local</title>
<style>
  :root {{ color-scheme: dark; --bg:#0f1115; --card:#171a21; --line:#2a2f3a; --ink:#e8ecf3; --muted:#9aa4b2; --g:#4ade80; --l:#60a5fa; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; font:14px/1.45 system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--ink); }}
  main {{ max-width:980px; margin:0 auto; padding:24px 16px 48px; }}
  h1 {{ font-size:21px; margin:0 0 6px; }}
  h2 {{ font-size:15px; margin:24px 0 10px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; border-bottom:1px solid var(--line); padding-bottom:6px; }}
  .sub {{ color:var(--muted); margin:0 0 18px; }}
  .batches {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:10px; }}
  .batch, .card {{ background:var(--card); border:1px solid var(--line); border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:8px; }}
  .cards {{ display:flex; flex-direction:column; gap:12px; }}
  .head {{ display:flex; gap:10px; align-items:center; flex-wrap:wrap; }}
  .badge {{ font-size:11px; padding:2px 8px; border-radius:999px; border:1px solid var(--line); color:var(--muted); }}
  code {{ font:12px ui-monospace,monospace; color:var(--muted); }}
  .dur {{ margin-left:auto; font-size:12px; color:var(--muted); }}
  .jp {{ font-size:18px; font-weight:500; }}
  .pair {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:12px; margin-top:4px; }}
  .lbl {{ font-size:12px; font-weight:600; margin-bottom:4px; }}
  .lbl.gemini {{ color:var(--g); }}
  .lbl.local {{ color:var(--l); }}
  .note, .muted {{ font-size:12px; color:var(--muted); }}
  audio {{ width:100%; height:34px; }}
</style>
</head>
<body>
<main>
  <h1>Shirube — Comparativa Gemini 3.8 Flash TTS vs Local</h1>
  <p class="sub">Modelo: <code>{html.escape(report['model'])}</code> · Llamadas consumidas hoy: <strong>{report['rpd_used']} RPD</strong> (voces: <code>Kore</code> y <code>Puck</code>).</p>

  <h2>Audios originales devueltos (3 llamadas)</h2>
  <div class="batches">{''.join(batch_cards)}</div>

  <h2>Comparativa lado a lado (10 ítems reales)</h2>
  <div class="cards">{''.join(rows_html)}</div>
</main>
</body>
</html>
"""


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    api_key = load_api_key()
    items = load_manifest_items()

    missing = [i for i in (*MORA_IDS, *VOCAB_IDS, DIALOGUE_ID) if i not in items]
    if missing:
        raise KeyError(f"Faltan IDs en manifest.jsonl: {missing}")

    batches_info: list[dict[str, Any]] = []
    split_map: dict[str, tuple[str, float]] = {}

    # Llamada 1: Moras aisladas (gojūon) — reutilizar si ya existe
    mora_wav = OUT_DIR / "batch_moras.wav"
    if mora_wav.exists() and mora_wav.stat().st_size > 10_000:
        usage1 = {}
        mime = "audio/wav"
        mora_dur = probe_duration_s(mora_wav)
        mora_files, mora_split_status = cut_tail_segments(mora_wav, MORA_IDS, noise_db=-35, min_sil=0.5)
        print(f"[1/3] REUSE batch_moras.wav ({mora_dur:.2f}s) | {mora_split_status}")
    else:
        mora_prompt = (
            "Read the following four isolated Japanese hiragana syllables from the gojuon chart "
            "in a clear, neutral Tokyo Japanese female educational voice. "
            "Pronounce は strictly as 'ha' (consonant h, NOT the topic particle 'wa'), "
            "and へ strictly as 'he' (consonant h, NOT the direction particle 'e'). "
            "Leave a clear silence between each syllable:\n"
            "あ <long pause> は <long pause> へ <long pause> ん"
        )
        mora_speech = {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Kore"}}}
        audio_b, mime, usage1 = call_gemini_tts(api_key, mora_prompt, mora_speech)
        write_wav_normalized(audio_b, mime, mora_wav)
        mora_dur = probe_duration_s(mora_wav)
        mora_files, mora_split_status = cut_tail_segments(mora_wav, MORA_IDS, noise_db=-35, min_sil=0.5)
        print(f"[1/3] batch_moras.wav ({mora_dur:.2f}s, {mime}) | {mora_split_status}")
    for item_id, fname in zip(MORA_IDS, mora_files):
        split_map[item_id] = (fname, probe_duration_s(OUT_DIR / fname))
    batches_info.append(
        {"title": "Lote 1 — Moras aisladas (あ は へ ん)", "file": mora_wav.name, "duration_s": mora_dur, "split_status": mora_split_status, "usage": usage1}
    )

    # Llamada 2: Vocabulario y oraciones — reutilizar si ya existe
    vocab_wav = OUT_DIR / "batch_vocab.wav"
    if vocab_wav.exists() and vocab_wav.stat().st_size > 10_000:
        usage2 = {}
        mime = "audio/wav"
        vocab_dur = probe_duration_s(vocab_wav)
        vocab_files, vocab_split_status = cut_tail_segments(vocab_wav, VOCAB_IDS, noise_db=-35, min_sil=0.5)
        print(f"[2/3] REUSE batch_vocab.wav ({vocab_dur:.2f}s) | {vocab_split_status}")
    else:
        vocab_texts = [items[i].get("tts_input") or items[i]["display_text"] for i in VOCAB_IDS]
        vocab_prompt = (
            "Read the following five Japanese vocabulary words and sentences aloud in a calm, "
            "natural Tokyo Japanese female teacher voice suitable for language learners. "
            "Keep a natural clear pause between each item:\n"
            + " <long pause> ".join(vocab_texts)
        )
        vocab_speech = {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Kore"}}}
        audio_b, mime, usage2 = call_gemini_tts(api_key, vocab_prompt, vocab_speech)
        write_wav_normalized(audio_b, mime, vocab_wav)
        vocab_dur = probe_duration_s(vocab_wav)
        vocab_files, vocab_split_status = cut_tail_segments(vocab_wav, VOCAB_IDS, noise_db=-35, min_sil=0.5)
        print(f"[2/3] batch_vocab.wav ({vocab_dur:.2f}s, {mime}) | {vocab_split_status}")
    for item_id, fname in zip(VOCAB_IDS, vocab_files):
        split_map[item_id] = (fname, probe_duration_s(OUT_DIR / fname))
    batches_info.append(
        {"title": "Lote 2 — Vocabulario y oraciones (5 ítems)", "file": vocab_wav.name, "duration_s": vocab_dur, "split_status": vocab_split_status, "usage": usage2}
    )

    # Llamada 3: Diálogo multi-hablante con speechMetadata por turno (un solo content con parts)
    dlg = items[DIALOGUE_ID]
    turns = dlg.get("turns") or []
    dlg_contents = [
        {
            "parts": [
                {
                    "text": t.get("tts_input") or t.get("display_text") or "",
                    "speechMetadata": {
                        "speaker": "Speaker A" if t.get("speaker") == "A" else "Speaker B",
                        "style": "Warm, natural everyday Tokyo Japanese conversation",
                    },
                }
                for t in turns
            ]
        }
    ]
    dlg_speech_v1 = {
        "multiSpeakerVoiceConfig": {
            "speakerVoiceConfigs": [
                {"speaker": "Speaker A", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Kore"}}},
                {"speaker": "Speaker B", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Puck"}}},
            ]
        }
    }
    audio_b, mime, usage3 = call_gemini_tts_contents(api_key, dlg_contents, dlg_speech_v1)
    dlg_wav = OUT_DIR / "dialogue.wav"
    write_wav_normalized(audio_b, mime, dlg_wav)
    dlg_dur = probe_duration_s(dlg_wav)
    split_map[DIALOGUE_ID] = (dlg_wav.name, dlg_dur)
    batches_info.append(
        {"title": "Lote 3 — Diálogo multi-hablante (Kore + Puck)", "file": dlg_wav.name, "duration_s": dlg_dur, "split_status": "Diálogo completo nativo", "usage": usage3}
    )
    print(f"[3/3] dialogue.wav ({dlg_dur:.2f}s, {mime})")

    report_items: list[dict[str, Any]] = []
    for item_id in (*MORA_IDS, *VOCAB_IDS, DIALOGUE_ID):
        item = items[item_id]
        gem_file, gem_dur = split_map.get(item_id, ("", None))
        note = ""
        if not gem_file:
            note = "No se pudo separar automáticamente con exactitud; escucha el lote completo arriba."
        report_items.append(
            {
                "id": item_id,
                "lane": item["lane"],
                "display_text": item["display_text"],
                "local_audio": item.get("audio_path") or "",
                "gemini_audio": gem_file,
                "gemini_dur_s": gem_dur,
                "note": note,
            }
        )

    report = {
        "model": MODEL_ID,
        "rpd_used": 3,
        "batches": batches_info,
        "items": report_items,
    }
    (OUT_DIR / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT_DIR / "index.html").write_text(build_html(report), encoding="utf-8")
    print(f"OK: {OUT_DIR / 'index.html'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
