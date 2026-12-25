#!/usr/bin/env python3
"""Normalización determinista de texto TTS, G2P y cálculo de Kana-CER.

Usa ``pyopenjtalk-plus[onnxruntime,tsqyomi]``, ``fugashi[unidic]`` y ``jaconv``
cuando están instalados (entorno Colab A100), y cae limpiamente a equivalentes
en Python puro para ejecución y tests unitarios locales sin GPU.
"""

from __future__ import annotations

import hashlib
import json
import re
import unicodedata
from collections.abc import Callable
from typing import Any

try:
    import jaconv  # type: ignore[import-not-found]
except ImportError:
    jaconv = None

try:
    import pyopenjtalk  # type: ignore[import-not-found]
except ImportError:
    pyopenjtalk = None

try:
    import fugashi  # type: ignore[import-not-found]
except ImportError:
    fugashi = None


# Lecturas forzadas de silabario para Carril A (NO lectura de partícula).
MORA_OVERRIDES: dict[str, str] = {
    "は": "ハ",
    "ハ": "ハ",
    "へ": "ヘ",
    "ヘ": "ヘ",
    "を": "オ",
    "ヲ": "オ",
    "ん": "ン",
    "ン": "ン",
}

SOKUON_CHARS: frozenset[str] = frozenset({"っ", "ッ"})

# Siglas latinas frecuentes en materiales JLPT/técnicos.
LATIN_ACRONYM_MAP: dict[str, str] = {
    "API": "エーピーアイ",
    "JLPT": "ジェーエルピーティー",
    "SNS": "エスエヌエス",
    "IT": "アイティー",
    "AI": "エーアイ",
    "URL": "ユーアールエル",
    "PDF": "ピーディーエフ",
    "PC": "ピーシー",
    "USB": "ユーエスビー",
    "WI-FI": "ワイファイ",
    "WIFI": "ワイファイ",
    "OK": "オーケー",
    "NG": "エヌジー",
    "TV": "テレビ",
    "CD": "シーディー",
    "DVD": "ディーブイディー",
    "GPS": "ジーピーエス",
    "HTML": "エイチティーエムエル",
    "CSS": "シーエスエス",
    "HTTP": "エイチティーティーピー",
    "HTTPS": "エイチティーティーピーエス",
    "ID": "アイディー",
    "PIN": "ピン",
    "ATM": "エーティーエム",
    "PR": "ピーアール",
    "HR": "エイチアール",
    "FAQ": "エフエーキュー",
    "GPS": "ジーピーエス",
    "LED": "エルイーディー",
    "CEO": "シーイーオー",
    "GDP": "ジーディーピー",
    "JR": "ジェーアール",
    "NHK": "エヌエイチケー",
    "UNESCO": "ユネスコ",
    "N5": "エヌご",
    "N4": "エヌよん",
    "N3": "エヌさん",
    "N2": "エヌに",
    "N1": "エヌいち",
}

LATIN_LETTER_KANA: dict[str, str] = {
    "A": "エー",
    "B": "ビー",
    "C": "シー",
    "D": "ディー",
    "E": "イー",
    "F": "エフ",
    "G": "ジー",
    "H": "エイチ",
    "I": "アイ",
    "J": "ジェー",
    "K": "ケー",
    "L": "エル",
    "M": "エム",
    "N": "エヌ",
    "O": "オー",
    "P": "ピー",
    "Q": "キュー",
    "R": "アール",
    "S": "エス",
    "T": "ティー",
    "U": "ユー",
    "V": "ブイ",
    "W": "ダブリュー",
    "X": "エックス",
    "Y": "ワイ",
    "Z": "ゼット",
}

