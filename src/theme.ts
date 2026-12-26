import contract from './theme-contract.json';

export type ThemeColors = Record<string, string>;

export type ThemeDefinition = {
  id: string;
  name: string;
  scheme: 'light' | 'dark';
  colors: ThemeColors;
};

const modules = import.meta.glob('./themes/*.json', { eager: true }) as Record<
  string,
  { default: ThemeDefinition } | ThemeDefinition
>;

export const themes: ThemeDefinition[] = Object.values(modules)
  .map(mod => ('default' in mod ? mod.default : mod))
  .sort((a, b) => a.name.localeCompare(b.name, 'es'));

const THEME_STORAGE_KEY = 'shirube.theme.v1';

function readStoredThemeId(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(THEME_STORAGE_KEY);
    }
  } catch (_err) {
    // Ignore storage errors
  }
  return null;
}

export function resolveTheme(id?: string | null): ThemeDefinition {
  const effectiveId = id ?? readStoredThemeId();
  if (effectiveId) {
    const found = themes.find(t => t.id === effectiveId);
    if (found) return found;
  } else {
    try {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ) {
        const darkTheme = themes.find(t => t.scheme === 'dark');
        if (darkTheme) return darkTheme;
      }
    } catch (_err) {
      // Ignore matchMedia errors
    }
  }
  const fallback = themes.find(t => t.id === contract.defaultThemeId) ?? themes[0];
  if (!fallback) {
    throw new Error('No se encontró ningún tema válido en src/themes/*.json');
  }
  return fallback;
}

function hexToRgbTriplet(value: string): string {
  const clean = value.slice(1);
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean.slice(0, 6);
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r}, ${g}, ${b}`;
}

export function applyTheme(
  id?: string | null,
  options?: { persist?: boolean }
): ThemeDefinition {
  const theme = resolveTheme(id);
  if (options?.persist) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme.id);
      }
    } catch (_err) {
      // Ignore storage errors
    }
  }
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.dataset.bsTheme = theme.scheme;
    root.style.colorScheme = theme.scheme;
    const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', theme.scheme);
    }
    for (const [key, val] of Object.entries(theme.colors)) {
      root.style.setProperty(`--${key}`, val);
      root.style.setProperty(`--${key}-rgb`, hexToRgbTriplet(val));
    }
  }
  return theme;
}
