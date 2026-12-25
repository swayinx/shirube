#!/usr/bin/env python3
"""Generador de diálogos multi-hablante (Carril C) con Google Gemini 3.8 Flash TTS.

Usa ``multiSpeakerVoiceConfig`` + ``speechMetadata.speaker`` en un único objeto
``contents`` con un ``part`` por turno, masteriza a Opus 24 kHz mono -16 LUFS y
calcula timestamps ``start_ms``/``end_ms`` monótonos por turno.
"""

from __future__ import annotations

import argparse
import base64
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
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.text_normalizer import count_moras  # noqa: E402

MANIFEST_PATH = REPO_ROOT / "output/tts/manifest.jsonl"
OUT_ROOT = REPO_ROOT / "output/tts/gemini_batch"
RAW_DIR = OUT_ROOT / "raw_dialogues"
AUDIO_DIR = OUT_ROOT / "audio"
PROGRESS_PATH = OUT_ROOT / "dialogues_progress.jsonl"
SECRETS_PATH = Path.home() / ".config/secrets/gemini-aistudio.env"

DEFAULT_MODEL = "gemini-3.8-flash-tts"
DEFAULT_VOICE_A = "ja-jp-csagent-8"
DEFAULT_VOICE_B = "ja-jp-tutor-4"
DEFAULT_STYLE = "Warm, natural everyday Tokyo Japanese conversation"
DEFAULT_RPM_SLEEP_S = 22.0


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def load_api_key(env_var: str = "GEMINI_API_KEY") -> str:
    env_key = os.environ.get(env_var, "").strip()
    if env_key:
        return env_key
    if not SECRETS_PATH.exists():
        raise FileNotFoundError(f"No se encontró {SECRETS_PATH}")
    for line in SECRETS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            if k.strip() == env_var:
                val = v.strip().strip('"').strip("'")
                if val:
                    return val
    raise ValueError(f"{env_var} vacío en {SECRETS_PATH}")


def list_male_tokyo_voices(api_key: str) -> None:
    all_v: list[dict[str, Any]] = []
    token: str | None = None
    for _ in range(10):
        url = "https://generativelanguage.googleapis.com/v1beta/voices?language_code=ja-JP&type=prebuilt&page_size=100"
        if token:
            url += f"&page_token={token}"
        with urllib.request.urlopen(urllib.request.Request(url, headers={"x-goog-api-key": api_key}), timeout=20) as r:
            data = json.loads(r.read().decode("utf-8"))
        all_v.extend(data.get("voices") or [])
        token = data.get("next_page_token") or data.get("nextPageToken")
        if not token:
            break
    matches: list[tuple[int, dict[str, Any]]] = []
    for v in all_v:
        if v.get("gender") != "male":
            continue
        desc = str(v.get("description") or "")
        if "Tokyo" not in desc:
            continue
        m = re.search(r"(\d+)-year-old", desc)
        age = int(m.group(1)) if m else 99
        if 20 <= age <= 36:
            matches.append((age, v))
    for age, v in sorted(matches, key=lambda x: (x[0], str(x[1].get("id") or ""))):
        print(f"{v['id']} | age={age} | pitch={v.get('pitch')} | {v.get('description')}")


def load_dialogues() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for line in MANIFEST_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        item = json.loads(line)
        if item.get("lane") == "C_dialogue" and item.get("turns"):
            out.append(item)
    return out


def load_done_dialogues() -> dict[str, dict[str, Any]]:
    done: dict[str, dict[str, Any]] = {}
    if not PROGRESS_PATH.exists():
        return done
    for line in PROGRESS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            rec = json.loads(line)
            done[rec["id"]] = rec
    return done


class QuotaExhaustedError(RuntimeError):
    pass


