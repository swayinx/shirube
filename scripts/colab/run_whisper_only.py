#!/usr/bin/env python3
"""Ejecuta solo verificación faster-whisper en GPU y empaqueta /content/audition_results.tar.gz."""
import ctypes
import glob
import json
import os
import sys
import tarfile
import time
from pathlib import Path

sys.path.insert(0, "/content")
import run_audition_ab as ab  # type: ignore[import-not-found]


def preload_cuda_libs() -> list[str]:
    loaded = []
    search_patterns = [
        "/usr/local/lib/python*/dist-packages/nvidia/*/lib/*.so*",
        "/usr/local/cuda*/lib64/libcublas*.so*",
        "/usr/local/cuda*/lib64/libcudnn*.so*",
    ]
    lib_dirs = set()
    candidates = []
    for pat in search_patterns:
        for path in sorted(glob.glob(pat)):
            if any(k in os.path.basename(path) for k in ("libcublas", "libcudnn", "libcuda")):
                candidates.append(path)
                lib_dirs.add(os.path.dirname(path))
    if lib_dirs:
        cur = os.environ.get("LD_LIBRARY_PATH", "")
        os.environ["LD_LIBRARY_PATH"] = ":".join(sorted(lib_dirs)) + (f":{cur}" if cur else "")
    for path in candidates:
        try:
            ctypes.CDLL(path, mode=ctypes.RTLD_GLOBAL)
            loaded.append(os.path.basename(path))
        except OSError:
            pass
    print(f"[whisper-only] CUDA libs precargadas ({len(loaded)}): {loaded[:12]}", flush=True)
    return loaded


def run_whisper_resilient(folders: list[Path]) -> dict:
    from faster_whisper import WhisperModel

    preload_cuda_libs()
    attempts = [
        ("large-v3-turbo", "cuda", "float16"),
        ("medium", "cuda", "float16"),
        ("large-v3-turbo", "cpu", "int8"),
    ]
    last_err = None
    for model_name, device, compute_type in attempts:
        try:
            t0 = time.time()
            print(f"[whisper-only] Cargando {model_name} ({device}/{compute_type})...", flush=True)
            model = WhisperModel(model_name, device=device, compute_type=compute_type)
            load_sec = time.time() - t0
            print(f"[whisper-only] Modelo listo en {load_sec:.1f}s; transcribiendo...", flush=True)
            results = {}
            t_inf = time.time()
            for folder in folders:
                rows = []
                for item in ab.AUDITION_ITEMS:
                    aid = item["id"]
                    audio_np = ab.decode_mp3_16k(folder / f"{aid}.mp3")
                    segments, info = model.transcribe(
                        audio_np,
                        language="ja",
                        vad_filter=False,
                        beam_size=5,
                        condition_on_previous_text=False,
                    )
                    transcript = "".join(seg.text for seg in segments).strip()
                    verdict, passed = ab.evaluate_kana_transcript(aid, transcript)
                    rows.append({
                        "id": aid,
                        "expected_jp": item["jp"],
                        "transcript": transcript,
                        "kana_check": verdict,
                        "passed": passed,
                        "language_prob": round(float(info.language_probability), 3),
                    })
                    print(f"[whisper:{folder.name}] {aid:22s} -> {transcript!r} | {verdict}", flush=True)
                results[folder.name] = rows
            return {
                "model": model_name,
                "device": device,
                "compute_type": compute_type,
                "load_sec": round(load_sec, 2),
                "transcribe_sec": round(time.time() - t_inf, 2),
                "results": results,
            }
        except Exception as exc:
            last_err = exc
            print(f"[whisper-only] Falló {model_name} ({device}/{compute_type}): {exc}", flush=True)
    raise RuntimeError(f"Todos los intentos de faster-whisper fallaron: {last_err}")


def main() -> int:
    t0 = time.time()
    gpu_info = ab.check_gpu()
    dir_a = ab.OUT_ROOT / "audition-a-mao-calm"
    dir_b = ab.OUT_ROOT / "audition-b-narrator"
    dir_c = ab.OUT_ROOT / "audition-c-qwen3-or-human"

    rep_a = json.loads((dir_a / "sample_report.json").read_text(encoding="utf-8"))
    rep_b = json.loads((dir_b / "sample_report.json").read_text(encoding="utf-8"))
    rep_c = json.loads((dir_c / "sample_report.json").read_text(encoding="utf-8"))

    engine_log = ab.ENGINE_DIR / "engine.log"
    gpu_log_lines = []
    if engine_log.is_file():
        for line in engine_log.read_text(encoding="utf-8", errors="replace").splitlines():
            if any(k in line.lower() for k in ("cuda", "gpu", "directml", "onnx", "provider", "error", "warning")):
                gpu_log_lines.append(line[:240])
    gpu_log_lines = gpu_log_lines[-40:]

    whisper_report = run_whisper_resilient([dir_a, dir_b, dir_c])
    whisper_report["gpu"] = gpu_info
    whisper_report["engine_gpu_log_tail"] = gpu_log_lines
    whisper_report["options_timing"] = {
        "audition-a-mao-calm": {
            "wall_clock_sec": rep_a.get("wall_clock_sec"),
            "synth_sec": rep_a["summary"]["elapsed_sec"],
        },
        "audition-b-narrator": {
            "wall_clock_sec": rep_b.get("wall_clock_sec"),
            "synth_sec": rep_b["summary"]["elapsed_sec"],
        },
        "audition-c-qwen3-or-human": {
            "wall_clock_sec": rep_c.get("wall_clock_sec"),
            "speech_mode": rep_c.get("speech_mode"),
            "qwen3_status": rep_c.get("qwen3_status"),
        },
    }

    (ab.OUT_ROOT / "audition-whisper-verification.json").write_text(
        json.dumps(whisper_report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    if ab.TAR_OUT.exists():
        ab.TAR_OUT.unlink()
    with tarfile.open(ab.TAR_OUT, "w:gz") as tf:
        for child in sorted(ab.OUT_ROOT.iterdir()):
            tf.add(child, arcname=child.name)
    print(f"DONE: {ab.TAR_OUT} ({ab.TAR_OUT.stat().st_size / (1024*1024):.2f} MB) en {time.time()-t0:.1f}s", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
