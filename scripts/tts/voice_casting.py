#!/usr/bin/env python3
"""Genera un casting comparativo de 8 voces femeninas tranquilas en Gemini TTS
usando ``gemini-3.1-flash-tts-preview`` (sin gastar cuota de 3.8-flash-tts)."""

from __future__ import annotations

import base64
import html
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
OUT_DIR = REPO_ROOT / "output/tts/voice_casting"
KORE_REF_SRC = REPO_ROOT / "output/tts/gemini_test/jlpt-n5-l-01.wav"
SECRETS_PATH = Path.home() / ".config/secrets/gemini-aistudio.env"
MODEL_ID = "gemini-2.5-flash-preview-tts"
API_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL_ID}:generateContent"

SCRIPT_JP = (
    "あ <short pause> ありがとう <short pause> "
    "すみません、この席に座ってもいいですか。 <short pause> "
    "こんどの週末、みんなで集まりませんか。"
)

VOICES: list[tuple[str, str]] = [
    ("Achernar", "Suave y cálida (Soft)"),
    ("Vindemiatrix", "Gentil y calmada (Gentle)"),
    ("Despina", "Fluida y serena (Smooth)"),
    ("Sulafat", "Cálida y amable (Warm)"),
    ("Aoede", "Relajada y natural (Breezy)"),
    ("Leda", "Joven en sus 20s (Youthful)"),
    ("Callirrhoe", "Amigable y tranquila (Easy-going)"),
    ("Zephyr", "Clara y luminosa (Bright)"),
]


def load_api_key() -> str:
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key:
        return env_key
    for line in SECRETS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            if k.strip() == "GEMINI_API_KEY":
                return v.strip().strip('"').strip("'")
    raise ValueError(f"GEMINI_API_KEY vacío en {SECRETS_PATH}")


def call_tts(api_key: str, voice: str) -> tuple[bytes, str]:
    payload = {
        "contents": [{"role": "user", "parts": [{"text": SCRIPT_JP}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice},
                }
            },
        },
    }
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:1200]
        raise RuntimeError(f"HTTP {exc.code}: {body}") from exc

    candidates = data.get("candidates") or []
    parts = ((candidates[0].get("content") or {}).get("parts") or []) if candidates else []
    for p in parts:
        inline = p.get("inlineData") or p.get("inline_data")
        if inline and inline.get("data"):
            audio_b = base64.b64decode(inline["data"])
            mime = inline.get("mimeType") or inline.get("mime_type") or "audio/L16;rate=24000"
            return audio_b, mime
    raise RuntimeError(f"Sin audio inlineData: {json.dumps(data, ensure_ascii=False)[:600]}")


def parse_sample_rate(mime_type: str, default: int = 24000) -> int:
    m = re.search(r"rate=(\d+)", mime_type)
    return int(m.group(1)) if m else default


def write_normalized_wav(audio_bytes: bytes, mime_type: str, out_wav: Path) -> float:
    lower = mime_type.lower()
    if "l16" in lower or "pcm" in lower:
        rate = parse_sample_rate(mime_type, 24000)
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(rate)
            wf.writeframes(audio_bytes)
        tmp_in = out_wav.with_suffix(".tmp_in.wav")
        tmp_in.write_bytes(buf.getvalue())
    else:
        ext = ".wav" if "wav" in lower else ".mp3" if "mpeg" in lower or "mp3" in lower else ".bin"
        tmp_in = out_wav.with_suffix(f".tmp_in{ext}")
        tmp_in.write_bytes(audio_bytes)

    try:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(tmp_in),
                "-af",
                "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar",
                "24000",
                "-ac",
                "1",
                str(out_wav),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    finally:
        if tmp_in.exists():
            tmp_in.unlink()

    dur = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(out_wav),
        ],
        text=True,
    ).strip()
    return float(dur)


def build_html(entries: list[dict[str, Any]], has_kore_ref: bool) -> str:
    cards: list[str] = []
    for i, e in enumerate(entries):
        cards.append(
            f"""
            <article class="card" data-idx="{i}">
              <div class="head">
                <strong>{html.escape(e['voice'])}</strong>
                <span class="dur">{e['duration_s']:.2f}s</span>
              </div>
              <div class="trait">{html.escape(e['trait'])} · <code>{html.escape(e.get('model', MODEL_ID))}</code></div>
              <audio controls preload="metadata" src="/{html.escape(e['file'])}"></audio>
            </article>
            """
        )

    kore_block = ""
    if has_kore_ref:
        kore_block = """
        <h2>Referencia — Voz anterior (Kore)</h2>
        <div class="grid">
          <article class="card ref">
            <div class="head"><strong>Kore (voz actual)</strong><span class="dur">Referencia</span></div>
            <div class="trait">Firme (Firm) — extracto de <code>jlpt-n5-l-01</code> en 3.8-flash-tts</div>
            <audio controls preload="metadata" src="/Kore_ref.wav"></audio>
          </article>
        </div>
        """

    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Shirube — Casting de Voces Gemini TTS</title>