# Diccionario mínimo de respaldo para pruebas/ejecución local sin pyopenjtalk.
_FALLBACK_KANJI_READINGS: tuple[tuple[str, str], ...] = (
    ("分かる", "わかる"),
    ("分かり", "わかり"),
    ("分かって", "わかって"),
    ("分かった", "わかった"),
    ("日本", "にほん"),
    ("東京", "とうきょう"),
    ("学校", "がっこう"),
    ("行き", "いき"),
    ("行く", "いく"),
    ("食べ", "たべ"),
    ("飲み", "のみ"),
    ("見ます", "みます"),
    ("読み", "よみ"),
    ("書き", "かき"),
    ("聞き", "きき"),
    ("話し", "はなし"),
    ("時間", "じかん"),
    ("今日", "きょう"),
    ("明日", "あした"),
    ("昨日", "きのう"),
    ("私", "わたし"),
    ("人", "ひと"),
    ("水", "みず"),
    ("お茶", "おちゃ"),
    ("一つ", "ひとつ"),
)

_DIGIT_KANA = {
    0: "ぜろ",
    1: "いち",
    2: "に",
    3: "さん",
    4: "よん",
    5: "ご",
    6: "ろく",
    7: "なな",
    8: "はち",
    9: "きゅう",
}

_DAY_SPECIAL_KANA = {
    1: "ついたち",
    2: "ふつか",
    3: "みっか",
    4: "よっか",
    5: "いつか",
    6: "むいか",
    7: "なのか",
    8: "ようか",
    9: "ここのか",
    10: "とおか",
    14: "じゅうよっか",
    20: "はつか",
    24: "にじゅうよっか",
}

_MONTH_SPECIAL_KANA = {
    4: "しがつ",
    7: "しちがつ",
    9: "くがつ",
}

_HOUR_SPECIAL_KANA = {
    4: "よじ",
    7: "しちじ",
    9: "くじ",
}

_SMALL_YOON = frozenset("ャュョァィゥェォヮヵヶ")

_PUNCT_STRIP_RE = re.compile(
    r"[\s\u3000。、，．,.!！?？「」『』（）()［］\[\]{}｛｝〈〉《》【】・･：:；;\"'“”‘’…‥〜～—–\-_/／]+"
)

# Mapa de vocal por kana katakana para normalizar vocales largas (ej. コウ -> コー, エイ -> エー).
_VOWEL_CLASS: dict[str, str] = {}
for _row, _vowel in (
    ("アカガサザタダナハバパマヤラワァャヮ", "a"),
    ("イキギシジチヂニヒビピミリィ", "i"),
    ("ウクグスズツヅヌフブプムユルゥュ", "u"),
    ("エケゲセゼテデネヘベペメレェ", "e"),
    ("オコゴソゾトドノホボポモヨロヲォョ", "o"),
):
    for _ch in _row:
        _VOWEL_CLASS[_ch] = _vowel

_DUAL_KANA_SEP_RE = re.compile(r"\s*[/／]\s*")
_KANA_ONLY_RE = re.compile(r"^[\u3040-\u309f\u30a0-\u30ff\u30fc\s]+$")
_TAGGER_CACHE: Any = None
_TAGGER_TRIED = False


def _get_fugashi_tagger() -> Any:
    global _TAGGER_CACHE, _TAGGER_TRIED
    if _TAGGER_TRIED:
        return _TAGGER_CACHE
    _TAGGER_TRIED = True
    if fugashi is None:
        return None
    try:
        _TAGGER_CACHE = fugashi.Tagger()
    except Exception:
        _TAGGER_CACHE = None
    return _TAGGER_CACHE


def hiragana_to_katakana(text: str) -> str:
    if jaconv is not None:
        return jaconv.hira2kata(text)
    out = []
    for ch in text:
        code = ord(ch)
        if 0x3041 <= code <= 0x3096:
            out.append(chr(code + 0x60))
        else:
            out.append(ch)
    return "".join(out)


def katakana_to_hiragana(text: str) -> str:
    if jaconv is not None:
        return jaconv.kata2hira(text)
    out = []
    for ch in text:
        code = ord(ch)
        if 0x30A1 <= code <= 0x30F6:
            out.append(chr(code - 0x60))
        else:
            out.append(ch)
    return "".join(out)


