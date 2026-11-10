import { applyTheme, resolveTheme } from '../src/theme';
import uiSettings from './ui-settings.json';

export function readUiTheme(): string {
  if (typeof window === 'undefined') return uiSettings.defaultThemeId;
  try {
    const stored = window.localStorage.getItem(uiSettings.themeStorageKey);
    return resolveTheme(stored ?? uiSettings.defaultThemeId).id;
  } catch {
    return uiSettings.defaultThemeId;
  }
}

export function applyUiTheme(themeId: string): { id: string; warning?: string } {
  const resolved = applyTheme(themeId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(uiSettings.themeStorageKey, resolved.id);
    } catch {
      return {
        id: resolved.id,
        warning: 'No se pudo guardar el tema en este navegador; se mantiene en esta pestaña.',
      };
    }
  }
  return { id: resolved.id };
}

export function readUiFontSize(): number {
  const { min, max, step, default: def } = uiSettings.japaneseFont;
  if (typeof window === 'undefined') return def;
  try {
    const raw = window.localStorage.getItem(uiSettings.fontStorageKey);
    if (!raw) return def;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < min || parsed > max || (parsed - min) % step !== 0) {
      return def;
    }
    return parsed;
  } catch {
    return def;
  }
}

export function saveUiFontSize(size: number): { size: number; warning?: string } {
  const { min, max, step, default: def } = uiSettings.japaneseFont;
  const valid =
    Number.isInteger(size) && size >= min && size <= max && (size - min) % step === 0 ? size : def;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(uiSettings.fontStorageKey, String(valid));
    } catch {
      return {
        size: valid,
        warning: 'No se pudo guardar el tamaño de fuente; se mantiene en esta pestaña.',
      };
    }
  }
  return { size: valid };
}
