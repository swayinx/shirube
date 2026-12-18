#!/usr/bin/env python3
"""
Planificador y sintetizador multi-voz VOICEVOX para diálogos y pasajes de escucha de Shirube.

REGLAS DE DISEÑO:
- Mantiene `九州そら` (speaker_id=16, leído desde `src/audio/voice.json`) como voz canónica
  exclusiva para moras y palabras aisladas; este script NO modifica ni sustituye esa voz.
- Para diálogos (`docs/material/dialogos.json`) y pasajes de escucha (`src/content/texts/*.json`):
  descubre hablantes instalados en tiempo real desde `GET {VOICEVOX_URL}/speakers`
  (por defecto `http://127.0.0.1:50021`) y selecciona hasta 2 voces masculinas y 2 femeninas
  distintas con `speed_scale` configurable (rango válido: 0.92–1.18).
- PROHIBIDO inventar `speaker_id` si el motor VOICEVOX no responde o faltan voces:
  - En `--dry-run` (modo por defecto), imprime el plan real sin generar archivos falsos
    y deja `speakerId: null` cuando el motor no está disponible.
  - En `--execute`, falla con código distinto de cero y mensaje claro si el motor no
    responde o no dispone de hablantes utilizables.
- Todo audio sintetizado se registra con:
  `speakerId`, `speakerName`, `speedScale`, `origin: "sintesis-local"` y
  `reviewStatus: "sin revisar"` (jamás `revisado-fuente` ni `voz-verificada`).
- Solo biblioteca estándar de Python 3 (sin dependencias externas obligatorias).
"""
from __future__ import annotations

import argparse
import array
import datetime
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import wave
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
VOICE_CONFIG_PATH = ROOT / "src/audio/voice.json"
DIALOGOS_PATH = ROOT / "docs/material/dialogos.json"
TEXTS_DIR = ROOT / "src/content/texts"
JLPT_EXAMS_DIR = ROOT / "src/jlpt/exams"
DEFAULT_OUT_DIR = ROOT / "output/multivoice-audio"
DEFAULT_VOICEVOX_URL = "http://127.0.0.1:50021"

MIN_SPEED_SCALE = 0.92
MAX_SPEED_SCALE = 1.18
DEFAULT_SPEED_SCALE = 1.00
DEFAULT_PRE_PHONEME_LENGTH = 0.10
DEFAULT_POST_PHONEME_LENGTH = 0.14
DEFAULT_TURN_GAP_MS = 450
TARGET_SAMPLE_RATE = 48000
TARGET_PEAK_LINEAR = 10 ** (-3.0 / 20.0)  # -3.0 dBFS
MAX_MALE_VOICES = 2
MAX_FEMALE_VOICES = 2

# Voces humanas naturales preferidas dentro de los hablantes realmente devueltos por /speakers.
PREFERRED_MALE_SPEAKER_NAMES = ("玄野武宏", "青山龍星", "白上虎太郎", "剣崎雌雄")
PREFERRED_FEMALE_SPEAKER_NAMES = ("四国めたん", "春日部つむぎ", "雨晴はう", "冥鳴ひまり", "もち子さん", "No.7")

# Heurística de clasificación SOLO sobre hablantes realmente devueltos por GET /speakers.
# Nunca genera ni asume IDs que no estén presentes en la respuesta del motor.
KNOWN_MALE_SPEAKER_NAMES = frozenset(
    {
        "玄野武宏",
        "白上虎太郎",
        "青山龍星",
        "剣崎雌雄",
        "麒ヶ島宗麟",
        "ちび式じい",
        "雀松朱司",
        "†聖騎士 紅桜†",
        "黒沢冴白",
        "離途",
        "満別花丸",
    }
)
KNOWN_FEMALE_SPEAKER_NAMES = frozenset(
    {
        "四国めたん",
        "ずんだもん",
        "春日部つむぎ",
        "雨晴はう",
        "波音リツ",
        "冥鳴ひまり",
        "九州そら",
        "もち子さん",
        "WhiteCUL",
        "後鬼",
        "No.7",
        "櫻歌ミコ",
        "小夜/SAYO",
        "ナースロボ＿タイプＴ",
        "春歌ナナ",
        "猫使アル",
        "猫使ビィ",
        "中国うさぎ",
        "栗田まろん",
        "あいえるたん",
        "琴詠ニア",
    }
)
PREFERRED_NORMAL_STYLES = ("ノーマル", "Normal", "普通")
FEMALE_LABEL_HINTS = (
    "aki",
    "rina",
    "residenta",
    "viajera",
    "médica",
    "medica",
    "compañera",
    "companera",
    "vecina",
    "guía",
    "guia",
    "amistad",
)
MALE_LABEL_HINTS = (
    "encargado",
    "residente",
    "compañero",
    "companero",
    "personal",
    "administración",
    "administracion",
)


