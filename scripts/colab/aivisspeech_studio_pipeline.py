#!/usr/bin/env python3
"""
Pipeline de síntesis y masterización broadcast con AivisSpeech Engine 1.3.1 (LGPL-3.0)
para Google Colab gratis (CPU x64).

Reglas estrictas:
- Gasto cero: sin APIs de pago, ejecución local/Colab con AivisSpeech-Engine-Linux-x64-1.3.1.
- Voz: descubre automáticamente el modelo japonés neutro instalado en el engine
  (o usa --speaker-id / --model-url si se indica) y registra nombre/UUID/licencia real.
  NO usa Anneli (retirado en sep. 2025 por origen de datos no autorizado).
- Reglas de síntesis AivisSpeech:
  - SIN replace_mora_pitch.
  - SIN recorte artificial de 'けけ'.
  - Textos <= 500 caracteres.
  - speedScale = 0.98, intonationScale = 1.0.
- Masterización broadcast en ffmpeg:
  - highpass=f=80, EQ cálida sutil (+1.2 dB @ 240 Hz, -1.2 dB @ 6.5 kHz).
  - Doble pasada EBU R128 loudnorm (I=-16 LUFS, TP=-1.5 dBTP, LRA=7).
  - fade-in 6 ms / fade-out 20 ms.
  - MP3 128 kbps mono 48 kHz (libmp3lame).
- Caché reanudable por sha256 para tolerar desconexiones de Colab.
- Soporta --mode sample (muestra A/B) y --mode batch (empaquetado POSIX/ustar .tar por nivel).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ENGINE_VERSION = "1.3.1"
ENGINE_URL = (
    "https://github.com/Aivis-Project/AivisSpeech-Engine/releases/download/"
    f"{ENGINE_VERSION}/AivisSpeech-Engine-Linux-x64-{ENGINE_VERSION}.7z.001"
)
ENGINE_HOST = "127.0.0.1"
ENGINE_PORT = 10101
ENGINE_BASE = f"http://{ENGINE_HOST}:{ENGINE_PORT}"

MAX_TEXT_CHARS = 500
# Parámetros diferenciados: moras aisladas con b1-calm-tuned (accent>=1, tempoDynamicsScale=0, intonation=0.60)
MORA_SPEED_SCALE = 0.80
MORA_TEMPO_DYNAMICS_SCALE = 0.0
MORA_INTONATION_SCALE = 0.60
MORA_PRE_PHONEME = 0.08
MORA_POST_PHONEME = 0.10
SPEECH_SPEED_SCALE = 0.98
SPEECH_TEMPO_DYNAMICS_SCALE = 1.0
SPEECH_INTONATION_SCALE = 1.0
SPEECH_PRE_PHONEME = 0.10
SPEECH_POST_PHONEME = 0.14
INTONATION_SCALE = SPEECH_INTONATION_SCALE
# Alias de compatibilidad hacia código externo
SPEED_SCALE = SPEECH_SPEED_SCALE

# Aserción fonética obligatoria antes de /synthesis para moras aisladas ambiguas
EXPECTED_ISOLATED_PHONEMES: dict[str, tuple[str | None, str]] = {
    "kana-ha": ("h", "a"),
    "kana-he": ("h", "e"),
    "kana-ke": ("k", "e"),
    "kana-tsu": ("ts", "u"),
    "kana-fu": ("f", "u"),
    "kana-ra": ("r", "a"),
    "kana-wo": (None, "o"),
}

USER_AGENT = "shirube-audition/1.0 (https://github.com/swayinx/shirube)"
SAMPLE_RATE = 48000
MP3_BITRATE = "128k"
TARGET_LUFS = -16.0
TARGET_TP = -1.5
TARGET_LRA = 7.0
SHORT_CLIP_THRESHOLD_SEC = 1.5
SHORT_CLIP_LOOP_MIN_SEC = 3.2
SHORT_CLIP_LRA = 11.0
SHORT_CLIP_PAD_IN_SEC = 0.060
SHORT_CLIP_PAD_OUT_SEC = 0.080
SHORT_CLIP_FADE_SEC = 0.008
SHORT_CLIP_TRIM_THRESHOLD_DB = "-42dB"
SHORT_CLIP_TRIM_MARGIN_SEC = 0.020
SHORT_CLIP_LIMITER_DB = "-1.5dB"
SHORT_CLIP_LIMITER_LINEAR = "0.8414"
EQ_CHAIN = "highpass=f=80,equalizer=f=240:t=q:w=1.1:g=1.2,equalizer=f=6500:t=q:w=1.8:g=-1.2"
FFMPEG_PROFILE = (
    f"{EQ_CHAIN}|short<1.5s:trim20ms+aloop>=3.2s-loudnorm({TARGET_LUFS}/{TARGET_TP}/{SHORT_CLIP_LRA})"
    f"+alimiter({SHORT_CLIP_LIMITER_DB})+pad60/80+fade8ms"
    f"|long>=1.5s:loudnorm={TARGET_LUFS}/{TARGET_TP}/{TARGET_LRA}|fade=6ms/20ms"
    f"|mp3-{MP3_BITRATE}-{SAMPLE_RATE}hz-mono"
)

STAGE_TAR_MAP = {
    "Fundamentos": "extras.tar",
    "extras": "extras.tar",
    "N5": "n5.tar",
    "N4": "n4.tar",
    "N3": "n3.tar",
    "N2": "n2.tar",
    "N1": "n1.tar",
}


def log(msg: str) -> None:
    print(f"[aivis-pipeline] {msg}", flush=True)


def run_cmd(cmd: list[str], check: bool = True, capture: bool = False) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        check=check,
        text=True,
        capture_output=capture,
    )


def ensure_system_tools() -> None:
    missing = [tool for tool in ("7z", "ffmpeg", "ffprobe") if shutil.which(tool) is None]
    if not missing:
        log("Herramientas de sistema disponibles: 7z, ffmpeg, ffprobe.")
        return
    log(f"Instalando dependencias faltantes: {', '.join(missing)}")
    apt_pkgs = []
    if "7z" in missing:
        apt_pkgs.append("p7zip-full")
    if "ffmpeg" in missing or "ffprobe" in missing:
        apt_pkgs.append("ffmpeg")
    if apt_pkgs and shutil.which("apt-get"):
        run_cmd(["apt-get", "update", "-qq"])
        run_cmd(["apt-get", "install", "-y", "-qq", *apt_pkgs])
    still_missing = [tool for tool in ("7z", "ffmpeg", "ffprobe") if shutil.which(tool) is None]
    if still_missing:
        raise RuntimeError(f"Faltan herramientas del sistema requeridas: {', '.join(still_missing)}")


def find_engine_binary(engine_dir: Path) -> Path | None:
    for candidate in (
        engine_dir / "run",
        engine_dir / "Linux-x64" / "run",
        engine_dir / "Linux-CPU" / "run",
        engine_dir / "AivisSpeech-Engine" / "run",
    ):
        if candidate.is_file():
            return candidate
    for found in engine_dir.rglob("run"):
        if found.is_file() and found.parent.name in ("Linux-x64", "Linux-CPU", "AivisSpeech-Engine", engine_dir.name):
            return found
    return None


def bootstrap_engine(engine_dir: Path) -> Path:
    engine_dir.mkdir(parents=True, exist_ok=True)
    binary = find_engine_binary(engine_dir)
    if binary is not None:
        os.chmod(binary, os.stat(binary).st_mode | 0o111)
        log(f"AivisSpeech Engine ya extraído en: {binary}")
        return binary

    archive_path = engine_dir / f"AivisSpeech-Engine-Linux-x64-{ENGINE_VERSION}.7z.001"
    if not archive_path.is_file() or archive_path.stat().st_size < 50_000_000:
        log(f"Descargando AivisSpeech Engine {ENGINE_VERSION} desde GitHub Releases...")
        urllib.request.urlretrieve(ENGINE_URL, archive_path)
        log(f"Descarga completa: {archive_path.stat().st_size / (1024 * 1024):.1f} MB")
    else:
        log(f"Reutilizando archivo descargado: {archive_path}")

    log("Extrayendo paquete 7z de AivisSpeech Engine...")
    run_cmd(["7z", "x", "-y", str(archive_path), f"-o{engine_dir}"])
    binary = find_engine_binary(engine_dir)
    if binary is None:
        entries = [str(p.relative_to(engine_dir)) for p in list(engine_dir.iterdir())[:20]]
        raise RuntimeError(f"No se encontró el binario 'run' tras extraer. Contenido: {entries}")
    os.chmod(binary, os.stat(binary).st_mode | 0o111)
    log(f"Binario listo: {binary}")
    return binary


def http_json(method: str, url: str, body: dict[str, Any] | None = None, timeout: int = 120) -> Any:
    data = None
    headers = {"Accept": "application/json"}
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def http_bytes(method: str, url: str, body: dict[str, Any] | None = None, timeout: int = 180) -> bytes:
    data = None
    headers = {}
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def wait_for_engine(timeout_sec: int = 240) -> str:
    deadline = time.time() + timeout_sec
    last_err: Exception | None = None
    while time.time() < deadline:
        try:
            ver = http_json("GET", f"{ENGINE_BASE}/version", timeout=5)
            log(f"AivisSpeech Engine activo en {ENGINE_BASE} (version={ver})")
            return str(ver)
        except Exception as exc:
            last_err = exc
            time.sleep(2)
    raise TimeoutError(f"AivisSpeech Engine no respondió tras {timeout_sec}s: {last_err}")


def start_engine(binary: Path, log_path: Path, use_gpu: bool = False) -> subprocess.Popen[bytes]:
    try:
        ver = http_json("GET", f"{ENGINE_BASE}/version", timeout=2)
        log(f"Reutilizando instancia existente de AivisSpeech Engine ({ver})")
        return None  # type: ignore[return-value]
    except Exception:
        pass

    cmd = [str(binary), "--host", ENGINE_HOST, "--port", str(ENGINE_PORT)]
    if use_gpu:
        cmd.append("--use_gpu")
    log(f"Levantando {' '.join(cmd)} ...")
    log_file = log_path.open("wb")
    proc = subprocess.Popen(
        cmd,
        cwd=str(binary.parent),
        stdout=log_file,
        stderr=subprocess.STDOUT,
    )
    try:
        wait_for_engine(timeout_sec=300)
    except Exception:
        proc.terminate()
        if log_path.is_file():
            tail = log_path.read_text(encoding="utf-8", errors="replace")[-2000:]
            log(f"Últimas líneas del log del engine:\n{tail}")
        raise
    return proc


def _post_multipart_file(url: str, field_name: str, file_path: Path, timeout: int = 300) -> int:
    boundary = f"----ShirubeBoundary{int(time.time() * 1000)}"
    filename = file_path.name
    file_bytes = file_path.read_bytes()
    header = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="{field_name}"; filename="{filename}"\r\n'
        f"Content-Type: application/octet-stream\r\n\r\n"
    ).encode("utf-8")
    footer = f"\r\n--{boundary}--\r\n".encode("utf-8")
    body = header + file_bytes + footer
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Content-Length": str(len(body)),
            "User-Agent": USER_AGENT,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return int(resp.status)


def install_model_from_url(model_url: str) -> None:
    log(f"Instalando modelo AIVMX desde URL: {model_url}")
    tmp_dir = Path(tempfile.mkdtemp(prefix="aivmx_dl_"))
    local_aivmx = tmp_dir / "model.aivmx"
    try:
        dl_req = urllib.request.Request(model_url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(dl_req, timeout=300) as resp:
            cd = resp.headers.get("Content-Disposition", "")
            fname_match = re.search(r'filename="?([^";]+)"?', cd)
            if fname_match:
                safe_name = Path(urllib.parse.unquote(fname_match.group(1))).name
                if safe_name.endswith(".aivmx"):
                    local_aivmx = tmp_dir / safe_name
            with local_aivmx.open("wb") as fh:
                shutil.copyfileobj(resp, fh)
        size_mb = local_aivmx.stat().st_size / (1024 * 1024)
        log(f"Descargado {local_aivmx.name}: {size_mb:.2f} MB")
        if local_aivmx.stat().st_size < 1_000_000:
            raise RuntimeError(f"Archivo .aivmx demasiado pequeño ({local_aivmx.stat().st_size} bytes): {model_url}")

        # Preferencia: multipart file upload a POST /aivm_models/install
        try:
            status = _post_multipart_file(f"{ENGINE_BASE}/aivm_models/install", "file", local_aivmx, timeout=300)
            log(f"Instalación multipart completada (HTTP {status}).")
            return
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")[:500]
            log(f"Aviso: multipart /aivm_models/install devolvió HTTP {exc.code}: {err_body}; probando form-data url...")

        # Fallback 1: form-data url
        try:
            data = urllib.parse.urlencode({"url": model_url}).encode("utf-8")
            req = urllib.request.Request(
                f"{ENGINE_BASE}/aivm_models/install",
                data=data,
                headers={"Content-Type": "application/x-www-form-urlencoded", "User-Agent": USER_AGENT},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=300) as resp:
                log(f"Instalación por form-data url completada (HTTP {resp.status}).")
                return
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")[:500]
            log(f"Aviso: form-data url devolvió HTTP {exc.code}: {err_body}; probando query param url...")

        # Fallback 2: query string url
        encoded = urllib.parse.urlencode({"url": model_url})
        req = urllib.request.Request(
            f"{ENGINE_BASE}/aivm_models/install?{encoded}",
            headers={"User-Agent": USER_AGENT},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=300) as resp:
            log(f"Instalación por query url completada (HTTP {resp.status}).")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def discover_voice(
    requested_speaker_id: int | None,
    model_url: str | None,
    speaker_name: str | None = None,
    style_name: str | None = None,
) -> dict[str, Any]:
    if model_url:
        install_model_from_url(model_url)

    speakers = http_json("GET", f"{ENGINE_BASE}/speakers", timeout=30)
    if not speakers:
        raise RuntimeError(
            "AivisSpeech Engine arrancó sin modelos instalados (/speakers está vacío). "
            "Proporciona --model-url con un modelo .aivmx CC0/ACML verificado de AivisHub."
        )

    models_raw: Any = {}
    try:
        models_raw = http_json("GET", f"{ENGINE_BASE}/aivm_models", timeout=30)
    except Exception as exc:
        log(f"Aviso: /aivm_models no disponible ({exc})")

    models_by_uuid: dict[str, dict[str, Any]] = {}
    if isinstance(models_raw, dict):
        for uuid, info in models_raw.items():
            if isinstance(info, dict):
                models_by_uuid[uuid] = info
    elif isinstance(models_raw, list):
        for info in models_raw:
            if isinstance(info, dict):
                uuid = info.get("manifest", {}).get("uuid") or info.get("uuid")
                if uuid:
                    models_by_uuid[str(uuid)] = info

    flat_styles: list[dict[str, Any]] = []
    for sp in speakers:
        sp_name = str(sp.get("name", ""))
        sp_uuid = str(sp.get("speaker_uuid", ""))
        for style in sp.get("styles", []):
            flat_styles.append({
                "speaker_id": int(style["id"]),
                "speaker_name": sp_name,
                "style_name": str(style.get("name", "")),
                "speaker_uuid": sp_uuid,
            })

    chosen: dict[str, Any] | None = None
    if requested_speaker_id is not None:
        chosen = next((s for s in flat_styles if s["speaker_id"] == requested_speaker_id), None)
        if chosen is None:
            raise RuntimeError(f"speaker_id={requested_speaker_id} no existe. Disponibles: {flat_styles}")
    elif speaker_name or style_name:
        pool = flat_styles
        if speaker_name:
            needle = speaker_name.strip().lower()
            pool = [s for s in pool if needle in s["speaker_name"].lower()]
            if not pool:
                raise RuntimeError(f"No hay speaker que coincida con --speaker-name='{speaker_name}'. Disponibles: {flat_styles}")
        if style_name:
            s_needle = style_name.strip().lower()
            style_matches = [s for s in pool if s_needle in s["style_name"].lower()]
            if not style_matches:
                raise RuntimeError(
                    f"No hay estilo '{style_name}' para speaker='{speaker_name or '*'}'. "
                    f"Estilos del speaker: {pool}"
                )
            chosen = style_matches[0]
        else:
            chosen = next((s for s in pool if "ノーマル" in s["style_name"] or "normal" in s["style_name"].lower()), pool[0])
    else:
        non_anneli = [s for s in flat_styles if "anneli" not in s["speaker_name"].lower()]
        pool = non_anneli or flat_styles
        chosen = next((s for s in pool if "ノーマル" in s["style_name"] or "normal" in s["style_name"].lower()), pool[0])

    speaker_styles = [s for s in flat_styles if s["speaker_uuid"] == chosen["speaker_uuid"]]
    log(
        f"Estilos disponibles para {chosen['speaker_name']}: "
        + ", ".join(f"{s['style_name']}={s['speaker_id']}" for s in speaker_styles)
    )

    if "anneli" in chosen["speaker_name"].lower():
        log(
            "ADVERTENCIA: el único modelo presente es Anneli (retirado en sep. 2025 por origen de datos no autorizado). "
            "No aprobar para producción sin sustituir por un modelo CC0/ACML verificado de AivisHub."
        )

    matched_model: dict[str, Any] | None = None
    for info in models_by_uuid.values():
        manifest = info.get("manifest", {}) if isinstance(info.get("manifest"), dict) else {}
        sp_list = info.get("speakers", []) if isinstance(info.get("speakers"), list) else []
        for sp_entry in sp_list:
            sp_inner = sp_entry.get("speaker", {}) if isinstance(sp_entry, dict) else {}
            if sp_inner.get("speaker_uuid") == chosen["speaker_uuid"]:
                matched_model = info
                break
        if matched_model is None and manifest.get("name") == chosen["speaker_name"]:
            matched_model = info
        if matched_model is not None:
            break

    manifest_meta = matched_model.get("manifest", {}) if matched_model else {}
    license_text = (
        manifest_meta.get("license")
        or manifest_meta.get("license_type")
        or manifest_meta.get("copyright")
        or (matched_model.get("is_default_model") and "default-bundled (verificar licencia en manifest)")
        or "desconocida — verificar en AivisHub"
    )
    model_name = manifest_meta.get("name") or chosen["speaker_name"]
    model_uuid = manifest_meta.get("uuid") or chosen["speaker_uuid"]
    creators = manifest_meta.get("creators") or []

    voice_info = {
        **chosen,
        "model_name": str(model_name),
        "model_uuid": str(model_uuid),
        "model_version": str(manifest_meta.get("version", "")),
        "creators": creators,
        "license": str(license_text),
        "available_speakers": flat_styles,
    }
    log(
        f"Voz seleccionada: {voice_info['model_name']} · {voice_info['style_name']} "
        f"(speaker_id={voice_info['speaker_id']}, licencia={voice_info['license']})"
    )
    return voice_info


def sanitize_text(asset_id: str, entry: dict[str, Any]) -> str:
    tts_override = str(entry.get("ttsText") or "").strip()
    if tts_override:
        text = tts_override
    elif asset_id == "word-wa-particle":
        text = "わ"
    elif asset_id == "word-wo-particle":
        text = "を"
    elif asset_id == "word-he-particle":
        text = "え"
    else:
        raw_jp = str(entry.get("jp") or "").strip()
        raw_reading = str(entry.get("reading") or "").strip()
        # Para diálogos JLPT con separadores ' / ' conservar todas las intervenciones
        if asset_id.startswith("jlpt-") and " / " in raw_jp:
            text = re.sub(r"\s*/\s*", "。", raw_jp)
        else:
            text = raw_jp or raw_reading
            if "/" in text:
                text = text.split("/")[0].strip()
        text = re.sub(r"[（(][^）)]*[）)]", "", text).strip()
        text = re.sub(r"\s+", "", text)
        if not text:
            text = raw_reading.split("/")[0].strip()

    if len(text) > MAX_TEXT_CHARS:
        raise ValueError(f"{asset_id}: texto excede {MAX_TEXT_CHARS} chars ({len(text)})")
    if not text:
        raise ValueError(f"{asset_id}: texto vacío tras sanitizar")
    return text


def is_isolated_mora(asset_id: str) -> bool:
    return asset_id.startswith(("vowel-", "kana-", "yoon-"))


def hiragana_to_katakana(text: str) -> str:
    chars: list[str] = []
    for ch in text:
        code = ord(ch)
        if 0x3041 <= code <= 0x3096:
            chars.append(chr(code + 0x60))
        else:
            chars.append(ch)
    return "".join(chars)


def compute_cache_key(
    engine_version: str,
    voice_info: dict[str, Any],
    text: str,
    *,
    isolated: bool,
    query_text: str,
    speed_scale: float,
    pre_phoneme: float,
    post_phoneme: float,
) -> str:
    payload = json.dumps(
        {
            "engine_version": engine_version,
            "model_uuid": voice_info["model_uuid"],
            "speaker_id": voice_info["speaker_id"],
            "isolated_mora": isolated,
            "query_text": query_text,
            "speedScale": speed_scale,
            "prePhonemeLength": pre_phoneme,
            "postPhonemeLength": post_phoneme,
            "intonationScale": INTONATION_SCALE,
            "text": text,
            "ffmpeg_profile": FFMPEG_PROFILE,
        },
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def parse_loudnorm_json(stderr: str) -> dict[str, str]:
    matches = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", stderr, flags=re.DOTALL)
    if not matches:
        raise RuntimeError(f"No se encontró bloque JSON de loudnorm en ffmpeg stderr:\n{stderr[-800:]}")
    return json.loads(matches[-1])


def probe_duration_sec(media_path: Path) -> float:
    proc = run_cmd(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        capture=True,
    )
    return float(proc.stdout.strip())


def _fetch_explicit_kana_accent_phrases(kana_text: str, speaker_id: int) -> list[dict[str, Any]] | None:
    # AquesTalk requiere marcador de acento (') en muchos motores VOICEVOX/AivisSpeech
    for candidate in (f"{kana_text}'", kana_text):
        params = urllib.parse.urlencode({"text": candidate, "speaker": speaker_id, "is_kana": "true"})
        try:
            phrases = http_json("POST", f"{ENGINE_BASE}/accent_phrases?{params}", timeout=60)
            if isinstance(phrases, list) and phrases and phrases[0].get("moras"):
                return phrases
        except urllib.error.HTTPError as exc:
            if exc.code in (400, 422):
                log(f"Aviso: /accent_phrases is_kana=true ({candidate}) devolvió HTTP {exc.code}; probando alternativa.")
                continue
            raise
    return None


def synthesize_raw_wav(asset_id: str, text: str, speaker_id: int) -> tuple[bytes, dict[str, Any]]:
    isolated = is_isolated_mora(asset_id)
    if isolated:
        # Jamás enviar hiragana pelado a /audio_query para kanas sueltos: evitar lectura de partícula (wa/e/o)
        query_text = hiragana_to_katakana(text)
        speed_scale = MORA_SPEED_SCALE
        tempo_dynamics = MORA_TEMPO_DYNAMICS_SCALE
        intonation_scale = MORA_INTONATION_SCALE
        pre_phoneme = MORA_PRE_PHONEME
        post_phoneme = MORA_POST_PHONEME
    else:
        # Palabras y oraciones: conservar lectura natural de partículas (ここはえき, えきへいく, こえをきく)
        query_text = text
        speed_scale = SPEECH_SPEED_SCALE
        tempo_dynamics = SPEECH_TEMPO_DYNAMICS_SCALE
        intonation_scale = SPEECH_INTONATION_SCALE
        pre_phoneme = SPEECH_PRE_PHONEME
        post_phoneme = SPEECH_POST_PHONEME

    params = urllib.parse.urlencode({"text": query_text, "speaker": speaker_id})
    query = http_json("POST", f"{ENGINE_BASE}/audio_query?{params}", timeout=120)

    if isolated:
        explicit_phrases = _fetch_explicit_kana_accent_phrases(query_text, speaker_id)
        if explicit_phrases is not None:
            query["accent_phrases"] = explicit_phrases
        accent_phrases = query.get("accent_phrases") or []
        if not accent_phrases or not accent_phrases[0].get("moras"):
            raise RuntimeError(f"{asset_id}: AudioQuery sin moras para katakana '{query_text}': {query}")

        # AivisSpeech 1.3.1 exige accent >= 1 (devuelve 422 con accent=0)
        accent_phrases[0]["accent"] = max(1, int(accent_phrases[0].get("accent", 1)))
        accent_phrases[0]["is_interrogative"] = False

        moras = accent_phrases[0]["moras"]
        # En sílabas aisladas, des-ensordecer vocales mayúsculas ('U'/'I', típico de ツ) para máxima claridad
        for mora in moras:
            vowel = mora.get("vowel")
            if isinstance(vowel, str) and vowel in ("A", "I", "U", "E", "O"):
                mora["vowel"] = vowel.lower()

        m0 = moras[0]
        if asset_id in EXPECTED_ISOLATED_PHONEMES:
            exp_c, exp_v = EXPECTED_ISOLATED_PHONEMES[asset_id]
            got_c = m0.get("consonant")
            got_v = m0.get("vowel")
            if got_c != exp_c or got_v != exp_v:
                raise RuntimeError(
                    f"ASERCION FONETICA FALLIDA para {asset_id} (query_text='{query_text}'): "
                    f"esperado consonant={exp_c!r}, vowel={exp_v!r}; obtenido consonant={got_c!r}, vowel={got_v!r}. "
                    f"moras={json.dumps(moras, ensure_ascii=False)}"
                )
        # Guardia defensiva general para partículas frecuentes si apareciera un alias
        if text == "は" and m0.get("consonant") == "w":
            raise RuntimeError(f"{asset_id}: G2P devolvió lectura de partícula 'wa' en lugar de 'ha': {moras}")
        if text == "へ" and m0.get("consonant") is None and m0.get("vowel") == "e":
            raise RuntimeError(f"{asset_id}: G2P devolvió lectura de partícula 'e' en lugar de 'he': {moras}")

    # Reglas estrictas AivisSpeech: sin replace_mora_pitch, sin hack de recortar 'けけ'
    query["speedScale"] = speed_scale
    query["tempoDynamicsScale"] = tempo_dynamics
    query["prePhonemeLength"] = pre_phoneme
    query["postPhonemeLength"] = post_phoneme
    query["intonationScale"] = intonation_scale

    extracted_moras = [
        {
            "text": m.get("text"),
            "consonant": m.get("consonant"),
            "vowel": m.get("vowel"),
        }
        for phrase in (query.get("accent_phrases") or [])
        for m in (phrase.get("moras") or [])
    ]
    phonetic_debug = {
        "is_isolated_mora": isolated,
        "query_text": query_text,
        "speedScale": speed_scale,
        "tempoDynamicsScale": tempo_dynamics,
        "prePhonemeLength": pre_phoneme,
        "postPhonemeLength": post_phoneme,
        "intonationScale": intonation_scale,
        "moras": extracted_moras,
    }

    synth_params = urllib.parse.urlencode({"speaker": speaker_id})
    wav_bytes = http_bytes("POST", f"{ENGINE_BASE}/synthesis?{synth_params}", body=query, timeout=180)
    return wav_bytes, phonetic_debug


def _measure_loudnorm_filter(media_path: Path, af_filter: str) -> dict[str, str]:
    proc = run_cmd(
        [
            "ffmpeg", "-y", "-hide_banner", "-i", str(media_path),
            "-af", af_filter,
            "-ar", str(SAMPLE_RATE), "-ac", "1",
            "-f", "null", "-",
        ],
        capture=True,
    )
    return parse_loudnorm_json(proc.stderr)


def _trim_silence_with_margin(in_wav: Path, out_wav: Path, margin_sec: float = SHORT_CLIP_TRIM_MARGIN_SEC) -> float:
    trim_chain = (
        f"silenceremove=start_periods=1:start_threshold={SHORT_CLIP_TRIM_THRESHOLD_DB}:start_silence={margin_sec:.3f},"
        "areverse,"
        f"silenceremove=start_periods=1:start_threshold={SHORT_CLIP_TRIM_THRESHOLD_DB}:start_silence={margin_sec:.3f},"
        "areverse"
    )
    run_cmd(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(in_wav),
            "-af", trim_chain,
            "-ar", str(SAMPLE_RATE), "-ac", "1",
            str(out_wav),
        ]
    )
    if not out_wav.is_file() or out_wav.stat().st_size < 1024:
        shutil.copy2(in_wav, out_wav)
        return probe_duration_sec(out_wav)
    dur = probe_duration_sec(out_wav)
    if dur < 0.03:
        shutil.copy2(in_wav, out_wav)
        return probe_duration_sec(out_wav)
    return dur


def master_audio_file(in_path: Path, out_mp3: Path, work_dir: Path, tag: str) -> dict[str, Any]:
    """Masteriza cualquier archivo de audio a MP3 128 kbps mono 48 kHz.

    - Para clips cuya voz activa dura < 1.5 s: recorta silencios con 20 ms de margen,
      repite en bucle solo para Pass 1 (>= 3.2 s) para medir input_i sin sesgo de ventana,
      aplica esa ganancia lineal al clip individual original con alimiter -1.5 dB,
      padding limpio 60 ms / 80 ms y fades de 8 ms.
    - Para clips >= 1.5 s: doble pasada EBU R128 loudnorm (I=-16, TP=-1.5, LRA=7).
    """
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    tmp_eq = work_dir / f"{tag}_eq.wav"
    tmp_trim = work_dir / f"{tag}_trim.wav"
    tmp_mp3_trim = work_dir / f"{tag}_mp3_trim.wav"
    try:
        # Paso 0: decodificar + EQ cálido a 48 kHz mono WAV
        run_cmd(
            [
                "ffmpeg", "-y", "-loglevel", "error", "-i", str(in_path),
                "-af", EQ_CHAIN,
                "-ar", str(SAMPLE_RATE), "-ac", "1",
                str(tmp_eq),
            ]
        )

        active_dur = _trim_silence_with_margin(tmp_eq, tmp_trim, SHORT_CLIP_TRIM_MARGIN_SEC)
        if active_dur < SHORT_CLIP_THRESHOLD_SEC:
            # Modo clip corto (< 1.5 s): medir en bucle >= 3.2 s, aplicar ganancia al clip único
            loops = max(1, math.ceil(SHORT_CLIP_LOOP_MIN_SEC / max(active_dur, 0.05)))
            p1_filter = (
                f"aloop=loop={loops}:size=2000000000,"
                f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={SHORT_CLIP_LRA}:print_format=json"
            )
            m = _measure_loudnorm_filter(tmp_trim, p1_filter)
            raw_in_i = float(m["input_i"])
            if not math.isfinite(raw_in_i) or raw_in_i <= -70.0:
                delta_db = 0.0
            else:
                delta_db = max(-12.0, min(24.0, TARGET_LUFS - raw_in_i))

            total_dur = active_dur + SHORT_CLIP_PAD_IN_SEC + SHORT_CLIP_PAD_OUT_SEC
            fade_out_start = max(0.0, total_dur - SHORT_CLIP_FADE_SEC)
            pad_in_ms = int(round(SHORT_CLIP_PAD_IN_SEC * 1000))

            def _run_short_pass2(limit_val: str) -> None:
                p2_filter = (
                    f"volume={delta_db:.2f}dB,"
                    f"alimiter=limit={limit_val}:attack=2:release=40:level=disabled,"
                    f"adelay={pad_in_ms}:all=1,"
                    f"apad=pad_dur={SHORT_CLIP_PAD_OUT_SEC:.3f},"
                    f"afade=t=in:st=0:d={SHORT_CLIP_FADE_SEC:.3f},"
                    f"afade=t=out:st={fade_out_start:.4f}:d={SHORT_CLIP_FADE_SEC:.3f}"
                )
                run_cmd(
                    [
                        "ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp_trim),
                        "-af", p2_filter,
                        "-ar", str(SAMPLE_RATE), "-ac", "1",
                        "-c:a", "libmp3lame", "-b:a", MP3_BITRATE,
                        str(out_mp3),
                    ]
                )

            try:
                _run_short_pass2(SHORT_CLIP_LIMITER_DB)
            except subprocess.CalledProcessError:
                _run_short_pass2(SHORT_CLIP_LIMITER_LINEAR)

            # Verificación final: TP directo en MP3 final y LUFS real en bucle sobre voz activa del MP3 final
            vm_direct = _measure_loudnorm_filter(
                out_mp3,
                f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={SHORT_CLIP_LRA}:print_format=json",
            )
            final_active_dur = _trim_silence_with_margin(out_mp3, tmp_mp3_trim, SHORT_CLIP_TRIM_MARGIN_SEC)
            verify_loops = max(1, math.ceil(SHORT_CLIP_LOOP_MIN_SEC / max(final_active_dur, 0.05)))
            vm_loop = _measure_loudnorm_filter(
                tmp_mp3_trim,
                f"aloop=loop={verify_loops}:size=2000000000,"
                f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={SHORT_CLIP_LRA}:print_format=json",
            )
            dur_ms = int(round(probe_duration_sec(out_mp3) * 1000))
            return {
                "duration_ms": dur_ms,
                "active_voice_ms": int(round(final_active_dur * 1000)),
                "size_bytes": out_mp3.stat().st_size,
                "lufs": float(vm_loop["input_i"]),
                "true_peak_dbtp": float(vm_direct["input_tp"]),
                "lra": float(vm_loop["input_lra"]),
                "applied_gain_db": round(delta_db, 2),
                "short_clip_mode": True,
                "loop_count_pass1": loops,
            }

        # Modo clip largo (>= 1.5 s): doble pasada EBU R128 estándar
        p1_filter = f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json"
        m = _measure_loudnorm_filter(tmp_eq, p1_filter)
        in_dur = probe_duration_sec(tmp_eq)
        fade_out_start = max(0.0, in_dur - 0.020)

        p2_filter = (
            f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:"
            f"measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:"
            f"offset={m['target_offset']}:linear=true,"
            f"afade=t=in:st=0:d=0.006,"
            f"afade=t=out:st={fade_out_start:.4f}:d=0.020"
        )
        run_cmd(
            [
                "ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp_eq),
                "-af", p2_filter,
                "-ar", str(SAMPLE_RATE), "-ac", "1",
                "-c:a", "libmp3lame", "-b:a", MP3_BITRATE,
                str(out_mp3),
            ]
        )

        vm = _measure_loudnorm_filter(
            out_mp3,
            f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json",
        )
        dur_ms = int(round(probe_duration_sec(out_mp3) * 1000))
        return {
            "duration_ms": dur_ms,
            "active_voice_ms": int(round(active_dur * 1000)),
            "size_bytes": out_mp3.stat().st_size,
            "lufs": float(vm["input_i"]),
            "true_peak_dbtp": float(vm["input_tp"]),
            "lra": float(vm["input_lra"]),
            "short_clip_mode": False,
        }
    finally:
        tmp_eq.unlink(missing_ok=True)
        tmp_trim.unlink(missing_ok=True)
        tmp_mp3_trim.unlink(missing_ok=True)


def master_to_mp3(raw_wav: bytes, out_mp3: Path, work_dir: Path, tag: str) -> dict[str, Any]:
    tmp_in = work_dir / f"{tag}_raw.wav"
    tmp_in.write_bytes(raw_wav)
    try:
        return master_audio_file(tmp_in, out_mp3, work_dir, tag)
    finally:
        tmp_in.unlink(missing_ok=True)


def load_whisper_model_resilient(model_name: str = "large-v3-turbo") -> tuple[str, Any, dict[str, str]]:
    """Carga Whisper con fallback automático ante incompatibilidad CUDA 13 / libcublas.so.12.

    Retorna (backend, model, meta) donde backend es 'faster-whisper' o 'openai-whisper'.
    """
    try:
        import faster_whisper  # noqa: F401
    except ImportError:
        log("Instalando faster-whisper...")
        run_cmd([sys.executable, "-m", "pip", "install", "-q", "faster-whisper"], check=False)

    try:
        from faster_whisper import WhisperModel

        try:
            log(f"Intentando faster-whisper '{model_name}' en cuda/float16...")
            model = WhisperModel(model_name, device="cuda", compute_type="float16")
            return "faster-whisper", model, {"model": model_name, "device": "cuda", "compute_type": "float16"}
        except (OSError, RuntimeError, Exception) as exc:
            err_msg = str(exc)
            log(
                f"Aviso: faster-whisper CUDA falló ({err_msg[:180]}); "
                "cambiando automáticamente a device='cpu', compute_type='int8'."
            )
            model = WhisperModel(model_name, device="cpu", compute_type="int8")
            return "faster-whisper", model, {"model": model_name, "device": "cpu", "compute_type": "int8"}
    except Exception as fw_exc:
        log(f"Aviso: faster-whisper no disponible ({fw_exc}); intentando fallback a openai-whisper...")

    try:
        import whisper  # type: ignore[import-not-found]
    except ImportError:
        run_cmd([sys.executable, "-m", "pip", "install", "-q", "openai-whisper"])
        import whisper  # type: ignore[import-not-found]

    import torch  # type: ignore[import-not-found]

    ow_name = "turbo" if "turbo" in model_name else model_name
    device = "cuda" if torch.cuda.is_available() else "cpu"
    log(f"Cargando openai-whisper '{ow_name}' en {device}...")
    model = whisper.load_model(ow_name, device=device)
    return "openai-whisper", model, {"model": ow_name, "device": device, "compute_type": "fp16" if device == "cuda" else "fp32"}


def generate_item(
    entry: dict[str, Any],
    out_dir: Path,
    cache_dir: Path,
    work_dir: Path,
    engine_version: str,
    voice_info: dict[str, Any],
) -> dict[str, Any]:
    asset_id = str(entry["id"])
    text = sanitize_text(asset_id, entry)
    isolated = is_isolated_mora(asset_id)
    query_text = hiragana_to_katakana(text) if isolated else text
    speed_scale = MORA_SPEED_SCALE if isolated else SPEECH_SPEED_SCALE
    pre_phoneme = MORA_PRE_PHONEME if isolated else SPEECH_PRE_PHONEME
    post_phoneme = MORA_POST_PHONEME if isolated else SPEECH_POST_PHONEME
    cache_key = compute_cache_key(
        engine_version,
        voice_info,
        text,
        isolated=isolated,
        query_text=query_text,
        speed_scale=speed_scale,
        pre_phoneme=pre_phoneme,
        post_phoneme=post_phoneme,
    )
    cached_mp3 = cache_dir / f"{cache_key}.mp3"
    cached_meta = cache_dir / f"{cache_key}.json"
    out_mp3 = out_dir / f"{asset_id}.mp3"

    if cached_mp3.is_file() and cached_meta.is_file():
        shutil.copy2(cached_mp3, out_mp3)
        meta = json.loads(cached_meta.read_text(encoding="utf-8"))
        meta["id"] = asset_id
        meta["category"] = entry.get("category", "")
        meta["stage"] = entry.get("stage", "")
        meta["cache_hit"] = True
        return meta

    raw_wav, phonetic_debug = synthesize_raw_wav(asset_id, text, voice_info["speaker_id"])
    safe_tag = re.sub(r"[^A-Za-z0-9_.-]+", "_", asset_id)
    metrics = master_to_mp3(raw_wav, out_mp3, work_dir, safe_tag)
    file_sha256 = hashlib.sha256(out_mp3.read_bytes()).hexdigest()

    meta = {
        "id": asset_id,
        "category": entry.get("category", ""),
        "stage": entry.get("stage", ""),
        "text": text,
        "file": f"{asset_id}.mp3",
        "cache_key": cache_key,
        "file_sha256": file_sha256,
        "cache_hit": False,
        "phonetics": phonetic_debug,
        **metrics,
    }
    shutil.copy2(out_mp3, cached_mp3)
    cached_meta.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return meta


def pack_stage_tars(results: list[dict[str, Any]], clips_dir: Path, bundles_dir: Path) -> dict[str, int]:
    bundles_dir.mkdir(parents=True, exist_ok=True)
    grouped: dict[str, list[Path]] = {}
    for item in results:
        stage = str(item.get("stage") or "extras")
        tar_name = STAGE_TAR_MAP.get(stage, "extras.tar")
        mp3_path = clips_dir / item["file"]
        if mp3_path.is_file():
            grouped.setdefault(tar_name, []).append(mp3_path)

    counts: dict[str, int] = {}
    for tar_name, paths in sorted(grouped.items()):
        tar_path = bundles_dir / tar_name
        with tarfile.open(tar_path, "w", format=tarfile.USTAR_FORMAT) as tf:
            for p in sorted(paths):
                tf.add(p, arcname=p.name)
        counts[tar_name] = len(paths)
        log(f"Empaquetado {tar_path.name}: {len(paths)} clips ({tar_path.stat().st_size / (1024 * 1024):.2f} MB)")
    return counts


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Pipeline AivisSpeech 1.3.1 + EBU R128 MP3")
    parser.add_argument("--mode", choices=("sample", "batch"), required=True)
    parser.add_argument("--input", type=Path, required=True, help="JSON con lista de ítems a sintetizar")
    parser.add_argument("--out-dir", type=Path, required=True)
    parser.add_argument("--cache-dir", type=Path, default=Path("/content/aivis_cache"))
    parser.add_argument("--engine-dir", type=Path, default=Path("/content/aivisspeech_engine"))
    parser.add_argument("--speaker-id", type=int, default=None)
    parser.add_argument("--speaker-name", type=str, default=None)
    parser.add_argument("--style-name", type=str, default=None)
    parser.add_argument("--model-url", type=str, default=None)
    parser.add_argument("--use-gpu", action="store_true", help="Arrancar AivisSpeech Engine con --use_gpu")
    parser.add_argument("--bundles-dir", type=Path, default=None)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    args.cache_dir.mkdir(parents=True, exist_ok=True)
    work_dir = args.out_dir / "_tmp"
    work_dir.mkdir(parents=True, exist_ok=True)

    ensure_system_tools()
    binary = bootstrap_engine(args.engine_dir)
    proc = start_engine(binary, args.engine_dir / "engine.log", use_gpu=args.use_gpu)
    try:
        engine_version = str(http_json("GET", f"{ENGINE_BASE}/version", timeout=10))
        voice_info = discover_voice(
            args.speaker_id,
            args.model_url,
            speaker_name=args.speaker_name,
            style_name=args.style_name,
        )

        raw_input = json.loads(args.input.read_text(encoding="utf-8"))
        items = raw_input["items"] if isinstance(raw_input, dict) and "items" in raw_input else raw_input
        if not isinstance(items, list) or not items:
            raise ValueError("El archivo de entrada debe contener una lista no vacía de ítems.")

        results: list[dict[str, Any]] = []
        total = len(items)
        t0 = time.time()
        for idx, entry in enumerate(items, 1):
            res = generate_item(entry, args.out_dir, args.cache_dir, work_dir, engine_version, voice_info)
            results.append(res)
            tag = "CACHE" if res["cache_hit"] else "SYNTH"
            log(
                f"[{idx}/{total}] {tag} {res['id']} -> "
                f"{res['size_bytes'] / 1024:.1f} KB | {res['duration_ms']} ms | "
                f"{res['lufs']:.2f} LUFS | TP {res['true_peak_dbtp']:.2f} dBTP"
            )

        elapsed = time.time() - t0
        finite_lufs = [r["lufs"] for r in results if -70.0 < r["lufs"] < 0.0]
        avg_kb = sum(r["size_bytes"] for r in results) / len(results) / 1024.0
        avg_lufs = sum(finite_lufs) / len(finite_lufs) if finite_lufs else None
        max_tp = max(r["true_peak_dbtp"] for r in results)

        report: dict[str, Any] = {
            "mode": args.mode,
            "engine_version": engine_version,
            "engine_url": ENGINE_URL,
            "voice": {k: v for k, v in voice_info.items() if k != "available_speakers"},
            "available_speakers": voice_info["available_speakers"],
            "synthesis_params": {
                "use_gpu": args.use_gpu,
                "mora_speedScale": MORA_SPEED_SCALE,
                "mora_prePhonemeLength": MORA_PRE_PHONEME,
                "mora_postPhonemeLength": MORA_POST_PHONEME,
                "speech_speedScale": SPEECH_SPEED_SCALE,
                "speech_prePhonemeLength": SPEECH_PRE_PHONEME,
                "speech_postPhonemeLength": SPEECH_POST_PHONEME,
                "intonationScale": INTONATION_SCALE,
                "isolated_mora_katakana_accent_phrases": True,
                "replace_mora_pitch": False,
                "keke_clip_hack": False,
                "max_text_chars": MAX_TEXT_CHARS,
            },
            "mastering_profile": {
                "eq": EQ_CHAIN,
                "target_lufs": TARGET_LUFS,
                "target_tp_dbtp": TARGET_TP,
                "target_lra": TARGET_LRA,
                "fade_in_ms": 6,
                "fade_out_ms": 20,
                "codec": "mp3",
                "bitrate": MP3_BITRATE,
                "sample_rate": SAMPLE_RATE,
                "channels": 1,
            },
            "summary": {
                "count": len(results),
                "elapsed_sec": round(elapsed, 2),
                "avg_size_kb": round(avg_kb, 2),
                "avg_lufs": round(avg_lufs, 2) if avg_lufs is not None else None,
                "max_true_peak_dbtp": round(max_tp, 2),
                "total_mb": round(sum(r["size_bytes"] for r in results) / (1024 * 1024), 2),
            },
            "clips": results,
        }

        if args.mode == "batch":
            bundles_dir = args.bundles_dir or (args.out_dir / "bundles")
            report["bundles"] = pack_stage_tars(results, args.out_dir, bundles_dir)

        report_name = "sample_report.json" if args.mode == "sample" else "batch_report.json"
        (args.out_dir / report_name).write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        log(
            f"Listo ({len(results)} clips en {elapsed:.1f}s) | "
            f"Promedio: {avg_kb:.2f} KB | LUFS medio: {avg_lufs if avg_lufs is not None else 'N/A'} | "
            f"TP máx: {max_tp:.2f} dBTP"
        )
        return 0
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
        if proc is not None and proc.poll() is None:
            log("Deteniendo AivisSpeech Engine...")
            proc.terminate()
            try:
                proc.wait(timeout=15)
            except subprocess.TimeoutExpired:
                proc.kill()


if __name__ == "__main__":
    sys.exit(main())
