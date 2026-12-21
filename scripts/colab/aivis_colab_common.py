#!/usr/bin/env python3
"""Utilidades compartidas para pipelines de audio AivisSpeech 1.3.1 en Google Colab.

Cubre:
  - Catálogo verificado de voces femeninas ACML 1.0 (sin hardcodear speaker_id).
  - Fix CUDA 13 <-> CUDA 12 anteponiendo site-packages/nvidia/*/lib en LD_LIBRARY_PATH.
  - Bootstrap de AivisSpeech Engine 1.3.1 Linux x64 con validación SHA-256.
  - Instalación programática de modelos .aivmx y resolución dinámica de speaker_id.
  - Síntesis de frases y moras aisladas (frase portadora + ctc-forced-aligner / fallback RMS).
  - Normalización FFmpeg dual (< 400 ms aloop+alimiter / >= 400 ms 2-pass loudnorm)
    y codificación dual-codec (Opus 32k VBR + AAC-LC 64k).
  - QA automático con kotoba-tech/kotoba-whisper-v2.0-faster.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import re
import shutil
import site
import struct
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import wave
from dataclasses import dataclass
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

AIVIS_ENGINE_VERSION = "1.3.1"
AIVIS_ENGINE_URL = (
    "https://github.com/Aivis-Project/AivisSpeech-Engine/releases/download/"
    f"{AIVIS_ENGINE_VERSION}/AivisSpeech-Engine-Linux-x64-{AIVIS_ENGINE_VERSION}.7z.001"
)
AIVIS_ENGINE_SHA256 = "e985b43ee220e53c89f544e61eda0c88e92cf807657544548a92a89fd87d6b91"
AIVM_DOWNLOAD_URL_TEMPLATE = (
    "https://api.aivis-project.com/v1/aivm-models/{uuid}/download?model_type=AIVMX"
)
KOTOBA_WHISPER_MODEL = "kotoba-tech/kotoba-whisper-v2.0-faster"
DEFAULT_ENGINE_PORT = 10101
SHORT_CLIP_THRESHOLD_MS = 400.0
TARGET_SAMPLE_RATE = 48000
TARGET_LUFS = -16.0
TARGET_TP = -1.5
TARGET_LRA = 11.0
ALIMITER_LIMIT_LINEAR = 0.8414  # -1.5 dBFS
SMALL_KANA = set("ゃゅょぁぃぅぇぉャュョァィゥェォゎヮ")
PUNCT_RE = re.compile(r"[\s。、．，,.!?！？・/／「」『』()（）\[\]【】\"'ー―\-～〜:：;；]+")
MORA_PREFIXES = ("vowel-", "kana-", "yoon-")


@dataclass(frozen=True)
class VoiceSpec:
    key: str
    uuid: str
    speaker_name: str
    style_name: str
    credit: str
    license: str = "ACML 1.0"

    @property
    def download_url(self) -> str:
        return AIVM_DOWNLOAD_URL_TEMPLATE.format(uuid=self.uuid)


FEMALE_VOICES: dict[str, VoiceSpec] = {
    "honoka": VoiceSpec(
        key="honoka",
        uuid="59f96896-64d2-4378-830a-4d5feb3d81aa",
        speaker_name="ほのか",
        style_name="ノーマル",
        credit="[声は(x.com/dopoiro)のAI]",
    ),
    "morioki": VoiceSpec(
        key="morioki",
        uuid="baaae3c0-7b22-4605-8ba5-80c959b41a48",
        speaker_name="morioki",
        style_name="ノーマル",
        credit="morioki",
    ),
    "airi": VoiceSpec(
        key="airi",
        uuid="1b2830f4-8cf1-4184-a0d9-3a1bace3a844",
        speaker_name="みちのくあいり",
        style_name="標準",
        credit="みちのくあいり",
    ),
}


def find_cuda12_lib_dirs() -> list[str]:
    """Descubre todos los directorios site-packages/nvidia/*/lib disponibles."""
    roots: list[Path] = []
    for sp in site.getsitepackages():
        roots.append(Path(sp))
    user_sp = site.getusersitepackages()
    if isinstance(user_sp, str):
        roots.append(Path(user_sp))

    found: list[str] = []
    seen: set[str] = set()
    for root in roots:
        nvidia_dir = root / "nvidia"
        if not nvidia_dir.is_dir():
            continue
        for lib_dir in sorted(nvidia_dir.glob("*/lib")):
            if lib_dir.is_dir():
                resolved = str(lib_dir.resolve())
                if resolved not in seen:
                    seen.add(resolved)
                    found.append(resolved)
    return found


