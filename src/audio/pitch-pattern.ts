// Segmentación de moras y cálculo determinista de contorno tonal (pitch accent).

const SMALL_KANA = new Set([
  'ゃ', 'ゅ', 'ょ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ゎ',
  'ャ', 'ュ', 'ョ', 'ァ', 'ィ', 'ゥ', 'ェ', 'ォ', 'ヮ'
]);

const PUNCT_RE = /[\s。、．，,.!?！？・/「」『』()（）\-～〜]/g;

export type PitchAccentType = 'heiban' | 'atamadaka' | 'nakadaka' | 'odaka';

export type PitchNode = 0 | 1;

export interface PitchMoraPattern {
  moras: string[];
  /** n + 1 nodos binarios (0 = L, 1 = H), incluyendo la partícula final. */
  nodes: PitchNode[];
  accentKernel: number;
  accentType: PitchAccentType;
}

/**
 * Segmenta una lectura en kana en moras japonesas:
 * - fusiona kana pequeño (ゃゅょぁぃぅぇぉ y equivalentes katakana) con la mora previa,
 * - conserva っ/ッ, ん/ン y ー como moras independientes.
 */
export function segmentMoras(kana: string): string[] {
  const clean = kana.replace(PUNCT_RE, '');
  const moras: string[] = [];
  for (const ch of clean) {
    if (SMALL_KANA.has(ch) && moras.length > 0) {
      moras[moras.length - 1] += ch;
    } else {
      moras.push(ch);
    }
  }
  return moras;
}

/**
 * Devuelve el contorno binario de n + 1 nodos (0 = bajo, 1 = alto) incluyendo
 * la partícula final para distinguir Heiban (0) de Odaka (n).
 * Si accentKernel es null o inválido, devuelve null (nunca inventa acentos).
 */
export function buildPitchMoraPattern(
  kana: string,
  accentKernel: number | null
): PitchMoraPattern | null {
  if (accentKernel === null || !Number.isInteger(accentKernel) || accentKernel < 0) {
    return null;
  }

  const moras = segmentMoras(kana);
  const n = moras.length;
  if (n === 0 || accentKernel > n) {
    return null;
  }

  const nodes: PitchNode[] = [];
  let accentType: PitchAccentType;

  if (accentKernel === 0) {
    accentType = 'heiban';
    for (let i = 0; i <= n; i += 1) {
      nodes.push(i === 0 ? 0 : 1);
    }
  } else if (accentKernel === 1) {
    accentType = 'atamadaka';
    for (let i = 0; i <= n; i += 1) {
      nodes.push(i === 0 ? 1 : 0);
    }
  } else {
    accentType = accentKernel === n ? 'odaka' : 'nakadaka';
    for (let i = 0; i <= n; i += 1) {
      nodes.push(i === 0 ? 0 : i < accentKernel ? 1 : 0);
    }
  }

  return { moras, nodes, accentKernel, accentType };
}
