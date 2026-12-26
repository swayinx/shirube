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

const JP_FONT_LINK_ID = 'shirube-jp-font';

const JP_FONT_STYLESHEETS: Record<JpFontId, string> = {
  klee: 'https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&display=swap',
  ud: 'https://fonts.googleapis.com/css2?family=BIZ+UDPGothic:wght@400;700&display=swap',
  mincho: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;700&display=swap'
};

/**
 * Mantiene un único `<link id="shirube-jp-font">` en `<head>` y actualiza solo
 * su `href` para evitar descargar o mantener múltiples fuentes CJK activas.
 */
export function ensureJpFontStylesheetLoaded(font: JpFontId): void {
  if (typeof document === 'undefined' || !document.head) return;
  const href = JP_FONT_STYLESHEETS[font] ?? JP_FONT_STYLESHEETS[DEFAULT_JP_FONT];
  let link = document.getElementById(JP_FONT_LINK_ID) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = JP_FONT_LINK_ID;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (link.href !== href) {
    link.href = href;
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
    } catch (_err) {
      // Ignorar errores de almacenamiento restringido
    }
  }
  ensureJpFontStylesheetLoaded(next);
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
    } catch (_err) {
      // Ignorar errores de almacenamiento restringido
    }
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.jpScale = next;
  }
}
