// Resolución de portadas temáticas generadas por D8 sin rutas ni colores incrustados.
const rawCoverUrls: Record<string, string> =
  typeof import.meta.glob === 'function'
    ? import.meta.glob('../../prototipo-ui/assets/course-covers/*.svg', {
        eager: true,
        import: 'default'
      })
    : {};

const COVER_URLS_BY_ID: Record<string, string> = Object.fromEntries(
  Object.entries(rawCoverUrls)
    .map(([filePath, url]) => {
      const fileName = filePath.split('/').pop() ?? '';
      const coverId = fileName.replace(/\.svg$/i, '');
      return [coverId, url] as const;
    })
    .filter(([coverId, url]) => Boolean(coverId) && typeof url === 'string')
);

/** Devuelve la URL compilada de una portada por su coverId o null si no existe en disco. */
export function resolveCoverUrl(coverId?: string | null): string | null {
  if (!coverId) return null;
  return COVER_URLS_BY_ID[coverId] ?? null;
}

/** Indica si existe un recurso visual local compilado para el coverId indicado. */
export function hasCoverAsset(coverId?: string | null): boolean {
  return resolveCoverUrl(coverId) !== null;
}