def load_canonical_voice(path: Path = VOICE_CONFIG_PATH) -> dict[str, Any]:
    """Lee la especificación de la voz canónica fija (九州そら · speaker_id=16)."""
    data = json.loads(path.read_text(encoding="utf-8"))
    return {
        "engine": data.get("engine"),
        "speakerId": int(data["speakerId"]),
        "voice": data.get("voice"),
        "speedScale": float(data.get("speedScale", 1.05)),
        "sampleRate": int(data.get("sampleRate", 48000)),
        "role": "canonical-isolated-moras-and-words",
    }


def validate_speed_scale(value: float) -> float:
    if not (MIN_SPEED_SCALE <= value <= MAX_SPEED_SCALE):
        raise ValueError(
            f"speed_scale={value} fuera del rango permitido [{MIN_SPEED_SCALE}, {MAX_SPEED_SCALE}]."
        )
    return round(float(value), 3)


def discover_speakers(
    voicevox_url: str, timeout_sec: float = 3.0
) -> tuple[list[dict[str, Any]], str | None]:
    """Consulta GET {VOICEVOX_URL}/speakers y devuelve hablantes reales o error explícito."""
    endpoint = f"{voicevox_url.rstrip('/')}/speakers"
    req = urllib.request.Request(endpoint, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
        return [], f"No se pudo conectar con VOICEVOX en {endpoint}: {exc}"

    if not isinstance(payload, list):
        return [], f"Respuesta inesperada de {endpoint}: se esperaba una lista de hablantes."

    discovered: list[dict[str, Any]] = []
    for speaker in payload:
        if not isinstance(speaker, dict):
            continue
        name = str(speaker.get("name") or "").strip()
        styles = speaker.get("styles")
        if not name or not isinstance(styles, list):
            continue

        chosen_style = None
        for preferred in PREFERRED_NORMAL_STYLES:
            for st in styles:
                if isinstance(st, dict) and str(st.get("name") or "").strip() == preferred:
                    chosen_style = st
                    break
            if chosen_style is not None:
                break
        if chosen_style is None:
            chosen_style = next((st for st in styles if isinstance(st, dict)), None)

        if not isinstance(chosen_style, dict) or not isinstance(chosen_style.get("id"), int):
            continue

        gender_hint = _classify_speaker_name(name)
        discovered.append(
            {
                "speakerId": chosen_style["id"],
                "speakerName": f"{name} ({chosen_style.get('name', 'default')})",
                "baseName": name,
                "styleName": str(chosen_style.get("name") or "default"),
                "genderHint": gender_hint,
            }
        )

    if not discovered:
        return [], f"VOICEVOX en {endpoint} no devolvió ningún hablante con estilo válido."
    return discovered, None


def _classify_speaker_name(name: str) -> str:
    if name in KNOWN_MALE_SPEAKER_NAMES:
        return "male"
    if name in KNOWN_FEMALE_SPEAKER_NAMES:
        return "female"
    return "unclassified"


def select_dialogue_cast(
    discovered: list[dict[str, Any]], canonical_speaker_id: int
) -> dict[str, list[dict[str, Any]]]:
    """
    Selecciona hasta 2 voces masculinas y 2 femeninas distintas a partir SOLO
    de hablantes descubiertos en /speakers. Evita repetir speakerId y deja
    libres los casos faltantes sin inventar IDs.
    """
    male: list[dict[str, Any]] = []
    female: list[dict[str, Any]] = []
    used_ids: set[int] = set()

    # Priorizar hablantes humanos naturales distintos de la voz canónica aislada.
    def _rank(sp: dict[str, Any]) -> tuple[int, int, int]:
        is_canonical = 1 if sp["speakerId"] == canonical_speaker_id else 0
        bname = sp["baseName"]
        if bname in PREFERRED_MALE_SPEAKER_NAMES:
            pref = PREFERRED_MALE_SPEAKER_NAMES.index(bname)
        elif bname in PREFERRED_FEMALE_SPEAKER_NAMES:
            pref = PREFERRED_FEMALE_SPEAKER_NAMES.index(bname)
        else:
            pref = 99
        return (is_canonical, pref, sp["speakerId"])

    ordered = sorted(discovered, key=_rank)

    for sp in ordered:
        sid = sp["speakerId"]
        if sid in used_ids:
            continue
        if sp["genderHint"] == "male" and len(male) < MAX_MALE_VOICES:
            male.append(sp)
            used_ids.add(sid)
        elif sp["genderHint"] == "female" and len(female) < MAX_FEMALE_VOICES:
            female.append(sp)
            used_ids.add(sid)

    # Si no se pudieron clasificar suficientes voces por nombre, usar el resto real
    # marcándolas como no clasificadas (sin inventar género ni IDs).
    unclassified = [sp for sp in ordered if sp["speakerId"] not in used_ids]
    return {"male": male, "female": female, "unclassified": unclassified}


SPEAKER_LINE_RE = re.compile(r"^([^：:]{1,16})[：:]\s*(.+)$")


def _infer_jlpt_speaker_gender(speaker_label: str, prompt_es: str, is_single_turn: bool) -> str | None:
    label = speaker_label.strip()
    low_prompt = prompt_es.lower()
    if label in {"男", "男性", "父", "兄", "弟", "夫", "少年"}:
        return "male"
    if label in {"女", "女性", "母", "姉", "妹", "妻", "少女"}:
        return "female"
    if label == "客":
        if "clienta" in low_prompt or "mujer" in low_prompt:
            return "female"
        if "cliente" in low_prompt or "hombre" in low_prompt:
            return "male"
    if label == "上司":
        if "supervisora" in low_prompt or "jefa" in low_prompt:
            return "female"
        if "supervisor" in low_prompt or "jefe" in low_prompt:
            return "male"
    if is_single_turn:
        if "clienta" in low_prompt or "mujer" in low_prompt or "supervisora" in low_prompt:
            return "female"
        if "cliente" in low_prompt or "hombre" in low_prompt or "supervisor" in low_prompt:
            return "male"
    return None


def load_jlpt_listening_items(
    jlpt_dir: Path = JLPT_EXAMS_DIR, levels: set[str] | None = None
) -> list[dict[str, Any]]:
    """Extrae preguntas de escucha de src/jlpt/exams/*-sample.json preservando turnos."""
    items: list[dict[str, Any]] = []
    if not jlpt_dir.exists():
        return items

    for exam_path in sorted(jlpt_dir.glob("*-sample.json")):
        data = json.loads(exam_path.read_text(encoding="utf-8"))
        level = str(data.get("level") or "").strip().upper()
        if levels and level not in levels:
            continue
        rel_path = str(exam_path.relative_to(ROOT))
        for section in data.get("sections", []):
            if section.get("id") != "listening":
                continue
            for q in section.get("questions", []):
                qid = str(q.get("id") or "").strip()
                transcript = str(q.get("transcriptJp") or "").strip()
                if not qid or not transcript:
                    continue
                prompt_es = str(q.get("promptEs") or "")
                raw_lines = [ln.strip() for ln in transcript.splitlines() if ln.strip()]
                parsed_turns: list[dict[str, Any]] = []
                for idx, line in enumerate(raw_lines, start=1):
                    m = SPEAKER_LINE_RE.match(line)
                    if m:
                        spk = m.group(1).strip()
                        txt = m.group(2).strip()
                    else:
                        spk = "N" if len(raw_lines) == 1 else ("A" if idx % 2 == 1 else "B")
                        txt = line
                    parsed_turns.append(
                        {
                            "turnIndex": idx,
                            "speakerLabel": spk,
                            "text": txt,
                            "genderHint": _infer_jlpt_speaker_gender(spk, prompt_es, len(raw_lines) == 1),
                        }
                    )
                if not parsed_turns:
                    continue
                items.append(
                    {
                        "id": f"jlpt-{qid}",
                        "questionId": qid,
                        "level": level,
                        "sourceType": "jlpt-listening",
                        "sourceFile": rel_path,
                        "parentId": qid,
                        "turnIndex": 1,
                        "speakerLabel": parsed_turns[0]["speakerLabel"],
                        "text": transcript,
                        "cleanText": " / ".join(t["text"] for t in parsed_turns),
                        "dialogueTurns": parsed_turns,
                    }
                )
    return items


def load_dialogue_items(
    dialogos_path: Path = DIALOGOS_PATH,
    texts_dir: Path = TEXTS_DIR,
    jlpt_dir: Path = JLPT_EXAMS_DIR,
    sources: set[str] | None = None,
    jlpt_levels: set[str] | None = None,
) -> list[dict[str, Any]]:
    """Extrae turnos reales desde dialogos.json, src/content/texts/*.json y src/jlpt/exams/*-sample.json."""
    active = sources or {"dialogos", "texts", "jlpt"}
    items: list[dict[str, Any]] = []

    if "dialogos" in active and dialogos_path.exists():
        dj = json.loads(dialogos_path.read_text(encoding="utf-8"))
        for micro in dj.get("microinteracciones", []):
            parent_id = str(micro.get("id") or "").strip()
            audio_id = str((micro.get("audio") or {}).get("id") or f"audio.{parent_id}").strip()
            for idx, line in enumerate(micro.get("ja", []), start=1):
                text = str(line or "").strip()
                if not text:
                    continue
                speaker_label = "A" if idx % 2 == 1 else "B"
                items.append(
                    {
                        "id": f"{audio_id}.turn{idx:02d}",
                        "sourceType": "microinteraccion",
                        "sourceFile": str(dialogos_path.relative_to(ROOT)),
                        "parentId": parent_id,
                        "turnIndex": idx,
                        "speakerLabel": speaker_label,
                        "text": text,
                    }
                )

        for dlg in dj.get("dialogos", []):
            parent_id = str(dlg.get("id") or "").strip()
            audio_id = str((dlg.get("audio") or {}).get("id") or f"audio.{parent_id}").strip()
            for idx, turn in enumerate(dlg.get("turnos", []), start=1):
                text = str(turn.get("ja") or "").strip()
                if not text:
                    continue
                speaker_label = str(turn.get("hablante") or ("A" if idx % 2 == 1 else "B")).strip()
                items.append(
                    {
                        "id": f"{audio_id}.turn{idx:02d}",
                        "sourceType": "dialogo",
                        "sourceFile": str(dialogos_path.relative_to(ROOT)),
                        "parentId": parent_id,
                        "turnIndex": idx,
                        "speakerLabel": speaker_label,
                        "text": text,
                    }
                )

    if "texts" in active and texts_dir.exists():
        for txt_path in sorted(texts_dir.glob("*.json")):
            data = json.loads(txt_path.read_text(encoding="utf-8"))
            rel_path = str(txt_path.relative_to(ROOT))
            for passage in data.get("passages", []):
                if passage.get("kind") != "listening":
                    continue
                parent_id = str(passage.get("id") or "").strip()
                for idx, turn in enumerate(passage.get("turns", []), start=1):
                    text = str(turn.get("transcript") or turn.get("audioText") or "").strip()
                    if not text:
                        continue
                    audio_ref = str(turn.get("audioRef") or f"audio.{parent_id}.turn{idx:02d}").strip()
                    speaker_label = str(turn.get("speaker") or ("A" if idx % 2 == 1 else "B")).strip()
                    items.append(
                        {
                            "id": audio_ref,
                            "sourceType": "listening-passage",
                            "sourceFile": rel_path,
                            "parentId": parent_id,
                            "turnIndex": idx,
                            "speakerLabel": speaker_label,
                            "text": text,
                        }
                    )

    if "jlpt" in active:
        items.extend(load_jlpt_listening_items(jlpt_dir=jlpt_dir, levels=jlpt_levels))

    return items


def assign_voices_to_items(
    items: list[dict[str, Any]],
    cast: dict[str, list[dict[str, Any]]],
    speed_scale: float,
) -> list[dict[str, Any]]:
    """
    Asigna hablantes reales descubiertos a cada turno agrupando por diálogo padre.
    Si el reparto descubierto está vacío, asigna None (jamás inventa speaker_id).
    """
    pool = cast["female"] + cast["male"] + cast["unclassified"]
    female_pool = cast["female"] or pool
    male_pool = cast["male"] or pool

    per_parent_map: dict[tuple[str, str], dict[str, Any]] = {}
    per_parent_cursor: dict[str, int] = {}
    single_turn_cursor = 0
    planned: list[dict[str, Any]] = []

    def _pick_voice(
        parent: str,
        label: str,
        explicit_gender: str | None = None,
        prefer_alternate_global: bool = False,
    ) -> dict[str, Any] | None:
        nonlocal single_turn_cursor
        if not pool:
            return None
        key = (parent, label)
        if key in per_parent_map:
            return per_parent_map[key]

        low_label = label.lower()
        cursor = single_turn_cursor if prefer_alternate_global else per_parent_cursor.get(parent, 0)
        if prefer_alternate_global:
            single_turn_cursor += 1
        else:
            per_parent_cursor[parent] = cursor + 1
        used_in_parent = {
            v["speakerId"] for (p, _), v in per_parent_map.items() if p == parent
        }

        if explicit_gender == "female" or any(hint in low_label for hint in FEMALE_LABEL_HINTS):
            candidates = female_pool + pool
        elif explicit_gender == "male" or any(hint in low_label for hint in MALE_LABEL_HINTS):
            candidates = male_pool + pool
        else:
            candidates = (
                (female_pool if cursor % 2 == 0 else male_pool)
                + (male_pool if cursor % 2 == 0 else female_pool)
                + pool
            )

        picked = next(
            (c for c in candidates if c["speakerId"] not in used_in_parent),
            candidates[cursor % len(candidates)],
        )
        per_parent_map[key] = picked
        return picked

    for item in items:
        parent = item["parentId"]
        dialogue_turns = item.get("dialogueTurns")
        if dialogue_turns:
            is_single = len(dialogue_turns) == 1
            assigned_turns: list[dict[str, Any]] = []
            for dt in dialogue_turns:
                picked = _pick_voice(
                    parent,
                    dt["speakerLabel"],
                    explicit_gender=dt.get("genderHint"),
                    prefer_alternate_global=is_single,
                )
                assigned_turns.append(
                    {
                        "turnIndex": dt["turnIndex"],
                        "speakerLabel": dt["speakerLabel"],
                        "text": dt["text"],
                        "speakerId": picked["speakerId"] if picked else None,
                        "speakerName": picked["speakerName"] if picked else None,
                    }
                )
            unique_names: list[str] = []
            for t in assigned_turns:
                if t["speakerName"] and t["speakerName"] not in unique_names:
                    unique_names.append(t["speakerName"])
            first = assigned_turns[0]
            planned.append(
                {
                    **item,
                    "dialogueTurns": assigned_turns,
                    "speakerId": first["speakerId"],
                    "speakerName": " / ".join(unique_names) if unique_names else None,
                    "speedScale": speed_scale,
                    "origin": "sintesis-local",
                    "reviewStatus": "sin revisar",
                }
            )
            continue

        assigned = _pick_voice(parent, item["speakerLabel"])
        planned.append(
            {
                **item,
                "speakerId": assigned["speakerId"] if assigned else None,
                "speakerName": assigned["speakerName"] if assigned else None,
                "speedScale": speed_scale,
                "origin": "sintesis-local",
                "reviewStatus": "sin revisar",
            }
        )

    return planned


def synthesize_turn(
    voicevox_url: str, text: str, speaker_id: int, speed_scale: float, timeout_sec: float = 30.0
) -> bytes:
    """Ejecuta /audio_query + /synthesis contra la API HTTP local de VOICEVOX."""
    base = voicevox_url.rstrip("/")
    query_params = urllib.parse.urlencode({"text": text, "speaker": str(speaker_id)})
    req_query = urllib.request.Request(f"{base}/audio_query?{query_params}", method="POST")
    with urllib.request.urlopen(req_query, timeout=timeout_sec) as resp:
        audio_query = json.loads(resp.read().decode("utf-8"))

    audio_query["speedScale"] = speed_scale
    audio_query["pitchScale"] = 0.0
    audio_query["prePhonemeLength"] = DEFAULT_PRE_PHONEME_LENGTH
    audio_query["postPhonemeLength"] = DEFAULT_POST_PHONEME_LENGTH

    synth_params = urllib.parse.urlencode({"speaker": str(speaker_id)})
    req_synth = urllib.request.Request(
        f"{base}/synthesis?{synth_params}",
        data=json.dumps(audio_query).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req_synth, timeout=timeout_sec) as resp:
        return resp.read()


def concat_wav_bytes(wav_chunks: list[bytes], gap_ms: int = DEFAULT_TURN_GAP_MS) -> bytes:
    """Concatena uno o más WAV mono PCM16 con silencio configurable entre turnos."""
    if len(wav_chunks) == 1:
        return wav_chunks[0]
    frames_out = bytearray()
    sample_rate = 24000
    sampwidth = 2
    nchannels = 1
    for idx, chunk in enumerate(wav_chunks):
        with wave.open(io.BytesIO(chunk), "rb") as wf:
            if idx == 0:
                sample_rate = wf.getframerate()
                sampwidth = wf.getsampwidth()
                nchannels = wf.getnchannels()
            elif (wf.getframerate(), wf.getsampwidth(), wf.getnchannels()) != (
                sample_rate,
                sampwidth,
                nchannels,
            ):
                raise ValueError("Incompatibilidad de formato WAV entre turnos del mismo diálogo.")
            frames_out.extend(wf.readframes(wf.getnframes()))
        if idx < len(wav_chunks) - 1 and gap_ms > 0:
            gap_frames = int(round(sample_rate * gap_ms / 1000.0))
            frames_out.extend(b"\x00" * (gap_frames * nchannels * sampwidth))
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(nchannels)
        wf.setsampwidth(sampwidth)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(frames_out))
    return buf.getvalue()