def build_cuda12_env(extra_lib_dirs: list[str] | None = None) -> dict[str, str]:
    """Devuelve una copia del entorno con los lib dirs CUDA 12 antepuestos a LD_LIBRARY_PATH."""
    lib_dirs = extra_lib_dirs if extra_lib_dirs is not None else find_cuda12_lib_dirs()
    env = os.environ.copy()
    if lib_dirs:
        existing = [p for p in env.get("LD_LIBRARY_PATH", "").split(":") if p]
        merged: list[str] = []
        for p in lib_dirs + existing:
            if p not in merged:
                merged.append(p)
        env["LD_LIBRARY_PATH"] = ":".join(merged)
    return env


def ensure_cuda12_libs(install_missing: bool = True) -> dict[str, str]:
    """Instala runtimes CUDA 12 (sin degradar PyTorch) y exporta LD_LIBRARY_PATH."""
    lib_dirs = find_cuda12_lib_dirs()
    if not lib_dirs and install_missing:
        packages = [
            "nvidia-cublas-cu12",
            "nvidia-cudnn-cu12",
            "nvidia-cuda-runtime-cu12",
        ]
        print(f"[cuda12] Instalando paquetes de compatibilidad: {' '.join(packages)}")
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "-q", *packages],
            check=True,
        )
        lib_dirs = find_cuda12_lib_dirs()

    env = build_cuda12_env(lib_dirs)
    if lib_dirs:
        os.environ["LD_LIBRARY_PATH"] = env["LD_LIBRARY_PATH"]
        print(f"[cuda12] LD_LIBRARY_PATH actualizado con {len(lib_dirs)} rutas nvidia/*/lib.")
    else:
        print("[cuda12] Aviso: no se encontraron rutas site-packages/nvidia/*/lib.")
    return env