def call_gemini_multispeaker(
    api_key: str,
    model: str,
    turns: list[dict[str, Any]],
    voice_a: str,
    voice_b: str,
    style: str = DEFAULT_STYLE,
) -> tuple[bytes, str, dict[str, Any]]:
    parts: list[dict[str, Any]] = []
    last_idx = len(turns) - 1
    for i, t in enumerate(turns):
        spk = "Speaker A" if t.get("speaker") == "A" else "Speaker B"
        text = str(t.get("tts_input") or t.get("display_text") or "").strip()
        if i < last_idx:
            text = f"{text} <medium pause>"
        parts.append(
            {
                "text": text,
                "speechMetadata": {
                    "speaker": spk,
                    "style": style,
                },
            }
        )

    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "multiSpeakerVoiceConfig": {
                    "speakerVoiceConfigs": [
                        {"speaker": "Speaker A", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_a}}},
                        {"speaker": "Speaker B", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_b}}},
                    ]
                }
            },
        },
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:1500]
        if exc.code == 429:
            raise QuotaExhaustedError(f"HTTP 429 ({model}): {body}") from exc
        raise RuntimeError(f"HTTP {exc.code} ({model}): {body}") from exc

    candidates = data.get("candidates") or []
    res_parts = ((candidates[0].get("content") or {}).get("parts") or []) if candidates else []
    for p in res_parts:
        inline = p.get("inlineData") or p.get("inline_data")
        if inline and inline.get("data"):
            audio_b = base64.b64decode(inline["data"])
            mime = inline.get("mimeType") or inline.get("mime_type") or "audio/L16;rate=24000"
            return audio_b, mime, data.get("usageMetadata") or {}
    raise RuntimeError(f"Sin audio inlineData ({model}): {json.dumps(data, ensure_ascii=False)[:800]}")


def write_wav_normalized(audio_bytes: bytes, mime_type: str, out_wav: Path) -> None:
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    lower = mime_type.lower()
    if "l16" in lower or "pcm" in lower:
        m = re.search(r"rate=(\d+)", mime_type)
        rate = int(m.group(1)) if m else 24000
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(rate)
            wf.writeframes(audio_bytes)
        out_wav.write_bytes(buf.getvalue())
        return
    ext = ".wav" if "wav" in lower else ".mp3" if "mpeg" in lower or "mp3" in lower else ".bin"
    tmp_path = out_wav.with_suffix(f".raw{ext}")
    tmp_path.write_bytes(audio_bytes)
    try:
        if ext == ".wav":
            tmp_path.replace(out_wav)
        else:
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(tmp_path), "-ar", "24000", "-ac", "1", str(out_wav)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
    finally:
        if tmp_path.exists():
            tmp_path.unlink()


def master_dialogue_opus(raw_wav: Path, out_opus: Path) -> int:
    out_opus.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(raw_wav),
            "-af",
            "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar",
            "24000",
            "-ac",
            "1",
            "-c:a",
            "libopus",
            "-b:a",
            "28k",
            str(out_opus),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    dur_s = float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(out_opus)],
            text=True,
        ).strip()
    )
    return int(round(dur_s * 1000))


def detect_turn_spans_ms(opus_path: Path, turns: list[dict[str, Any]], total_ms: int) -> tuple[list[dict[str, Any]], str]:
    total_s = total_ms / 1000.0
    expected = len(turns)
    for noise_db in (-38, -36, -34, -40):
        for min_sil in (0.65, 0.55, 0.45, 0.35, 0.25):
            proc = subprocess.run(
                ["ffmpeg", "-hide_banner", "-i", str(opus_path), "-af", f"silencedetect=noise={noise_db}dB:d={min_sil}", "-f", "null", "-"],
                capture_output=True,
                text=True,
                check=True,
            )
            sils: list[tuple[float, float]] = []
            cur: float | None = None
            for line in proc.stderr.splitlines():
                m1 = re.search(r"silence_start:\s*([0-9.]+)", line)
                if m1:
                    cur = float(m1.group(1))
                    continue
                m2 = re.search(r"silence_end:\s*([0-9.]+)", line)
                if m2 and cur is not None:
                    sils.append((cur, float(m2.group(1))))
                    cur = None
            if cur is not None:
                sils.append((cur, total_s))
            segs: list[tuple[float, float]] = []
            pos = 0.0
            for a, b in sils:
                if a - pos >= 0.15:
                    segs.append((pos, a))
                pos = b
            if total_s - pos >= 0.15:
                segs.append((pos, total_s))
            if len(segs) == expected:
                result: list[dict[str, Any]] = []
                for idx, (t, (s, e)) in enumerate(zip(turns, segs)):
                    start_ms = max(0, int(round(s * 1000)))
                    end_ms = min(total_ms, int(round(e * 1000)))
                    if idx > 0 and start_ms < result[-1]["end_ms"]:
                        start_ms = result[-1]["end_ms"]
                    if end_ms <= start_ms:
                        end_ms = min(total_ms, start_ms + 100)
                    result.append(
                        {
                            "speaker": t.get("speaker", "A"),
                            "display_text": t.get("display_text", ""),
                            "start_ms": start_ms,
                            "end_ms": end_ms,
                        }
                    )
                return result, f"silencedetect({noise_db}dB,{min_sil}s)"

    # Fallback monótono proporcional por moras cuando no coincide silencedetect exacto.
    weights = [max(1, count_moras(str(t.get("expected_kana") or t.get("tts_input") or ""))) for t in turns]
    total_w = float(sum(weights))
    result = []
    cursor = 0
    for idx, (t, w) in enumerate(zip(turns, weights)):
        span = int(round((w / total_w) * total_ms))
        end_ms = total_ms if idx == expected - 1 else min(total_ms, cursor + max(100, span))
        result.append(
            {
                "speaker": t.get("speaker", "A"),
                "display_text": t.get("display_text", ""),
                "start_ms": cursor,
                "end_ms": end_ms,
            }
        )
        cursor = end_ms
    return result, "proportional_moras_fallback"


