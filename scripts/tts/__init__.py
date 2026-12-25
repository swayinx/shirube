"""Pipeline TTS japonés para Shirube (Irodori-TTS v5-Small + VOICEVOX Nemo + Kotoba-Whisper QA)."""

from .text_normalizer import (
    MORA_OVERRIDES,
    SOKUON_CHARS,
    compute_audio_hash,
    compute_kana_cer,
    count_moras,
    hiragana_to_katakana,
    is_sokuon_only,
    katakana_to_hiragana,
    normalize_for_kana_cer,
    normalize_tts_input,
    to_expected_kana,
)

__all__ = [
    "MORA_OVERRIDES",
    "SOKUON_CHARS",
    "compute_audio_hash",
    "compute_kana_cer",
    "count_moras",
    "hiragana_to_katakana",
    "is_sokuon_only",
    "katakana_to_hiragana",
    "normalize_for_kana_cer",
    "normalize_tts_input",
    "to_expected_kana",
]
