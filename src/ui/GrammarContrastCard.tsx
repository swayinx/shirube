import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { renderMixedJpText } from '../screens/TodayScreen';
import Jp from './Jp';

export type GrammarContrastLevel = 'Fundamentos' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export interface GrammarContrastItem {
  id: string;
  sentenceWithBlank: string;
  translationEs: string;
  correctOption: string;
  contrastReasonEs: string;
}

export interface GrammarContrastBuildBlocks {
  orderedBlocks: string[];
  shuffledOrder: number[];
  acceptedOrders?: number[][];
  translationEs: string;
  starIndex?: number;
  syntaxNoteEs?: string;
}

export interface GrammarContrastSet {
  id: string;
  level: GrammarContrastLevel;
  stage?: GrammarContrastLevel;
  focusOption?: string;
  titleEs: string;
  options: string[];
  items: GrammarContrastItem[];
  buildBlocks?: GrammarContrastBuildBlocks;
}

function normalizeGrammarTargetText(raw: string): string {
  return raw.replace(/[〜～\s]/g, '').trim();
}

/**
 * Selecciona un único micro-contraste guiado para un ítem `grammar`.
 * Prioriza coincidencia exacta en `stage` (p. ej. 'Fundamentos' antes de hacer fallback a 'N5')
 * y prioriza el contraste cuyo foco coincida con la pieza estudiada.
 */
export function findGuidedContrastForGrammarItem(
  item: { kind: string; jp: string; stage?: string },
  contrasts: readonly GrammarContrastSet[]
): GrammarContrastSet | null {
  if (item.kind !== 'grammar') return null;
  const target = normalizeGrammarTargetText(item.jp);
  if (!target) return null;

  const optionMatches = (rawOpt: string): boolean => {
    const normalizedOpt = normalizeGrammarTargetText(rawOpt);
    if (normalizedOpt === target) return true;
    return target.length >= 2 && normalizedOpt.endsWith(target);
  };

  const candidates = contrasts.filter((contrast) =>
    contrast.options.some(optionMatches)
  );
  if (candidates.length === 0) return null;

  const contrastStage = (c: GrammarContrastSet): string => c.stage ?? c.level;
  const isFocusMatch = (c: GrammarContrastSet): boolean => {
    if (c.focusOption && normalizeGrammarTargetText(c.focusOption) === target) {
      return true;
    }
    if (c.options[0] && optionMatches(c.options[0])) {
      return true;
    }
    const firstCorrect = c.items[0]?.correctOption;
    return Boolean(firstCorrect && optionMatches(firstCorrect));
  };

  const exactStageMatches = item.stage
    ? candidates.filter((c) => contrastStage(c) === item.stage)
    : [];
  const n5FallbackMatches =
    exactStageMatches.length === 0 && item.stage === 'Fundamentos'
      ? candidates.filter((c) => contrastStage(c) === 'N5')
      : [];

  const pool =
    exactStageMatches.length > 0
      ? exactStageMatches
      : n5FallbackMatches.length > 0
        ? n5FallbackMatches
        : candidates;

  const chosen = pool.find(isFocusMatch) ?? pool[0]!;
  const matchingItem =
    chosen.items.find((ci) => optionMatches(ci.correctOption)) ?? chosen.items[0];
  if (!matchingItem) return null;

  return {
    ...chosen,
    items: [matchingItem]
  };
}

export interface GrammarContrastCatalog {
  schema: string;
  contrasts: GrammarContrastSet[];
}

export interface GrammarContrastAnswerPayload {
  contrastId: string;
  itemId: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
}

export interface GrammarContrastCardProps {
  contrast: GrammarContrastSet;
  itemIndex?: number;
  onAnswer?: (payload: GrammarContrastAnswerPayload) => void;
  onNext?: () => void;
  onComplete?: (results: GrammarContrastAnswerPayload[]) => void;
  showHeader?: boolean;
}

export const GRAMMAR_CONTRAST_BLANK = '［ ＿＿ ］';

