#!/usr/bin/env python3
"""Casting de 10 voces femeninas nativas ja-JP (Tokio, 20s) + Voice Design en Gemini 3.8 Flash TTS."""

from __future__ import annotations

import argparse
import base64
import html
import io
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
OUT_DIR = REPO_ROOT / "output/tts/voice_casting_jp"
SECRETS_PATH = Path.home() / ".config/secrets/gemini-aistudio.env"
DEFAULT_MODEL = "gemini-3.8-flash-tts"
STYLE_DESC = "Calm, gentle, pleasant Japanese woman in her 20s, warm and relaxed Tokyo voice"

SCRIPT_JP = (
    "あ <short pause> ありがとう <short pause> "
    "すみません、この席に座ってもいいですか。 <short pause> "
    "こんどの週末、みんなで集まりませんか。"
)

VOICES_JP: list[tuple[str, str, str]] = [
    ("ja-jp-concierge-7", "24 años · Tokio (medium)", "Reflexiva, calmada y tranquilizadora"),
    ("ja-jp-assistant-4", "22 años · Tokio (medium)", "Mejor amiga, segura y clara"),
    ("ja-jp-csagent-8", "23 años · Tokio (high)", "Cálida y cercana"),
    ("ja-jp-training-6", "23 años · Tokio (high)", "Presentadora educativa, profesional pero cercana"),
    ("ja-jp-tutor-3", "25 años · Tokio (high)", "Tutora, conversacional y cálida"),
    ("ja-jp-training-5", "27 años · Tokio (high)", "Clara, tono medio y amigable"),
    ("ja-jp-commercial-3", "28 años · Tokio (high)", "Muy cercana y agradable"),
    ("ja-jp-commercial-1", "21 años · Tokio (high)", "Grave suave, aterciopelada y pausada"),
]

VOICE_DESIGN_PROMPTS: list[tuple[str, str, str, str]] = [
    (
        "vd_calm_23",
        "Voice Design · 23 años Tokio",
        "Muy tranquila, dulce y clara para estudiar",
        "A calm, gentle, soft-spoken 23-year-old Japanese woman from Tokyo with a pleasant, warm, clear voice for language learning",
    ),
    (
        "vd_relaxed_25",
        "Voice Design · 25 años Tokio",
        "Tutora amigable, serena y pausada",
        "A friendly, relaxed 25-year-old Japanese female tutor from Tokyo with a smooth, soothing, clear and unhurried voice",
    ),
]

FALLBACK_VOICES_JP: list[tuple[str, str, str]] = [
    ("ja-jp-podcaster-2", "28 años · Tokio (high)", "Presentadora de podcast, clara y segura"),
    ("ja-jp-storyteller-1", "29 años · Tokio (high)", "Narradora documental, empática y cálida"),
]


def load_api_keys() -> list[tuple[str, str]]:
    keys: list[tuple[str, str]] = []
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key:
        keys.append(("ENV", env_key))
    if SECRETS_PATH.exists():
        for line in SECRETS_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            name, val = k.strip(), v.strip().strip('"').strip("'")
            if name.startswith("GEMINI_API_KEY") and val and all(val != existing for _, existing in keys):
                keys.append((name, val))
    if not keys:
        raise ValueError(f"Sin GEMINI_API_KEY en {SECRETS_PATH}")
    return keys


def create_designed_voice(api_key: str, model: str, display_name: str, prompt: str) -> str:
    url = "https://generativelanguage.googleapis.com/v1beta/voices"
    payload = {
        "store": True,
        "voice": {
            "model": model,
            "type": "prompted",
            "display_name": display_name,
            "language_code": "ja-JP",
            "prompted": {"input": prompt},
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:800]
        raise RuntimeError(f"HTTP {exc.code}: {body}") from exc
    vid = data.get("id") or data.get("voice_id") or (data.get("voice") or {}).get("id") or data.get("name")
    if not vid:
        raise RuntimeError(f"Respuesta Voice Design sin id: {json.dumps(data, ensure_ascii=False)[:500]}")
    return str(vid)


class QuotaError(RuntimeError):
    pass


def _post_tts(api_key: str, model: str, voice_config: dict[str, Any]) -> tuple[bytes, str]:
    api_url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {
                        "text": SCRIPT_JP,
                        "speechMetadata": {"style": STYLE_DESC},
                    }
                ],
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": voice_config},
        },
    }
    req = urllib.request.Request(
        api_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:1500]
        if exc.code == 429:
            raise QuotaError(f"HTTP 429: {body}") from exc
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


