#!/usr/bin/env python3
"""
Orquestador de audición A/B en Google Colab GPU (L4/T4/A100) para Shirube.

Genera 3 carpetas de muestra (8 clips críticos c/u, masterizados EBU R128 -16 LUFS, TP <= -1.5 dBTP, MP3 128 kbps):
  - audition-a-mao-calm/      : AivisSpeech 1.3.1, まお estilo おちつき + fix fonético kanas
  - audition-b-narrator/      : AivisSpeech 1.3.1, 阿井田 茂 (ACML 1.0, voz adulta/narrador neutro)
  - audition-c-qwen3-or-human/: Wikimedia Commons humano (Public domain, 4 kanas)
                                + Qwen3-TTS 1.7B Apache 2.0 (si setup+inferencia < 5 min)
                                o fallback híbrido a 阿井田 茂 (palabras/oraciones)

Ejecuta verificación acústica con faster-whisper en GPU sobre los 24 clips
y empaqueta todo en /content/audition_results.tar.gz.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import time
import urllib.request
from pathlib import Path
from typing import Any

CONTENT_DIR = Path("/content")
PIPELINE_SCRIPT = CONTENT_DIR / "aivisspeech_studio_pipeline.py"
OUT_ROOT = CONTENT_DIR / "audition_out"
CACHE_DIR = CONTENT_DIR / "aivis_cache"
ENGINE_DIR = CONTENT_DIR / "aivisspeech_engine"
INPUT_JSON = CONTENT_DIR / "audition_items_8.json"
TAR_OUT = CONTENT_DIR / "audition_results.tar.gz"

USER_AGENT = "shirube-audition/1.0 (https://github.com/swayinx/shirube)"

NARRATOR_MODEL_URL = "https://api.aivis-project.com/v1/aivm-models/47e53151-a378-46f3-abee-ce13aa07feb1/download?model_type=AIVMX"
NARRATOR_UUID = "47e53151-a378-46f3-abee-ce13aa07feb1"

AUDITION_ITEMS: list[dict[str, str]] = [
    {"id": "kana-ha", "jp": "は", "category": "mora", "stage": "Fundamentos"},
    {"id": "kana-he", "jp": "へ", "category": "mora", "stage": "Fundamentos"},
    {"id": "kana-ke", "jp": "け", "category": "mora", "stage": "Fundamentos"},
    {"id": "kana-tsu", "jp": "つ", "category": "mora", "stage": "Fundamentos"},
    {"id": "word-watashi", "jp": "わたし", "category": "palabra-N5", "stage": "N5"},
    {"id": "gram-sent-koko-wa-eki", "jp": "ここはえき", "category": "oracion-F12", "stage": "Fundamentos"},
    {"id": "gram-sent-eki-e-iku", "jp": "えきへいく", "category": "oracion-F12", "stage": "Fundamentos"},
    {
        "id": "jlpt-n2-l-04",
        "jp": "さっきの提案書、数字の根拠をもう少し補強しておいたほうがいいんじゃない？",
        "category": "oracion-N4-N2",
        "stage": "N2",
    },
]

WIKIMEDIA_KANAS: dict[str, dict[str, str]] = {
    "kana-ha": {
        "title": "File:Japanese ha.ogg",
        "url": "https://upload.wikimedia.org/wikipedia/commons/5/55/Japanese_ha.ogg",
        "license": "Public domain (Wikimedia Commons, Category:Audio files of hiragana, set by Hakatanoshio117117)",
    },
    "kana-he": {
        "title": "File:Japanese he.ogg",
        "url": "https://upload.wikimedia.org/wikipedia/commons/6/64/Japanese_he.ogg",
        "license": "Public domain (Wikimedia Commons, Category:Audio files of hiragana, set by Hakatanoshio117117)",
    },
    "kana-ke": {
        "title": "File:Japanese ke.ogg",
        "url": "https://upload.wikimedia.org/wikipedia/commons/2/2f/Japanese_ke.ogg",
        "license": "Public domain (Wikimedia Commons, Category:Audio files of hiragana, set by Hakatanoshio117117)",
    },
    "kana-tsu": {
        "title": "File:Japanese tsu.ogg",
        "url": "https://upload.wikimedia.org/wikipedia/commons/5/59/Japanese_tsu.ogg",
        "license": "Public domain (Wikimedia Commons, Category:Audio files of hiragana, set by Hakatanoshio117117)",
    },
}

QWEN3_BUDGET_SEC = 300


def log(msg: str) -> None:
    print(f"[audition-ab] {msg}", flush=True)


def run_streaming(cmd: list[str], env: dict[str, str] | None = None, timeout: int | None = None) -> int:
    log(f"RUN: {' '.join(cmd)}")
    proc = subprocess.run(cmd, env=env, timeout=timeout)
    return int(proc.returncode)


def check_gpu() -> dict[str, str]:
    info = {"gpu_name": "unknown", "vram_total": "unknown", "driver": "unknown"}
    try:
        out = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader"],
            text=True,
        ).strip()
        if out:
            first = out.splitlines()[0]
            parts = [p.strip() for p in first.split(",")]
            if len(parts) >= 3:
                info = {"gpu_name": parts[0], "vram_total": parts[1], "driver": parts[2]}
    except Exception as exc:
        log(f"ADVERTENCIA: nvidia-smi falló: {exc}")
    log(f"GPU detectada: {info}")
    if info["gpu_name"] == "unknown":
        raise RuntimeError("No se detectó GPU NVIDIA en esta VM de Colab. Abortando para no correr en CPU.")
    return info


def import_pipeline_module():
    if str(CONTENT_DIR) not in sys.path:
        sys.path.insert(0, str(CONTENT_DIR))
    import aivisspeech_studio_pipeline as pipe  # type: ignore[import-not-found]
    return pipe


def run_option_a(out_dir: Path) -> dict[str, Any]:
    log("=== Opción A: AivisSpeech 1.3.1 まお (おちつき) + fix fonético kanas ===")
    t0 = time.time()
    rc = run_streaming([
        sys.executable,
        str(PIPELINE_SCRIPT),
        "--mode", "sample",
        "--use-gpu",
        "--input", str(INPUT_JSON),
        "--out-dir", str(out_dir),
        "--cache-dir", str(CACHE_DIR),
        "--engine-dir", str(ENGINE_DIR),
        "--speaker-name", "まお",
        "--style-name", "おちつき",
    ])
    elapsed = time.time() - t0
    if rc != 0:
        engine_log = ENGINE_DIR / "engine.log"
        if engine_log.is_file():
            log("TAIL engine.log:\n" + engine_log.read_text(encoding="utf-8", errors="replace")[-3000:])
        raise RuntimeError(f"Opción A falló con rc={rc}")
    report = json.loads((out_dir / "sample_report.json").read_text(encoding="utf-8"))
    report["wall_clock_sec"] = round(elapsed, 2)
    report["option"] = "A - まお (おちつき)"
    (out_dir / "sample_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    log(f"Opción A completa en {elapsed:.1f}s (síntesis={report['summary']['elapsed_sec']}s, speaker_id={report['voice']['speaker_id']})")
    return report


def run_option_b(out_dir: Path) -> dict[str, Any]:
    log("=== Opción B: AivisSpeech 1.3.1 阿井田 茂 (narrador adulto neutro, ACML 1.0) ===")
    t0 = time.time()
    # Intenta primero estilo Calm; si no existe en el modelo, cae a ノーマル documentando el real
    base_cmd = [
        sys.executable,
        str(PIPELINE_SCRIPT),
        "--mode", "sample",
        "--use-gpu",
        "--input", str(INPUT_JSON),
        "--out-dir", str(out_dir),
        "--cache-dir", str(CACHE_DIR),
        "--engine-dir", str(ENGINE_DIR),
        "--model-url", NARRATOR_MODEL_URL,
        "--speaker-name", "阿井田 茂",
    ]
    rc = run_streaming([*base_cmd, "--style-name", "Calm"])
    if rc != 0:
        log("Estilo 'Calm' no disponible para 阿井田 茂; reintentando con 'ノーマル' (el modelo ya está instalado)...")
        rc = run_streaming([
            sys.executable,
            str(PIPELINE_SCRIPT),
            "--mode", "sample",
            "--use-gpu",
            "--input", str(INPUT_JSON),
            "--out-dir", str(out_dir),
            "--cache-dir", str(CACHE_DIR),
            "--engine-dir", str(ENGINE_DIR),
            "--speaker-name", "阿井田 茂",
            "--style-name", "ノーマル",
        ])
    elapsed = time.time() - t0
    if rc != 0:
        engine_log = ENGINE_DIR / "engine.log"
        if engine_log.is_file():
            log("TAIL engine.log:\n" + engine_log.read_text(encoding="utf-8", errors="replace")[-3000:])
        raise RuntimeError(f"Opción B falló con rc={rc}")
    report = json.loads((out_dir / "sample_report.json").read_text(encoding="utf-8"))
    report["wall_clock_sec"] = round(elapsed, 2)
    report["option"] = "B - 阿井田 茂 (narrador adulto neutro)"
    report["model_source"] = f"https://hub.aivis-project.com/aivm-models/{NARRATOR_UUID}"
    (out_dir / "sample_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    log(
        f"Opción B completa en {elapsed:.1f}s (síntesis={report['summary']['elapsed_sec']}s, "
        f"style={report['voice']['style_name']}, speaker_id={report['voice']['speaker_id']})"
    )
    return report


def download_and_master_wikimedia_kanas(pipe, out_dir: Path, work_dir: Path) -> list[dict[str, Any]]:
    clips: list[dict[str, Any]] = []
    for item in AUDITION_ITEMS:
        aid = item["id"]
        if aid not in WIKIMEDIA_KANAS:
            continue
        meta_wm = WIKIMEDIA_KANAS[aid]
        ogg_path = work_dir / f"{aid}.ogg"
        wav_path = work_dir / f"{aid}.wav"
        out_mp3 = out_dir / f"{aid}.mp3"
        log(f"Descargando Wikimedia Commons: {meta_wm['title']} ...")
        req = urllib.request.Request(meta_wm["url"], headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=60) as resp:
            ogg_path.write_bytes(resp.read())
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(ogg_path), "-ar", "48000", "-ac", "1", str(wav_path)],
            check=True,
        )
        raw_wav = wav_path.read_bytes()
        metrics = pipe.master_to_mp3(raw_wav, out_mp3, work_dir, aid)
        clips.append({
            "id": aid,
            "category": item["category"],
            "stage": item["stage"],
            "text": item["jp"],
            "file": f"{aid}.mp3",
            "source": "wikimedia-commons-human",
            "source_url": meta_wm["url"],
            "source_title": meta_wm["title"],
            "license": meta_wm["license"],
            "reviewStatus": "sin revisar",
            "file_sha256": hashlib.sha256(out_mp3.read_bytes()).hexdigest(),
            **metrics,
        })
        log(
            f"[WM] {aid} -> {metrics['size_bytes']/1024:.1f} KB | "
            f"{metrics['duration_ms']} ms | {metrics['lufs']:.2f} LUFS | TP {metrics['true_peak_dbtp']:.2f} dBTP"
        )
    return clips


def try_qwen3_tts(pipe, out_dir: Path, work_dir: Path, speech_items: list[dict[str, str]]) -> tuple[list[dict[str, Any]] | None, str]:
    t0 = time.time()
    qwen_script = work_dir / "_qwen3_run.py"
    qwen_payload = work_dir / "_qwen3_items.json"
    qwen_payload.write_text(json.dumps(speech_items, ensure_ascii=False), encoding="utf-8")
    qwen_script.write_text(
        """
