import { mediaFor, mediaUsable } from '../src/course/media';

// Vite descubre y empaqueta los mismos originales en ambas entradas, sin rutas públicas duplicadas.
const assets = import.meta.glob<string>(['./assets/*.svg','./assets/course-covers/*.svg'], { query: '?url', import: 'default', eager: true });
export function courseArtAlt(id:string) { return mediaFor(id).alt??''; }
export function courseArt(id: string) {
  // El slug anterior se conserva como alias de compatibilidad; las vistas nuevas usan mediaId.
  const mediaId = id.startsWith('cover.reference.') ? id : `cover.reference.${id}`;
  const resource = mediaFor(mediaId);
  const availability = mediaUsable(mediaId, { purpose: resource.semantic?'course-cover':'decorative-cover', access: 'preview' });
  if (!availability.usable || !resource.file) throw new Error(`Ilustración no disponible: ${mediaId}. ${availability.reasons.join(' ')}`);
  const url = assets[resource.file.replace(/^prototipo-ui\//u, './')];
  if (!url) throw new Error(`Ilustración no encontrada: ${id}`);
  return url;
}
