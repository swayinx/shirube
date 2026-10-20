// Fachada de compatibilidad para la UI aprobada; loadSession conserva solo la lectura legacy.
import { freshSession, decodeSession, storageKey } from '../src/course/session';
export * from '../src/course/catalog-runtime';
export * from '../src/course/session';
export { storageKey };

/** Lee el guardado local de la demo sin modificarlo ni escribirlo. */
export function loadSession(): { session: import('../src/course/session').Session; warning: string } {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { session: freshSession(), warning: '' };
    return { session: decodeSession(JSON.parse(raw) as unknown), warning: '' };
  } catch {
    return { session: freshSession(), warning: 'No pudimos recuperar el guardado del recorrido. El recorrido empieza desde cero.' };
  }
}