export function splitSentenceAtBlank(sentenceWithBlank: string): {
  before: string;
  after: string;
  hasBlank: boolean;
} {
  const idx = sentenceWithBlank.indexOf(GRAMMAR_CONTRAST_BLANK);
  if (idx === -1) {
    return { before: sentenceWithBlank, after: '', hasBlank: false };
  }
  return {
    before: sentenceWithBlank.slice(0, idx),
    after: sentenceWithBlank.slice(idx + GRAMMAR_CONTRAST_BLANK.length),
    hasBlank: true
  };
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export default function GrammarContrastCard({
  contrast,
  itemIndex,
  onAnswer,
  onNext,
  onComplete,
  showHeader = true
}: GrammarContrastCardProps) {
  const isControlled = typeof itemIndex === 'number';
  const [internalIdx, setInternalIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [results, setResults] = useState<GrammarContrastAnswerPayload[]>([]);

  const activeIdx = isControlled ? itemIndex : internalIdx;
  const activeItem = contrast.items[activeIdx] ?? contrast.items[0];
  const isLastItem = activeIdx >= contrast.items.length - 1;
  const hasAnswered = selectedOption !== null;
  const isCorrect =
    hasAnswered && activeItem !== undefined && selectedOption === activeItem.correctOption;

  useEffect(() => {
    setSelectedOption(null);
  }, [contrast.id, activeIdx]);

  useEffect(() => {
    if (!isControlled) {
      setInternalIdx(0);
      setResults([]);
    }
  }, [contrast.id, isControlled]);

  const sentenceParts = useMemo(
    () =>
      activeItem
        ? splitSentenceAtBlank(activeItem.sentenceWithBlank)
        : { before: '', after: '', hasBlank: false },
    [activeItem]
  );

  const handleSelect = useCallback(
    (option: string) => {
      if (!activeItem || selectedOption !== null) return;
      const payload: GrammarContrastAnswerPayload = {
        contrastId: contrast.id,
        itemId: activeItem.id,
        selectedOption: option,
        correctOption: activeItem.correctOption,
        isCorrect: option === activeItem.correctOption
      };
      setSelectedOption(option);
      setResults((prev) => [...prev, payload]);
      onAnswer?.(payload);
    },
    [activeItem, contrast.id, onAnswer, selectedOption]
  );

  const handleAdvance = useCallback(() => {
    if (!hasAnswered) return;
    if (onNext) {
      onNext();
      return;
    }
    if (isLastItem) {
      onComplete?.(results);
      return;
    }
    setInternalIdx((prev) => Math.min(prev + 1, contrast.items.length - 1));
  }, [contrast.items.length, hasAnswered, isLastItem, onComplete, onNext, results]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      if (!hasAnswered) {
        const digit = Number(event.key);
        if (Number.isInteger(digit) && digit >= 1 && digit <= contrast.options.length) {
          const option = contrast.options[digit - 1];
          if (option !== undefined) {
            event.preventDefault();
            handleSelect(option);
          }
        }
        return;
      }

      if (event.key === 'Enter' && (onNext || !isLastItem || onComplete)) {
        event.preventDefault();
        handleAdvance();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contrast.options, handleAdvance, handleSelect, hasAnswered, isLastItem, onComplete, onNext]);

  if (!activeItem) return null;

  const showAdvanceButton = hasAnswered && Boolean(onNext || !isLastItem || onComplete);

  return (
    <article
      aria-label="Ejercicio de contraste gramatical"
      className="ficha-papel w-full max-w-2xl mx-auto px-5 py-6 sm:px-8 sm:py-7 border border-line rounded-[var(--r-card)] bg-paper space-y-6"
    >
      {showHeader ? (
        <header className="flex items-center justify-between gap-3 text-xs text-muted">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 px-2 py-0.5 rounded-[var(--r-sm)] bg-syntax-connector-soft text-syntax-connector font-bold tracking-wider uppercase">
              {contrast.level}
            </span>
            <span className="truncate font-semibold text-ink">
              {renderMixedJpText(contrast.titleEs)}
            </span>
          </div>
          {contrast.items.length > 1 ? (
            <span className="shrink-0 font-mono tabular-nums">
              {activeIdx + 1} / {contrast.items.length}
            </span>
          ) : null}
        </header>
      ) : null}

      <div className="space-y-2 text-center py-2">
        <p className="text-2xl sm:text-3xl font-bold leading-relaxed tracking-wide text-ink">
          {sentenceParts.before ? <Jp>{sentenceParts.before}</Jp> : null}
          {sentenceParts.hasBlank ? (
            hasAnswered ? (
              <span
                className={`inline-block mx-1 px-2.5 py-0.5 border-b-2 align-baseline ${
                  isCorrect
                    ? 'border-ok bg-ok-soft text-ok'
                    : 'border-danger bg-danger-soft text-danger'
                }`}
              >
                <Jp>{activeItem.correctOption}</Jp>
              </span>
            ) : (
              <span
                aria-label="Hueco por completar"
                className="inline-block min-w-[4.5rem] mx-1 px-2 py-0.5 border-b-2 border-dashed border-syntax-connector text-syntax-connector text-lg sm:text-xl font-normal align-baseline"
              >
                {GRAMMAR_CONTRAST_BLANK}
              </span>
            )
          ) : null}
          {sentenceParts.after ? <Jp>{sentenceParts.after}</Jp> : null}
        </p>

        <p className="text-sm sm:text-base text-muted leading-snug max-w-xl mx-auto">
          {activeItem.translationEs}
        </p>
      </div>

      <div
        role="group"
        aria-label="Opciones gramaticales"
        className={`grid gap-2.5 ${
          contrast.options.length === 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : contrast.options.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-2'
        }`}
      >
        {contrast.options.map((option, idx) => {
          const isChosen = selectedOption === option;
          const isRightAnswer = option === activeItem.correctOption;

          let stateClasses =
            'border-line bg-canvas text-ink hover:border-syntax-connector hover:bg-syntax-connector-soft';
          if (hasAnswered) {
            if (isRightAnswer) {
              stateClasses = 'border-ok bg-ok-soft text-ok font-bold';
            } else if (isChosen && !isRightAnswer) {
              stateClasses = 'border-danger bg-danger-soft text-danger';
            } else {
              stateClasses = 'border-line bg-canvas text-muted opacity-60';
            }
          }

          return (
            <button
              key={option}
              type="button"
              disabled={hasAnswered}
              aria-pressed={isChosen}
              aria-label={`Opción ${idx + 1}`}
              onClick={() => handleSelect(option)}
              className={`min-h-[48px] px-4 py-2.5 rounded-[var(--r-sm)] border-2 flex items-center justify-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                hasAnswered ? 'cursor-default' : 'cursor-pointer'
              } ${stateClasses}`}
            >
              <kbd className="px-1.5 py-0.5 text-[11px] font-mono leading-none rounded-[var(--r-sm)] border border-current/30 opacity-80 shrink-0">
                {idx + 1}
              </kbd>
              <Jp className="text-lg sm:text-xl font-bold leading-none">{option}</Jp>
            </button>
          );
        })}
      </div>

      {!hasAnswered ? (
        <p className="text-center text-xs text-muted">
          Elige con clic o pulsa 1–{contrast.options.length}.
        </p>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className={`px-4 py-3 rounded-[var(--r-sm)] border space-y-1.5 ${
            isCorrect
              ? 'border-ok bg-ok-soft text-ink'
              : 'border-danger bg-danger-soft text-ink'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            {isCorrect ? (
              <>
                <Check className="w-4 h-4 text-ok shrink-0" aria-hidden="true" />
                <span className="text-ok">Correcto</span>
              </>
            ) : (
              <>
                <X className="w-4 h-4 text-danger shrink-0" aria-hidden="true" />
                <span className="text-danger">
                  Respuesta correcta: <Jp className="text-base">{activeItem.correctOption}</Jp>
                </span>
              </>
            )}
          </div>
          <p className="text-xs sm:text-sm text-ink leading-snug line-clamp-2">
            {renderMixedJpText(activeItem.contrastReasonEs)}
          </p>
        </div>
      )}

      {showAdvanceButton ? (
        <footer className="flex justify-end">
          <button
            type="button"
            onClick={handleAdvance}
            className="px-5 py-2.5 rounded-[var(--r-sm)] bg-brand hover:bg-brand-hover text-brand-ink text-sm font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {onNext || !isLastItem ? 'Siguiente' : 'Terminar contraste'}
          </button>
        </footer>
      ) : null}
    </article>
  );
}