def call_tts(api_key: str, model: str, voice: str, prefer_voice_field: bool) -> tuple[bytes, str, bool]:
    if prefer_voice_field:
        vc_primary = {"voice": voice}
        vc_secondary = {"prebuiltVoiceConfig": {"voiceName": voice}}
    else:
        vc_primary = {"prebuiltVoiceConfig": {"voiceName": voice}}
        vc_secondary = {"voice": voice}
    try:
        audio_b, mime = _post_tts(api_key, model, vc_primary)
        return audio_b, mime, prefer_voice_field
    except QuotaError:
        raise
    except RuntimeError as exc:
        if "HTTP 400" in str(exc):
            print(f"[INFO] Esquema voiceConfig alternado tras: {str(exc)[:180]}")
            audio_b, mime = _post_tts(api_key, model, vc_secondary)
            return audio_b, mime, not prefer_voice_field
        raise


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


def build_html(entries: list[dict[str, Any]], model: str) -> str:
    cards: list[str] = []
    for i, e in enumerate(entries):
        tag_cls = "vd" if e.get("is_vd") else "lib"
        tag_lbl = "Voice Design" if e.get("is_vd") else "Extended Library"
        cards.append(
            f"""
            <article class="card" data-idx="{i}">
              <div class="head">
                <strong>{html.escape(e['label'])}</strong>
                <span class="dur">{e['duration_s']:.2f}s</span>
              </div>
              <div class="meta"><span class="badge {tag_cls}">{tag_lbl}</span> {html.escape(e['meta'])}</div>
              <div class="trait">{html.escape(e['trait'])}</div>
              <audio controls preload="metadata" src="/{html.escape(e['file'])}"></audio>
              <div class="vid">ID: <code>{html.escape(e['voice_id'])}</code></div>
            </article>
            """
        )

    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Shirube — Voces Nativas ja-JP (Tokio, 20s)</title>