def main() -> int:
    parser = argparse.ArgumentParser(description="Generador de diálogos Carril C con Gemini 3.8 Flash TTS")
    parser.add_argument("--list-male-voices", action="store_true")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--voice-a", default=DEFAULT_VOICE_A)
    parser.add_argument("--voice-b", default=DEFAULT_VOICE_B)
    parser.add_argument("--api-key-env", default="GEMINI_API_KEY")
    parser.add_argument("--max-requests", type=int, default=10)
    parser.add_argument("--rpm-sleep", type=float, default=DEFAULT_RPM_SLEEP_S)
    args = parser.parse_args()

    api_key = load_api_key(args.api_key_env)
    if args.list_male_voices:
        list_male_tokyo_voices(api_key)
        return 0

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    dialogues = load_dialogues()
    done = load_done_dialogues()
    pending = [d for d in dialogues if d["id"] not in done]

    if not pending:
        print("No hay diálogos C_dialogue pendientes.")
        return 0

    print(f"Diálogos pendientes: {len(pending)} | model={args.model} | A={args.voice_a} | B={args.voice_b}")
    sent = 0
    for dlg in pending:
        if sent >= args.max_requests:
            break
        did = dlg["id"]
        turns = dlg["turns"]
        raw_wav = RAW_DIR / f"{did}.wav"
        out_opus = AUDIO_DIR / f"{did}.opus"

        if sent > 0 and args.rpm_sleep > 0:
            print(f"    esperando {args.rpm_sleep:.0f}s (control 3 RPM)...")
            time.sleep(args.rpm_sleep)

        try:
            audio_b, mime, usage = call_gemini_multispeaker(api_key, args.model, turns, args.voice_a, args.voice_b)
            sent += 1
        except QuotaExhaustedError as exc:
            print(f"[STOP 429] {exc}")
            break

        write_wav_normalized(audio_b, mime, raw_wav)
        dur_ms = master_dialogue_opus(raw_wav, out_opus)
        turn_spans, method = detect_turn_spans_ms(out_opus, turns, dur_ms)

        rec = {
            "id": did,
            "lane": "C_dialogue",
            "display_text": dlg.get("display_text", ""),
            "model": args.model,
            "voice": f"{args.voice_a}+{args.voice_b}",
            "audio_file": f"audio/{out_opus.name}",
            "duration_ms": dur_ms,
            "turns": turn_spans,
            "timestamps_method": method,
            "usage": usage,
            "created_at": utc_now(),
        }
        with PROGRESS_PATH.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
        done[did] = rec
        print(f"[OK] {did} ({dur_ms/1000:.2f}s, {len(turns)} turnos, ts={method})")

    print(f"SUMMARY: sent={sent}, total_dialogues_done={len(done)}/{len(dialogues)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
