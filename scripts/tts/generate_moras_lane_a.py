#!/usr/bin/env python3
"""Generador determinista de Carril A (~104 moras aisladas) vía VOICEVOX Nemo.

Usa ``voicevox_core`` + diccionario OpenJTalk (lectura determinista):
  - は -> ハ (ha), へ -> ヘ (he), を -> オ (o), ん -> ン (N).
  - Omite ``っ`` (sokuon) y cualquier fila con ``audio_path: null``.
  - Valida duración 0.25–0.75 s y bordes sin clics (fade suave de 5 ms).
"""

from __future__ import annotations

import argparse
import json
import struct
import sys
import wave
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.text_normalizer import MORA_OVERRIDES, is_sokuon_only  # noqa: E402

MIN_MORA_DURATION_S = 0.25
MAX_MORA_DURATION_S = 0.75
EDGE_CLICK_THRESHOLD = 0.08  # pico normalizado máximo permitido en el primer/último ms


def _apply_edge_fade_pcm16(samples: list[int], sample_rate: int, fade_ms: float = 5.0) -> list[int]:
    fade_n = min(len(samples) // 2, int(round((fade_ms / 1000.0) * sample_rate)))
    if fade_n <= 0:
        return samples
    out = list(samples)
    for i in range(fade_n):
        gain = i / fade_n
        out[i] = int(round(out[i] * gain))
        out[-(i + 1)] = int(round(out[-(i + 1)] * gain))
    return out


def validate_mora_wav(
    wav_path: Path,
    *,
    min_s: float = MIN_MORA_DURATION_S,
    max_s: float = MAX_MORA_DURATION_S,
    fix_clicks: bool = True,
) -> dict[str, Any]:
    """Valida duración (0.25–0.75 s) y bordes sin clics en un WAV PCM16."""
    with wave.open(str(wav_path), "rb") as wf:
        nch = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        rate = wf.getframerate()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)

    duration_s = nframes / max(1, rate)
    ok_duration = min_s <= duration_s <= max_s

    click_detected = False
    if sampwidth == 2 and nch == 1 and nframes > 0:
        samples = list(struct.unpack(f"<{nframes}h", raw))
        edge_n = max(1, int(round(0.001 * rate)))
        head_peak = max(abs(s) for s in samples[:edge_n]) / 32768.0
        tail_peak = max(abs(s) for s in samples[-edge_n:]) / 32768.0
        click_detected = head_peak > EDGE_CLICK_THRESHOLD or tail_peak > EDGE_CLICK_THRESHOLD
        if click_detected and fix_clicks:
            faded = _apply_edge_fade_pcm16(samples, rate, fade_ms=5.0)
            with wave.open(str(wav_path), "wb") as out_wf:
                out_wf.setnchannels(nch)
                out_wf.setsampwidth(sampwidth)
                out_wf.setframerate(rate)
                out_wf.writeframes(struct.pack(f"<{len(faded)}h", *faded))
            head_peak = max(abs(s) for s in faded[:edge_n]) / 32768.0
            tail_peak = max(abs(s) for s in faded[-edge_n:]) / 32768.0
            click_detected = head_peak > EDGE_CLICK_THRESHOLD or tail_peak > EDGE_CLICK_THRESHOLD

    return {
        "duration_s": round(duration_s, 4),
        "ok_duration": ok_duration,
        "click_detected": click_detected,
        "valid": ok_duration and not click_detected,
    }


def _force_mora_aques_or_kana(text: str) -> str:
    stripped = text.strip()
    return MORA_OVERRIDES.get(stripped, stripped)


def create_voicevox_nemo_synthesizer(
    *,
    open_jtalk_dict_dir: Path,
    vvm_path: Path,
    onnxruntime_path: Path | None = None,
) -> Any:
    """Inicializa ``Synthesizer`` + modelo Nemo una sola vez para todo el lote."""
    try:
        from voicevox_core.blocking import (  # type: ignore[import-not-found]
            Onnxruntime,
            OpenJtalk,
            Synthesizer,
            VoiceModelFile,
        )
    except ImportError as exc:
        raise RuntimeError(
            "voicevox_core no está instalado en este entorno. "
            "Instálalo en Colab/local o usa --dry-run para validar el lote."
        ) from exc

    ort = (
        Onnxruntime.load_once(filename=str(onnxruntime_path))
        if onnxruntime_path is not None
        else Onnxruntime.load_once()
    )
    ojt = OpenJtalk(str(open_jtalk_dict_dir))
    synth = Synthesizer(ort, ojt)
    with VoiceModelFile.open(str(vvm_path)) as vvm:
        synth.load_voice_model(vvm)
    return synth


