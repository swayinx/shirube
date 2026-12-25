#!/usr/bin/env python3
"""Tests unitarios locales (sin GPU) para el pipeline TTS japonés de Shirube."""

from __future__ import annotations

import json
import sys
import wave
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.tts.build_manifest import (  # noqa: E402
    build_manifest_records,
    validate_manifest_records,
)
from scripts.tts.colab_synthesize import (  # noqa: E402
    assemble_dialogue_turns,
    concatenate_wavs_with_silence,
    validate_mf_args,
)
from scripts.tts.generate_moras_lane_a import validate_mora_wav  # noqa: E402
from scripts.tts.qa_and_master import (  # noqa: E402
    evaluate_qa_thresholds,
    run_retry_ladder,
)
from scripts.tts.text_normalizer import (  # noqa: E402
    compute_audio_hash,
    compute_kana_cer,
    is_sokuon_only,
    normalize_for_kana_cer,
    normalize_tts_input,
    to_expected_kana,
)


def _write_silent_wav(path: Path, duration_ms: int, sample_rate: int = 24000) -> None:
    nframes = int(round((duration_ms / 1000.0) * sample_rate))
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * nframes)


class TestNormalizationAndKanjiPreservation:
    def test_numbers_time_money_and_acronyms_normalized(self) -> None:
        display = "14時30分から10分間、1,000万円のJLPT向けAPIを確認します。"
        original_display = display
        tts_out = normalize_tts_input(display, "B_vocab_sentence")

        # display_text nunca se muta.
        assert display == original_display
        assert "じゅうよじさんじゅっぷん" in tts_out
        assert "じゅっぷん" in tts_out
        assert "せんまんえん" in tts_out
        assert "ジェーエルピーティー" in tts_out
        assert "エーピーアイ" in tts_out
        # Kanji normal se preserva intacto para ModernBERT-ja.
        assert "確認します" in tts_out
        assert "向け" in tts_out

    def test_normal_kanji_and_particles_kept_intact(self) -> None:
        display = "東京の学校へ行きます。私は学生です。"
        tts_out = normalize_tts_input(display, "B_vocab_sentence")
        assert tts_out == display

    def test_individual_tokens(self) -> None:
        assert normalize_tts_input("14時30分", "B_vocab_sentence") == "じゅうよじさんじゅっぷん"
        assert normalize_tts_input("10分", "B_vocab_sentence") == "じゅっぷん"
        assert normalize_tts_input("1,000万円", "B_vocab_sentence") == "せんまんえん"
        assert normalize_tts_input("JLPT", "B_vocab_sentence") == "ジェーエルピーティー"
        assert normalize_tts_input("API", "B_vocab_sentence") == "エーピーアイ"


class TestLaneAMoraRules:
    def test_forced_syllabary_readings(self) -> None:
        assert normalize_tts_input("は", "A_mora") == "ハ"
        assert normalize_tts_input("は / ハ", "A_mora") == "ハ"
        assert normalize_tts_input("へ", "A_mora") == "ヘ"
        assert normalize_tts_input("へ / ヘ", "A_mora") == "ヘ"
        assert normalize_tts_input("を", "A_mora") == "オ"
        assert normalize_tts_input("ん", "A_mora") == "ン"

        assert to_expected_kana("は", lane="A_mora") == "ハ"
        assert to_expected_kana("へ", lane="A_mora") == "ヘ"
        assert to_expected_kana("を", lane="A_mora") == "オ"
        assert to_expected_kana("ん", lane="A_mora") == "ン"

    def test_sokuon_has_no_isolated_audio(self) -> None:
        assert is_sokuon_only("っ") is True
        assert is_sokuon_only("ッ") is True
        assert is_sokuon_only("っ / ッ") is True
        assert is_sokuon_only("つ") is False
        assert normalize_tts_input("っ", "A_mora") == ""
        assert to_expected_kana("っ", lane="A_mora") == ""

    def test_mora_wav_duration_validation(self, tmp_path: Path) -> None:
        good_wav = tmp_path / "good.wav"
        short_wav = tmp_path / "short.wav"
        long_wav = tmp_path / "long.wav"
        _write_silent_wav(good_wav, 420)
        _write_silent_wav(short_wav, 120)
        _write_silent_wav(long_wav, 950)

        assert validate_mora_wav(good_wav)["valid"] is True
        assert validate_mora_wav(short_wav)["ok_duration"] is False
        assert validate_mora_wav(long_wav)["ok_duration"] is False