def _strip_dual_kana_label(text: str) -> str:
    """Convierte etiquetas tipo 'は / ハ' -> 'は' para Carril A."""
    cleaned = unicodedata.normalize("NFKC", text).strip()
    if not cleaned:
        return ""
    parts = [p.strip() for p in _DUAL_KANA_SEP_RE.split(cleaned) if p.strip()]
    return parts[0] if parts else cleaned


def is_sokuon_only(text: str) -> bool:
    """Devuelve True si el ítem representa únicamente la sokuon aislada (っ/ッ)."""
    if not text:
        return False
    cleaned = unicodedata.normalize("NFKC", text).strip()
    if not cleaned:
        return False
    parts = [p.strip() for p in _DUAL_KANA_SEP_RE.split(cleaned) if p.strip()]
    return bool(parts) and all(p in SOKUON_CHARS for p in parts)


def _int_to_japanese_kana(n: int) -> str:
    """Convierte un entero no negativo (0..999_999_999_999) a hiragana estándar."""
    if n < 0:
        return "まいなす" + _int_to_japanese_kana(-n)
    if n == 0:
        return "ぜろ"

    parts: list[str] = []
    for unit_val, unit_kana in ((100_000_000, "おく"), (10_000, "まん")):
        if n >= unit_val:
            q, n = divmod(n, unit_val)
            parts.append(_under_10000_to_kana(q) + unit_kana)
    if n > 0:
        parts.append(_under_10000_to_kana(n))
    return "".join(parts)


def _under_10000_to_kana(n: int) -> str:
    parts: list[str] = []
    thousands, n = divmod(n, 1000)
    if thousands:
        if thousands == 1:
            parts.append("せん")
        elif thousands == 3:
            parts.append("さんぜん")
        elif thousands == 8:
            parts.append("はっせん")
        else:
            parts.append(_DIGIT_KANA[thousands] + "せん")

    hundreds, n = divmod(n, 100)
    if hundreds:
        if hundreds == 1:
            parts.append("ひゃく")
        elif hundreds == 3:
            parts.append("さんびゃく")
        elif hundreds == 6:
            parts.append("ろっぴゃく")
        elif hundreds == 8:
            parts.append("はっぴゃく")
        else:
            parts.append(_DIGIT_KANA[hundreds] + "ひゃく")

    tens, ones = divmod(n, 10)
    if tens:
        if tens == 1:
            parts.append("じゅう")
        else:
            parts.append(_DIGIT_KANA[tens] + "じゅう")

    if ones:
        parts.append(_DIGIT_KANA[ones])
    return "".join(parts)


def _parse_int(raw: str) -> int:
    return int(raw.replace(",", ""))


def _format_hour_kana(hour: int) -> str:
    if hour in _HOUR_SPECIAL_KANA:
        return _HOUR_SPECIAL_KANA[hour]
    if hour == 14:
        return "じゅうよじ"
    if hour == 24:
        return "にじゅうよじ"
    if hour == 0:
        return "れいじ"
    if hour > 10 and hour % 10 == 4:
        return _under_10000_to_kana(hour - 4) + "よじ"
    if hour > 10 and hour % 10 == 7:
        return _under_10000_to_kana(hour - 7) + "しちじ"
    if hour > 10 and hour % 10 == 9:
        return _under_10000_to_kana(hour - 9) + "くじ"
    return _int_to_japanese_kana(hour) + "じ"


def _format_minute_kana(minute: int) -> str:
    if minute == 0:
        return "れいふん"
    special_ones = {
        1: "いっぷん",
        3: "さんぷん",
        4: "よんぷん",
        6: "ろっぷん",
        8: "はっぷん",
    }
    if minute in special_ones:
        return special_ones[minute]
    if minute % 10 == 0:
        tens = minute // 10
        prefix = "" if tens == 1 else _DIGIT_KANA[tens]
        return prefix + "じゅっぷん"
    tens, ones = divmod(minute, 10)
    if tens == 0:
        return _DIGIT_KANA[ones] + "ふん"
    tens_kana = "じゅう" if tens == 1 else _DIGIT_KANA[tens] + "じゅう"
    if ones in special_ones:
        return tens_kana + special_ones[ones]
    return tens_kana + _DIGIT_KANA[ones] + "ふん"


