#!/usr/bin/env python3
"""
Laboratorio empírico para eliminar artefactos en kanas de 1 sola mora con 阿井田 茂 (AivisSpeech 1.3.1).

Compara 3 estrategias sobre 11 kanas representativos (incluye vocales, h-row, partícula を,
africadas つ/ふ, líquida ら, mora nasal ん y yōon きゃ):
  - b1-calm-tuned   : 阿井田 茂 Calm (1310138977), katakana plano (accent=0), sin apóstrofe,
                      speedScale=0.80, tempoDynamicsScale=0.0, intonationScale=0.60,
                      masterización short-clip-safe (trim silencio + pad 60/110ms + norm activa).
  - b2-calm-carrier : 阿井田 茂 Calm con contexto de frase portadora '、<KANA>、' para BERT,
                      accent=0, speedScale=0.85, tempoDynamicsScale=0.0, intonationScale=0.65,
                      misma masterización short-clip-safe.
  - b3-normal-tuned : Igual que b1-calm-tuned pero con estilo ノーマル (1310138976),
                      consonantes más firmes y menos aire/susurro.

Empaqueta /content/kana_fix_lab.tar.gz con los 33 MP3 + kana_lab_report.json.
"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import sys
import tarfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

CONTENT_DIR = Path("/content")
ENGINE_DIR = CONTENT_DIR / "aivisspeech_engine"
OUT_ROOT = CONTENT_DIR / "kana_fix_lab"
TAR_OUT = CONTENT_DIR / "kana_fix_lab.tar.gz"

NARRATOR_MODEL_URL = "https://api.aivis-project.com/v1/aivm-models/47e53151-a378-46f3-abee-ce13aa07feb1/download?model_type=AIVMX"
NARRATOR_UUID = "47e53151-a378-46f3-abee-ce13aa07feb1"

# 11 kanas difíciles representativos del silabario
LAB_ITEMS: list[dict[str, Any]] = [
    {"id": "vowel-a", "jp": "あ", "kana": "ア", "exp_c": None, "exp_v": "a"},
    {"id": "vowel-u", "jp": "う", "kana": "ウ", "exp_c": None, "exp_v": "u"},
    {"id": "kana-ha", "jp": "は", "kana": "ハ", "exp_c": "h", "exp_v": "a"},
    {"id": "kana-he", "jp": "へ", "kana": "ヘ", "exp_c": "h", "exp_v": "e"},
    {"id": "kana-wo", "jp": "を", "kana": "ヲ", "exp_c": None, "exp_v": "o"},
    {"id": "kana-ke", "jp": "け", "kana": "ケ", "exp_c": "k", "exp_v": "e"},
    {"id": "kana-tsu", "jp": "つ", "kana": "ツ", "exp_c": "ts", "exp_v": "u"},
    {"id": "kana-fu", "jp": "ふ", "kana": "フ", "exp_c": "f", "exp_v": "u"},
    {"id": "kana-ra", "jp": "ら", "kana": "ラ", "exp_c": "r", "exp_v": "a"},
    {"id": "kana-n", "jp": "ん", "kana": "ン", "exp_c": None, "exp_v": "N"},
    {"id": "yoon-kya", "jp": "きゃ", "kana": "キャ", "exp_c": "ky", "exp_v": "a"},
]

STRATEGIES: list[dict[str, Any]] = [
    {
        "name": "b1-calm-tuned",
        "style_name": "Calm",
        "carrier": False,
        "speedScale": 0.80,
        "tempoDynamicsScale": 0.0,
        "intonationScale": 0.60,
        "prePhonemeLength": 0.08,
        "postPhonemeLength": 0.10,
    },
    {
        "name": "b2-calm-carrier",
        "style_name": "Calm",
        "carrier": True,
        "speedScale": 0.85,
        "tempoDynamicsScale": 0.0,
        "intonationScale": 0.65,
        "prePhonemeLength": 0.05,
        "postPhonemeLength": 0.05,
    },
    {
        "name": "b3-normal-tuned",
        "style_name": "ノーマル",
        "carrier": False,
        "speedScale": 0.80,
        "tempoDynamicsScale": 0.0,
        "intonationScale": 0.60,
        "prePhonemeLength": 0.08,
        "postPhonemeLength": 0.10,
    },
]


def log(msg: str) -> None:
    print(f"[kana-lab] {msg}", flush=True)


def import_pipe():
    if str(CONTENT_DIR) not in sys.path:
        sys.path.insert(0, str(CONTENT_DIR))
    import aivisspeech_studio_pipeline as pipe  # type: ignore[import-not-found]
    return pipe


def measure_audio_metrics(mp3_path: Path) -> dict[str, Any]:
    # silencedetect + astats + loudnorm
    out_sd = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-i", str(mp3_path),
            "-af", "silencedetect=noise=-35dB:d=0.02,astats=metadata=0:reset=0",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    ).stderr
    dur_m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", out_sd)
    dur_s = 0.0
    if dur_m:
        dur_s = int(dur_m.group(1)) * 3600 + int(dur_m.group(2)) * 60 + float(dur_m.group(3))

    sil_starts = [float(x) for x in re.findall(r"silence_start:\s*([0-9.]+)", out_sd)]
    sil_durs = [float(x) for x in re.findall(r"silence_duration:\s*([0-9.]+)", out_sd)]
    total_sil = sum(sil_durs)
    active_ms = max(0.0, (dur_s - total_sil) * 1000.0)

    peak_m = re.findall(r"Peak level dB:\s*(-?[0-9.]+)", out_sd)
    rms_m = re.findall(r"RMS level dB:\s*(-?[0-9.]+)", out_sd)
    peak_db = float(peak_m[-1]) if peak_m else None
    rms_db = float(rms_m[-1]) if rms_m else None
    crest_db = round(peak_db - rms_db, 2) if (peak_db is not None and rms_db is not None) else None

    out_ln = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-i", str(mp3_path),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    ).stderr
    ln_matches = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", out_ln, flags=re.DOTALL)
    ln = json.loads(ln_matches[-1]) if ln_matches else {}

    return {
        "duration_ms": int(round(dur_s * 1000)),
        "active_voice_ms": int(round(active_ms)),
        "silence_segments": len(sil_starts),
        "peak_db": round(peak_db, 2) if peak_db is not None else None,
        "rms_db": round(rms_db, 2) if rms_db is not None else None,
        "crest_db": crest_db,
        "lufs": float(ln.get("input_i", -99.0)),
        "true_peak_dbtp": float(ln.get("input_tp", -99.0)),
    }


def master_short_mora(pipe, raw_wav: bytes, out_mp3: Path, work_dir: Path, tag: str) -> dict[str, Any]:
    """Masterización específica para moras cortas: recorta silencio excesivo, añade pad limpio y normaliza sobre voz activa."""
    tmp_in = work_dir / f"{tag}_raw.wav"
    tmp_trim = work_dir / f"{tag}_trim.wav"
    tmp_in.write_bytes(raw_wav)
    try:
        # Paso 1: EQ cálido + trim suave de silencios extremos (-42 dB) + pad limpio 60ms inicio / 110ms fin
        pre_chain = (
            f"{pipe.EQ_CHAIN},"
            "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.025,"
            "areverse,"
            "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.035,"
            "areverse"
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp_in),
                "-af", pre_chain,
                "-ar", str(pipe.SAMPLE_RATE), "-ac", "1",
                str(tmp_trim),
            ],
            check=True,
        )

        # Medir RMS y pico del segmento de voz ya recortado (sin 700ms de silencio que engañan a loudnorm)
        stats_err = subprocess.run(
            ["ffmpeg", "-hide_banner", "-i", str(tmp_trim), "-af", "astats=metadata=0:reset=0", "-f", "null", "-"],
            capture_output=True, text=True, check=True,
        ).stderr
        rms_vals = re.findall(r"RMS level dB:\s*(-?[0-9.]+)", stats_err)
        peak_vals = re.findall(r"Peak level dB:\s*(-?[0-9.]+)", stats_err)
        rms_db = float(rms_vals[-1]) if rms_vals else -20.0
        peak_db = float(peak_vals[-1]) if peak_vals else -3.0

        # Objetivo: voz activa en ~ -16.5 dBFS RMS con techo real TP <= -1.5 dBTP (soft limit suave solo si hace falta)
        gain_db = max(-6.0, min(14.0, -16.5 - rms_db))
        # Si la ganancia empuja el pico por encima de -1.8 dB, usar compresión suave + alimiter transparente
        trim_dur = pipe.probe_duration_sec(tmp_trim)
        total_dur = trim_dur + 0.060 + 0.110
        fade_out_st = max(0.0, total_dur - 0.025)

        if peak_db + gain_db > -1.8:
            dyn_filter = (
                f"volume={gain_db:.2f}dB,"
                "acompressor=threshold=-14dB:ratio=2.5:attack=5:release=60:makeup=1,"
                "alimiter=limit=0.8128:attack=2:release=40:level=disabled"
            )
        else:
            dyn_filter = f"volume={gain_db:.2f}dB"

        final_chain = (
            f"{dyn_filter},"
            "adelay=60:all=1,apad=pad_dur=0.110,"
            "afade=t=in:st=0:d=0.008,"
            f"afade=t=out:st={fade_out_st:.4f}:d=0.025"
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp_trim),
                "-af", final_chain,
                "-ar", str(pipe.SAMPLE_RATE), "-ac", "1",
                "-c:a", "libmp3lame", "-b:a", pipe.MP3_BITRATE,
                str(out_mp3),
            ],
            check=True,
        )
        metrics = measure_audio_metrics(out_mp3)
        metrics["trim_voice_ms"] = int(round(trim_dur * 1000))
        metrics["applied_gain_db"] = round(gain_db, 2)
        metrics["size_bytes"] = out_mp3.stat().st_size
        return metrics
    finally:
        tmp_in.unlink(missing_ok=True)
        tmp_trim.unlink(missing_ok=True)


def synth_lab_item(pipe, item: dict[str, Any], strat: dict[str, Any], speaker_id: int) -> tuple[bytes, dict[str, Any]]:
    kana = item["kana"]
    query_text = f"、{kana}、" if strat["carrier"] else kana

    params = urllib.parse.urlencode({"text": query_text, "speaker": speaker_id})
    query = pipe.http_json("POST", f"{pipe.ENGINE_BASE}/audio_query?{params}", timeout=120)

    # En modo sin carrier, consultar /accent_phrases con apóstrofe (requerido por AquesTalk)
    # y mantener accent >= 1 (AivisSpeech devuelve 422 si accent == 0).
    if not strat["carrier"]:
        ap_params = urllib.parse.urlencode({"text": f"{kana}'", "speaker": speaker_id, "is_kana": "true"})
        try:
            phrases = pipe.http_json("POST", f"{pipe.ENGINE_BASE}/accent_phrases?{ap_params}", timeout=60)
            if isinstance(phrases, list) and phrases and phrases[0].get("moras"):
                query["accent_phrases"] = phrases
        except Exception as exc:
            log(f"Aviso /accent_phrases ({kana}'): {exc}; usando AudioQuery katakana.")

    # Asegurar accent >= 1 y des-ensordecer vocales mayúsculas
    target_moras = []
    for phrase in (query.get("accent_phrases") or []):
        orig_acc = phrase.get("accent", 1)
        phrase["accent"] = max(1, int(orig_acc))
        phrase["is_interrogative"] = False
        for m in (phrase.get("moras") or []):
            v = m.get("vowel")
            if isinstance(v, str) and v in ("A", "I", "U", "E", "O"):
                m["vowel"] = v.lower()
            if m.get("text") not in ("、", "。", ",", ".", " "):
                target_moras.append({"text": m.get("text"), "consonant": m.get("consonant"), "vowel": m.get("vowel")})

    # Validación fonética estricta sobre la mora principal
    if not target_moras:
        raise RuntimeError(f"{item['id']} ({strat['name']}): sin moras útiles en {query.get('accent_phrases')}")
    m0 = target_moras[0]
    if item["id"] in ("kana-ha", "kana-he", "kana-ke", "kana-tsu", "kana-fu"):
        if m0["consonant"] != item["exp_c"] or m0["vowel"] != item["exp_v"]:
            raise RuntimeError(
                f"ASERCION FONETICA FALLIDA {item['id']} ({strat['name']}): "
                f"esperado ({item['exp_c']!r}, {item['exp_v']!r}), got ({m0['consonant']!r}, {m0['vowel']!r})"
            )

    query["speedScale"] = strat["speedScale"]
    query["tempoDynamicsScale"] = strat["tempoDynamicsScale"]
    query["intonationScale"] = strat["intonationScale"]
    query["prePhonemeLength"] = strat["prePhonemeLength"]
    query["postPhonemeLength"] = strat["postPhonemeLength"]

    synth_params = urllib.parse.urlencode({"speaker": speaker_id})
    try:
        wav_bytes = pipe.http_bytes("POST", f"{pipe.ENGINE_BASE}/synthesis?{synth_params}", body=query, timeout=180)
    except urllib.error.HTTPError as exc:
        body_err = exc.read().decode("utf-8", errors="replace")[:800]
        raise RuntimeError(f"/synthesis HTTP {exc.code} para {item['id']} ({strat['name']}): {body_err}") from exc
    return wav_bytes, {"query_text": query_text, "moras": target_moras, "accent": query["accent_phrases"][0]["accent"]}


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


def run_whisper_check(strat_dirs: dict[str, Path]) -> dict[str, list[dict[str, Any]]]:
    log("Instalando faster-whisper (si falta)...")
    try:
        import faster_whisper  # noqa: F401
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "faster-whisper"], check=True)
    from faster_whisper import WhisperModel

    # En Colab CUDA 13 ctranslate2 pide libcublas.so.12; ir directo a cpu/int8 para 33 clips cortos (< 30 s)
    t0 = time.time()
    log("Cargando WhisperModel('large-v3-turbo', device='cpu', compute_type='int8')...")
    model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
    log(f"Whisper cargado en {time.time() - t0:.1f}s")

    out: dict[str, list[dict[str, Any]]] = {}
    for sname, sdir in strat_dirs.items():
        rows = []
        for item in LAB_ITEMS:
            mp3_path = sdir / f"{item['id']}.mp3"
            audio_np = decode_mp3_16k(mp3_path)
            segments, _ = model.transcribe(
                audio_np,
                language="ja",
                vad_filter=False,
                beam_size=5,
                condition_on_previous_text=False,
            )
            transcript = "".join(seg.text for seg in segments).strip()
            has_glottal = "っ" in transcript or "ッ" in transcript or "!" in transcript
            rows.append({
                "id": item["id"],
                "expected": item["jp"],
                "transcript": transcript,
                "glottal_flag": has_glottal,
            })
            log(f"[whisper:{sname}] {item['id']:10s} ({item['jp']}) -> {transcript!r} {'[GLOTTAL]' if has_glottal else ''}")
        out[sname] = rows
    return out


def main() -> int:
    pipe = import_pipe()
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    work_dir = OUT_ROOT / "_tmp"
    work_dir.mkdir(parents=True, exist_ok=True)

    pipe.ensure_system_tools()
    binary = pipe.bootstrap_engine(ENGINE_DIR)
    proc = pipe.start_engine(binary, ENGINE_DIR / "engine.log", use_gpu=True)
    try:
        # Instalar 阿井田 茂 solo si no está ya cargado y descubrir sus speaker_id reales
        try:
            voice_calm = pipe.discover_voice(None, None, speaker_name="阿井田 茂", style_name="Calm")
        except RuntimeError:
            voice_calm = pipe.discover_voice(None, NARRATOR_MODEL_URL, speaker_name="阿井田 茂", style_name="Calm")
        voice_normal = pipe.discover_voice(None, None, speaker_name="阿井田 茂", style_name="ノーマル")
        style_ids = {
            "Calm": voice_calm["speaker_id"],
            "ノーマル": voice_normal["speaker_id"],
        }
        log(f"IDs verificados 阿井田 茂: {style_ids}")

        report: dict[str, Any] = {
            "model_name": "阿井田 茂",
            "model_uuid": NARRATOR_UUID,
            "license": "ACML 1.0",
            "style_ids": style_ids,
            "strategies": {},
        }
        strat_dirs: dict[str, Path] = {}

        for strat in STRATEGIES:
            sname = strat["name"]
            sdir = OUT_ROOT / sname
            sdir.mkdir(parents=True, exist_ok=True)
            strat_dirs[sname] = sdir
            speaker_id = style_ids[strat["style_name"]]
            t0 = time.time()
            clips = []
            for item in LAB_ITEMS:
                wav_bytes, ph = synth_lab_item(pipe, item, strat, speaker_id)
                out_mp3 = sdir / f"{item['id']}.mp3"
                metrics = master_short_mora(pipe, wav_bytes, out_mp3, work_dir, f"{sname}_{item['id']}")
                clips.append({
                    "id": item["id"],
                    "jp": item["jp"],
                    "kana": item["kana"],
                    "file": f"{item['id']}.mp3",
                    "file_sha256": hashlib.sha256(out_mp3.read_bytes()).hexdigest(),
                    "phonetics": ph,
                    **metrics,
                })
                log(
                    f"[{sname}] {item['id']:10s} active={metrics['active_voice_ms']:3d}ms "
                    f"trim={metrics['trim_voice_ms']:3d}ms total={metrics['duration_ms']:3d}ms "
                    f"LUFS={metrics['lufs']:.2f} TP={metrics['true_peak_dbtp']:.2f} crest={metrics['crest_db']}"
                )
            report["strategies"][sname] = {
                "config": strat,
                "speaker_id": speaker_id,
                "elapsed_sec": round(time.time() - t0, 2),
                "clips": clips,
            }

        whisper_out = run_whisper_check(strat_dirs)
        report["whisper"] = whisper_out

        # Resumen comparativo por estrategia
        summary = {}
        for sname, sdata in report["strategies"].items():
            clips = sdata["clips"]
            w_rows = {r["id"]: r for r in whisper_out[sname]}
            glottals = sum(1 for r in w_rows.values() if r["glottal_flag"])
            avg_lufs = sum(c["lufs"] for c in clips if -70 < c["lufs"] < 0) / max(1, sum(1 for c in clips if -70 < c["lufs"] < 0))
            avg_active = sum(c["active_voice_ms"] for c in clips) / len(clips)
            max_tp = max(c["true_peak_dbtp"] for c in clips)
            summary[sname] = {
                "elapsed_sec": sdata["elapsed_sec"],
                "avg_active_ms": round(avg_active, 1),
                "avg_lufs": round(avg_lufs, 2),
                "max_tp_dbtp": round(max_tp, 2),
                "glottal_flags": glottals,
            }
        report["summary"] = summary
        log(f"RESUMEN: {json.dumps(summary, ensure_ascii=False)}")

        (OUT_ROOT / "kana_lab_report.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
        if proc is not None and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=15)
            except subprocess.TimeoutExpired:
                proc.kill()

    if TAR_OUT.exists():
        TAR_OUT.unlink()
    with tarfile.open(TAR_OUT, "w:gz") as tf:
        for child in sorted(OUT_ROOT.iterdir()):
            tf.add(child, arcname=child.name)
    log(f"Empaquetado listo: {TAR_OUT} ({TAR_OUT.stat().st_size / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