class TestKanaCERAndQA:
    def test_wakaru_equivalence_gives_zero_cer(self) -> None:
        assert compute_kana_cer("分かる", "わかる") == 0.0
        assert compute_kana_cer("を", "オ") == 0.0
        assert compute_kana_cer("ぢ", "ジ") == 0.0
        assert compute_kana_cer("づ", "ズ") == 0.0
        assert normalize_for_kana_cer("とうきょう") == normalize_for_kana_cer("トーキョー")
        assert compute_kana_cer("とうきょう", "トーキョー") == 0.0

    def test_wrong_reading_gives_positive_cer(self) -> None:
        assert compute_kana_cer("たべる", "わかる") > 0.0
        assert compute_kana_cer("は", "わ") > 0.0

    def test_qa_thresholds_and_retry_ladder(self, tmp_path: Path) -> None:
        pass_b = evaluate_qa_thresholds(
            lane="B_vocab_sentence",
            hypothesis_text="ワカル",
            expected_kana="ワカル",
            duration_ms=480,  # 0.16 s/mora
        )
        assert pass_b["passed"] is True

        fail_pace = evaluate_qa_thresholds(
            lane="B_vocab_sentence",
            hypothesis_text="ワカルコト",
            expected_kana="ワカルコト",
            duration_ms=2500,  # 0.50 s/mora (>= 4 moras -> > 0.28)
        )
        assert fail_pace["passed"] is False

        fail_short_pace = evaluate_qa_thresholds(
            lane="B_vocab_sentence",
            hypothesis_text="ワカル",
            expected_kana="ワカル",
            duration_ms=1950,  # 0.65 s/mora (<= 3 moras -> > 0.55)
        )
        assert fail_short_pace["passed"] is False

        attempts: list[tuple[str, int, str]] = []

        def fake_synth(text: str, seed: int, backend: str) -> Path:
            attempts.append((text, seed, backend))
            wav = tmp_path / f"try_{len(attempts)}.wav"
            _write_silent_wav(wav, 480)
            return wav

        def fake_transcribe(_wav: Path, _lane: str) -> str:
            # Falla los 2 primeros seeds, acierta al reescribir a kana (intento 3).
            return "タベル" if len(attempts) < 3 else "ワカル"

        result = run_retry_ladder(
            row={
                "id": "word-wakaru",
                "lane": "B_vocab_sentence",
                "display_text": "分かる",
                "tts_input": "分かる",
                "expected_kana": "ワカル",
            },
            base_seed=10,
            synth_fn=fake_synth,
            transcribe_fn=fake_transcribe,
        )
        assert result["passed"] is True
        assert result["attempt"] == 3
        assert result["strategy"] == "kana_token_rewrite"
        assert attempts[0][1] == 11
        assert attempts[1][1] == 12
        assert attempts[2][0] == "ワカル"


