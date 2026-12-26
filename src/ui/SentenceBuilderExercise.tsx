import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Star, X } from 'lucide-react';
import { renderMixedJpText } from '../screens/TodayScreen';
import type { GrammarContrastBuildBlocks } from './GrammarContrastCard';
import Jp from './Jp';
import { isImeCompositionEvent } from '../learning/card-state-machine';

export interface BlockOrderEvaluation {
  isComplete: boolean;
  isCorrect: boolean;
  expectedOrder: number[];
  expectedSentence: string;
  chosenSentence: string;
  starMatches: boolean | null;
}

export interface SentenceBuilderExerciseProps {
  exercise: GrammarContrastBuildBlocks;
  level?: string;
  titleEs?: string;
  onResult?: (evaluation: BlockOrderEvaluation) => void;
  onNext?: () => void;
}

function ordersEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function isValidPermutation(order: readonly number[], length: number): boolean {
  if (order.length !== length) return false;
  const seen = new Set<number>();
  for (const idx of order) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= length || seen.has(idx)) {
      return false;
    }
    seen.add(idx);
  }
  return true;
}

/**
 * Función pura que verifica el orden elegido de bloques bunsetsu contra el
 * orden canónico (0..n-1) y cualquier alternativa declarada en acceptedOrders.
 */