def _format_month_kana(month: int) -> str:
    if month in _MONTH_SPECIAL_KANA:
        return _MONTH_SPECIAL_KANA[month]
    return _int_to_japanese_kana(month) + "がつ"


def _format_day_kana(day: int) -> str:
    if day in _DAY_SPECIAL_KANA:
        return _DAY_SPECIAL_KANA[day]
    return _int_to_japanese_kana(day) + "にち"


def _format_counter_kana(n: int, unit: str) -> str:
    if unit == "時":
        return _format_hour_kana(n)
    if unit == "分":
        return _format_minute_kana(n)
    if unit == "月":
        return _format_month_kana(n)
    if unit == "日":
        return _format_day_kana(n)
    if unit == "年":
        if n == 4:
            return "よねん"
        if n > 10 and n % 10 == 4:
            return _int_to_japanese_kana(n - 4) + "よねん"
        return _int_to_japanese_kana(n) + "ねん"
    if unit == "万円":
        return _int_to_japanese_kana(n) + "まんえん"
    if unit == "円":
        if n == 4:
            return "よえん"
        return _int_to_japanese_kana(n) + "えん"
    if unit == "人":
        if n == 1:
            return "ひとり"
        if n == 2:
            return "ふたり"
        if n == 4:
            return "よにん"
        return _int_to_japanese_kana(n) + "にん"
    if unit == "つ":
        native = {
            1: "ひとつ",
            2: "ふたつ",
            3: "みっつ",
            4: "よっつ",
            5: "いつつ",
            6: "むっつ",
            7: "ななつ",
            8: "やっつ",
            9: "ここのつ",
            10: "とお",
        }
        return native.get(n, _int_to_japanese_kana(n) + "こ")
    if unit == "個":
        if n == 1:
            return "いっこ"
        if n == 6:
            return "ろっこ"
        if n == 8:
            return "はっこ"
        if n % 10 == 0 and n > 0:
            return _int_to_japanese_kana(n - 10 if n > 10 else 0).replace("ぜろ", "") + "じゅっこ"
        return _int_to_japanese_kana(n) + "こ"
    if unit == "本":
        if n == 1:
            return "いっぽん"
        if n == 3:
            return "さんぼん"
        if n == 6:
            return "ろっぽん"
        if n == 8:
            return "はっぽん"
        if n == 10:
            return "じゅっぽん"
        return _int_to_japanese_kana(n) + "ほん"
    if unit == "枚":
        return _int_to_japanese_kana(n) + "まい"
    if unit == "冊":
        if n == 1:
            return "いっさつ"
        if n == 8:
            return "はっさつ"
        if n == 10:
            return "じゅっさつ"
        return _int_to_japanese_kana(n) + "さつ"
    if unit == "回":
        if n == 1:
            return "いっかい"
        if n == 6:
            return "ろっかい"
        if n == 8:
            return "はっかい"
        if n == 10:
            return "じゅっかい"
        return _int_to_japanese_kana(n) + "かい"
    if unit == "階":
        if n == 1:
            return "いっかい"
        if n == 3:
            return "さんがい"
        if n == 6:
            return "ろっかい"
        if n == 8:
            return "はっかい"
        if n == 10:
            return "じゅっかい"
        return _int_to_japanese_kana(n) + "かい"
    if unit == "歳":
        if n == 1:
            return "いっさい"
        if n == 8:
            return "はっさい"
        if n == 10:
            return "じゅっさい"
        if n == 20:
            return "はたち"
        return _int_to_japanese_kana(n) + "さい"
    if unit == "番":
        return _int_to_japanese_kana(n) + "ばん"
    if unit == "km":
        return _int_to_japanese_kana(n) + "きろ"
    if unit == "%":
        return _int_to_japanese_kana(n) + "ぱーせんと"
    return _int_to_japanese_kana(n) + unit