def postprocess_wav_pcm16(raw_bytes: bytes) -> bytes:
    """Masteriza a 48 kHz mono PCM16, EQ cálido, fade 6ms/20ms y pico -3.0 dBFS con cabecera canónica."""
    with tempfile.TemporaryDirectory(prefix="shirube-mv-") as tmp:
        tmp_in = Path(tmp) / "in.wav"
        tmp_out = Path(tmp) / "out.wav"
        tmp_in.write_bytes(raw_bytes)
        af = (
            "highpass=f=75,"
            "equalizer=f=280:t=q:w=1.2:g=1.2,"
            "equalizer=f=6800:t=q:w=1.8:g=-1.5,"
            f"aresample={TARGET_SAMPLE_RATE}:resampler=soxr"
        )
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(tmp_in),
                "-af",
                af,
                "-ar",
                str(TARGET_SAMPLE_RATE),
                "-ac",
                "1",
                "-c:a",
                "pcm_s16le",
                str(tmp_out),
            ],
            check=True,
        )
        with wave.open(str(tmp_out), "rb") as wf:
            sr = wf.getframerate()
            raw_pcm = wf.readframes(wf.getnframes())

    samples = array.array("h")
    samples.frombytes(raw_pcm)
    if sys.byteorder != "little":
        samples.byteswap()
    n = len(samples)
    if n == 0:
        return raw_bytes

    peak = max(abs(s) for s in samples)
    gain = (TARGET_PEAK_LINEAR * 32767.0 / peak) if peak > 0 else 1.0
    fi = min(int(sr * 0.006), max(1, n // 8))
    fo = min(int(sr * 0.020), max(1, n // 4))

    out_samples = array.array("h", [0] * n)
    for i, s in enumerate(samples):
        val = s * gain
        if i < fi and fi > 1:
            val *= i / (fi - 1)
        elif i >= n - fo and fo > 1:
            val *= (n - 1 - i) / (fo - 1)
        if val > 29200:
            val = 29200
        elif val < -29200:
            val = -29200
        out_samples[i] = int(round(val))

    if sys.byteorder != "little":
        out_samples.byteswap()
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(out_samples.tobytes())
    return buf.getvalue()


def measure_wav_duration_ms(wav_bytes: bytes) -> int:
    with wave.open(io.BytesIO(wav_bytes), "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate()
        return int(round((frames / rate) * 1000)) if rate > 0 else 0


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Planificador/sintetizador multi-voz VOICEVOX para diálogos y pasajes de Shirube."
    )
    parser.add_argument(
        "--voicevox-url",
        default=os.environ.get("VOICEVOX_URL", DEFAULT_VOICEVOX_URL),
        help=f"URL base del motor VOICEVOX (default: {DEFAULT_VOICEVOX_URL}).",
    )
    parser.add_argument(
        "--speed-scale",
        type=float,
        default=DEFAULT_SPEED_SCALE,
        help=f"Velocidad de síntesis [{MIN_SPEED_SCALE}–{MAX_SPEED_SCALE}] (default: {DEFAULT_SPEED_SCALE}).",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=DEFAULT_OUT_DIR,
        help="Directorio de salida para WAVs y manifest en modo --execute.",
    )
    parser.add_argument(
        "--sources",
        default="all",
        help="Fuentes separadas por coma: all, dialogos, texts, jlpt (default: all).",
    )
    parser.add_argument(
        "--jlpt-levels",
        default="",
        help="Niveles JLPT separados por coma, ej. N5,N4,N3 (vacío = todos los *-sample.json).",
    )
    parser.add_argument(
        "--merge-manifest",
        type=Path,
        default=None,
        help="Fusiona las entradas sintetizadas en un src/audio/manifest.json existente sin borrar entradas previas.",
    )
    parser.add_argument(
        "--no-postprocess",
        action="store_true",
        help="Omite el masterizado ffmpeg a 48 kHz / -3 dBFS.",
    )
    parser.add_argument(
        "--filter",
        dest="item_filter",
        default="",
        help="Filtra turnos cuyo id o parentId contenga esta subcadena.",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Limita la cantidad máxima de turnos a planificar/sintetizar (0 = todos).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Imprime el plan real sin sintetizar ni escribir archivos (comportamiento seguro).",
    )
    parser.add_argument(
        "--execute",
        action="store_true",
        help="Ejecuta síntesis real contra VOICEVOX (falla si el motor o las voces no existen).",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emite el informe del plan en formato JSON por stdout.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if args.execute and args.dry_run:
        print("Error: no combines --execute y --dry-run al mismo tiempo.", file=sys.stderr)
        return 2

    try:
        speed_scale = validate_speed_scale(args.speed_scale)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    raw_sources = {s.strip().lower() for s in args.sources.split(",") if s.strip()}
    if not raw_sources or "all" in raw_sources:
        selected_sources = {"dialogos", "texts", "jlpt"}
    else:
        valid_sources = {"dialogos", "texts", "jlpt"}
        invalid = raw_sources - valid_sources
        if invalid:
            print(f"Error: fuentes inválidas {sorted(invalid)}. Usa: all, dialogos, texts, jlpt.", file=sys.stderr)
            return 2
        selected_sources = raw_sources

    jlpt_levels = {lv.strip().upper() for lv in args.jlpt_levels.split(",") if lv.strip()} or None

    canonical = load_canonical_voice()
    items = load_dialogue_items(sources=selected_sources, jlpt_levels=jlpt_levels)
    if args.item_filter:
        needle = args.item_filter.strip()
        items = [
            it
            for it in items
            if needle in it["id"] or needle in it["parentId"] or needle in it["sourceFile"]
        ]
    if args.limit and args.limit > 0:
        items = items[: args.limit]

    discovered, discovery_error = discover_speakers(args.voicevox_url)
    cast = select_dialogue_cast(discovered, canonical["speakerId"])
    planned = assign_voices_to_items(items, cast, speed_scale)

    is_execute = bool(args.execute)
    if is_execute:
        if discovery_error:
            print(
                f"Error: síntesis abortada (no se inventan speaker_id). {discovery_error}",
                file=sys.stderr,
            )
            return 1
        if not planned:
            print("Error: no hay turnos que coincidan con el filtro indicado.", file=sys.stderr)
            return 1
        if any(
            entry["speakerId"] is None
            or entry["speakerName"] is None
            or any(
                t["speakerId"] is None or t["speakerName"] is None
                for t in entry.get("dialogueTurns", [])
            )
            for entry in planned
        ):
            print(
                "Error: faltan voces descubiertas para asignar todos los turnos. Abortando.",
                file=sys.stderr,
            )
            return 1

        merge_path: Path | None = args.merge_manifest
        existing_manifest: dict[str, Any] | None = None
        existing_entries: dict[str, Any] = {}
        if merge_path is not None:
            existing_manifest = json.loads(merge_path.read_text(encoding="utf-8"))
            existing_entries = dict(existing_manifest.get("entries") or {})
            for entry in planned:
                prev = existing_entries.get(entry["id"])
                if prev is not None and not prev.get("speakerId"):
                    print(
                        f"Error: negativa de sobrescritura sobre entrada existente no multi-voz '{entry['id']}'.",
                        file=sys.stderr,
                    )
                    return 1

        out_dir: Path = args.out_dir
        out_dir.mkdir(parents=True, exist_ok=True)
        generated_entries: list[dict[str, Any]] = []
        for entry in planned:
            if entry.get("dialogueTurns"):
                chunks: list[bytes] = []
                for turn in entry["dialogueTurns"]:
                    chunks.append(
                        synthesize_turn(
                            args.voicevox_url,
                            turn["text"],
                            int(turn["speakerId"]),
                            float(entry["speedScale"]),
                        )
                    )
                raw_wav = concat_wav_bytes(chunks)
            else:
                raw_wav = synthesize_turn(
                    args.voicevox_url,
                    entry["text"],
                    int(entry["speakerId"]),
                    float(entry["speedScale"]),
                )

            wav_bytes = raw_wav if args.no_postprocess else postprocess_wav_pcm16(raw_wav)
            wav_path = out_dir / f"{entry['id']}.wav"
            wav_path.write_bytes(wav_bytes)
            digest = hashlib.sha256(wav_bytes).hexdigest()
            duration_ms = measure_wav_duration_ms(wav_bytes)
            rel_file = (
                str(wav_path.resolve().relative_to(ROOT))
                if wav_path.resolve().is_relative_to(ROOT)
                else str(wav_path)
            )
            clean_jp = entry.get("cleanText") or entry["text"]
            gen_entry: dict[str, Any] = {
                "id": entry["id"],
                "file": rel_file,
                "jp": clean_jp,
                "reading": clean_jp,
                "romaji": "",
                "sourceType": entry["sourceType"],
                "sourceFile": entry["sourceFile"],
                "parentId": entry["parentId"],
                "turnIndex": entry["turnIndex"],
                "speakerLabel": entry["speakerLabel"],
                "sha256": digest,
                "durationMs": duration_ms,
                "speakerId": entry["speakerId"],
                "speakerName": entry["speakerName"],
                "speedScale": entry["speedScale"],
                "origin": "sintesis-local",
                "reviewStatus": "sin revisar",
                "license": f"VOICEVOX:{entry['speakerName']} · local offline",
                "generatorNote": (
                    f"VOICEVOX multi-voz ({entry['speakerName']}) · speed={entry['speedScale']}x"
                    + (" · raw" if args.no_postprocess else " · 48kHz PCM -3 dBFS")
                ),
            }
            if entry.get("dialogueTurns"):
                gen_entry["dialogueTurns"] = entry["dialogueTurns"]
            if entry.get("questionId"):
                gen_entry["questionId"] = entry["questionId"]
            generated_entries.append(gen_entry)

        if existing_manifest is not None and merge_path is not None:
            for gen_entry in generated_entries:
                existing_entries[gen_entry["id"]] = gen_entry
            wav_count = sum(
                1
                for v in existing_entries.values()
                if isinstance(v, dict) and str(v.get("file", "")).lower().endswith(".wav")
            )
            existing_manifest["generatedAt"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
            existing_manifest["entries"] = existing_entries
            existing_manifest["entriesCount"] = len(existing_entries)
            existing_manifest["filesGeneratedCount"] = wav_count
            existing_manifest["newlyWrittenInLastRun"] = len(generated_entries)
            merge_path.write_text(
                json.dumps(existing_manifest, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            manifest_report = {
                "schema": "shirube.multivoice-audio.merge.v1",
                "manifest": str(merge_path),
                "addedOrUpdated": len(generated_entries),
                "entriesCount": len(existing_entries),
                "wavFilesCount": wav_count,
                "selectedCast": cast,
                "entries": generated_entries,
            }
            if args.json:
                print(json.dumps(manifest_report, ensure_ascii=False, indent=2))
            else:
                print(
                    f"OK: {len(generated_entries)} entradas sintetizadas en {out_dir} y fusionadas en {merge_path} "
                    f"(total entries={len(existing_entries)}, wavs={wav_count}, origin=sintesis-local, reviewStatus=sin revisar)."
                )
            return 0

        manifest = {
            "schema": "shirube.multivoice-audio.v1",
            "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "voicevoxUrl": args.voicevox_url,
            "canonicalVoice": canonical,
            "selectedCast": cast,
            "entriesCount": len(generated_entries),
            "entries": generated_entries,
        }
        manifest_path = out_dir / "manifest.json"
        manifest_path.write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        if args.json:
            print(json.dumps(manifest, ensure_ascii=False, indent=2))
        else:
            print(
                f"OK: {len(generated_entries)} turnos sintetizados en {out_dir} "
                f"(manifest: {manifest_path}, origin=sintesis-local, reviewStatus=sin revisar)."
            )
        return 0

    report = {
        "schema": "shirube.multivoice-audio.plan.v1",
        "mode": "dry-run",
        "voicevoxUrl": args.voicevox_url,
        "engineStatus": "offline" if discovery_error else "online",
        "engineNote": discovery_error
        or f"{len(discovered)} hablantes descubiertos en tiempo real desde /speakers.",
        "canonicalVoice": canonical,
        "speedScale": speed_scale,
        "discoveredSpeakersCount": len(discovered),
        "selectedCast": {
            "male": [{"speakerId": s["speakerId"], "speakerName": s["speakerName"]} for s in cast["male"]],
            "female": [{"speakerId": s["speakerId"], "speakerName": s["speakerName"]} for s in cast["female"]],
            "unclassified": [
                {"speakerId": s["speakerId"], "speakerName": s["speakerName"]}
                for s in cast["unclassified"]
            ],
        },
        "summary": {
            "totalTurns": len(planned),
            "microinteraccion": sum(1 for x in planned if x["sourceType"] == "microinteraccion"),
            "dialogo": sum(1 for x in planned if x["sourceType"] == "dialogo"),
            "listeningPassage": sum(1 for x in planned if x["sourceType"] == "listening-passage"),
            "jlptListening": sum(1 for x in planned if x["sourceType"] == "jlpt-listening"),
            "assignedTurns": sum(1 for x in planned if x["speakerId"] is not None),
            "unassignedTurns": sum(1 for x in planned if x["speakerId"] is None),
        },
        "originPolicy": "sintesis-local",
        "reviewStatusPolicy": "sin revisar",
        "entries": planned,
    }

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print("Plan multi-voz VOICEVOX (dry-run, sin escribir archivos)")
        print(
            f"Voz canónica aislada preservada: {canonical['voice']} "
            f"(speaker_id={canonical['speakerId']}, speed_scale={canonical['speedScale']})"
        )
        print(f"Motor ({args.voicevox_url}): {report['engineStatus']} — {report['engineNote']}")
        print(
            f"Reparto descubierto: {len(cast['male'])} voz(ces) masculina(s), "
            f"{len(cast['female'])} femenina(s), {len(cast['unclassified'])} sin clasificar."
        )
        s = report["summary"]
        print(
            f"Turnos planificados: {s['totalTurns']} "
            f"(micro={s['microinteraccion']}, dialogos={s['dialogo']}, "
            f"listening={s['listeningPassage']}, jlpt={s['jlptListening']}, asignados={s['assignedTurns']}, "
            f"sin_asignar={s['unassignedTurns']})."
        )
        print(
            f"Política de etiquetado: speedScale={speed_scale}, "
            "origin='sintesis-local', reviewStatus='sin revisar'."
        )
        for sample in planned[:6]:
            sid_label = (
                f"speaker_id={sample['speakerId']} ({sample['speakerName']})"
                if sample["speakerId"] is not None
                else "speaker_id=PENDIENTE (sin inventar)"
            )
            print(
                f"  - {sample['id']} [{sample['sourceType']}] {sample['speakerLabel']} -> "
                f"{sid_label} | {sample['text']}"
            )
        if len(planned) > 6:
            print(f"  ... y {len(planned) - 6} turnos más (usa --json para ver todos).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