class TestDialogueAssemblyAndMFGuard:
    def test_dialogue_start_end_ms_calculation(self) -> None:
        spans = assemble_dialogue_turns([1200, 900, 1500], [450, 550])
        assert spans == [
            {"start_ms": 0, "end_ms": 1200},
            {"start_ms": 1650, "end_ms": 2550},
            {"start_ms": 3100, "end_ms": 4600},
        ]

    def test_dialogue_wav_concatenation_preserves_timestamps(self, tmp_path: Path) -> None:
        t0 = tmp_path / "t0.wav"
        t1 = tmp_path / "t1.wav"
        t2 = tmp_path / "t2.wav"
        out = tmp_path / "dlg.wav"
        _write_silent_wav(t0, 500)
        _write_silent_wav(t1, 700)
        _write_silent_wav(t2, 600)

        spans = concatenate_wavs_with_silence([t0, t1, t2], out, silence_ms_between=[400, 500])
        assert spans == [(0, 500), (900, 1600), (2100, 2700)]
        with wave.open(str(out), "rb") as wf:
            total_ms = int(round((wf.getnframes() / wf.getframerate()) * 1000))
        assert total_ms == 2700

    def test_mf_forbids_voice_caption_and_requires_ref_wav(self, tmp_path: Path) -> None:
        ref = tmp_path / "ref.wav"
        with pytest.raises(ValueError, match="voice-caption"):
            validate_mf_args(True, ref, "some caption")
        with pytest.raises(ValueError, match="ref-wav"):
            validate_mf_args(True, None, None)
        # Válido con ref-wav y sin caption.
        validate_mf_args(True, ref, None)


class TestBuildManifestOnRepoCatalog:
    def test_repo_manifest_build_and_schema(self) -> None:
        records = build_manifest_records()
        stats = validate_manifest_records(records)
        assert stats["total"] > 4000
        assert stats["A_mora"] >= 100
        assert stats["B_vocab_sentence"] > 3500
        assert stats["C_dialogue"] >= 14

        by_id = {r["id"]: r for r in records}
        assert by_id["kana-ha"]["tts_input"] == "ハ"
        assert by_id["kana-he"]["tts_input"] == "ヘ"
        assert by_id["kana-wo"]["tts_input"] == "オ"
        assert by_id["kana-n"]["tts_input"] == "ン"
        assert by_id["kana-sokuon"]["audio_path"] is None
        assert by_id["kana-sokuon"]["display_text"] == "っ"

        # Audio hash determinista.
        h1 = compute_audio_hash("A_mora", "A", "ハ", None)
        h2 = compute_audio_hash("A_mora", "A", "ハ", None)
        assert h1 == h2 and len(h1) == 16
        # Serialización JSON válida en UTF-8.
        encoded = json.dumps(by_id["kana-ha"], ensure_ascii=False)
        assert "は / ハ" in encoded


class TestShiftDetectionAndBatchAlignment:
    def test_detect_batch_shift_flags_off_by_one(self) -> None:
        from scripts.tts.text_normalizer import detect_batch_shift

        batch = [
            {"id": "a", "expected_kana": "アリガトー", "hypothesis": "スミマセン"},
            {"id": "b", "expected_kana": "スミマセン", "hypothesis": "オハヨーゴザイマス"},
            {"id": "c", "expected_kana": "オハヨーゴザイマス", "hypothesis": "オハヨーゴザイマス"},
        ]
        flagged = detect_batch_shift(batch)
        ids = {f["id"] for f in flagged}
        assert "a" in ids and "b" in ids
        assert "c" not in ids

    def test_validate_segments_against_items_checks_pace_and_correlation(self) -> None:
        from scripts.tts.generate_gemini_batch import validate_segments_against_items

        good_items = [
            {"id": f"i{k}", "expected_kana": "ア" * (2 if k % 2 == 0 else 6)}
            for k in range(12)
        ]
        good_durs = [0.28 if k % 2 == 0 else 0.85 for k in range(12)]
        ok, meta = validate_segments_against_items(good_items, good_durs)
        assert ok is True
        assert meta["pearson_r"] >= 0.65

        inverted_durs = [0.85 if k % 2 == 0 else 0.28 for k in range(12)]
        ok_bad, meta_bad = validate_segments_against_items(good_items, inverted_durs)
        assert ok_bad is False
        assert meta_bad["reason"] in ("item_pace_out_of_bounds", "low_duration_mora_correlation")
