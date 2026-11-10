import * as wanakana from 'wanakana';

export type InputConversionMode = 'latin' | 'hiragana' | 'katakana';

export type ConvertedInputState = {
  value: string;
  pendingLatin: string;
};

const HIRAGANA_DIGRAPH_PREFIXES = new Set([
  'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'g', 'z', 'd', 'b', 'p', 'v', 'j', 'f', 'c',
  'ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'by', 'py', 'ts',
]);

export function convertRomajiIncremental(
  rawText: string,
  mode: InputConversionMode,
): ConvertedInputState {
  if (mode === 'latin') {
    return { value: rawText, pendingLatin: '' };
  }

  let trailingLatin = '';
  const match = rawText.match(/([a-zA-Z']+)$/);
  if (match) {
    trailingLatin = match[1].toLowerCase();
  }

  // Convert completed syllables with wanakana IMEMode
  const converted =
    mode === 'hiragana'
      ? wanakana.toHiragana(rawText, { IMEMode: true })
      : wanakana.toKatakana(rawText, { IMEMode: true });

  const trailingAfter = converted.match(/([a-zA-Z']+)$/);
  const pendingLatin = trailingAfter ? trailingAfter[1].toLowerCase() : '';

  if (pendingLatin && HIRAGANA_DIGRAPH_PREFIXES.has(pendingLatin)) {
    return { value: converted, pendingLatin };
  }
  return { value: converted, pendingLatin };
}

export function finalizeConvertedInput(
  rawText: string,
  mode: InputConversionMode,
): string {
  if (mode === 'latin') return rawText;
  return mode === 'hiragana'
    ? wanakana.toHiragana(rawText, { IMEMode: false })
    : wanakana.toKatakana(rawText, { IMEMode: false });
}
