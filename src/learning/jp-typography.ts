export type JpFontId = 'klee' | 'ud' | 'mincho';
export type JpScaleId = 'normal' | 'large';

export const JP_FONT_STORAGE_KEY = 'shirube.jp-font.v1';
export const JP_SCALE_STORAGE_KEY = 'shirube.jp-scale.v1';

const DEFAULT_JP_FONT: JpFontId = 'klee';
const DEFAULT_JP_SCALE: JpScaleId = 'normal';

function resolveLocalStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isJpFontId(value: string | null): value is JpFontId {
  return value === 'klee' || value === 'ud' || value === 'mincho';
}

function isJpScaleId(value: string | null): value is JpScaleId {
  return value === 'normal' || value === 'large';
}

/**
 * Lee la preferencia de tipografía japonesa de forma segura en SSR/Node.
 */
export function getJpFontPreference(): JpFontId {
  const storage = resolveLocalStorageSafe();
  if (!storage) return DEFAULT_JP_FONT;
  try {
    const saved = storage.getItem(JP_FONT_STORAGE_KEY);
    return isJpFontId(saved) ? saved : DEFAULT_JP_FONT;
  } catch {
    return DEFAULT_JP_FONT;
  }
}

/**
 * Persiste la preferencia de tipografía japonesa y la aplica al documento.
 */
export function setJpFontPreference(font: JpFontId): void {
  const next: JpFontId = isJpFontId(font) ? font : DEFAULT_JP_FONT;
  const storage = resolveLocalStorageSafe();
  if (storage) {
    try {
      storage.setItem(JP_FONT_STORAGE_KEY, next);
    } catch {
      // Ignorar errores de almacenamiento restringido
    }
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.jpFont = next;
  }
}

/**
 * Lee la preferencia de escala tipográfica japonesa de forma segura en SSR/Node.
 */
export function getJpScalePreference(): JpScaleId {
  const storage = resolveLocalStorageSafe();
  if (!storage) return DEFAULT_JP_SCALE;
  try {
    const saved = storage.getItem(JP_SCALE_STORAGE_KEY);
    return isJpScaleId(saved) ? saved : DEFAULT_JP_SCALE;
  } catch {
    return DEFAULT_JP_SCALE;
  }
}

/**
 * Persiste la preferencia de escala tipográfica japonesa y la aplica al documento.
 */
export function setJpScalePreference(scale: JpScaleId): void {
  const next: JpScaleId = isJpScaleId(scale) ? scale : DEFAULT_JP_SCALE;
  const storage = resolveLocalStorageSafe();
  if (storage) {
    try {
      storage.setItem(JP_SCALE_STORAGE_KEY, next);
    } catch {
      // Ignorar errores de almacenamiento restringido
    }
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.jpScale = next;
  }
}