def synthesize_with_voicevox_nemo(
    *,
    text: str,
    out_wav: Path,
    style_id: int,
    open_jtalk_dict_dir: Path,
    vvm_path: Path,
    onnxruntime_path: Path | None = None,
    synth: Any | None = None,
) -> None:
    """Sintetiza un clip determinista vía ``voicevox_core`` + OpenJTalk."""
    if synth is None:
        synth = create_voicevox_nemo_synthesizer(
            open_jtalk_dict_dir=open_jtalk_dict_dir,
            vvm_path=vvm_path,
            onnxruntime_path=onnxruntime_path,
        )

    kana_text = _force_mora_aques_or_kana(text)
    query = synth.create_audio_query(kana_text, style_id=style_id)
    # Asegurar márgenes naturales para evitar recorte en consonantes/vocales cortas.
    query.pre_phoneme_length = 0.08
    query.post_phoneme_length = 0.12
    wav_bytes = synth.synthesis(query, style_id=style_id)
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    out_wav.write_bytes(wav_bytes)


def _load_lane_a_rows(manifest_path: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    with manifest_path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            row = json.loads(line)
            if row.get("lane") == "A_mora":
                rows.append(row)
    return rows


def main() -> int:
    parser = argparse.ArgumentParser(description="Genera Carril A determinista con VOICEVOX Nemo.")
    parser.add_argument("--manifest", type=Path, default=REPO_ROOT / "output/tts/manifest.jsonl")
    parser.add_argument("--out-dir", type=Path, default=REPO_ROOT / "output/tts/raw_wav")
    parser.add_argument("--style-id", type=int, default=10005, help="Style ID de VOICEVOX Nemo.")
    parser.add_argument("--open-jtalk-dict", type=Path, default=Path("/content/voicevox_core/open_jtalk_dic_utf_8-1.11"))
    parser.add_argument("--vvm-path", type=Path, default=Path("/content/voicevox_core/nemo.vvm"))
    parser.add_argument("--onnxruntime-path", type=Path, default=None)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rows = _load_lane_a_rows(args.manifest)
    generated = 0
    skipped = 0
    invalid = 0
    synth = None
    if not args.dry_run:
        synth = create_voicevox_nemo_synthesizer(
            open_jtalk_dict_dir=args.open_jtalk_dict,
            vvm_path=args.vvm_path,
            onnxruntime_path=args.onnxruntime_path,
        )

    for row in rows:
        eid = row["id"]
        if row.get("audio_path") is None or is_sokuon_only(row.get("display_text", "")):
            skipped += 1
            continue
        tts_text = _force_mora_aques_or_kana(row.get("tts_input") or row.get("expected_kana") or "")
        out_wav = args.out_dir / f"{eid}.wav"
        if args.dry_run:
            print(f"[DRY-RUN] Lane A {eid}: display={row['display_text']!r} -> tts={tts_text!r} -> {out_wav}")
            generated += 1
            continue

        synthesize_with_voicevox_nemo(
            text=tts_text,
            out_wav=out_wav,
            style_id=args.style_id,
            open_jtalk_dict_dir=args.open_jtalk_dict,
            vvm_path=args.vvm_path,
            onnxruntime_path=args.onnxruntime_path,
            synth=synth,
        )
        check = validate_mora_wav(out_wav, fix_clicks=True)
        if not check["valid"]:
            invalid += 1
            print(f"[lane_a] WARN {eid}: {check}", file=sys.stderr)
        generated += 1

    print(f"[lane_a] OK -> generados={generated}, omitidos={skipped}, advertencias={invalid}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
