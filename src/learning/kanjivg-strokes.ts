// Cargador y parser de trazos vectoriales KanjiVG locales para kana y kanji.
export interface KanjivgStroke {
  index: number;
  d: string;
  startX: number;
  startY: number;
  kvgType?: string;
  terminationHint?: string;
  median?: Array<[number, number]>;
}

export interface KanjivgGlyph {
  char: string;
  codeHex: string;
  strokes: KanjivgStroke[];
  isSmallVariant?: boolean;
  elements?: string[];
  printDiffNote?: string;
}

const PRINT_DIFF_NOTES: Record<string, string> = {
  き: 'En escritura a mano (Kyōkashotai), el trazo 3 y el lazo inferior (trazo 4) quedan separados.',
  さ: 'En escritura a mano (Kyōkashotai), el trazo 2 y la curva inferior (trazo 3) van separados.',
  そ: 'Se escribe de un solo trazo continuo en zigzag antes de la curva inferior.',
  り: 'Se escribe con dos trazos claramente separados (el primero termina con hane corto, el segundo con harai).',
  ふ: 'En manuscrito los cuatro trazos están separados, aunque algunas fuentes los unan.',
  ら: 'El punto superior va claramente separado de la curva inferior.'
};

const shardCache = new Map<string, Record<string, KanjivgGlyph>>();
const inflightShards = new Map<string, Promise<Record<string, KanjivgGlyph>>>();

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
    const typeMatch = tag.match(/\bkvg:type="([^"]+)"/i);
    const moveMatch = d.match(/^[Mm]\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/);
    const startX = moveMatch ? clampCoord(Number(moveMatch[1])) : 54;
    const startY = moveMatch ? clampCoord(Number(moveMatch[2])) : 54;
    strokes.push({
      index: strokes.length + 1,
      d,
      startX,
      startY,
      kvgType: typeMatch ? typeMatch[1] : undefined
    });
  }

  if (strokes.length === 0) return null;
  const printDiffNote = PRINT_DIFF_NOTES[char];
  return printDiffNote ? { char, codeHex, strokes, printDiffNote } : { char, codeHex, strokes };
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

export function extractStrokeChars(text: string): string[] {
  return Array.from(text.trim()).filter(
    (c) => c && !/[\s・、。「」『』（）()／/!?！？ー〜～0-9a-zA-Z]/.test(c)
  );
}

function getShardName(char: string): string | null {
  const cp = char.codePointAt(0);
  if (cp === undefined) return null;
  return cp >= 0x3040 && cp <= 0x30ff
    ? 'kana.json'
    : `kanji-${(cp % 32).toString(16).padStart(2, '0')}.json`;
}

function resolveGlyphFromShard(
  rawChar: string,
  shard: Record<string, KanjivgGlyph>
): KanjivgGlyph | null {
  const direct = shard[rawChar];
  if (direct) return direct;

  const smallBase = SMALL_TO_NORMAL_KANA[rawChar];
  if (smallBase && shard[smallBase]) {
    return {
      ...shard[smallBase],
      char: rawChar,
      isSmallVariant: true
    };
  }

  const decomposed = Array.from(rawChar.normalize('NFD'));
  if (decomposed.length >= 2) {
    const baseChar = decomposed[0];
    const mark = decomposed[1];
    const baseGlyph = shard[baseChar];
    if (baseGlyph) {
      const extraMarks =
        mark === '\u3099'
          ? DAKUTEN_STROKES
          : mark === '\u309a'
            ? [HANDAKUTEN_STROKE]
            : [];
      if (extraMarks.length > 0) {
        const combined = [...baseGlyph.strokes];
        for (const extra of extraMarks) {
          combined.push({
            index: combined.length + 1,
            d: extra.d,
            startX: extra.startX,
            startY: extra.startY
          });
        }
        return {
          ...baseGlyph,
          char: rawChar,
          codeHex: toCodeHex(rawChar),
          strokes: combined
        };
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
  const glyphs: KanjivgGlyph[] = [];
  const seenChars = new Set<string>();

  for (const rawChar of extractStrokeChars(text)) {
    if (seenChars.has(rawChar)) continue;
    let glyph: KanjivgGlyph | null = null;
    if (customLookup) {
      glyph = resolveCharGlyph(rawChar, customLookup);
    } else {
      const shardName = getShardName(rawChar);
      const shard = shardName ? shardCache.get(shardName) : undefined;
      if (shard) {
        glyph = resolveGlyphFromShard(rawChar, shard);
      }
    }
    if (glyph) {
      seenChars.add(rawChar);
      glyphs.push(glyph);
    }
  }

  return glyphs;
}

/** Carga perezosa de un glifo desde `/strokes/kana.json` o `/strokes/kanji-XX.json` con caché. */
export async function loadGlyphStrokes(char: string): Promise<KanjivgGlyph | null> {
  const shardName = getShardName(char);
  if (!shardName) return null;

  let shard = shardCache.get(shardName);
  if (!shard) {
    let pending = inflightShards.get(shardName);
    if (!pending) {
      pending = (async () => {
        if (typeof fetch !== 'function') return {};
        try {
          const resp = await fetch(`/strokes/${shardName}`);
          if (resp.ok) {
            return (await resp.json()) as Record<string, KanjivgGlyph>;
          }
        } catch {
          // Fall back to empty shard on network/parse error
        }
        return {};
      })().then((loaded) => {
        shardCache.set(shardName, loaded);
        inflightShards.delete(shardName);
        return loaded;
      });
      inflightShards.set(shardName, pending);
    }
    shard = await pending;
  }

  return resolveGlyphFromShard(char, shard);
}