<style>
  :root {{ color-scheme: dark; --bg:#0f1115; --card:#171a21; --line:#2a2f3a; --ink:#e8ecf3; --muted:#9aa4b2; --accent:#4ade80; --blue:#60a5fa; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; font:14px/1.45 system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--ink); }}
  main {{ max-width:980px; margin:0 auto; padding:24px 16px 48px; }}
  h1 {{ font-size:21px; margin:0 0 6px; }}
  h2 {{ font-size:14px; margin:22px 0 10px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; border-bottom:1px solid var(--line); padding-bottom:6px; }}
  .sub {{ color:var(--muted); margin:0 0 14px; }}
  .script {{ background:var(--card); border:1px solid var(--line); border-radius:8px; padding:10px 14px; font-size:16px; margin-bottom:14px; }}
  .actions {{ display:flex; gap:8px; margin-bottom:14px; flex-wrap:wrap; }}
  button {{ background:var(--card); color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:8px 12px; font:inherit; cursor:pointer; }}
  button.primary {{ border-color:var(--accent); color:var(--accent); font-weight:600; }}
  button:hover {{ border-color:var(--blue); }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(290px,1fr)); gap:12px; }}
  .card {{ background:var(--card); border:1px solid var(--line); border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:8px; }}
  .card.ref {{ border-color:#3b4b6b; }}
  .card.playing {{ border-color:var(--accent); box-shadow:0 0 0 1px var(--accent); }}
  .head {{ display:flex; justify-content:space-between; align-items:center; }}
  .head strong {{ font-size:16px; }}
  .dur {{ font:12px ui-monospace,monospace; color:var(--muted); }}
  .trait {{ font-size:12px; color:var(--muted); }}
  audio {{ width:100%; height:34px; }}
</style>
</head>
<body>
<main>
  <h1>Shirube — Casting de Voces Gemini TTS</h1>
  <p class="sub">Modelo: <code>{html.escape(MODEL_ID)}</code> (voz nativa sin <code>speechMetadata</code>, normalizado a <code>-16 LUFS</code>). Las mismas 8 voces existen en <code>gemini-3.8-flash-tts</code> y <code>gemini-3.8-flash-lite-tts</code>.</p>
  <div class="script">{html.escape(SCRIPT_JP)}</div>
  <div class="actions">
    <button id="playAll" class="primary">Reproducir todas en orden</button>
    <button id="stop">Detener</button>
  </div>
  <h2>8 voces candidatas (femeninas, tranquilas / 20s)</h2>
  <div class="grid">{''.join(cards)}</div>
  {kore_block}
</main>
<script>
let q = [], cur = null;
function stopAll() {{
  q = [];
  if (cur) {{ cur.pause(); cur = null; }}
  document.querySelectorAll('.card.playing').forEach(el => el.classList.remove('playing'));
}}
function next() {{
  document.querySelectorAll('.card.playing').forEach(el => el.classList.remove('playing'));
  if (!q.length) return;
  const idx = q.shift();
  const card = document.querySelector(`.card[data-idx="${{idx}}"]`);
  if (!card) return;
  card.classList.add('playing');
  const a = card.querySelector('audio');
  cur = a;
  a.currentTime = 0;
  a.onended = () => setTimeout(next, 500);
  a.onerror = () => setTimeout(next, 150);
  a.play().catch(stopAll);
}}
document.getElementById('playAll').onclick = () => {{
  stopAll();
  q = Array.from(document.querySelectorAll('.card[data-idx]')).map(el => el.dataset.idx);
  next();
}};
document.getElementById('stop').onclick = stopAll;
</script>
</body>
</html>
"""


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    api_key = load_api_key()
    entries: list[dict[str, Any]] = []
    calls_made = 0

    for idx, (voice, trait) in enumerate(VOICES):
        out_wav = OUT_DIR / f"{voice}.wav"
        if out_wav.exists() and out_wav.stat().st_size > 10_000:
            dur = float(
                subprocess.check_output(
                    ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(out_wav)],
                    text=True,
                ).strip()
            )
            print(f"[{idx+1}/{len(VOICES)}] REUSE {voice}.wav ({dur:.2f}s)")
            entries.append({"voice": voice, "trait": trait, "file": out_wav.name, "duration_s": dur, "model": "gemini-3.1-flash-tts-preview"})
            continue

        if calls_made > 0:
            print("    esperando 21s (control 3 RPM)...")
            time.sleep(21)

        audio_b, mime = call_tts(api_key, voice)
        calls_made += 1
        dur = write_normalized_wav(audio_b, mime, out_wav)
        print(f"[{idx+1}/{len(VOICES)}] OK {voice}.wav ({dur:.2f}s, {mime}, {MODEL_ID})")
        entries.append({"voice": voice, "trait": trait, "file": out_wav.name, "duration_s": dur, "model": MODEL_ID})

    has_kore_ref = False
    if KORE_REF_SRC.exists():
        shutil.copy2(KORE_REF_SRC, OUT_DIR / "Kore_ref.wav")
        has_kore_ref = True

    (OUT_DIR / "report.json").write_text(
        json.dumps({"model": MODEL_ID, "used_metadata": False, "voices": entries}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    (OUT_DIR / "index.html").write_text(build_html(entries, has_kore_ref), encoding="utf-8")
    print(f"DONE: {OUT_DIR / 'index.html'} (calls_made={calls_made})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
