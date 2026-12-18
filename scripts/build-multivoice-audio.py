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
import datetime
import hashlib
import io
import json
import os
import sys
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
DEFAULT_OUT_DIR = ROOT / "output/multivoice-audio"
DEFAULT_VOICEVOX_URL = "http://127.0.0.1:50021"

MIN_SPEED_SCALE = 0.92
MAX_SPEED_SCALE = 1.18
DEFAULT_SPEED_SCALE = 1.00
DEFAULT_PRE_PHONEME_LENGTH = 0.10
DEFAULT_POST_PHONEME_LENGTH = 0.14
MAX_MALE_VOICES = 2
MAX_FEMALE_VOICES = 2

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

    # Priorizar hablantes distintos de la voz canónica aislada para dar variedad al diálogo.
    ordered = sorted(
        discovered,
        key=lambda sp: (1 if sp["speakerId"] == canonical_speaker_id else 0, sp["speakerId"]),
    )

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


def load_dialogue_items(
    dialogos_path: Path = DIALOGOS_PATH, texts_dir: Path = TEXTS_DIR
) -> list[dict[str, Any]]:
    """Extrae turnos reales desde docs/material/dialogos.json y src/content/texts/*.json."""
    items: list[dict[str, Any]] = []

    if dialogos_path.exists():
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

    if texts_dir.exists():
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
    planned: list[dict[str, Any]] = []

    for item in items:
        parent = item["parentId"]
        label = item["speakerLabel"]
        key = (parent, label)

        assigned: dict[str, Any] | None = None
        if pool:
            if key not in per_parent_map:
                low_label = label.lower()
                cursor = per_parent_cursor.get(parent, 0)
                per_parent_cursor[parent] = cursor + 1
                used_in_parent = {
                    v["speakerId"] for (p, _), v in per_parent_map.items() if p == parent
                }

                if any(hint in low_label for hint in FEMALE_LABEL_HINTS):
                    candidates = female_pool + pool
                elif any(hint in low_label for hint in MALE_LABEL_HINTS):
                    candidates = male_pool + pool
                else:
                    # Alternancia femenina/masculina cuando la etiqueta es neutra (A/B).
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
            assigned = per_parent_map[key]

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

    canonical = load_canonical_voice()
    items = load_dialogue_items()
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
        if any(entry["speakerId"] is None or entry["speakerName"] is None for entry in planned):
            print(
                "Error: faltan voces descubiertas para asignar todos los turnos. Abortando.",
                file=sys.stderr,
            )
            return 1

        out_dir: Path = args.out_dir
        out_dir.mkdir(parents=True, exist_ok=True)
        generated_entries: list[dict[str, Any]] = []
        for entry in planned:
            wav_bytes = synthesize_turn(
                args.voicevox_url,
                entry["text"],
                int(entry["speakerId"]),
                float(entry["speedScale"]),
            )
            wav_path = out_dir / f"{entry['id']}.wav"
            wav_path.write_bytes(wav_bytes)
            digest = hashlib.sha256(wav_bytes).hexdigest()
            duration_ms = measure_wav_duration_ms(wav_bytes)
            generated_entries.append(
                {
                    "id": entry["id"],
                    "sourceType": entry["sourceType"],
                    "sourceFile": entry["sourceFile"],
                    "parentId": entry["parentId"],
                    "turnIndex": entry["turnIndex"],
                    "speakerLabel": entry["speakerLabel"],
                    "text": entry["text"],
                    "file": str(wav_path),
                    "sha256": digest,
                    "durationMs": duration_ms,
                    "speakerId": entry["speakerId"],
                    "speakerName": entry["speakerName"],
                    "speedScale": entry["speedScale"],
                    "origin": "sintesis-local",
                    "reviewStatus": "sin revisar",
                    "license": f"VOICEVOX:{entry['speakerName']} · local offline",
                }
            )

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
            f"listening={s['listeningPassage']}, asignados={s['assignedTurns']}, "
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
