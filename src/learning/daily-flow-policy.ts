import type { Item, Lesson } from '../course/catalog';
import type { Session } from '../course/session';

export interface MinimalFsrsCardState {
  reps: number;
  stabilityDays: number;
}

export interface DailyWritingGateResult {
  blocked: boolean;
  reasonEs: string | null;
  itemId: string;
}

function modalityHandwritingKey(itemId: string): string {
  return `${itemId}::handwriting`;
}

/**
 * Determina si un ítem o lección declara explícitamente escritura manual obligatoria
 * antes de habilitar la respuesta por teclado en el flujo diario.
 * Por defecto devuelve `false` para no interrumpir la práctica rápida con teclado.
 */
function hasMandatoryHandwritingFlag(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const meta = value as {
    mandatoryHandwriting?: unknown;
    requiresHandwritingBeforeKeyboard?: unknown;
  };
  return meta.mandatoryHandwriting === true || meta.requiresHandwritingBeforeKeyboard === true;
}

export function isHandwritingMandatoryForCard(
  item: Item,
  lesson?: Lesson | null,
  requireHandwritingBeforeKeyboard = false
): boolean {
  if (requireHandwritingBeforeKeyboard) {
    return true;
  }
  return hasMandatoryHandwritingFlag(item) || hasMandatoryHandwritingFlag(lesson);
}

/**
 * Indica si existe al menos un intento limpio independiente de escritura manual (trazos)
 * para el ítem dado.
 */
export function hasCompletedIndependentHandwriting(
  itemId: string,
  session: Pick<Session, 'attempts'>,
  fsrsCardsByItemModality?: Record<string, MinimalFsrsCardState>
): boolean {
  const hwCard = fsrsCardsByItemModality?.[modalityHandwritingKey(itemId)];
  if (hwCard && hwCard.reps > 0) {
    return true;
  }
  for (let i = 0; i < session.attempts.length; i += 1) {
    const attempt = session.attempts[i]!;
    if (
      attempt.itemId === itemId &&
      attempt.modality === 'handwriting' &&
      attempt.correct &&
      !attempt.assisted &&
      !attempt.correction
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Evalúa si la respuesta por teclado debe bloquearse en el uso diario porque el trazo
 * es obligatorio y aún no ha sido completado de forma independiente.
 */
export function evaluateDailyWritingGate(params: {
  item: Item;
  lesson?: Lesson | null;
  session: Pick<Session, 'attempts'>;
  fsrsCardsByItemModality?: Record<string, MinimalFsrsCardState>;
  forceMandatory?: boolean;
}): DailyWritingGateResult {
  const { item, lesson, session, fsrsCardsByItemModality, forceMandatory = false } = params;
  const mandatory = isHandwritingMandatoryForCard(item, lesson, forceMandatory);
  if (!mandatory) {
    return { blocked: false, reasonEs: null, itemId: item.id };
  }
  if (hasCompletedIndependentHandwriting(item.id, session, fsrsCardsByItemModality)) {
    return { blocked: false, reasonEs: null, itemId: item.id };
  }
  return {
    blocked: true,
    reasonEs:
      'Completa primero el trazo de este carácter en el apartado de Trazos para desbloquear la respuesta por teclado.',
    itemId: item.id
  };
}

/**
 * Etiqueta dinámica del botón principal de la tarjeta puente de gramática para que
 * coincida siempre con el primer conector real de la tanda.
 */
export function resolveGrammarBridgeCtaLabel(firstItemJp?: string): string {
  const trimmed = firstItemJp?.trim();
  return trimmed ? `Empezar con ${trimmed}` : 'Empezar';
}

/**
 * Evita mostrar cajas de comparación redundantes cuando ambos lados muestran el mismo término
 * (p. ej., 国 vs 国).
 */
export function shouldShowComparisonSpec(
  spec?: { left: { jp: string }; right: { jp: string } } | null
): boolean {
  if (!spec) return false;
  const leftJp = spec.left.jp.trim();
  const rightJp = spec.right.jp.trim();
  if (!leftJp || !rightJp) return false;
  return leftJp !== rightJp;
}