def _normalize_latin_acronym(token: str) -> str:
    upper = token.upper()
    if upper in LATIN_ACRONYM_MAP:
        return LATIN_ACRONYM_MAP[upper]
    # Siglas en mayúsculas de 2+ letras -> deletreo japonés.
    if upper == token and len(token) >= 2 and token.isalpha():
        return "".join(LATIN_LETTER_KANA.get(ch, ch) for ch in upper)
    # Mixto tipo JLPT5 o API2 -> convierte parte alfabética conocida.
    return token


_RE_TIME = re.compile(r"(\d{1,2})時(\d{1,2})分")
_RE_DATE_FULL = re.compile(r"(\d{4})年(\d{1,2})月(\d{1,2})日")
_RE_DATE_MD = re.compile(r"(\d{1,2})月(\d{1,2})日")
_RE_MAN_YEN = re.compile(r"(\d{1,3}(?:,\d{3})+|\d+)万円")
_RE_COUNTER = re.compile(r"(\d{1,3}(?:,\d{3})+|\d+)(時|分|月|日|年|円|人|つ|個|本|枚|冊|回|階|歳|番|km|%)")
_RE_DECIMAL = re.compile(r"(\d+)\.(\d+)")
_RE_NUMBER = re.compile(r"\d{1,3}(?:,\d{3})+|\d+")
_RE_ACRONYM = re.compile(r"(?<![A-Za-z0-9])(Wi-Fi|N[1-5]|[A-Z]{2,})(?![A-Za-z0-9])")


def _normalize_numbers_and_acronyms(text: str) -> str:
    # Fechas y horas primero para no fragmentar partes.
    out = _RE_DATE_FULL.sub(
        lambda m: (
            _format_counter_kana(_parse_int(m.group(1)), "年")
            + _format_month_kana(_parse_int(m.group(2)))
            + _format_day_kana(_parse_int(m.group(3)))
        ),
        text,
    )
    out = _RE_DATE_MD.sub(
        lambda m: _format_month_kana(_parse_int(m.group(1))) + _format_day_kana(_parse_int(m.group(2))),
        out,
    )
    out = _RE_TIME.sub(
        lambda m: _format_hour_kana(_parse_int(m.group(1))) + _format_minute_kana(_parse_int(m.group(2))),
        out,
    )
    out = _RE_MAN_YEN.sub(lambda m: _format_counter_kana(_parse_int(m.group(1)), "万円"), out)
    out = _RE_COUNTER.sub(lambda m: _format_counter_kana(_parse_int(m.group(1)), m.group(2)), out)
    out = _RE_DECIMAL.sub(
        lambda m: _int_to_japanese_kana(int(m.group(1)))
        + "てん"
        + "".join(_DIGIT_KANA[int(ch)] for ch in m.group(2)),
        out,
    )
    out = _RE_NUMBER.sub(lambda m: _int_to_japanese_kana(_parse_int(m.group(0))), out)
    out = _RE_ACRONYM.sub(lambda m: _normalize_latin_acronym(m.group(1)), out)
    return out


def normalize_tts_input(display_text: str, lane: str) -> str:
    """Genera ``tts_input`` optimizado sin mutar nunca ``display_text``."""
    raw = str(display_text or "")
    if lane == "A_mora":
        base = _strip_dual_kana_label(raw)
        if not base or is_sokuon_only(base):
            return ""
        if base in MORA_OVERRIDES:
            return MORA_OVERRIDES[base]
        return hiragana_to_katakana(base)

    # Carril B y C: preservar kanji intactos (ModernBERT-ja infiere pitch/partículas).
    # Normalizar únicamente dígitos/fechas/horas/contadores y siglas latinas.
    cleaned = unicodedata.normalize("NFKC", raw).strip()
    return _normalize_numbers_and_acronyms(cleaned)


