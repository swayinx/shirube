// Cargador y parser de trazos vectoriales KanjiVG locales para kana y kanji.
export interface KanjivgStroke {
  index: number;
  d: string;
  startX: number;
  startY: number;
}

export interface KanjivgGlyph {
  char: string;
  codeHex: string;
  strokes: KanjivgStroke[];
  isSmallVariant?: boolean;
}

let hiraganaRaw: Record<string, string> = {};
try {
  hiraganaRaw = import.meta.glob('../../prototipo-ui/assets/sources/kanjivg-hiragana/*.svg', {
    eager: true,
    query: '?raw',
    import: 'default'
  });
} catch {
  hiraganaRaw = {};
}

let katakanaRaw: Record<string, string> = {};
try {
  katakanaRaw = import.meta.glob('../../prototipo-ui/assets/sources/kanjivg-katakana/*.svg', {
    eager: true,
    query: '?raw',
    import: 'default'
  });
} catch {
  katakanaRaw = {};
}

let kanjiRaw: Record<string, string> = {};
try {
  kanjiRaw = import.meta.glob('../../prototipo-ui/assets/sources/kanjivg-kanji/*.svg', {
    eager: true,
    query: '?raw',
    import: 'default'
  });
} catch {
  kanjiRaw = {};
}

const RAW_SVG_BY_HEX: Record<string, string> = {};
for (const bundle of [hiraganaRaw, katakanaRaw, kanjiRaw]) {
  for (const [filePath, svgText] of Object.entries(bundle)) {
    const fileName = filePath.split('/').pop() ?? '';
    const hex = fileName.replace(/\.svg$/i, '').toLowerCase();
    if (hex && typeof svgText === 'string') {
      RAW_SVG_BY_HEX[hex] = svgText;
    }
  }
}

const SMALL_TO_NORMAL_KANA: Record<string, string> = {
  ぁ: 'あ',
  ぃ: 'い',
  ぅ: 'う',
  ぇ: 'え',
  ぉ: 'お',
  ゃ: 'や',
  ゅ: 'ゆ',
  ょ: 'よ',
  っ: 'つ',
  ゎ: 'わ',
  ァ: 'ア',
  ィ: 'イ',
  ゥ: 'ウ',
  ェ: 'エ',
  ォ: 'オ',
  ャ: 'ヤ',
  ュ: 'ユ',
  ョ: 'ヨ',
  ッ: 'ツ',
  ヮ: 'ワ',
  ヵ: 'カ',
  ヶ: 'ケ'
};

const DAKUTEN_STROKES: Array<{ d: string; startX: number; startY: number }> = [
  { d: 'M 83,16 c 2.8,2.6 5.4,6.4 6.8,9.8', startX: 83, startY: 16 },
  { d: 'M 91,11 c 2.8,2.5 5.4,6 6.8,9.4', startX: 91, startY: 11 }
];

const HANDAKUTEN_STROKE: { d: string; startX: number; startY: number } = {
  d: 'M 90,12 a 5.2,5.2 0 1,0 0.01,0',
  startX: 90,
  startY: 12
};

function toCodeHex(ch: string): string {
  const cp = ch.codePointAt(0);
  return cp !== undefined ? cp.toString(16).toLowerCase().padStart(5, '0') : '';
}

function clampCoord(val: number): number {
  return Math.max(9, Math.min(100, Math.round(val)));
}

/** Extrae trazos numerados y puntos iniciales desde un archivo SVG estándar de KanjiVG (0..109). */
export function parseKanjivgSvg(
  rawSvg: string,
  char: string,
  codeHex: string
): KanjivgGlyph | null {
  const strokes: KanjivgStroke[] = [];
  const pathRegex = /<path\b[^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = pathRegex.exec(rawSvg)) !== null) {
    const tag = match[0];
    const dMatch = tag.match(/\bd="([^"]+)"/i);
    if (!dMatch) continue;
    const d = dMatch[1].trim();
    if (!d) continue;
    const moveMatch = d.match(/^[Mm]\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/);
    const startX = moveMatch ? clampCoord(Number(moveMatch[1])) : 54;
    const startY = moveMatch ? clampCoord(Number(moveMatch[2])) : 54;
    strokes.push({
      index: strokes.length + 1,
      d,
      startX,
      startY
    });
  }

  if (strokes.length === 0) return null;
  return { char, codeHex, strokes };
}

function resolveCharGlyph(
  rawChar: string,
  lookup: Record<string, string>
): KanjivgGlyph | null {
  const directHex = toCodeHex(rawChar);
  const directSvg = lookup[directHex];
  if (directSvg) {
    return parseKanjivgSvg(directSvg, rawChar, directHex);
  }

  const smallBase = SMALL_TO_NORMAL_KANA[rawChar];
  if (smallBase) {
    const smallHex = toCodeHex(smallBase);
    const smallSvg = lookup[smallHex];
    if (smallSvg) {
      const parsed = parseKanjivgSvg(smallSvg, rawChar, smallHex);
      if (parsed) return { ...parsed, isSmallVariant: true };
    }
  }

  const decomposed = Array.from(rawChar.normalize('NFD'));
  if (decomposed.length >= 2) {
    const baseChar = decomposed[0];
    const mark = decomposed[1];
    const baseHex = toCodeHex(baseChar);
    const baseSvg = lookup[baseHex];
    if (baseSvg) {
      const parsed = parseKanjivgSvg(baseSvg, rawChar, directHex);
      if (parsed) {
        const extraMarks =
          mark === '\u3099'
            ? DAKUTEN_STROKES
            : mark === '\u309a'
              ? [HANDAKUTEN_STROKE]
              : [];
        const combined = [...parsed.strokes];
        for (const extra of extraMarks) {
          combined.push({
            index: combined.length + 1,
            d: extra.d,
            startX: extra.startX,
            startY: extra.startY
          });
        }
        return { char: rawChar, codeHex: directHex, strokes: combined };
      }
    }
  }

  return null;
}

/** Obtiene la lista ordenada de glifos con trazos KanjiVG para una palabra, kana o compuesto. */
export function getStrokesForText(
  text: string,
  customLookup?: Record<string, string>
): KanjivgGlyph[] {
  const lookup = customLookup ?? RAW_SVG_BY_HEX;
  const glyphs: KanjivgGlyph[] = [];
  const seenChars = new Set<string>();

  for (const rawChar of Array.from(text.trim())) {
    if (!rawChar || /[\s・、。「」『』（）()／/!?！？ー〜～0-9a-zA-Z]/.test(rawChar)) {
      continue;
    }
    if (seenChars.has(rawChar)) continue;
    const glyph = resolveCharGlyph(rawChar, lookup);
    if (glyph) {
      seenChars.add(rawChar);
      glyphs.push(glyph);
    }
  }

  return glyphs;
}
