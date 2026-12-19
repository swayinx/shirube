import {
  ALL_STAGES,
  ensureCatalogStageLoaded,
  getNextStage,
  getStageForItemId,
  getStageForLessonId,
  isCatalogStageLoaded,
  type StageId
} from './catalog';
import { ensureAcceptedMeaningsLoaded } from '../learning/exercise-engine';

export type { StageId };
export { ALL_STAGES, getNextStage, getStageForItemId, getStageForLessonId, isCatalogStageLoaded };

/**
 * Hidrata en paralelo catálogo, manifiesto de audio y significados aceptados de un nivel.
 */
export async function ensureStageReady(stage: StageId): Promise<void> {
  await Promise.all([
    ensureCatalogStageLoaded(stage),
    ensureAcceptedMeaningsLoaded(stage)
  ]);
}

/**
 * Determina los niveles únicos presentes en una lista de eventos de estudio
 * e hidrata solo esos shards (más `fallbackStage` si se solicita).
 */
export async function ensureStagesForEvents(
  events: ReadonlyArray<{ lessonId?: string; itemId?: string }>,
  fallbackStage: StageId = 'Fundamentos'
): Promise<StageId[]> {
  const needed = new Set<StageId>([fallbackStage]);
  for (const ev of events) {
    if (ev.lessonId) {
      const stage = getStageForLessonId(ev.lessonId);
      if (stage) needed.add(stage);
    }
    if (ev.itemId) {
      const stage = getStageForItemId(ev.itemId);
      if (stage) needed.add(stage);
    }
  }
  const stages = Array.from(needed);
  await Promise.all(stages.map((stage) => ensureStageReady(stage)));
  return stages;
}

/**
 * Precarga el siguiente nivel en tiempo ocioso (`requestIdleCallback`) para mantener
 * transiciones rápidas sin bloquear la carga inicial ni fallar sin conexión.
 */
export function schedulePrefetchNextStage(activeStage: StageId): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const nextStage = getNextStage(activeStage);
  if (!nextStage || isCatalogStageLoaded(nextStage)) {
    return () => {};
  }
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    void ensureStageReady(nextStage).catch(() => {
      // Fallo silencioso en precarga (ej. offline); se reintentará al abrir el nivel.
    });
  };
  if (typeof w.requestIdleCallback === 'function') {
    const idleId = w.requestIdleCallback(run, { timeout: 2500 });
    return () => {
      cancelled = true;
      w.cancelIdleCallback?.(idleId);
    };
  }
  const timerId = window.setTimeout(run, 1500);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}