<style>
  :root {{ color-scheme: dark; --bg:#0f1115; --card:#171a21; --line:#2a2f3a; --ink:#e8ecf3; --muted:#9aa4b2; --accent:#4ade80; --blue:#60a5fa; --pink:#f472b6; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; font:14px/1.45 system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--ink); }}
  main {{ max-width:1040px; margin:0 auto; padding:24px 16px 48px; }}
  h1 {{ font-size:21px; margin:0 0 6px; }}
  .sub {{ color:var(--muted); margin:0 0 14px; }}
  .script {{ background:var(--card); border:1px solid var(--line); border-radius:8px; padding:10px 14px; font-size:16px; margin-bottom:14px; }}
  .actions {{ display:flex; gap:8px; margin-bottom:14px; flex-wrap:wrap; }}
  button {{ background:var(--card); color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:8px 12px; font:inherit; cursor:pointer; }}
  button.primary {{ border-color:var(--accent); color:var(--accent); font-weight:600; }}
  button:hover {{ border-color:var(--blue); }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(310px,1fr)); gap:12px; }}
  .card {{ background:var(--card); border:1px solid var(--line); border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:6px; }}
  .card.playing {{ border-color:var(--accent); box-shadow:0 0 0 1px var(--accent); }}
  .head {{ display:flex; justify-content:space-between; align-items:center; gap:8px; }}
  .head strong {{ font-size:15px; font-family:ui-monospace,monospace; }}
  .dur {{ font:12px ui-monospace,monospace; color:var(--muted); }}
  .meta {{ font-size:12px; color:var(--blue); display:flex; align-items:center; gap:6px; flex-wrap:wrap; }}
  .badge {{ font-size:10px; padding:1px 6px; border-radius:999px; border:1px solid var(--line); }}
  .badge.vd {{ color:var(--pink); border-color:#6b2349; }}
  .badge.lib {{ color:var(--accent); border-color:#1f5132; }}
  .trait {{ font-size:12px; color:var(--muted); }}
  .vid {{ font-size:11px; color:var(--muted); }}
  audio {{ width:100%; height:34px; margin-top:4px; }}
</style>
</head>
<body>
<main>
  <h1>Shirube — Chicas Nativas de Tokio (20s)</h1>
  <p class="sub">Modelo: <code>{html.escape(model)}</code> con <code>speechMetadata.style</code> (normalizado a <code>-16 LUFS</code>). 10 opciones femeninas japonesas reales.</p>
  <div class="script">{html.escape(SCRIPT_JP)}</div>
  <div class="actions">
    <button id="playAll" class="primary">Reproducir todas en orden</button>
    <button id="stop">Detener</button>
  </div>
  <div class="grid">{''.join(cards)}</div>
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
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--no-voice-design", action="store_true")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    keys = load_api_keys()
    key_idx = 0
    active_name, active_key = keys[key_idx]
    print(f"Usando {active_name} ({len(keys)} keys disponibles en almacén local)")

    # Construir lista de 10 objetivos: 8 nativas ja-JP + 2 Voice Design (o fallback)
    targets: list[dict[str, Any]] = [
        {"label": v, "voice_id": v, "file": f"{v}.wav", "meta": meta, "trait": trait, "is_vd": False}
        for v, meta, trait in VOICES_JP
    ]
    if not args.no_voice_design:
        vd_ok = 0
        for slug, meta, trait, prompt in VOICE_DESIGN_PROMPTS:
            try:
                vid = create_designed_voice(active_key, args.model, slug, prompt)
                print(f"[VD OK] {slug} -> {vid}")
                targets.append({"label": slug, "voice_id": vid, "file": f"{slug}.wav", "meta": meta, "trait": trait, "is_vd": True})
                vd_ok += 1
            except Exception as exc:
                print(f"[VD FALLBACK] {slug}: {str(exc)[:220]}")
        for v, meta, trait in FALLBACK_VOICES_JP[vd_ok:]:
            targets.append({"label": v, "voice_id": v, "file": f"{v}.wav", "meta": meta, "trait": trait, "is_vd": False})

    prefer_voice_field = False
    entries: list[dict[str, Any]] = []
    calls_made = 0

    for idx, t in enumerate(targets):
        out_wav = OUT_DIR / t["file"]
        if out_wav.exists() and out_wav.stat().st_size > 10_000:
            dur = float(
                subprocess.check_output(
                    ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(out_wav)],
                    text=True,
                ).strip()
            )
            print(f"[{idx+1}/{len(targets)}] REUSE {t['file']} ({dur:.2f}s)")
            entries.append({**t, "duration_s": dur})
            continue

        if calls_made > 0:
            print("    esperando 21s (control 3 RPM)...")
            time.sleep(21)

        audio_b = None
        mime = ""
        while True:
            try:
                audio_b, mime, prefer_voice_field = call_tts(
                    active_key, args.model, t["voice_id"], prefer_voice_field
                )
                break
            except QuotaError:
                if calls_made == 0 and key_idx + 1 < len(keys):
                    key_idx += 1
                    active_name, active_key = keys[key_idx]
                    print(f"[QUOTA 429] {keys[key_idx-1][0]} sin cuota; probando {active_name}")
                    continue
                raise

        calls_made += 1
        dur = write_normalized_wav(audio_b, mime, out_wav)
        print(f"[{idx+1}/{len(targets)}] OK {t['file']} ({dur:.2f}s, {mime}, voice_id={t['voice_id']}, key={active_name})")
        entries.append({**t, "duration_s": dur})

    (OUT_DIR / "report.json").write_text(
        json.dumps({"model": args.model, "active_key_label": active_name, "voices": entries}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    (OUT_DIR / "index.html").write_text(build_html(entries, args.model), encoding="utf-8")
    print(f"DONE: {OUT_DIR / 'index.html'} (calls_made={calls_made})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