export function evaluateBlockOrder(
  exercise: GrammarContrastBuildBlocks,
  chosenOrder: readonly number[]
): BlockOrderEvaluation {
  const length = exercise.orderedBlocks.length;
  const canonicalOrder = Array.from({ length }, (_, idx) => idx);
  const validOrders: number[][] = [canonicalOrder];

  if (exercise.acceptedOrders) {
    for (const alt of exercise.acceptedOrders) {
      if (isValidPermutation(alt, length)) {
        validOrders.push(alt);
      }
    }
  }

  const isComplete = isValidPermutation(chosenOrder, length);
  const isCorrect = isComplete && validOrders.some((candidate) => ordersEqual(chosenOrder, candidate));

  const starIdx = exercise.starIndex;
  const hasValidStar =
    typeof starIdx === 'number' && Number.isInteger(starIdx) && starIdx >= 0 && starIdx < length;

  let starMatches: boolean | null = null;
  if (hasValidStar && isComplete) {
    starMatches = validOrders.some(
      (candidate) => candidate[starIdx] === chosenOrder[starIdx]
    );
  }

  const chosenSentence = chosenOrder
    .map((idx) => exercise.orderedBlocks[idx] ?? '')
    .join('');

  return {
    isComplete,
    isCorrect,
    expectedOrder: canonicalOrder,
    expectedSentence: exercise.orderedBlocks.join(''),
    chosenSentence,
    starMatches
  };
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export default function SentenceBuilderExercise({
  exercise,
  level,
  titleEs,
  onResult,
  onNext
}: SentenceBuilderExerciseProps) {
  const [chosenOrder, setChosenOrder] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState<BlockOrderEvaluation | null>(null);

  const signature = useMemo(
    () => `${exercise.orderedBlocks.join('|')}::${exercise.shuffledOrder.join(',')}`,
    [exercise.orderedBlocks, exercise.shuffledOrder]
  );

  useEffect(() => {
    setChosenOrder([]);
    setSubmitted(null);
  }, [signature]);

  const length = exercise.orderedBlocks.length;
  const hasStarSlot =
    typeof exercise.starIndex === 'number' &&
    exercise.starIndex >= 0 &&
    exercise.starIndex < length;

  const poolOrder = useMemo(() => {
    if (isValidPermutation(exercise.shuffledOrder, length)) {
      return exercise.shuffledOrder;
    }
    return Array.from({ length }, (_, idx) => idx);
  }, [exercise.shuffledOrder, length]);

  const usedSet = useMemo(() => new Set(chosenOrder), [chosenOrder]);
  const allPlaced = chosenOrder.length === length;

  const handleAddBlock = useCallback(
    (blockIdx: number) => {
      if (submitted) return;
      setChosenOrder((prev) => (prev.includes(blockIdx) ? prev : [...prev, blockIdx]));
    },
    [submitted]
  );

  const handleRemoveAt = useCallback(
    (slotIdx: number) => {
      if (submitted) return;
      setChosenOrder((prev) => prev.filter((_, idx) => idx !== slotIdx));
    },
    [submitted]
  );

  const handlePopLast = useCallback(() => {
    if (submitted) return;
    setChosenOrder((prev) => prev.slice(0, -1));
  }, [submitted]);

  const handleReset = useCallback(() => {
    setChosenOrder([]);
    setSubmitted(null);
  }, []);

  const handleSubmit = useCallback(() => {
    if (submitted || !allPlaced) return;
    const evaluation = evaluateBlockOrder(exercise, chosenOrder);
    setSubmitted(evaluation);
    onResult?.(evaluation);
  }, [allPlaced, chosenOrder, exercise, onResult, submitted]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isImeCompositionEvent(event) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      if (event.key === 'Backspace' && !submitted && chosenOrder.length > 0) {
        event.preventDefault();
        handlePopLast();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chosenOrder.length, handlePopLast, submitted]);

  return (
    <article
      aria-label="Ejercicio de construcción de oración"
      className="ficha-papel w-full max-w-2xl mx-auto px-5 py-6 sm:px-8 sm:py-7 border border-line rounded-[var(--r-card)] bg-paper space-y-5"
    >
      <header className="flex items-center justify-between gap-3 text-xs text-muted">
        <div className="flex items-center gap-2 min-w-0">
          {level ? (
            <span className="shrink-0 px-2 py-0.5 rounded-[var(--r-sm)] bg-syntax-connector-soft text-syntax-connector font-bold tracking-wider uppercase">
              {level}
            </span>
          ) : null}
          <span className="truncate font-semibold text-ink">
            {titleEs ? renderMixedJpText(titleEs) : 'Ordena los bloques'}
          </span>
        </div>
        <span className="shrink-0 font-mono tabular-nums">
          {chosenOrder.length} / {length}
        </span>
      </header>

      <div className="space-y-1.5 text-center">
        <p className="text-base sm:text-lg font-bold text-ink leading-snug">
          {exercise.translationEs}
        </p>
        {hasStarSlot ? (
          <p className="inline-flex items-center justify-center gap-1.5 text-xs text-muted">
            <span>Presta atención a la posición</span>
            <Star className="w-3.5 h-3.5 text-syntax-connector shrink-0" aria-hidden="true" />
            <span>en el orden final.</span>
          </p>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="Oración construida"
        className="min-h-[68px] p-3 rounded-[var(--r-sm)] border-2 border-dashed border-line bg-canvas flex flex-wrap items-center justify-center gap-2"
      >
        {Array.from({ length }, (_, slotIdx) => {
          const blockIdx = chosenOrder[slotIdx];
          const isStarSlot = hasStarSlot && slotIdx === exercise.starIndex;

          if (blockIdx === undefined) {
            return (
              <span
                key={`slot-${slotIdx}`}
                aria-label={isStarSlot ? `Posición estrella ${slotIdx + 1} vacía` : `Posición ${slotIdx + 1} vacía`}
                className={`min-w-[5rem] h-[42px] px-3 rounded-[var(--r-sm)] border inline-flex items-center justify-center gap-1 text-xs font-mono ${
                  isStarSlot
                    ? 'border-syntax-connector bg-syntax-connector-soft text-syntax-connector font-bold'
                    : 'border-line text-muted'
                }`}
              >
                {isStarSlot ? <Star className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : null}
                <span>{slotIdx + 1}</span>
              </span>
            );
          }

          const blockText = exercise.orderedBlocks[blockIdx] ?? '';
          return (
            <button
              key={`chosen-${slotIdx}-${blockIdx}`}
              type="button"
              disabled={submitted !== null}
              aria-label={`Quitar bloque en posición ${slotIdx + 1}`}
              onClick={() => handleRemoveAt(slotIdx)}
              className={`min-h-[42px] px-3 py-1.5 rounded-[var(--r-sm)] border-2 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                submitted
                  ? submitted.isCorrect
                    ? 'border-ok bg-ok-soft text-ok cursor-default'
                    : 'border-danger bg-danger-soft text-danger cursor-default'
                  : isStarSlot
                    ? 'border-syntax-connector bg-syntax-connector-soft text-ink cursor-pointer hover:opacity-85'
                    : 'border-brand bg-brand-soft text-ink cursor-pointer hover:opacity-85'
              }`}
            >
              {isStarSlot ? (
                <Star className="w-3.5 h-3.5 text-syntax-connector shrink-0" aria-hidden="true" />
              ) : null}
              <Jp className="text-lg font-bold leading-none">{blockText}</Jp>
            </button>
          );
        })}
      </div>

      <div
        role="group"
        aria-label="Bloques disponibles"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {poolOrder.map((blockIdx) => {
          const isUsed = usedSet.has(blockIdx);
          const blockText = exercise.orderedBlocks[blockIdx] ?? '';
          return (
            <button
              key={`pool-${blockIdx}`}
              type="button"
              disabled={isUsed || submitted !== null}
              aria-label={`Añadir bloque ${poolOrder.indexOf(blockIdx) + 1}`}
              onClick={() => handleAddBlock(blockIdx)}
              className={`min-h-[44px] px-3.5 py-2 rounded-[var(--r-sm)] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                isUsed
                  ? 'border-line bg-canvas text-muted opacity-35 cursor-default'
                  : submitted
                    ? 'border-line bg-canvas text-muted cursor-default'
                    : 'border-line bg-paper text-ink hover:border-syntax-connector hover:bg-syntax-connector-soft cursor-pointer'
              }`}
            >
              <Jp className="text-lg font-bold leading-none">{blockText}</Jp>
            </button>
          );
        })}
      </div>

      {!submitted ? (
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={chosenOrder.length === 0}
            onClick={handlePopLast}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-muted hover:text-ink disabled:opacity-40 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand rounded-[var(--r-sm)]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Deshacer último (Backspace)</span>
          </button>

          <button
            type="button"
            disabled={!allPlaced}
            onClick={handleSubmit}
            className="px-5 py-2.5 rounded-[var(--r-sm)] bg-brand hover:bg-brand-hover disabled:opacity-45 text-brand-ink text-sm font-bold cursor-pointer disabled:cursor-default transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Comprobar orden
          </button>
        </footer>
      ) : (
        <div className="space-y-3">
          <div
            role="status"
            aria-live="polite"
            className={`px-4 py-3 rounded-[var(--r-sm)] border space-y-1.5 ${
              submitted.isCorrect
                ? 'border-ok bg-ok-soft text-ink'
                : 'border-danger bg-danger-soft text-ink'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              {submitted.isCorrect ? (
                <>
                  <Check className="w-4 h-4 text-ok shrink-0" aria-hidden="true" />
                  <span className="text-ok">Orden correcto</span>
                </>
              ) : (
                <>
                  <X className="w-4 h-4 text-danger shrink-0" aria-hidden="true" />
                  <span className="text-danger">Revisa el orden sintáctico</span>
                </>
              )}
            </div>

            {!submitted.isCorrect ? (
              <p className="text-sm text-ink leading-relaxed">
                Orden esperado:{' '}
                <Jp className="font-bold text-base">{submitted.expectedSentence}</Jp>
              </p>
            ) : null}

            {submitted.starMatches !== null && hasStarSlot ? (
              <p className="text-xs text-muted leading-snug inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-syntax-connector shrink-0" aria-hidden="true" />
                <span>
                  {submitted.starMatches
                    ? 'Acertaste el bloque en la posición estrella.'
                    : 'El bloque de la posición estrella era '}
                </span>
                {!submitted.starMatches && exercise.starIndex !== undefined ? (
                  <Jp className="font-bold text-ink">
                    {exercise.orderedBlocks[exercise.starIndex] ?? ''}
                  </Jp>
                ) : null}
              </p>
            ) : null}

            {exercise.syntaxNoteEs ? (
              <p className="text-xs sm:text-sm text-ink leading-snug">
                {renderMixedJpText(exercise.syntaxNoteEs)}
              </p>
            ) : null}
          </div>

          <footer className="flex flex-wrap items-center justify-end gap-3">
            {!submitted.isCorrect ? (
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-[var(--r-sm)] border border-line bg-canvas hover:bg-surface-alt text-ink text-sm font-semibold cursor-pointer transition-colors"
              >
                Reintentar
              </button>
            ) : null}
            {onNext ? (
              <button
                type="button"
                onClick={onNext}
                className="px-5 py-2.5 rounded-[var(--r-sm)] bg-brand hover:bg-brand-hover text-brand-ink text-sm font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Siguiente
              </button>
            ) : null}
          </footer>
        </div>
      )}
    </article>
  );
}
