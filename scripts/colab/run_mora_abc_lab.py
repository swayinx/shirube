#!/usr/bin/env python3
"""
Laboratorio A/B/C en Colab para resolver las 11 moras aisladas difíciles:
  あ う は へ を け つ ふ ら ん きゃ

Candidatas (gasto $0, licencias libres):
  - m1-human-ccby4    : Humano nativo real (arsalan-anwari/kana-sounds, CC BY 4.0)
  - m2a-vv-aoyama84   : VOICEVOX 0.26.2 青山龍星 · しっとり (speaker_id=84, is_kana=true, accent=0)
  - m2b-vv-kenzaki21  : VOICEVOX 0.26.2 剣崎雌雄 · ノーマル (speaker_id=21, is_kana=true, accent=0)
  - m2c-vv-nemo       : Opcional, solo si algún speaker Nemo masculino existe en /speakers
  - m3-aida-carrier-cut: AivisSpeech 1.3.1 阿井田 茂 · Calm (1310138977) en frase portadora
                        '次は、KANA、です。' + forced alignment (torchaudio MMS_FA) / recorte

Empaqueta /content/mora_abc_lab.tar.gz con todos los MP3 y mora_abc_report.json.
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
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

CONTENT_DIR = Path("/content")
OUT_ROOT = CONTENT_DIR / "mora_abc_lab"
TAR_OUT = CONTENT_DIR / "mora_abc_lab.tar.gz"
AIVIS_ENGINE_DIR = CONTENT_DIR / "aivisspeech_engine"
VV_ENGINE_DIR = CONTENT_DIR / "voicevox_engine"
VV_VERSION = "0.26.2"
VV_URL = (
    "https://github.com/VOICEVOX/voicevox_engine/releases/download/"
    f"{VV_VERSION}/voicevox_engine-linux-cpu-x64-{VV_VERSION}.7z.001"
)
VV_HOST = "127.0.0.1"
VV_PORT = 50021
VV_BASE = f"http://{VV_HOST}:{VV_PORT}"

NARRATOR_MODEL_URL = "https://api.aivis-project.com/v1/aivm-models/47e53151-a378-46f3-abee-ce13aa07feb1/download?model_type=AIVMX"
NARRATOR_UUID = "47e53151-a378-46f3-abee-ce13aa07feb1"

HF_BASE = "https://huggingface.co/datasets/arsalan-anwari/kana-sounds/resolve/main"

# 11 moras difíciles con ruta verificada en arsalan-anwari/kana-sounds y tokens romaji para MMS_FA
LAB_ITEMS: list[dict[str, Any]] = [
    {"id": "vowel-a", "jp": "あ", "kana": "ア", "romaji": "a", "hf_path": "audio/seion/a.mp3", "exp_c": None, "exp_v": "a"},
    {"id": "vowel-u", "jp": "う", "kana": "ウ", "romaji": "u", "hf_path": "audio/seion/u.mp3", "exp_c": None, "exp_v": "u"},
    {"id": "kana-ha", "jp": "は", "kana": "ハ", "romaji": "ha", "hf_path": "audio/seion/ha.mp3", "exp_c": "h", "exp_v": "a"},
    {"id": "kana-he", "jp": "へ", "kana": "ヘ", "romaji": "he", "hf_path": "audio/seion/he.mp3", "exp_c": "h", "exp_v": "e"},
    {"id": "kana-wo", "jp": "を", "kana": "ヲ", "romaji": "o", "hf_path": "audio/seion/wo.mp3", "exp_c": None, "exp_v": "o"},
    {"id": "kana-ke", "jp": "け", "kana": "ケ", "romaji": "ke", "hf_path": "audio/seion/ke.mp3", "exp_c": "k", "exp_v": "e"},
    {"id": "kana-tsu", "jp": "つ", "kana": "ツ", "romaji": "tsu", "hf_path": "audio/seion/tsu.mp3", "exp_c": "ts", "exp_v": "u"},
    {"id": "kana-fu", "jp": "ふ", "kana": "フ", "romaji": "fu", "hf_path": "audio/seion/fu.mp3", "exp_c": "f", "exp_v": "u"},
    {"id": "kana-ra", "jp": "ら", "kana": "ラ", "romaji": "ra", "hf_path": "audio/seion/ra.mp3", "exp_c": "r", "exp_v": "a"},
    {"id": "kana-n", "jp": "ん", "kana": "ン", "romaji": "n", "hf_path": "audio/seion/n.mp3", "exp_c": None, "exp_v": "N"},
    {"id": "yoon-kya", "jp": "きゃ", "kana": "キャ", "romaji": "kya", "hf_path": "audio/yoon/kya.mp3", "exp_c": "ky", "exp_v": "a"},
]

VV_TARGET_VOWEL_LEN = 0.26
VV_PRE_PHONEME = 0.08
VV_POST_PHONEME = 0.10


def log(msg: str) -> None:
    print(f"[mora-abc] {msg}", flush=True)


def import_pipe():
    if str(CONTENT_DIR) not in sys.path:
        sys.path.insert(0, str(CONTENT_DIR))
    import aivisspeech_studio_pipeline as pipe  # type: ignore[import-not-found]
    return pipe


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def stop_proc(proc: subprocess.Popen[bytes] | None, name: str) -> None:
    if proc is None or proc.poll() is not None:
        return
    log(f"Deteniendo {name}...")
    proc.terminate()
    try:
        proc.wait(timeout=15)
    except subprocess.TimeoutExpired:
        proc.kill()


# ==============================================================================
# M1: Humano nativo real (CC BY 4.0, Hugging Face arsalan-anwari/kana-sounds)
# ==============================================================================
def run_m1_human(pipe, work_dir: Path) -> dict[str, Any]:
    cid = "m1-human-ccby4"
    out_dir = OUT_ROOT / cid
    dl_dir = work_dir / "hf_raw"
    out_dir.mkdir(parents=True, exist_ok=True)
    dl_dir.mkdir(parents=True, exist_ok=True)

    t0 = time.time()
    clips: list[dict[str, Any]] = []
    for item in LAB_ITEMS:
        url = f"{HF_BASE}/{item['hf_path']}"
        raw_mp3 = dl_dir / f"{item['id']}.mp3"
        req = urllib.request.Request(url, headers={"User-Agent": pipe.USER_AGENT})
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw_mp3.write_bytes(resp.read())
        out_mp3 = out_dir / f"{item['id']}.mp3"
        metrics = pipe.master_audio_file(raw_mp3, out_mp3, work_dir, f"{cid}_{item['id']}")
        clips.append({
            "id": item["id"],
            "jp": item["jp"],
            "kana": item["kana"],
            "file": f"{item['id']}.mp3",
            "source_url": url,
            "file_sha256": sha256_file(out_mp3),
            **metrics,
        })
        log(
            f"[{cid}] {item['id']:10s} active={metrics['active_voice_ms']:3d}ms "
            f"total={metrics['duration_ms']:3d}ms LUFS={metrics['lufs']:.2f} "
            f"TP={metrics['true_peak_dbtp']:.2f}"
        )

    return {
        "id": cid,
        "label": "M1: Humano nativo (CC BY 4.0)",
        "engine": "human-recording",
        "source": "Hugging Face arsalan-anwari/kana-sounds (FUN Japanese Learning)",
        "license": "CC BY 4.0",
        "attribution": "Kana Sounds by arsalan-anwari (audio original de FUN Japanese Learning), licencia CC BY 4.0.",
        "elapsed_sec": round(time.time() - t0, 2),
        "clips": clips,
    }


# ==============================================================================
# M2: VOICEVOX Engine 0.26.2 (青山龍星 84, 剣崎雌雄 21, opcional Nemo masculino)
# ==============================================================================
def bootstrap_voicevox(pipe) -> Path:
    VV_ENGINE_DIR.mkdir(parents=True, exist_ok=True)
    for cand in (
        VV_ENGINE_DIR / "run",
        VV_ENGINE_DIR / "linux-cpu-x64" / "run",
    ):
        if cand.is_file():
            os.chmod(cand, os.stat(cand).st_mode | 0o111)
            log(f"VOICEVOX Engine ya extraído: {cand}")
            return cand

    for found in VV_ENGINE_DIR.rglob("run"):
        if found.is_file() and found.parent.name in ("linux-cpu-x64", "voicevox_engine", VV_ENGINE_DIR.name):
            os.chmod(found, os.stat(found).st_mode | 0o111)
            return found

    archive = VV_ENGINE_DIR / f"voicevox_engine-linux-cpu-x64-{VV_VERSION}.7z.001"
    if not archive.is_file() or archive.stat().st_size < 100_000_000:
        log(f"Descargando VOICEVOX Engine {VV_VERSION} desde GitHub Releases...")
        urllib.request.urlretrieve(VV_URL, archive)
        log(f"Descarga VOICEVOX completa: {archive.stat().st_size / (1024 * 1024):.1f} MB")

    log("Extrayendo VOICEVOX Engine 7z...")
    pipe.run_cmd(["7z", "x", "-y", str(archive), f"-o{VV_ENGINE_DIR}"])
    for found in VV_ENGINE_DIR.rglob("run"):
        if found.is_file() and "linux-cpu" in str(found.parent):
            os.chmod(found, os.stat(found).st_mode | 0o111)
            log(f"Binario VOICEVOX listo: {found}")
            return found
    raise RuntimeError(f"No se encontró el binario 'run' de VOICEVOX en {VV_ENGINE_DIR}")


def start_voicevox(pipe, binary: Path) -> subprocess.Popen[bytes] | None:
    try:
        ver = pipe.http_json("GET", f"{VV_BASE}/version", timeout=2)
        log(f"Reutilizando VOICEVOX Engine activo ({ver})")
        return None
    except Exception:
        pass

    log_path = VV_ENGINE_DIR / "voicevox.log"
    cmd = [str(binary), "--host", VV_HOST, "--port", str(VV_PORT)]
    log(f"Levantando VOICEVOX: {' '.join(cmd)}")
    proc = subprocess.Popen(cmd, cwd=str(binary.parent), stdout=log_path.open("wb"), stderr=subprocess.STDOUT)
    deadline = time.time() + 180
    last_err: Exception | None = None
    while time.time() < deadline:
        try:
            ver = pipe.http_json("GET", f"{VV_BASE}/version", timeout=5)
            log(f"VOICEVOX Engine activo (version={ver})")
            return proc
        except Exception as exc:
            last_err = exc
            time.sleep(2)
    stop_proc(proc, "VOICEVOX")
    raise TimeoutError(f"VOICEVOX Engine no respondió en 180s: {last_err}")


def synth_voicevox_mora(pipe, item: dict[str, Any], speaker_id: int) -> tuple[bytes, dict[str, Any]]:
    kana = item["kana"]
    params = urllib.parse.urlencode({"text": kana, "speaker": speaker_id})
    query = pipe.http_json("POST", f"{VV_BASE}/audio_query?{params}", timeout=60)

    # Obtener accent_phrases vía katakana is_kana=true (probar sin y con apóstrofe)
    explicit_phrases = None
    for cand in (f"{kana}'", kana):
        ap_params = urllib.parse.urlencode({"text": cand, "speaker": speaker_id, "is_kana": "true"})
        try:
            phrases = pipe.http_json("POST", f"{VV_BASE}/accent_phrases?{ap_params}", timeout=60)
            if isinstance(phrases, list) and phrases and phrases[0].get("moras"):
                explicit_phrases = phrases
                break
        except urllib.error.HTTPError as exc:
            if exc.code in (400, 422):
                continue
            raise
    if explicit_phrases is not None:
        query["accent_phrases"] = explicit_phrases

    phrases = query.get("accent_phrases") or []
    if not phrases or not phrases[0].get("moras"):
        raise RuntimeError(f"VOICEVOX AudioQuery sin moras para {item['id']} (speaker={speaker_id})")

    # Intentar accent=0 (tono plano). En VOICEVOX 0.26.2 Pydantic puede exigir accent>=1;
    # si devuelve 422, usar accent=1 con pitch plano (intonationScale=0.0) o valor de mora uniforme.
    phrases[0]["accent"] = 0
    phrases[0]["is_interrogative"] = False

    moras = phrases[0]["moras"]
    for mora in moras:
        v = mora.get("vowel")
        if isinstance(v, str) and v in ("A", "I", "U", "E", "O"):
            mora["vowel"] = v.lower()
        mora["vowel_length"] = VV_TARGET_VOWEL_LEN
        if mora.get("consonant") is not None and mora.get("consonant_length") is not None:
            mora["consonant_length"] = max(0.055, float(mora["consonant_length"]))

    m0 = moras[0]
    if item["id"] in ("kana-ha", "kana-he", "kana-ke", "kana-tsu", "kana-fu", "kana-ra", "kana-wo"):
        if m0.get("consonant") != item["exp_c"] or m0.get("vowel") != item["exp_v"]:
            raise RuntimeError(
                f"ASERCION FONETICA VOICEVOX FALLIDA {item['id']} (speaker={speaker_id}): "
                f"esperado ({item['exp_c']!r}, {item['exp_v']!r}), got ({m0.get('consonant')!r}, {m0.get('vowel')!r})"
            )

    query["speedScale"] = 1.0
    query["pitchScale"] = 0.0
    query["intonationScale"] = 0.90
    query["prePhonemeLength"] = VV_PRE_PHONEME
    query["postPhonemeLength"] = VV_POST_PHONEME

    synth_params = urllib.parse.urlencode({"speaker": speaker_id})
    used_accent = 0
    try:
        wav_bytes = pipe.http_bytes("POST", f"{VV_BASE}/synthesis?{synth_params}", body=query, timeout=120)
    except urllib.error.HTTPError as exc:
        if exc.code == 422:
            err_body = exc.read().decode("utf-8", errors="replace")[:300]
            log(f"Aviso VOICEVOX /synthesis 422 con accent=0 ({item['id']}): {err_body}; reintentando con accent=1 plano.")
            used_accent = 1
            phrases[0]["accent"] = 1
            query["intonationScale"] = 0.0
            # Tono plano explícito a partir de pitch existente (evita caída glotal al final)
            ref_pitch = next((float(m["pitch"]) for m in moras if float(m.get("pitch") or 0.0) > 0.0), 4.8)
            for m in moras:
                m["pitch"] = ref_pitch
            wav_bytes = pipe.http_bytes("POST", f"{VV_BASE}/synthesis?{synth_params}", body=query, timeout=120)
        else:
            raise
    ph = {
        "accent": used_accent,
        "vowel_length": VV_TARGET_VOWEL_LEN,
        "intonationScale": query["intonationScale"],
        "moras": [{"text": m.get("text"), "consonant": m.get("consonant"), "vowel": m.get("vowel"), "pitch": m.get("pitch")} for m in moras],
    }
    return wav_bytes, ph


def run_m2_voicevox(pipe, work_dir: Path) -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
    binary = bootstrap_voicevox(pipe)
    proc = start_voicevox(pipe, binary)
    candidates: dict[str, dict[str, Any]] = {}
    vv_meta: dict[str, Any] = {"version": VV_VERSION, "nemo_found": False, "nemo_speakers": []}
    try:
        vv_meta["version"] = str(pipe.http_json("GET", f"{VV_BASE}/version", timeout=10))
        speakers = pipe.http_json("GET", f"{VV_BASE}/speakers", timeout=30)
        flat: list[dict[str, Any]] = []
        for sp in speakers:
            name = str(sp.get("name", ""))
            for st in sp.get("styles", []):
                flat.append({"speaker_name": name, "style_name": str(st.get("name", "")), "speaker_id": int(st["id"])})
        nemo_list = [s for s in flat if "nemo" in s["speaker_name"].lower() or "男性" in s["speaker_name"]]
        vv_meta["nemo_speakers"] = nemo_list
        vv_meta["nemo_found"] = bool(nemo_list)

        targets = [
            {
                "id": "m2a-vv-aoyama84",
                "label": "M2a: 青山龍星 · しっとり (84)",
                "speaker_id": 84,
                "attribution": "VOICEVOX:青山龍星 (uso libre con atribución obligatoria).",
            },
            {
                "id": "m2b-vv-kenzaki21",
                "label": "M2b: 剣崎雌雄 · ノーマル (21)",
                "speaker_id": 21,
                "attribution": "VOICEVOX:剣崎雌雄 (uso libre con atribución obligatoria).",
            },
        ]
        # Si Nemo masculino estuviera presente, añadirlo como M2c
        if nemo_list:
            male_nemo = [s for s in nemo_list if "男性" in s["speaker_name"]] or nemo_list
            s0 = male_nemo[0]
            targets.append({
                "id": "m2c-vv-nemo",
                "label": f"M2c: {s0['speaker_name']} · {s0['style_name']} ({s0['speaker_id']})",
                "speaker_id": s0["speaker_id"],
                "attribution": f"VOICEVOX Nemo:{s0['speaker_name']} (uso libre con atribución obligatoria).",
            })
        else:
            log("VOICEVOX Nemo masculino no está incluido en el engine estándar 0.26.2; omitiendo M2c.")

        available_ids = {s["speaker_id"]: s for s in flat}
        for tgt in targets:
            sid = tgt["speaker_id"]
            if sid not in available_ids:
                log(f"ADVERTENCIA: speaker_id={sid} no disponible en VOICEVOX {vv_meta['version']}.")
                continue
            sp_info = available_ids[sid]
            cid = tgt["id"]
            out_dir = OUT_ROOT / cid
            out_dir.mkdir(parents=True, exist_ok=True)
            t0 = time.time()
            clips: list[dict[str, Any]] = []
            for item in LAB_ITEMS:
                wav_bytes, ph = synth_voicevox_mora(pipe, item, sid)
                out_mp3 = out_dir / f"{item['id']}.mp3"
                metrics = pipe.master_to_mp3(wav_bytes, out_mp3, work_dir, f"{cid}_{item['id']}")
                clips.append({
                    "id": item["id"],
                    "jp": item["jp"],
                    "kana": item["kana"],
                    "file": f"{item['id']}.mp3",
                    "file_sha256": sha256_file(out_mp3),
                    "phonetics": ph,
                    **metrics,
                })
                log(
                    f"[{cid}] {item['id']:10s} active={metrics['active_voice_ms']:3d}ms "
                    f"total={metrics['duration_ms']:3d}ms LUFS={metrics['lufs']:.2f} "
                    f"TP={metrics['true_peak_dbtp']:.2f}"
                )
            candidates[cid] = {
                "id": cid,
                "label": tgt["label"],
                "engine": f"VOICEVOX {vv_meta['version']}",
                "speaker_id": sid,
                "speaker_name": f"{sp_info['speaker_name']} · {sp_info['style_name']}",
                "license": f"VOICEVOX Terms (libre con atribución: {sp_info['speaker_name']})",
                "attribution": tgt["attribution"],
                "elapsed_sec": round(time.time() - t0, 2),
                "clips": clips,
            }
    finally:
        stop_proc(proc, "VOICEVOX")
    return candidates, vv_meta


# ==============================================================================
# M3: 阿井田 茂 · Calm (1310138977) en frase portadora + alineación / recorte
# ==============================================================================
def try_init_mms_fa():
    try:
        import torch
        import torchaudio

        bundle = torchaudio.pipelines.MMS_FA
        device = "cuda" if torch.cuda.is_available() else "cpu"
        model = bundle.get_model().to(device).eval()
        labels = bundle.get_labels()
        tokenizer = bundle.get_tokenizer()
        aligner = bundle.get_aligner()
        log(f"torchaudio MMS_FA cargado en {device}")
        return {
            "torch": torch,
            "bundle": bundle,
            "model": model,
            "labels": labels,
            "tokenizer": tokenizer,
            "aligner": aligner,
            "device": device,
        }
    except Exception as exc:
        log(f"Aviso: MMS_FA no disponible ({exc}); se usará segmentación por pausas/energía.")
        return None


def align_carrier_mms_fa(mms, wav_path: Path, mora_romaji: str) -> tuple[float, float] | None:
    if mms is None:
        return None
    try:
        import numpy as np

        torch = mms["torch"]
        sr = int(mms["bundle"].sample_rate)
        raw = subprocess.check_output(
            [
                "ffmpeg", "-nostdin", "-threads", "0", "-i", str(wav_path),
                "-f", "f32le", "-ac", "1", "-acodec", "pcm_f32le", "-ar", str(sr), "-",
            ],
            stderr=subprocess.DEVNULL,
        )
        waveform = torch.from_numpy(np.frombuffer(raw, dtype=np.float32).copy()).unsqueeze(0).to(mms["device"])
        transcript = ["tsugi", "wa", mora_romaji, "desu"]
        tokens = mms["tokenizer"](transcript)
        with torch.inference_mode():
            emission, _ = mms["model"](waveform)
        token_spans = mms["aligner"](emission[0], tokens)
        if len(token_spans) != 4 or not token_spans[2]:
            return None
        num_frames = emission.size(1)
        ratio = waveform.size(1) / num_frames / sr
        mora_spans = token_spans[2]
        start_s = mora_spans[0].start * ratio
        end_s = mora_spans[-1].end * ratio
        if end_s - start_s < 0.04 or end_s - start_s > 0.90:
            return None
        return max(0.0, start_s - 0.018), end_s + 0.022
    except Exception as exc:
        log(f"Aviso MMS_FA ({mora_romaji}): {exc}")
        return None


def align_carrier_energy(wav_path: Path) -> tuple[float, float] | None:
    """Fallback robusto: aprovecha las 2 pausas de '次は、KANA、です。' para aislar el tramo central."""
    import numpy as np

    sr = 16000
    raw = subprocess.check_output(
        [
            "ffmpeg", "-nostdin", "-threads", "0", "-i", str(wav_path),
            "-f", "f32le", "-ac", "1", "-acodec", "pcm_f32le", "-ar", str(sr), "-",
        ],
        stderr=subprocess.DEVNULL,
    )
    sig = np.frombuffer(raw, dtype=np.float32)
    if sig.size < sr * 0.4:
        return None
    win = int(sr * 0.015)
    hop = int(sr * 0.005)
    rms = np.array([
        float(np.sqrt(np.mean(sig[i:i + win] ** 2) + 1e-12))
        for i in range(0, len(sig) - win, hop)
    ])
    peak = float(np.max(rms)) if rms.size else 1.0
    thresh = max(peak * 0.08, 0.008)
    active = rms >= thresh

    # Unir huecos muy breves (< 45 ms) dentro de una misma sílaba/palabra
    gap_frames = int(0.045 / 0.005)
    segments: list[list[int]] = []
    i = 0
    while i < len(active):
        if active[i]:
            j = i
            while j < len(active) and active[j]:
                j += 1
            if segments and (i - segments[-1][1]) <= gap_frames:
                segments[-1][1] = j
            else:
                segments.append([i, j])
            i = j
        else:
            i += 1

    # Filtrar ruidos mínimos (< 50 ms)
    segments = [s for s in segments if (s[1] - s[0]) * 0.005 >= 0.050]
    if len(segments) >= 3:
        # El segmento central entre '次は' y 'です'
        mid = segments[1] if len(segments) == 3 else segments[len(segments) // 2]
        start_s = max(0.0, mid[0] * 0.005 - 0.015)
        end_s = min(len(sig) / sr, mid[1] * 0.005 + 0.020)
        return start_s, end_s
    return None


def synth_aida_carrier(pipe, item: dict[str, Any], speaker_id: int) -> tuple[bytes, dict[str, Any]]:
    kana = item["kana"]
    text = f"次は、{kana}、です。"
    params = urllib.parse.urlencode({"text": text, "speaker": speaker_id})
    query = pipe.http_json("POST", f"{pipe.ENGINE_BASE}/audio_query?{params}", timeout=120)

    # Confirmar si la frase central se convirtió al fonema esperado; si no, reemplazar esa frase con is_kana=true
    phrases = query.get("accent_phrases") or []
    central_idx = None
    for idx, ph in enumerate(phrases):
        moras = ph.get("moras") or []
        m_text = "".join(str(m.get("text") or "") for m in moras)
        if kana in m_text or (item["jp"] in m_text and idx > 0):
            central_idx = idx
            break
    if central_idx is None and len(phrases) >= 3:
        central_idx = 1

    if central_idx is not None:
        m_list = phrases[central_idx].get("moras") or []
        if m_list:
            m0 = m_list[0]
            if (
                item["id"] in ("kana-ha", "kana-he", "kana-ke", "kana-tsu", "kana-fu", "kana-ra", "kana-wo")
                and (m0.get("consonant") != item["exp_c"] or m0.get("vowel") != item["exp_v"])
            ):
                ap_params = urllib.parse.urlencode({"text": f"{kana}'", "speaker": speaker_id, "is_kana": "true"})
                try:
                    rep = pipe.http_json("POST", f"{pipe.ENGINE_BASE}/accent_phrases?{ap_params}", timeout=60)
                    if isinstance(rep, list) and rep and rep[0].get("moras"):
                        rep[0]["pause_mora"] = phrases[central_idx].get("pause_mora")
                        phrases[central_idx] = rep[0]
                except Exception as exc:
                    log(f"Aviso reemplazo frase central M3 ({item['id']}): {exc}")
        # Des-ensordecer vocales mayúsculas en la frase central
        for m in (phrases[central_idx].get("moras") or []):
            v = m.get("vowel")
            if isinstance(v, str) and v in ("A", "I", "U", "E", "O"):
                m["vowel"] = v.lower()

    query["speedScale"] = 0.92
    query["tempoDynamicsScale"] = 0.85
    query["intonationScale"] = 0.90
    query["prePhonemeLength"] = 0.10
    query["postPhonemeLength"] = 0.12

    synth_params = urllib.parse.urlencode({"speaker": speaker_id})
    wav_bytes = pipe.http_bytes("POST", f"{pipe.ENGINE_BASE}/synthesis?{synth_params}", body=query, timeout=180)
    return wav_bytes, {"carrier_text": text, "central_idx": central_idx, "phrase_count": len(phrases)}


def run_m3_aida_carrier(pipe, work_dir: Path) -> dict[str, Any]:
    cid = "m3-aida-carrier-cut"
    out_dir = OUT_ROOT / cid
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_dir = work_dir / "m3_carriers"
    raw_dir.mkdir(parents=True, exist_ok=True)

    mms = try_init_mms_fa()
    has_cuda = False
    try:
        import torch
        has_cuda = bool(torch.cuda.is_available())
    except Exception:
        has_cuda = False
    binary = pipe.bootstrap_engine(AIVIS_ENGINE_DIR)
    proc = pipe.start_engine(binary, AIVIS_ENGINE_DIR / "engine.log", use_gpu=has_cuda)
    t0 = time.time()
    clips: list[dict[str, Any]] = []
    try:
        try:
            voice = pipe.discover_voice(None, None, speaker_name="阿井田 茂", style_name="Calm")
        except RuntimeError:
            voice = pipe.discover_voice(None, NARRATOR_MODEL_URL, speaker_name="阿井田 茂", style_name="Calm")
        speaker_id = int(voice["speaker_id"])

        for item in LAB_ITEMS:
            wav_bytes, ph = synth_aida_carrier(pipe, item, speaker_id)
            carrier_wav = raw_dir / f"{item['id']}_carrier.wav"
            cut_wav = raw_dir / f"{item['id']}_cut.wav"
            carrier_wav.write_bytes(wav_bytes)

            bounds = align_carrier_mms_fa(mms, carrier_wav, item["romaji"])
            method = "mms_fa"
            if bounds is None:
                bounds = align_carrier_energy(carrier_wav)
                method = "energy_pauses"
            if bounds is None:
                # Último recurso: ventana central heurística
                dur = pipe.probe_duration_sec(carrier_wav)
                bounds = (dur * 0.36, dur * 0.62)
                method = "heuristic_center"

            start_s, end_s = bounds
            pipe.run_cmd(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-i", str(carrier_wav),
                    "-ss", f"{start_s:.4f}",
                    "-to", f"{end_s:.4f}",
                    "-ar", str(pipe.SAMPLE_RATE), "-ac", "1",
                    str(cut_wav),
                ]
            )
            out_mp3 = out_dir / f"{item['id']}.mp3"
            metrics = pipe.master_audio_file(cut_wav, out_mp3, work_dir, f"{cid}_{item['id']}")
            clips.append({
                "id": item["id"],
                "jp": item["jp"],
                "kana": item["kana"],
                "file": f"{item['id']}.mp3",
                "file_sha256": sha256_file(out_mp3),
                "alignment_method": method,
                "cut_start_s": round(start_s, 3),
                "cut_end_s": round(end_s, 3),
                "phonetics": ph,
                **metrics,
            })
            log(
                f"[{cid}] {item['id']:10s} [{method}:{start_s:.2f}-{end_s:.2f}s] "
                f"active={metrics['active_voice_ms']:3d}ms total={metrics['duration_ms']:3d}ms "
                f"LUFS={metrics['lufs']:.2f} TP={metrics['true_peak_dbtp']:.2f}"
            )
    finally:
        stop_proc(proc, "AivisSpeech Engine")

    return {
        "id": cid,
        "label": "M3: 阿井田 茂 · Calm (frase + recorte)",
        "engine": "AivisSpeech 1.3.1",
        "speaker_id": 1310138977,
        "speaker_name": "阿井田 茂 · Calm",
        "model_uuid": NARRATOR_UUID,
        "license": "ACML 1.0",
        "attribution": "AivisSpeech · 阿井田 茂 (ACML 1.0).",
        "elapsed_sec": round(time.time() - t0, 2),
        "clips": clips,
    }


# ==============================================================================
# QA Whisper resiliente (faster-whisper CUDA -> CPU int8 -> openai-whisper)
# ==============================================================================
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


def run_whisper_qa(pipe, candidate_ids: list[str]) -> dict[str, Any]:
    backend, model, wmeta = pipe.load_whisper_model_resilient("large-v3-turbo")
    log(f"Whisper activo: backend={backend}, meta={wmeta}")

    results: dict[str, list[dict[str, Any]]] = {}
    for cid in candidate_ids:
        cdir = OUT_ROOT / cid
        rows: list[dict[str, Any]] = []
        for item in LAB_ITEMS:
            mp3_path = cdir / f"{item['id']}.mp3"
            if backend == "faster-whisper":
                audio_np = decode_mp3_16k(mp3_path)
                segments, _ = model.transcribe(
                    audio_np,
                    language="ja",
                    vad_filter=False,
                    beam_size=5,
                    condition_on_previous_text=False,
                )
                transcript = "".join(seg.text for seg in segments).strip()
            else:
                res = model.transcribe(
                    str(mp3_path),
                    language="ja",
                    fp16=(wmeta.get("device") == "cuda"),
                    condition_on_previous_text=False,
                )
                transcript = str(res.get("text") or "").strip()

            has_glottal = "っ" in transcript or "ッ" in transcript or "!" in transcript
            rows.append({
                "id": item["id"],
                "expected": item["jp"],
                "transcript": transcript,
                "glottal_flag": has_glottal,
            })
            log(f"[whisper:{cid}] {item['id']:10s} ({item['jp']}) -> {transcript!r} {'[GLOTAL]' if has_glottal else ''}")
        results[cid] = rows
    return {"backend": backend, **wmeta, "results": results}


def main() -> int:
    t_all = time.time()
    pipe = import_pipe()
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    work_dir = OUT_ROOT / "_tmp"
    work_dir.mkdir(parents=True, exist_ok=True)

    pipe.ensure_system_tools()
    candidates: dict[str, dict[str, Any]] = {}
    vv_meta: dict[str, Any] = {}
    try:
        candidates["m1-human-ccby4"] = run_m1_human(pipe, work_dir)
        m2_cands, vv_meta = run_m2_voicevox(pipe, work_dir)
        candidates.update(m2_cands)
        candidates["m3-aida-carrier-cut"] = run_m3_aida_carrier(pipe, work_dir)

        whisper_qa = run_whisper_qa(pipe, list(candidates.keys()))

        summary: dict[str, Any] = {}
        for cid, cdata in candidates.items():
            clips = cdata["clips"]
            w_rows = whisper_qa["results"].get(cid, [])
            finite_lufs = [c["lufs"] for c in clips if -70.0 < c["lufs"] < 0.0]
            summary[cid] = {
                "label": cdata["label"],
                "license": cdata["license"],
                "attribution": cdata["attribution"],
                "avg_active_ms": round(sum(c["active_voice_ms"] for c in clips) / len(clips), 1),
                "avg_duration_ms": round(sum(c["duration_ms"] for c in clips) / len(clips), 1),
                "avg_lufs": round(sum(finite_lufs) / len(finite_lufs), 2) if finite_lufs else None,
                "min_lufs": round(min(finite_lufs), 2) if finite_lufs else None,
                "max_lufs": round(max(finite_lufs), 2) if finite_lufs else None,
                "max_tp_dbtp": round(max(c["true_peak_dbtp"] for c in clips), 2),
                "glottal_flags": sum(1 for r in w_rows if r["glottal_flag"]),
                "elapsed_sec": cdata["elapsed_sec"],
            }

        report = {
            "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "total_elapsed_sec": round(time.time() - t_all, 2),
            "items": [{"id": x["id"], "jp": x["jp"], "kana": x["kana"], "romaji": x["romaji"]} for x in LAB_ITEMS],
            "voicevox_meta": vv_meta,
            "ffmpeg_profile": pipe.FFMPEG_PROFILE,
            "whisper": whisper_qa,
            "summary": summary,
            "candidates": candidates,
        }
        (OUT_ROOT / "mora_abc_report.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        log(f"RESUMEN FINAL: {json.dumps(summary, ensure_ascii=False)}")
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

    if TAR_OUT.exists():
        TAR_OUT.unlink()
    with tarfile.open(TAR_OUT, "w:gz") as tf:
        for child in sorted(OUT_ROOT.iterdir()):
            tf.add(child, arcname=child.name)
    log(f"Empaquetado listo: {TAR_OUT} ({TAR_OUT.stat().st_size / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
