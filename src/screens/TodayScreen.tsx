import { useEffect, useMemo, useRef, useState } from 'react';
import { type Lesson } from '../course/catalog';
import { resolveCoverUrl } from '../course/covers';
import {
  buildCoverageReport,
  ensureFrequencyCorpusLoaded,
  formatLocationWithinLevel,
  isFrequencyCorpusLoaded,
  onFrequencyCorpusHydrated
} from '../course/frequency-coverage';
import type { Session } from '../course/session';
import { cleanDisplayEs } from '../learning/exercise-engine';
import { isImeCompositionEvent } from '../learning/card-state-machine';
import {
  buildAdaptiveBatchDeck,
  type AdaptiveDeckCard,
  type ReplayedFsrsCardState,
  type WeakPointEntry
} from '../learning/study-event-log';
import Jp from '../ui/Jp';
import TopContextBar, { type ScreenId } from '../ui/TopContextBar';

export type { ScreenId };

/**
 * Extrae las partes en español y en japonés de un texto para envolver siempre
 * cualquier carácter japonés en <Jp>.
 */
export function renderMixedJpText(text: string) {
  const parts = text.split(/([\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u30fb]+)/g);
  return parts.map((part, idx) => {
    if (/[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf]/.test(part)) {
      return <Jp key={idx}>{part}</Jp>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function fullStepTitle(lesson: Lesson): string {
  return lesson.title.trim();
}

export default function TodayScreen({
  session,
  lesson,
  weakPoints,
  dueReviewsCount,
  exposedItemIds,
  fsrsCardsByItemModality,
  fireImplicitCredits,
  activeThemeId,
  onToggleTheme,
  onStartStudy,
  onNavigate,
  onPreloadScreen
}: {
  session: Session;
  lesson: Lesson;
  weakPoints: WeakPointEntry[];
  dueReviewsCount: number;
  exposedItemIds?: Record<string, boolean>;
  fsrsCardsByItemModality?: Record<string, ReplayedFsrsCardState>;
  fireImplicitCredits?: Record<string, number>;
  activeThemeId?: string;
  onToggleTheme?: () => void;
  onStartStudy: () => void;
  onNavigate: (screen: ScreenId) => void;
  onPreloadScreen: (screen: ScreenId) => void;
}) {
  const [showBatchPreview, setShowBatchPreview] = useState(false);
  const continueBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!showBatchPreview) {
      continueBtnRef.current?.focus();
    }
  }, [showBatchPreview]);
  const fullTitle = fullStepTitle(lesson);
  const subtitleText =
    lesson.subtitle && lesson.subtitle.trim() !== fullTitle
      ? lesson.subtitle.trim()
      : lesson.goal?.trim() ?? '';
  const locationWithinLevel = formatLocationWithinLevel(lesson);

  // Parte 5.2: "Aprendida" usa EXACTAMENTE el mismo criterio en Hoy y en Cobertura (buildCoverageReport)
  const hasValidPractice = session.attempts.length > 0;
  const [freqCorpusTick, setFreqCorpusTick] = useState(0);

  useEffect(() => {
    const unsub = onFrequencyCorpusHydrated(() => {
      setFreqCorpusTick((prev) => prev + 1);
    });
    if (hasValidPractice && !isFrequencyCorpusLoaded()) {
      void ensureFrequencyCorpusLoaded().catch(() => {});
    }
    return unsub;
  }, [hasValidPractice]);

  const coverage = useMemo(() => {
    void freqCorpusTick;
    return buildCoverageReport(session);
  }, [session, freqCorpusTick]);

  const previewDeck = useMemo(
    () =>
      buildAdaptiveBatchDeck(session, lesson, weakPoints, {
        exposedItemIds,
        fsrsCardsByItemModality,
        fireImplicitCredits
      }),
    [session, lesson, weakPoints, exposedItemIds, fsrsCardsByItemModality, fireImplicitCredits]
  );

  const groupedByTheme = useMemo(() => {
    const groups = new Map<string, AdaptiveDeckCard[]>();
    for (const card of previewDeck) {
      const key = `${card.stage} · ${card.themeTitleEs}`;
      const list = groups.get(key) ?? [];
      list.push(card);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [previewDeck]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isImeCompositionEvent(e)) return;
      if (e.key === 'Escape' && showBatchPreview) {
        e.preventDefault();
        setShowBatchPreview(false);
        return;
      }
      if (e.key === 'Enter') {
        const target = e.target as HTMLElement | null;
        if (target?.closest('button, a, input, select, textarea')) return;
        e.preventDefault();
        onStartStudy();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartStudy, showBatchPreview]);

  if (showBatchPreview) {
    return (
      <div className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0">
        <TopContextBar
          activeScreen="hoy"
          currentLesson={lesson}
          onNavigate={onNavigate}
          onPreload={onPreloadScreen}
          activeThemeId={activeThemeId}
          onToggleTheme={onToggleTheme}
        />

        <main className="flex-1 w-full max-w-xl mx-auto px-6 py-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <h1 className="text-lg font-bold text-ink">
              Qué veré hoy ({previewDeck.length} fichas)
            </h1>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onStartStudy}
                className="px-4 py-1.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-xs rounded-[var(--r-sm)] cursor-pointer transition-colors"
              >
                Empezar
              </button>
              <button
                type="button"
                onClick={() => setShowBatchPreview(false)}
                className="text-xs text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                Volver
              </button>
            </div>
          </div>

          <section
            aria-label="Fichas de la próxima tanda por tema"
            className="space-y-4"
          >
            {groupedByTheme.length === 0 ? (
              <p className="text-sm text-muted py-4">
                No hay fichas pendientes para hoy en este paso.
              </p>
            ) : (
              groupedByTheme.map(([themeLabel, cards]) => (
                <div key={themeLabel} className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted leading-snug">
                    {renderMixedJpText(themeLabel)}
                  </h2>
                  <ul className="divide-y divide-line border-t border-b border-line">
                    {cards.map((card, idx) => (
                      <li
                        key={card.key}
                        className="py-2.5 flex items-baseline justify-between gap-4 text-sm"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 min-w-0">
                          <span className="font-mono text-xs text-muted tabular-nums">
                            {idx + 1}.
                          </span>
                          <Jp className="text-base font-bold text-ink">
                            {card.item.jp}
                          </Jp>
                          <span className="text-muted text-sm leading-relaxed">
                            {cleanDisplayEs(card.item.meaning ?? card.item.romaji)}
                          </span>
                        </div>
                        <span
                          className={`text-xs shrink-0 ${
                            card.reason === 'punto_debil'
                              ? 'text-warn font-bold'
                              : card.reason === 'repaso'
                                ? 'text-brand font-semibold'
                                : 'text-muted'
                          }`}
                        >
                          {renderMixedJpText(card.reasonLabelEs)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>

          <div className="pt-2">
            <button
              type="button"
              onClick={onStartStudy}
              className="w-full py-3.5 px-6 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-base rounded-[var(--r-sm)] cursor-pointer transition-colors"
            >
              Empezar
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Etiquetas de las 3 cifras con estado vacío amable (Parte 5.2 y 5.3: nunca "0 de 993" sin práctica válida)
  const wordsStatText = !hasValidPractice
    ? 'Palabras: aún sin práctica'
    : `Palabras: ${coverage.words.masteredCount} de ${coverage.words.targetTotal}`;

  const kanjiStatText = !hasValidPractice
    ? 'Kanji: —'
    : `Kanji: ${coverage.kanji.masteredCount} de ${coverage.kanji.targetTopTotal}`;

  const reviewsStatText = !hasValidPractice
    ? 'Repasos hoy: —'
    : `Repasos hoy: ${dueReviewsCount}`;

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0">
      <TopContextBar
        activeScreen="hoy"
        currentLesson={lesson}
        onNavigate={onNavigate}
        onPreload={onPreloadScreen}
        activeThemeId={activeThemeId}
        onToggleTheme={onToggleTheme}
      />

      {/* Jerarquía de Hoy:
          1. Ubicación dentro del nivel actual + título y descripción completos sin recortes
          2. UN botón principal "Continuar" (Enter)
          3. Debajo, enlaces "Ver qué veré hoy" y "Explorar temas en Mapa"
          4. Fila de tres cifras enlazadas a su pantalla */}
      <main className="flex-1 flex flex-col justify-center max-w-xl w-full mx-auto px-6 py-6">
        <section aria-label="Paso de hoy" className="space-y-6">
          {/* 1. Ubicación honesta dentro del nivel actual + título completo + descripción completa + portada D8 */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            {resolveCoverUrl(lesson.coverId) ? (
              <img
                src={resolveCoverUrl(lesson.coverId) ?? undefined}
                alt={lesson.coverAlt ?? fullTitle}
                title={lesson.coverCaption ?? fullTitle}
                className="w-20 h-20 sm:w-24 sm:h-24 border border-line bg-paper rounded-[var(--r-sm)] object-contain shrink-0"
              />
            ) : null}
            <div className="space-y-2 min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                {locationWithinLevel}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-ink leading-snug text-balance">
                {renderMixedJpText(fullTitle)}
              </h1>
              {subtitleText && (
                <p className="text-sm text-muted leading-relaxed">
                  {renderMixedJpText(subtitleText)}
                </p>
              )}
            </div>
          </div>

          {/* 2. UN único botón principal grande "Continuar" + 3. "Ver qué veré hoy" / "Cambiar tema" */}
          <div className="space-y-3">
            <button
              ref={continueBtnRef}
              type="button"
              onClick={onStartStudy}
              onMouseEnter={() => onPreloadScreen('estudio')}
              onFocus={() => onPreloadScreen('estudio')}
              className="w-full py-4 px-6 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-lg rounded-[var(--r-sm)] cursor-pointer transition-colors"
            >
              Continuar ({lesson.itemIds.length} piezas · {previewDeck.length} fichas)
            </button>

            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowBatchPreview(true)}
                className="text-sm text-ink hover:text-brand underline underline-offset-4 py-1 px-2 cursor-pointer"
              >
                Ver qué veré hoy ({previewDeck.length} fichas)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mapa')}
                onMouseEnter={() => onPreloadScreen('mapa')}
                className="text-sm text-muted hover:text-ink underline underline-offset-4 py-1 px-2 cursor-pointer"
              >
                Explorar temas en Mapa →
              </button>
            </div>
          </div>

          {/* 4. Una sola fila de tres cifras, sin tarjetas ni bordes, cada una enlazada a su pantalla */}
          <div
            aria-label="Resumen de progreso"
            className="pt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 text-xs text-muted"
          >
            <button
              type="button"
              onClick={() => onNavigate('cobertura')}
              onMouseEnter={() => onPreloadScreen('cobertura')}
              className="hover:text-ink py-1 cursor-pointer text-left transition-colors"
            >
              {wordsStatText}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('cobertura')}
              onMouseEnter={() => onPreloadScreen('cobertura')}
              className="hover:text-ink py-1 cursor-pointer text-left transition-colors"
            >
              {kanjiStatText}
            </button>

            <button
              type="button"
              onClick={() => setShowBatchPreview(true)}
              className="hover:text-ink py-1 cursor-pointer text-left transition-colors"
            >
              {reviewsStatText}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