def has_nvidia_gpu() -> bool:
    """Detecta GPU NVIDIA mediante nvidia-smi o torch.cuda."""
    if shutil.which("nvidia-smi"):
        proc = subprocess.run(
            ["nvidia-smi", "-L"],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            return True
    try:
        import torch  # type: ignore[import-not-found]

        return bool(torch.cuda.is_available())
    except ImportError:
        return False


def compute_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download_file(url: str, dest: Path, timeout_s: int = 300) -> Path:
    """Descarga un archivo de forma atómica usando urllib."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = dest.with_suffix(dest.suffix + ".part")
    req = urllib.request.Request(url, headers={"User-Agent": "shirube-colab/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout_s) as resp, tmp_path.open("wb") as out:
            shutil.copyfileobj(resp, out, length=1024 * 1024)
        tmp_path.replace(dest)
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink()
        raise
    return dest


def _find_engine_binary(extract_dir: Path) -> Path:
    candidates = [
        extract_dir / "AivisSpeech-Engine" / "run",
        extract_dir / "run",
    ]
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    for match in extract_dir.rglob("run"):
        if match.is_file():
            return match
    raise FileNotFoundError(f"No se encontró el binario 'run' de AivisSpeech en {extract_dir}")


def wait_for_engine(base_url: str, timeout_s: int = 180) -> str:
    """Espera hasta que GET /version responda 200."""
    deadline = time.monotonic() + timeout_s
    last_error: Exception | None = None
    version_url = f"{base_url.rstrip('/')}/version"
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(version_url, timeout=5) as resp:
                if resp.status == 200:
                    return resp.read().decode("utf-8").strip().strip('"')
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
        time.sleep(2.0)
    raise TimeoutError(f"AivisSpeech Engine no respondió en {version_url} tras {timeout_s}s: {last_error}")


def bootstrap_aivis_engine(
    work_dir: Path,
    port: int = DEFAULT_ENGINE_PORT,
    use_gpu: bool = True,
    env: dict[str, str] | None = None,
    log_path: Path | None = None,
) -> subprocess.Popen[bytes]:
    """Descarga, valida SHA-256, extrae y arranca AivisSpeech Engine 1.3.1 Linux."""
    work_dir.mkdir(parents=True, exist_ok=True)
    archive_path = work_dir / f"AivisSpeech-Engine-Linux-x64-{AIVIS_ENGINE_VERSION}.7z.001"
    extract_dir = work_dir / f"aivis-engine-{AIVIS_ENGINE_VERSION}"
    base_url = f"http://127.0.0.1:{port}"

    # Si ya está escuchando en el puerto, reutilizar sin relanzar.
    try:
        version = wait_for_engine(base_url, timeout_s=3)
        print(f"[aivis] Engine ya activo en {base_url} (version={version}).")
        return subprocess.Popen([sys.executable, "-c", "pass"])
    except TimeoutError:
        pass

    if not archive_path.is_file():
        print(f"[aivis] Descargando {AIVIS_ENGINE_URL} ...")
        download_file(AIVIS_ENGINE_URL, archive_path, timeout_s=600)

    actual_sha = compute_sha256(archive_path)
    if actual_sha != AIVIS_ENGINE_SHA256:
        raise ValueError(
            f"SHA-256 inválido para {archive_path.name}: esperado {AIVIS_ENGINE_SHA256}, obtenido {actual_sha}"
        )
    print(f"[aivis] SHA-256 verificado: {actual_sha}")

    if not extract_dir.exists() or not any(extract_dir.iterdir()):
        if not shutil.which("7z"):
            raise RuntimeError("Se requiere '7z' (paquete p7zip-full) para extraer AivisSpeech Engine.")
        extract_dir.mkdir(parents=True, exist_ok=True)
        print(f"[aivis] Extrayendo en {extract_dir} ...")
        subprocess.run(
            ["7z", "x", "-y", f"-o{extract_dir}", str(archive_path)],
            check=True,
        )

    run_bin = _find_engine_binary(extract_dir)
    os.chmod(run_bin, run_bin.stat().st_mode | 0o111)

    gpu_ready = use_gpu and has_nvidia_gpu()
    cmd = [str(run_bin), "--host", "127.0.0.1", "--port", str(port)]
    if gpu_ready:
        cmd.append("--use_gpu")
    else:
        cpu_threads = max(1, os.cpu_count() or 2)
        cmd.extend(["--cpu_num_threads", str(cpu_threads)])
        print(f"[aivis] Sin GPU disponible; usando CPU (--cpu_num_threads {cpu_threads}).")

    engine_env = env if env is not None else build_cuda12_env()
    target_log = log_path or (work_dir / "aivis-engine.log")
    log_fh = target_log.open("wb")
    print(f"[aivis] Iniciando engine: {' '.join(cmd)} (log: {target_log})")
    proc = subprocess.Popen(
        cmd,
        cwd=str(run_bin.parent),
        env=engine_env,
        stdout=log_fh,
        stderr=subprocess.STDOUT,
    )
    version = wait_for_engine(base_url, timeout_s=180)
    print(f"[aivis] Engine listo en {base_url} (version={version}).")
    return proc


def _http_json(
    url: str,
    method: str = "GET",
    data: bytes | None = None,
    headers: dict[str, str] | None = None,
    timeout_s: int = 120,
) -> Any:
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, timeout=timeout_s) as resp:
        return json.loads(resp.read().decode("utf-8"))


def install_aivm_model(base_url: str, model_uuid: str) -> None:
    """Instala un modelo .aivmx vía POST /aivm_models/install (multipart form-data)."""
    install_url = f"{base_url.rstrip('/')}/aivm_models/install"
    model_url = AIVM_DOWNLOAD_URL_TEMPLATE.format(uuid=model_uuid)

    if shutil.which("curl"):
        subprocess.run(
            ["curl", "-fsS", "-X", "POST", install_url, "-F", f"url={model_url}"],
            check=True,
        )
        return

    boundary = "----ShirubeAivmxBoundary7f3a"
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="url"\r\n\r\n'
        f"{model_url}\r\n"
        f"--{boundary}--\r\n"
    ).encode("utf-8")
    req = urllib.request.Request(
        install_url,
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=300) as resp:
        if resp.status >= 400:
            raise RuntimeError(f"Error instalando modelo {model_uuid}: HTTP {resp.status}")


def resolve_speaker_id(base_url: str, speaker_name: str, style_name: str) -> int:
    """Resuelve dinámicamente speaker_id desde GET /speakers por nombre y estilo exactos."""
    speakers = _http_json(f"{base_url.rstrip('/')}/speakers", timeout_s=30)
    available: list[str] = []
    for sp in speakers:
        sp_name = str(sp.get("name") or "")
        for st in sp.get("styles") or []:
            st_name = str(st.get("name") or "")
            st_id = st.get("id")
            available.append(f"{sp_name}:{st_name}={st_id}")
            if sp_name == speaker_name and st_name == style_name and isinstance(st_id, int):
                return st_id
    raise LookupError(
        f"No se encontró speaker_name={speaker_name!r}, style_name={style_name!r}. "
        f"Disponibles: {', '.join(available) or '(ninguno)'}"
    )


def ensure_voice_ready(base_url: str, voice: VoiceSpec) -> int:
    """Resuelve el speaker_id; si aún no está instalado, instala el .aivmx y reintenta."""
    try:
        return resolve_speaker_id(base_url, voice.speaker_name, voice.style_name)
    except LookupError:
        print(f"[aivis] Instalando modelo {voice.key} ({voice.speaker_name} · {voice.style_name}) ...")
        install_aivm_model(base_url, voice.uuid)
        return resolve_speaker_id(base_url, voice.speaker_name, voice.style_name)


def hiragana_to_katakana(text: str) -> str:
    return "".join(chr(ord(ch) + 0x60) if 0x3041 <= ord(ch) <= 0x3096 else ch for ch in text)


def katakana_to_hiragana(text: str) -> str:
    return "".join(chr(ord(ch) - 0x60) if 0x30A1 <= ord(ch) <= 0x30F6 else ch for ch in text)


def split_moras(kana: str) -> list[str]:
    clean = PUNCT_RE.sub("", kana)
    moras: list[str] = []
    for ch in clean:
        if ch in SMALL_KANA and moras:
            moras[-1] += ch
        else:
            moras.append(ch)
    return moras


def normalize_kana_for_qa(text: str) -> str:
    """Normaliza una lectura/transcripción a katakana sin puntuación ni espacios."""
    kata = hiragana_to_katakana(text)
    return PUNCT_RE.sub("", kata).replace("ー", "")


def is_isolated_mora_entry(entry_id: str, entry: dict[str, Any]) -> bool:
    """Detecta moras aisladas (vowel-*, kana-*, yoon-*) o entradas de una sola mora."""
    if entry_id.startswith(MORA_PREFIXES):
        return True
    reading = str(entry.get("reading") or entry.get("jp") or "").strip()
    moras = split_moras(reading)
    return len(moras) == 1 and all(
        0x3040 <= ord(ch) <= 0x30FF for ch in "".join(moras)
    )


def build_mora_carrier(mora_kana: str) -> tuple[str, str]:
    """Construye frase portadora neutral para extraer una mora sin golpe glótico."""
    clean = PUNCT_RE.sub("", mora_kana)
    kata = hiragana_to_katakana(clean)
    if kata in {"ン", "ん"}:
        return ("次は、ん。", "ン")
    return (f"次は、{kata}、です。", kata)


def synthesize_phrase(
    base_url: str,
    speaker_id: int,
    text: str,
    out_wav: Path,
    is_kana: bool = False,
) -> Path:
    """Sintetiza texto (o katakana forzado vía /accent_phrases?is_kana=true) a WAV."""
    base = base_url.rstrip("/")
    query_url = f"{base}/audio_query?" + urllib.parse.urlencode(
        {"text": text, "speaker": speaker_id}
    )
    query = _http_json(query_url, method="POST", timeout_s=60)

    if is_kana:
        kana_text = hiragana_to_katakana(PUNCT_RE.sub("", text))
        accent_url = f"{base}/accent_phrases?" + urllib.parse.urlencode(
            {"text": kana_text, "speaker": speaker_id, "is_kana": "true"}
        )
        accent_phrases = _http_json(accent_url, method="POST", timeout_s=60)
        query["accent_phrases"] = accent_phrases

    synth_url = f"{base}/synthesis?" + urllib.parse.urlencode({"speaker": speaker_id})
    payload = json.dumps(query, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        synth_url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(req, timeout=120) as resp:
        out_wav.write_bytes(resp.read())
    return out_wav


def probe_duration_ms(audio_path: Path) -> float:
    """Obtiene la duración en milisegundos usando wave o ffprobe."""
    if audio_path.suffix.lower() == ".wav":
        try:
            with wave.open(str(audio_path), "rb") as wf:
                frames = wf.getnframes()
                rate = wf.getframerate()
                if rate > 0:
                    return (frames / float(rate)) * 1000.0
        except (wave.Error, OSError):
            pass
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        check=True,
    )
    return float(proc.stdout.strip()) * 1000.0


def _detect_speech_segments_rms(wav_path: Path, threshold_db: float = -38.0) -> list[tuple[float, float]]:
    """Segmenta un WAV PCM mono/estéreo en intervalos activos usando RMS por ventana."""
    with wave.open(str(wav_path), "rb") as wf:
        rate = wf.getframerate()
        nch = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        raw = wf.readframes(wf.getnframes())

    if sampwidth != 2 or rate <= 0 or not raw:
        return []

    total_samples = len(raw) // (2 * nch)
    if total_samples == 0:
        return []
    win = max(1, int(rate * 0.015))
    samples = struct.unpack(f"<{len(raw) // 2}h", raw)
    mono = samples[0::nch] if nch > 1 else samples

    thresh_lin = 32768.0 * (10.0 ** (threshold_db / 20.0))
    active: list[bool] = []
    for start in range(0, len(mono), win):
        chunk = mono[start : start + win]
        if not chunk:
            continue
        rms = math.sqrt(sum(float(x) * float(x) for x in chunk) / len(chunk))
        active.append(rms >= thresh_lin)

    segments: list[tuple[float, float]] = []
    in_seg = False
    seg_start = 0
    for idx, flag in enumerate(active):
        if flag and not in_seg:
            seg_start = idx
            in_seg = True
        elif not flag and in_seg:
            s = (seg_start * win) / float(rate)
            e = (idx * win) / float(rate)
            if (e - s) >= 0.04:
                segments.append((s, e))
            in_seg = False
    if in_seg:
        s = (seg_start * win) / float(rate)
        e = len(mono) / float(rate)
        if (e - s) >= 0.04:
            segments.append((s, e))
    return segments


def _align_with_ctc(
    carrier_wav: Path,
    carrier_text: str,
    target_mora: str,
) -> tuple[float, float] | None:
    """Intenta alinear la mora objetivo con ctc-forced-aligner."""
    try:
        import torch  # type: ignore[import-not-found]
        from ctc_forced_aligner import (  # type: ignore[import-not-found]
            generate_emissions,
            get_alignments,
            get_spans,
            load_alignment_model,
            load_audio,
            postprocess_results,
            preprocess_text,
        )
    except ImportError:
        return None

    device = "cuda" if torch.cuda.is_available() else "cpu"
    dtype = torch.float16 if device == "cuda" else torch.float32
    try:
        model, tokenizer = load_alignment_model(device, dtype=dtype)
        waveform = load_audio(str(carrier_wav), model.dtype, model.device)
        emissions, stride = generate_emissions(model, waveform, batch_size=1)
        tokens_starred, text_starred = preprocess_text(
            carrier_text, romanize=True, language="jpn"
        )
        segments, scores, blank_token = get_alignments(emissions, tokens_starred, tokenizer)
        spans = get_spans(tokens_starred, segments, blank_token)
        word_timestamps = postprocess_results(text_starred, spans, stride, scores)
        if not word_timestamps:
            return None

        target_norm = normalize_kana_for_qa(target_mora)
        is_n = target_norm == "ン"
        for item in word_timestamps:
            piece = normalize_kana_for_qa(str(item.get("text") or ""))
            if piece == target_norm:
                return (float(item["start"]), float(item["end"]))

        if is_n:
            last = word_timestamps[-1]
            return (float(last["start"]), float(last["end"]))
        if len(word_timestamps) >= 3:
            mid = word_timestamps[1]
            return (float(mid["start"]), float(mid["end"]))
    except Exception as exc:
        print(f"[align] Fallback desde ctc-forced-aligner ({target_mora}): {exc}")
    return None


def extract_mora_with_aligner(
    carrier_wav: Path,
    carrier_text: str,
    target_mora: str,
    out_wav: Path,
    pad_ms: float = 20.0,
    fade_ms: float = 8.0,
) -> dict[str, Any]:
    """Recorta la mora objetivo desde la frase portadora con pad y micro-fade."""
    total_s = probe_duration_ms(carrier_wav) / 1000.0
    method = "ctc-forced-aligner"
    span = _align_with_ctc(carrier_wav, carrier_text, target_mora)

    if span is None:
        method = "rms-fallback"
        segments = _detect_speech_segments_rms(carrier_wav)
        is_n = normalize_kana_for_qa(target_mora) == "ン"
        if is_n and segments:
            span = segments[-1]
        elif len(segments) >= 3:
            span = segments[1]
        elif len(segments) == 2:
            span = segments[1] if is_n else segments[0]
        elif segments:
            span = segments[0]
        else:
            span = (0.0, total_s)

    pad_s = pad_ms / 1000.0
    fade_s = fade_ms / 1000.0
    start_s = max(0.0, span[0] - pad_s)
    end_s = min(total_s, max(start_s + 0.06, span[1] + pad_s))
    dur_s = max(0.05, end_s - start_s)
    fade_out_st = max(0.0, dur_s - fade_s)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    af = f"afade=t=in:st=0:d={fade_s:.4f},afade=t=out:st={fade_out_st:.4f}:d={fade_s:.4f}"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(carrier_wav),
            "-ss",
            f"{start_s:.4f}",
            "-t",
            f"{dur_s:.4f}",
            "-af",
            af,
            "-ar",
            str(TARGET_SAMPLE_RATE),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(out_wav),
        ],
        check=True,
    )
    return {
        "method": method,
        "startSec": round(start_s, 4),
        "endSec": round(end_s, 4),
        "durationMs": round(dur_s * 1000.0, 1),
    }


def _extract_last_json_object(text: str) -> dict[str, Any]:
    start = text.rfind("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end < start:
        raise ValueError(f"No se encontró JSON en salida de FFmpeg: {text[-300:]}")
    return json.loads(text[start : end + 1])


def _normalize_short_clip(in_wav: Path, out_wav: Path) -> dict[str, Any]:
    """Normaliza clips < 400 ms con silenceremove + aloop loudnorm + ganancia lineal + alimiter."""
    with tempfile.TemporaryDirectory(prefix="shirube-short-") as tmp:
        trimmed = Path(tmp) / "trimmed.wav"
        trim_filter = (
            "silenceremove=start_periods=1:start_silence=0.01:start_threshold=-45dB,"
            "areverse,"
            "silenceremove=start_periods=1:start_silence=0.01:start_threshold=-45dB,"
            "areverse"
        )
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(in_wav),
                "-af",
                trim_filter,
                "-ar",
                str(TARGET_SAMPLE_RATE),
                "-ac",
                "1",
                "-c:a",
                "pcm_s16le",
                str(trimmed),
            ],
            check=True,
        )
        src = trimmed if trimmed.exists() and probe_duration_ms(trimmed) >= 40.0 else in_wav

        measure = subprocess.run(
            [
                "ffmpeg",
                "-hide_banner",
                "-nostats",
                "-i",
                str(src),
                "-af",
                f"aloop=loop=20:size=2e+06,loudnorm=I={TARGET_LUFS}:LRA={TARGET_LRA}:TP={TARGET_TP}:print_format=json",
                "-f",
                "null",
                "-",
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=True,
        )
        stats = _extract_last_json_object(measure.stderr)
        raw_i = str(stats.get("input_i", "-inf"))
        try:
            input_i = float(raw_i)
        except ValueError:
            input_i = float("-inf")

        gain_db: float
        mode: str
        if not math.isfinite(input_i) or input_i <= -60.0:
            mode = "short-volumedetect-peak"
            vol = subprocess.run(
                [
                    "ffmpeg",
                    "-hide_banner",
                    "-nostats",
                    "-i",
                    str(src),
                    "-af",
                    "volumedetect",
                    "-f",
                    "null",
                    "-",
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                check=True,
            )
            match = re.search(r"max_volume:\s*([-\d.]+)\s*dB", vol.stderr)
            max_vol = float(match.group(1)) if match else 0.0
            gain_db = TARGET_TP - max_vol
        else:
            mode = "short-aloop-linear"
            gain_db = TARGET_LUFS - input_i

        af = (
            f"volume={gain_db:.3f}dB,"
            f"alimiter=limit={ALIMITER_LIMIT_LINEAR}:level=false:attack=5:release=50"
        )
        out_wav.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(src),
                "-af",
                af,
                "-ar",
                str(TARGET_SAMPLE_RATE),
                "-ac",
                "1",
                "-c:a",
                "pcm_s16le",
                str(out_wav),
            ],
            check=True,
        )
        return {"mode": mode, "gainDb": round(gain_db, 3), "inputI": raw_i}


def _normalize_long_clip(in_wav: Path, out_wav: Path) -> dict[str, Any]:
    """Normaliza clips >= 400 ms con EBU R128 2-pass lineal."""
    pass1 = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-i",
            str(in_wav),
            "-af",
            f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json",
            "-f",
            "null",
            "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        check=True,
    )
    stats = _extract_last_json_object(pass1.stderr)
    af_pass2 = (
        f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}"
        f":measured_I={stats['input_i']}"
        f":measured_LRA={stats['input_lra']}"
        f":measured_TP={stats['input_tp']}"
        f":measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']}"
        f":linear=true"
    )
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(in_wav),
            "-af",
            af_pass2,
            "-ar",
            str(TARGET_SAMPLE_RATE),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(out_wav),
        ],
        check=True,
    )
    return {
        "mode": "long-loudnorm-2pass",
        "inputI": stats["input_i"],
        "inputTp": stats["input_tp"],
    }


def normalize_wav_dual(in_wav: Path, out_wav: Path) -> dict[str, Any]:
    """Aplica la estrategia de normalización dual según duración del clip."""
    duration_ms = probe_duration_ms(in_wav)
    if duration_ms < SHORT_CLIP_THRESHOLD_MS:
        info = _normalize_short_clip(in_wav, out_wav)
    else:
        info = _normalize_long_clip(in_wav, out_wav)
    info["durationMs"] = round(probe_duration_ms(out_wav), 1)
    return info


def encode_dual_codec(norm_wav: Path, out_ogg: Path, out_m4a: Path) -> None:
    """Codifica un WAV normalizado (48 kHz mono) en Opus 32k VBR y AAC-LC 64k."""
    out_ogg.parent.mkdir(parents=True, exist_ok=True)
    out_m4a.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(norm_wav),
            "-c:a",
            "libopus",
            "-b:a",
            "32k",
            "-vbr",
            "on",
            "-application",
            "audio",
            "-frame_duration",
            "20",
            "-ar",
            str(TARGET_SAMPLE_RATE),
            "-ac",
            "1",
            str(out_ogg),
        ],
        check=True,
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(norm_wav),
            "-c:a",
            "aac",
            "-profile:a",
            "aac_low",
            "-b:a",
            "64k",
            "-ar",
            str(TARGET_SAMPLE_RATE),
            "-ac",
            "1",
            "-movflags",
            "+faststart",
            str(out_m4a),
        ],
        check=True,
    )


class KotobaWhisperQA:
    """Verificador QA con kotoba-tech/kotoba-whisper-v2.0-faster (faster-whisper)."""

    def __init__(self, model_id: str = KOTOBA_WHISPER_MODEL, min_similarity: float = 0.85) -> None:
        self.model_id = model_id
        self.min_similarity = min_similarity
        self._model: Any = None

    def _ensure_loaded(self) -> Any:
        if self._model is not None:
            return self._model
        ensure_cuda12_libs(install_missing=False)
        from faster_whisper import WhisperModel  # type: ignore[import-not-found]

        use_gpu = has_nvidia_gpu()
        device = "cuda" if use_gpu else "cpu"
        compute_type = "float16" if use_gpu else "int8"
        print(f"[qa] Cargando {self.model_id} (device={device}, compute_type={compute_type}) ...")
        self._model = WhisperModel(self.model_id, device=device, compute_type=compute_type)
        return self._model

    def verify_clip(self, wav_path: Path, expected_reading: str) -> dict[str, Any]:
        model = self._ensure_loaded()
        segments, _info = model.transcribe(
            str(wav_path),
            language="ja",
            beam_size=1,
            vad_filter=False,
        )
        transcript = "".join(seg.text for seg in segments).strip()
        exp_norm = normalize_kana_for_qa(expected_reading)
        got_norm = normalize_kana_for_qa(transcript)
        similarity = (
            SequenceMatcher(None, exp_norm, got_norm).ratio()
            if exp_norm or got_norm
            else 1.0
        )
        exact = exp_norm == got_norm
        passed = exact or similarity >= self.min_similarity
        return {
            "passed": passed,
            "exact": exact,
            "similarity": round(similarity, 4),
            "expected": expected_reading,
            "expectedNorm": exp_norm,
            "transcript": transcript,
            "transcriptNorm": got_norm,
        }


def load_manifest_entries(manifest_path: Path) -> dict[str, dict[str, Any]]:
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = data.get("entries")
    if not isinstance(entries, dict):
        raise ValueError(f"manifest inválido en {manifest_path}: falta objeto 'entries'")
    return entries