import json, sys, time
from pathlib import Path
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

items = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
out_dir = Path(sys.argv[2])
t0 = time.time()
print("[qwen3] Cargando Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice en CUDA...", flush=True)
model = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
    device_map="cuda:0",
    dtype=torch.bfloat16,
)
print(f"[qwen3] Modelo cargado en {time.time() - t0:.1f}s", flush=True)
for item in items:
    ts = time.time()
    wavs, sr = model.generate_custom_voice(
        text=item["jp"],
        language="Japanese",
        speaker="Ono_Anna",
    )
    wav_path = out_dir / f"{item['id']}.wav"
    sf.write(str(wav_path), wavs[0], sr)
    print(f"[qwen3] {item['id']} generado en {time.time() - ts:.2f}s (sr={sr})", flush=True)
""",
        encoding="utf-8",
    )
    try:
        remaining = QWEN3_BUDGET_SEC - (time.time() - t0)
        log(f"Intentando instalar qwen-tts (presupuesto total={QWEN3_BUDGET_SEC}s)...")
        pip_rc = run_streaming(
            [sys.executable, "-m", "pip", "install", "-q", "qwen-tts", "soundfile"],
            timeout=int(max(30, remaining)),
        )
        if pip_rc != 0:
            return None, f"pip install qwen-tts falló (rc={pip_rc})"

        remaining = QWEN3_BUDGET_SEC - (time.time() - t0)
        if remaining < 60:
            return None, f"Instalación consumió {time.time() - t0:.1f}s; queda poco margen ({remaining:.1f}s < 60s) de los {QWEN3_BUDGET_SEC}s"

        log(f"Ejecutando inferencia Qwen3-TTS 1.7B (timeout restante={remaining:.0f}s)...")
        run_rc = run_streaming(
            [sys.executable, str(qwen_script), str(qwen_payload), str(work_dir)],
            timeout=int(remaining),
        )
        if run_rc != 0:
            return None, f"Inferencia Qwen3-TTS falló (rc={run_rc})"

        clips: list[dict[str, Any]] = []
        for item in speech_items:
            wav_path = work_dir / f"{item['id']}.wav"
            if not wav_path.is_file():
                return None, f"No se generó WAV para {item['id']}"
            out_mp3 = out_dir / f"{item['id']}.mp3"
            metrics = pipe.master_to_mp3(wav_path.read_bytes(), out_mp3, work_dir, f"qwen3_{item['id']}")
            clips.append({
                "id": item["id"],
                "category": item["category"],
                "stage": item["stage"],
                "text": item["jp"],
                "file": f"{item['id']}.mp3",
                "source": "qwen3-tts-1.7b-customvoice",
                "speaker": "Ono_Anna",
                "model": "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
                "license": "Apache-2.0",
                "reviewStatus": "sin revisar",
                "file_sha256": hashlib.sha256(out_mp3.read_bytes()).hexdigest(),
                **metrics,
            })
        elapsed = time.time() - t0
        return clips, f"OK en {elapsed:.1f}s"
    except subprocess.TimeoutExpired:
        return None, f"Superó presupuesto de {QWEN3_BUDGET_SEC}s (5 min); omitido según regla"
    except Exception as exc:
        return None, f"Error Qwen3-TTS: {exc}"


def run_option_c(pipe, out_dir: Path, narrator_dir: Path, narrator_report: dict[str, Any]) -> dict[str, Any]:
    log("=== Opción C: Wikimedia Commons humano (kanas) + Qwen3-TTS 1.7B (<5 min) o fallback narrador ===")
    out_dir.mkdir(parents=True, exist_ok=True)
    work_dir = out_dir / "_tmp"
    work_dir.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    try:
        kana_clips = download_and_master_wikimedia_kanas(pipe, out_dir, work_dir)
        speech_items = [it for it in AUDITION_ITEMS if it["id"] not in WIKIMEDIA_KANAS]

        qwen_clips, qwen_status = try_qwen3_tts(pipe, out_dir, work_dir, speech_items)
        if qwen_clips is not None:
            speech_mode = "qwen3-tts-1.7b"
            speech_license = "Apache-2.0 (Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice, speaker Ono_Anna)"
            speech_clips = qwen_clips
            log(f"Opción C usó Qwen3-TTS 1.7B para palabras/oraciones ({qwen_status}).")
        else:
            log(f"Opción C omitió Qwen3-TTS ({qwen_status}); usando combinación Wikimedia humano + 阿井田 茂.")
            speech_mode = "aivisspeech-narrator-fallback"
            speech_license = f"ACML 1.0 (阿井田 茂, UUID {NARRATOR_UUID}, fallback porque Qwen3: {qwen_status})"
            speech_clips = []
            narr_by_id = {c["id"]: c for c in narrator_report["clips"]}
            for item in speech_items:
                aid = item["id"]
                src_mp3 = narrator_dir / f"{aid}.mp3"
                dst_mp3 = out_dir / f"{aid}.mp3"
                shutil.copy2(src_mp3, dst_mp3)
                meta = dict(narr_by_id[aid])
                meta["source"] = "aivisspeech-narrator-fallback"
                meta["license"] = "ACML 1.0"
                meta["reviewStatus"] = "sin revisar"
                speech_clips.append(meta)

        all_clips = sorted([*kana_clips, *speech_clips], key=lambda c: [i["id"] for i in AUDITION_ITEMS].index(c["id"]))
        elapsed = time.time() - t0
        finite_lufs = [r["lufs"] for r in all_clips if -70.0 < r["lufs"] < 0.0]
        report = {
            "mode": "sample",
            "option": "C - Wikimedia humano (kanas) + " + ("Qwen3-TTS 1.7B" if speech_mode == "qwen3-tts-1.7b" else "阿井田 茂"),
            "kanas_source": "Wikimedia Commons Category:Audio files of hiragana (Hakatanoshio117117)",
            "kanas_license": "Public domain",
            "speech_mode": speech_mode,
            "qwen3_status": qwen_status,
            "speech_license": speech_license,
            "wall_clock_sec": round(elapsed, 2),
            "summary": {
                "count": len(all_clips),
                "elapsed_sec": round(elapsed, 2),
                "avg_size_kb": round(sum(r["size_bytes"] for r in all_clips) / len(all_clips) / 1024.0, 2),
                "avg_lufs": round(sum(finite_lufs) / len(finite_lufs), 2) if finite_lufs else None,
                "max_true_peak_dbtp": round(max(r["true_peak_dbtp"] for r in all_clips), 2),
                "total_mb": round(sum(r["size_bytes"] for r in all_clips) / (1024 * 1024), 2),
            },
            "clips": all_clips,
        }
        (out_dir / "sample_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return report
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


def evaluate_kana_transcript(asset_id: str, text: str) -> tuple[str, bool | None]:
    norm = re.sub(r"[\s。、？！.,?!「」『』()（）]+", "", text or "")
    if asset_id == "kana-ha":
        if any(tok in norm for tok in ("わ", "ワ", "輪", "和")):
            return f"FALLO (detectado wa: {norm!r})", False
        if any(tok in norm for tok in ("は", "ハ", "葉", "歯", "刃", "母", "派", "破", "覇", "場")):
            return f"OK (h+a: {norm!r})", True
        return f"DUDOSO ({norm!r})", False
    if asset_id == "kana-he":
        if norm in ("え", "エ", "絵", "江", "柄", "餌", "ええ", "えっ", "えー"):
            return f"FALLO (detectado e: {norm!r})", False
        if any(tok in norm for tok in ("へ", "ヘ", "屁", "辺", "戸", "経", "平", "兵", "閉", "へえ")):
            return f"OK (h+e: {norm!r})", True
        return f"DUDOSO ({norm!r})", False
    return norm or "(vacío)", None


def decode_mp3_16k(mp3_path: Path):
    import numpy as np
    raw = subprocess.check_output(
        [
            "ffmpeg", "-nostdin", "-threads", "0", "-i", str(mp3_path),
            "-f", "f32le", "-ac", "1", "-acodec", "pcm_f32le", "-ar", "16000", "-",
        ],
        stderr=subprocess.DEVNULL,
    )
    return np.frombuffer(raw, dtype=np.float32).copy()


def run_whisper_verification(folders: list[Path]) -> dict[str, Any]:
    log("=== Verificación acústica con faster-whisper en GPU ===")
    try:
        import faster_whisper  # noqa: F401
    except ImportError:
        log("Instalando faster-whisper...")
        run_streaming([sys.executable, "-m", "pip", "install", "-q", "faster-whisper"])

    from faster_whisper import WhisperModel

    model_name = "large-v3-turbo"
    t0 = time.time()
    try:
        log(f"Cargando WhisperModel('{model_name}', device='cuda', compute_type='float16')...")
        model = WhisperModel(model_name, device="cuda", compute_type="float16")
    except Exception as exc:
        log(f"No se pudo cargar {model_name} ({exc}); usando fallback 'medium'...")
        model_name = "medium"
        model = WhisperModel(model_name, device="cuda", compute_type="float16")
    load_sec = time.time() - t0
    log(f"Whisper {model_name} cargado en {load_sec:.1f}s")

    results: dict[str, list[dict[str, Any]]] = {}
    t_inf = time.time()
    for folder in folders:
        rows: list[dict[str, Any]] = []
        for item in AUDITION_ITEMS:
            aid = item["id"]
            mp3_path = folder / f"{aid}.mp3"
            audio_np = decode_mp3_16k(mp3_path)
            segments, info = model.transcribe(
                audio_np,
                language="ja",
                vad_filter=False,
                beam_size=5,
                condition_on_previous_text=False,
            )
            transcript = "".join(seg.text for seg in segments).strip()
            verdict, passed = evaluate_kana_transcript(aid, transcript)
            rows.append({
                "id": aid,
                "expected_jp": item["jp"],
                "transcript": transcript,
                "kana_check": verdict,
                "passed": passed,
                "language_prob": round(float(info.language_probability), 3),
            })
            log(f"[whisper:{folder.name}] {aid:22s} -> {transcript!r} | {verdict}")
        results[folder.name] = rows

    payload = {
        "model": model_name,
        "device": "cuda",
        "compute_type": "float16",
        "load_sec": round(load_sec, 2),
        "transcribe_sec": round(time.time() - t_inf, 2),
        "results": results,
    }
    return payload


def main() -> int:
    if not PIPELINE_SCRIPT.is_file():
        raise FileNotFoundError(f"Falta {PIPELINE_SCRIPT} en Colab.")

    gpu_info = check_gpu()
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    INPUT_JSON.write_text(json.dumps(AUDITION_ITEMS, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    dir_a = OUT_ROOT / "audition-a-mao-calm"
    dir_b = OUT_ROOT / "audition-b-narrator"
    dir_c = OUT_ROOT / "audition-c-qwen3-or-human"

    t_all = time.time()
    pipe = import_pipeline_module()

    rep_a = run_option_a(dir_a)
    rep_b = run_option_b(dir_b)
    rep_c = run_option_c(pipe, dir_c, dir_b, rep_b)

    # Inspección rápida de engine.log para confirmar ejecución GPU real
    engine_log = ENGINE_DIR / "engine.log"
    gpu_log_lines: list[str] = []
    if engine_log.is_file():
        for line in engine_log.read_text(encoding="utf-8", errors="replace").splitlines():
            if any(k in line.lower() for k in ("cuda", "gpu", "directml", "onnx", "provider", "error", "warning")):
                gpu_log_lines.append(line[:240])
    gpu_log_lines = gpu_log_lines[-40:]

    whisper_report = run_whisper_verification([dir_a, dir_b, dir_c])
    whisper_report["gpu"] = gpu_info
    whisper_report["engine_gpu_log_tail"] = gpu_log_lines
    whisper_report["total_wall_clock_sec"] = round(time.time() - t_all, 2)
    whisper_report["options_timing"] = {
        "audition-a-mao-calm": {
            "wall_clock_sec": rep_a["wall_clock_sec"],
            "synth_sec": rep_a["summary"]["elapsed_sec"],
        },
        "audition-b-narrator": {
            "wall_clock_sec": rep_b["wall_clock_sec"],
            "synth_sec": rep_b["summary"]["elapsed_sec"],
        },
        "audition-c-qwen3-or-human": {
            "wall_clock_sec": rep_c["wall_clock_sec"],
            "speech_mode": rep_c["speech_mode"],
            "qwen3_status": rep_c["qwen3_status"],
        },
    }

    (OUT_ROOT / "audition-whisper-verification.json").write_text(
        json.dumps(whisper_report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    if TAR_OUT.exists():
        TAR_OUT.unlink()
    with tarfile.open(TAR_OUT, "w:gz") as tf:
        for child in sorted(OUT_ROOT.iterdir()):
            tf.add(child, arcname=child.name)
    log(f"Empaquetado listo: {TAR_OUT} ({TAR_OUT.stat().st_size / (1024 * 1024):.2f} MB) | Total: {whisper_report['total_wall_clock_sec']}s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