def _g2p_text_to_katakana(text: str, g2p_fn: Callable[[str], str] | None = None) -> str:
    if g2p_fn is not None:
        return hiragana_to_katakana(g2p_fn(text))
    if pyopenjtalk is not None:
        try:
            kana = pyopenjtalk.g2p(text, kana=True)
            if isinstance(kana, str) and kana.strip():
                return hiragana_to_katakana(kana)
        except Exception:
            pass
    tagger = _get_fugashi_tagger()
    if tagger is not None:
        try:
            parts: list[str] = []
            for word in tagger(text):
                kana = getattr(word.feature, "kana", None) or getattr(word.feature, "pron", None)
                parts.append(str(kana) if kana else word.surface)
            return hiragana_to_katakana("".join(parts))
        except Exception:
            pass
    # Respaldo local sin dependencias nativas.
    replaced = text
    for kanji_form, kana_form in _FALLBACK_KANJI_READINGS:
        if kanji_form in replaced:
            replaced = replaced.replace(kanji_form, kana_form)
    return hiragana_to_katakana(replaced)


def to_expected_kana(
    text: str,
    reading_hint: str | None = None,
    lane: str = "B_vocab_sentence",
    g2p_fn: Callable[[str], str] | None = None,
) -> str:
    """Genera la lectura canónica en katakana normalizado."""
    if lane == "A_mora":
        base = _strip_dual_kana_label(text)
        if not base or is_sokuon_only(base):
            return ""
        if base in MORA_OVERRIDES:
            return MORA_OVERRIDES[base]
        return normalize_for_kana_cer(base, g2p_fn=g2p_fn)

    normalized_input = normalize_tts_input(text, lane)
    # Si hay pista explícita puramente kana, usarla para evitar desambiguaciones erróneas en local.
    if reading_hint and g2p_fn is None and pyopenjtalk is None:
        hint_clean = _normalize_numbers_and_acronyms(unicodedata.normalize("NFKC", reading_hint).strip())
        if _KANA_ONLY_RE.match(hint_clean):
            return hiragana_to_katakana(_PUNCT_STRIP_RE.sub("", hint_clean))

    kana = _g2p_text_to_katakana(normalized_input, g2p_fn=g2p_fn)
    return _PUNCT_STRIP_RE.sub("", hiragana_to_katakana(kana))


def _unify_long_vowels(katakana: str) -> str:
    """Unifica variantes de vocal larga (ej. コウ/コオ -> コー, エイ/エエ -> エー)."""
    if not katakana:
        return ""
    chars = list(katakana)
    out: list[str] = []
    for ch in chars:
        if not out:
            out.append(ch)
            continue
        prev = out[-1]
        if prev == "ー":
            if ch == "ー":
                continue
            out.append(ch)
            continue
        prev_vowel = _VOWEL_CLASS.get(prev)
        if prev_vowel is None:
            out.append(ch)
            continue
        if ch == "ー":
            out.append("ー")
        elif prev_vowel == "a" and ch == "ア":
            out.append("ー")
        elif prev_vowel == "i" and ch == "イ":
            out.append("ー")
        elif prev_vowel == "u" and ch == "ウ":
            out.append("ー")
        elif prev_vowel == "e" and ch in ("エ", "イ"):
            out.append("ー")
        elif prev_vowel == "o" and ch in ("オ", "ウ"):
            out.append("ー")
        else:
            out.append(ch)
    return "".join(out)


def normalize_for_kana_cer(
    text: str,
    reading_hint: str | None = None,
    g2p_fn: Callable[[str], str] | None = None,
) -> str:
    """Normaliza hipótesis ASR o referencia a katakana puro para Kana-CER."""
    raw = unicodedata.normalize("NFKC", str(text or "")).strip()
    if not raw:
        return ""
    raw = _normalize_numbers_and_acronyms(raw)

    if reading_hint and g2p_fn is None and pyopenjtalk is None:
        hint_clean = _normalize_numbers_and_acronyms(unicodedata.normalize("NFKC", reading_hint).strip())
        if _KANA_ONLY_RE.match(hint_clean):
            raw = hint_clean

    kata = _g2p_text_to_katakana(raw, g2p_fn=g2p_fn)
    kata = hiragana_to_katakana(kata)
    kata = _PUNCT_STRIP_RE.sub("", kata)

    # Equivalencias fonéticas obligatorias.
    kata = kata.replace("ヲ", "オ").replace("ヂ", "ジ").replace("ヅ", "ズ").replace("ヴ", "ブ")
    kata = _unify_long_vowels(kata)
    return kata


