import { useMemo, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { itemFor, type Item, type Lesson } from '../course/catalog';
import type { Session } from '../course/session';
import { hasCompletedIndependentHandwriting } from '../learning/daily-flow-policy';
import { classifyPieceType, cleanDisplayEs } from '../learning/exercise-engine';
import { extractStrokeChars } from '../learning/kanjivg-strokes';
import { deriveInitialWritingPhase } from '../learning/stroke-matcher';
import {
  CURRENT_POLICY_VERSION,
  type ReplayedFsrsCardState,
  type StudyAttemptEvent
} from '../learning/study-event-log';
import Jp, { renderMixedJpText } from '../ui/Jp';
import ManualWritingCanvas from '../ui/ManualWritingCanvas';

export interface WritingLabScreenProps {
  session: Session;
  currentLesson: Lesson;
  exposedItemIds?: Record<string, boolean>;
  fsrsCardsByItemModality?: Record<string, ReplayedFsrsCardState>;
  initialItemId?: string | null;
  returnLabelEs?: string;
  onRecordAttemptEvent: (
    event: Omit<StudyAttemptEvent, 'id' | 'schemaVersion' | 'profileId' | 'at'>
  ) => void;
  onBack: () => void;
}

export default function WritingLabScreen({
  session,
  currentLesson,
  exposedItemIds,
  fsrsCardsByItemModality,
  initialItemId,
  returnLabelEs = 'Volver',
  onRecordAttemptEvent,
  onBack
}: WritingLabScreenProps) {
  const traceableItems = useMemo(() => {
    const seen = new Set<string>();
    const list: Item[] = [];
    const candidateIds: string[] = [];

    if (initialItemId) candidateIds.push(initialItemId);
    for (const id of currentLesson.itemIds) candidateIds.push(id);
    if (exposedItemIds) {
      for (const id of Object.keys(exposedItemIds)) {
        candidateIds.push(id);
      }
    }

    for (const id of candidateIds) {
      if (seen.has(id)) continue;
      const item = itemFor(id);
      if (!item) continue;
      const chars = extractStrokeChars(item.jp);
      if (chars.length === 0 || !/[\u3040-\u30ff\u4e00-\u9faf]/.test(chars.join(''))) continue;
      seen.add(id);
      list.push(item);
      if (list.length >= 40) break;
    }

    return list;
  }, [currentLesson.itemIds, exposedItemIds, initialItemId]);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(() => {
    if (initialItemId && traceableItems.some((it) => it.id === initialItemId)) {
      return initialItemId;
    }
    return traceableItems[0]?.id ?? null;
  });

  const activeItem = useMemo(
    () =>
      traceableItems.find((it) => it.id === selectedItemId) ??
      traceableItems[0] ??
      null,
    [selectedItemId, traceableItems]
  );

  const [lastOutcome, setLastOutcome] = useState<{ text: string; tone: 'ok' | 'info' } | null>(null);

  const completedCount = useMemo(
    () =>
      traceableItems.filter((it) =>
        hasCompletedIndependentHandwriting(it.id, session, fsrsCardsByItemModality)
      ).length,
    [traceableItems, session, fsrsCardsByItemModality]
  );

  const isActiveCompleted = useMemo(
    () =>
      activeItem
        ? hasCompletedIndependentHandwriting(activeItem.id, session, fsrsCardsByItemModality)
        : false,
    [activeItem, session, fsrsCardsByItemModality]
  );

  const cleanHitsForActive = useMemo(() => {
    if (!activeItem) return 0;
    let count = 0;
    for (let i = 0; i < session.attempts.length; i += 1) {
      const a = session.attempts[i]!;
      if (
        a.itemId === activeItem.id &&
        a.modality === 'handwriting' &&
        a.correct &&
        !a.assisted &&
        !a.correction
      ) {
        count += 1;
      }
    }
    return count;
  }, [activeItem, session.attempts]);

  const handleSelfChecked = (
    outcome: 'ok' | 'retry',
    meta: { isIndependent: boolean }
  ) => {
    if (!activeItem) return;
    if (!meta.isIndependent) {
      setLastOutcome({
        text: 'Práctica guiada completada. Pasa a Fantasma o Libre para validarla.',
        tone: 'info'
      });
      return;
    }
    const isOk = outcome === 'ok';
    const pieceType = classifyPieceType(activeItem);
    const attemptCount = session.attempts.filter((a) => a.itemId === activeItem.id).length;

    onRecordAttemptEvent({
      kind: 'attempt',
      itemId: activeItem.id,
      pieceType,
      lessonId: currentLesson.id,
      phase: 'practice',
      exerciseType: 'HW',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: false,
      rawGiven: isOk ? 'hw:ok' : 'hw:retry',
      normalizedGiven: isOk ? activeItem.jp : 'retry',
      expected: activeItem.jp,
      correct: isOk,
      usedReveal: false,
      attemptNumber: attemptCount + 1,
      derivedRating: isOk ? 'Good' : 'Again',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    });

    setLastOutcome(
      isOk
        ? {
            text: `Trazo validado para ${activeItem.jp}. Ya puedes responder por teclado en Estudio.`,
            tone: 'ok'
          }
        : {
            text: `Sigue practicando el trazo de ${activeItem.jp} cuando quieras.`,
            tone: 'info'
          }
    );
  };

  return (
    <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{returnLabelEs}</span>
          </button>

          <span className="font-mono text-xs text-muted tabular-nums">
            {completedCount} de {traceableItems.length} completados
          </span>
        </header>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-ink">Trazos</h1>
          <p className="text-sm text-muted">
            Apartado dedicado para practicar escritura manual a tu ritmo, separado del estudio diario por teclado.
          </p>
        </div>

        {traceableItems.length === 0 ? (
          <div className="p-6 border border-line bg-paper rounded-[var(--r-sm)] text-sm text-muted">
            No hay caracteres trazables disponibles todavía en este paso.
          </div>
        ) : (
          <div className="space-y-5">
            <nav
              aria-label="Caracteres para practicar trazos"
              className="flex flex-wrap gap-2"
            >
              {traceableItems.map((item) => {
                const done = hasCompletedIndependentHandwriting(
                  item.id,
                  session,
                  fsrsCardsByItemModality
                );
                const selected = activeItem?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedItemId(item.id);
                      setLastOutcome(null);
                    }}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--r-sm)] border text-sm cursor-pointer transition-colors ${
                      selected
                        ? 'border-brand bg-brand-soft text-brand font-bold'
                        : done
                          ? 'border-ok/40 bg-ok-soft text-ok'
                          : 'border-line bg-paper text-ink hover:border-brand/60'
                    }`}
                  >
                    <Jp className="text-base font-bold leading-none">{item.jp}</Jp>
                    {done ? <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </nav>

            {activeItem ? (
              <section className="p-5 sm:p-6 border border-line bg-paper rounded-[var(--r-sm)] space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <Jp className="text-4xl font-bold text-ink leading-none">
                      {activeItem.jp}
                    </Jp>
                    <span className="font-mono text-sm text-muted">
                      {activeItem.reading && activeItem.reading !== activeItem.jp
                        ? `${activeItem.reading} · ${activeItem.romaji}`
                        : activeItem.romaji}
                    </span>
                    <span className="text-sm font-semibold text-ink">
                      {cleanDisplayEs(activeItem.meaning ?? activeItem.romaji)}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isActiveCompleted ? 'text-ok' : 'text-muted'
                    }`}
                  >
                    {isActiveCompleted ? 'Completado' : 'Pendiente'}
                  </span>
                </div>

                <ManualWritingCanvas
                  key={activeItem.id}
                  targetText={activeItem.jp}
                  strokeHint={activeItem.strokeHint}
                  initialPhase={deriveInitialWritingPhase(cleanHitsForActive)}
                  onSelfChecked={handleSelfChecked}
                />

                {lastOutcome ? (
                  <p
                    role="status"
                    className={`text-sm font-medium ${
                      lastOutcome.tone === 'ok' ? 'text-ok' : 'text-muted'
                    }`}
                  >
                    {renderMixedJpText(lastOutcome.text)}
                  </p>
                ) : null}
              </section>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
