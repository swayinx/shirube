// Cargador y parser de trazos vectoriales KanjiVG locales para kana y kanji.
// Soporta schema v2 (cuantizado 0..100, shards por nivel vía index.json) con fallback a v1 (0..109, codePoint % 32).

export const STROKE_VIEWBOX_V2 = 100;
export const STROKE_VIEWBOX_V1 = 109;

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
  viewBox?: number;
  isSmallVariant?: boolean;
  elements?: string[];
  printDiffNote?: string;
}

interface StrokeIndexManifest {
  schema?: string;
  viewBox?: number;
  shards?: Record<string, { count: number; bytes: number; sha256: string }>;
  shardChars?: Record<string, string>;
  charToShard?: Record<string, string>;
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

let indexLoaded = false;
let indexInflight: Promise<void> | null = null;
let activeSchema: 'v1' | 'v2' = 'v1';
let activeViewBox: number = STROKE_VIEWBOX_V1;
const charToShardMap = new Map<string, string>();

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

const DAKUTEN_STROKES_V1: Array<{ d: string; startX: number; startY: number }> = [
  { d: 'M 83,16 c 2.8,2.6 5.4,6.4 6.8,9.8', startX: 83, startY: 16 },
  { d: 'M 91,11 c 2.8,2.5 5.4,6 6.8,9.4', startX: 91, startY: 11 }
];

const HANDAKUTEN_STROKE_V1: { d: string; startX: number; startY: number } = {
  d: 'M 90,12 a 5.2,5.2 0 1,0 0.01,0',
  startX: 90,
  startY: 12
};

const DAKUTEN_STROKES_V2: Array<{ d: string; startX: number; startY: number }> = [
  { d: 'M76,15c3,2 5,6 6,9', startX: 76, startY: 15 },
  { d: 'M83,10c3,2 5,6 6,9', startX: 83, startY: 10 }
];

const HANDAKUTEN_STROKE_V2: { d: string; startX: number; startY: number } = {
  d: 'M83,11a5,5 0 1,0 0.01,0',
  startX: 83,
  startY: 11
};

export function getStrokeViewBox(glyph?: KanjivgGlyph | null): number {
  return glyph?.viewBox ?? activeViewBox;
}

export function resetStrokeCacheForTests(): void {
  shardCache.clear();
  inflightShards.clear();
  indexLoaded = false;
  indexInflight = null;
  activeSchema = 'v1';
  activeViewBox = STROKE_VIEWBOX_V1;
  charToShardMap.clear();
}

function toCodeHex(ch: string): string {
  const cp = ch.codePointAt(0);
  return cp !== undefined ? cp.toString(16).toLowerCase().padStart(5, '0') : '';
}

function clampCoord(val: number): number {
  return Math.max(9, Math.min(100, Math.round(val)));
}

function getExtraMarks(mark: string, viewBox: number) {
  if (mark === '\u3099') {
    return viewBox === STROKE_VIEWBOX_V2 ? DAKUTEN_STROKES_V2 : DAKUTEN_STROKES_V1;
  }
  if (mark === '\u309a') {
    return [viewBox === STROKE_VIEWBOX_V2 ? HANDAKUTEN_STROKE_V2 : HANDAKUTEN_STROKE_V1];
  }
  return [];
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
  return printDiffNote
    ? { char, codeHex, strokes, viewBox: STROKE_VIEWBOX_V1, printDiffNote }
    : { char, codeHex, strokes, viewBox: STROKE_VIEWBOX_V1 };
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
        const extraMarks = getExtraMarks(mark, STROKE_VIEWBOX_V1);
        const combined = [...parsed.strokes];
        for (const extra of extraMarks) {
          combined.push({
            index: combined.length + 1,
            d: extra.d,
            startX: extra.startX,
            startY: extra.startY
          });
        }
        return {
          char: rawChar,
          codeHex: directHex,
          strokes: combined,
          viewBox: STROKE_VIEWBOX_V1
        };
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

async function ensureStrokeIndexLoaded(): Promise<void> {
  if (indexLoaded) return;
  if (indexInflight) return indexInflight;
  indexInflight = (async () => {
    if (typeof fetch !== 'function') return;
    try {
      const resp = await fetch('/strokes/index.json');
      if (!resp.ok) return;
      const manifest = (await resp.json()) as StrokeIndexManifest;
      if (manifest.schema === 'shirube.stroke-shards.v2') {
        activeSchema = 'v2';
        activeViewBox =
          typeof manifest.viewBox === 'number' && manifest.viewBox > 0
            ? manifest.viewBox
            : STROKE_VIEWBOX_V2;
        charToShardMap.clear();
        if (manifest.charToShard) {
          for (const [ch, shard] of Object.entries(manifest.charToShard)) {
            charToShardMap.set(ch, shard);
          }
        }
        if (manifest.shardChars) {
          for (const [shard, chars] of Object.entries(manifest.shardChars)) {
            for (const ch of chars) {
              charToShardMap.set(ch, shard);
            }
          }
        }
      } else {
        activeSchema = 'v1';
        activeViewBox = STROKE_VIEWBOX_V1;
      }
    } catch {
      // Fallback silencioso a v1 (codePoint % 32, viewBox 109)
      activeSchema = 'v1';
      activeViewBox = STROKE_VIEWBOX_V1;
    } finally {
      indexLoaded = true;
      indexInflight = null;
    }
  })();
  return indexInflight;
}

function getShardNameV1(char: string): string | null {
  const cp = char.codePointAt(0);
  if (cp === undefined) return null;
  return cp >= 0x3040 && cp <= 0x30ff
    ? 'kana.json'
    : `kanji-${(cp % 32).toString(16).padStart(2, '0')}.json`;
}

function resolveShardLookupChar(rawChar: string): string {
  const smallBase = SMALL_TO_NORMAL_KANA[rawChar];
  if (smallBase) return smallBase;
  const decomposed = Array.from(rawChar.normalize('NFD'));
  if (decomposed.length >= 2 && (decomposed[1] === '\u3099' || decomposed[1] === '\u309a')) {
    return decomposed[0];
  }
  return rawChar;
}

function getShardName(char: string): string | null {
  if (activeSchema === 'v2') {
    const direct = charToShardMap.get(char);
    if (direct) return direct;
    const base = resolveShardLookupChar(char);
    const baseShard = charToShardMap.get(base);
    if (baseShard) return baseShard;
    const cp = char.codePointAt(0);
    if (cp !== undefined && cp >= 0x3040 && cp <= 0x30ff) {
      return 'kana.json';
    }
    return 'strokes-extra.json';
  }
  return getShardNameV1(char);
}

function resolveGlyphFromShard(
  rawChar: string,
  shard: Record<string, KanjivgGlyph>,
  viewBox: number
): KanjivgGlyph | null {
  const direct = shard[rawChar];
  if (direct) {
    return direct.viewBox ? direct : { ...direct, viewBox };
  }

  const smallBase = SMALL_TO_NORMAL_KANA[rawChar];
  if (smallBase && shard[smallBase]) {
    return {
      ...shard[smallBase],
      char: rawChar,
      viewBox: shard[smallBase].viewBox ?? viewBox,
      isSmallVariant: true
    };
  }

  const decomposed = Array.from(rawChar.normalize('NFD'));
  if (decomposed.length >= 2) {
    const baseChar = decomposed[0];
    const mark = decomposed[1];
    const baseGlyph = shard[baseChar];
    if (baseGlyph) {
      const vb = baseGlyph.viewBox ?? viewBox;
      const extraMarks = getExtraMarks(mark, vb);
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
          viewBox: vb,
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
        glyph = resolveGlyphFromShard(rawChar, shard, activeViewBox);
      }
    }
    if (glyph) {
      seenChars.add(rawChar);
      glyphs.push(glyph);
    }
  }

  return glyphs;
}

/**
 * Carga perezosa de un glifo desde `/strokes/` con caché.
 * En v2 resuelve el shard exacto por nivel mediante `index.json` en O(1);
 * en fallback v1 usa `kana.json` o `kanji-XX.json` (`codePoint % 32`).
 */
export async function loadGlyphStrokes(char: string): Promise<KanjivgGlyph | null> {
  await ensureStrokeIndexLoaded();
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
        } catch (_err) {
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

  return resolveGlyphFromShard(char, shard, activeViewBox);
}