def _levenshtein_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def compute_kana_cer(
    hypothesis: str,
    expected_kana: str,
    g2p_fn: Callable[[str], str] | None = None,
) -> float:
    """Calcula Kana-CER tras normalizar ambos lados a katakana fonético."""
    hyp_norm = normalize_for_kana_cer(hypothesis, g2p_fn=g2p_fn)
    ref_norm = normalize_for_kana_cer(expected_kana, g2p_fn=g2p_fn)
    if not ref_norm:
        return 0.0 if not hyp_norm else 1.0
    dist = _levenshtein_distance(hyp_norm, ref_norm)
    return dist / max(1, len(ref_norm))


def detect_batch_shift(
    batch_results: list[dict[str, Any]],
    g2p_fn: Callable[[str], str] | None = None,
) -> list[dict[str, Any]]:
    """Detecta posibles desplazamientos off-by-one dentro de un mismo lote.

    Espera dicts con ``id``, ``hypothesis`` y ``expected_kana`` en el orden del lote.
    Marca ``SHIFT_DETECTED`` cuando ``cer_self >= 0.50`` y un vecino (``i-1`` o ``i+1``)
    coincide con ``cer <= 0.15``.
    """
    flagged: list[dict[str, Any]] = []
    n = len(batch_results)
    for idx, row in enumerate(batch_results):
        hyp = str(row.get("hypothesis") or "")
        ref = str(row.get("expected_kana") or "")
        cer_self = compute_kana_cer(hyp, ref, g2p_fn=g2p_fn)
        if cer_self < 0.50:
            continue
        cer_prev = (
            compute_kana_cer(hyp, str(batch_results[idx - 1].get("expected_kana") or ""), g2p_fn=g2p_fn)
            if idx > 0
            else 1.0
        )
        cer_next = (
            compute_kana_cer(hyp, str(batch_results[idx + 1].get("expected_kana") or ""), g2p_fn=g2p_fn)
            if idx + 1 < n
            else 1.0
        )
        best = min(cer_prev, cer_next)
        if best <= 0.15:
            matched_idx = idx - 1 if cer_prev <= cer_next else idx + 1
            flagged.append(
                {
                    "id": row.get("id"),
                    "index": idx,
                    "status": "SHIFT_DETECTED",
                    "cer_self": round(cer_self, 4),
                    "matched_neighbor_id": batch_results[matched_idx].get("id"),
                    "matched_offset": matched_idx - idx,
                    "cer_neighbor": round(best, 4),
                }
            )
    return flagged


def count_moras(kana: str) -> int:
    """Cuenta moras fonológicas en una cadena katakana/hiragana."""
    kata = _PUNCT_STRIP_RE.sub("", hiragana_to_katakana(kana))
    return sum(1 for ch in kata if ch not in _SMALL_YOON)


def compute_audio_hash(
    lane: str,
    speaker: str,
    tts_input: str,
    turns: list[dict[str, Any]] | None = None,
) -> str:
    """SHA-256 corto (16 hex) determinista de (lane + speaker + tts_input/turns)."""
    canonical = {
        "lane": lane,
        "speaker": speaker,
        "tts_input": tts_input,
        "turns": [
            {
                "speaker": t.get("speaker", ""),
                "tts_input": t.get("tts_input", ""),
            }
            for t in (turns or [])
        ]
        if turns is not None
        else None,
    }
    payload = json.dumps(canonical, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]
