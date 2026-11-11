import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Check, Moon, Sun, Volume2, X } from 'lucide-react';
import { itemFor, type Item, type Lesson } from '../course/catalog';
import type { Session } from '../course/session';
import {
  applyExerciseInputConversion,
  buildExerciseForItem,
  classifyPieceType,
  evaluateExerciseResponse,
  isAudioAvailableForItem,
  isAudioVerifiedForItem,
  type ExerciseType
} from '../learning/exercise-engine';
import {
  buildAdaptiveBatchDeck,
  buildContinuationRoundCards,
  CURRENT_POLICY_VERSION,
  deriveVersionedAttemptRating,
  detectConfusedItem,
  evaluateBlockAssurance,
  latencyBucketKey,
  requeueCardAfterAgain,
  sanitizeAttemptLatencies,
  type AdaptiveDeckCard,
  type StudyAttemptEvent,
  type StudyExposureEvent,
  type StudyPieceType,
  type WeakPointEntry
} from '../learning/study-event-log';
import {
  canUseBrowserJapaneseTts,
  playTeachingAudio,
  speakJapaneseWithBrowserTts
} from '../audio';
import Jp from '../ui/Jp';
import { renderMixedJpText } from './TodayScreen';

export default function StudyStageScreen({
  session,
  lesson,
  weakPoints,
  exposedItemIds,
  lastExerciseByItem,
  validLatenciesByExercise,
  validLatenciesByType,
  weakPointsOnly = false,
  attemptCountsByItem,
  lastConfusedByItem,
  activeThemeId,
  onToggleTheme,
  onRecordExposureEvent,
  onRecordAttemptEvent,
  onSessionLifecycle,
  onExit
}: {
  session: Session;
  lesson: Lesson;
  weakPoints: WeakPointEntry[];
  exposedItemIds: Record<string, boolean>;
  lastExerciseByItem: Record<string, ExerciseType>;
  validLatenciesByExercise: Record<string, number[]>;
  validLatenciesByType: Record<StudyPieceType, number[]>;
  weakPointsOnly?: boolean;
  attemptCountsByItem: Record<string, number>;
  lastConfusedByItem: Record<string, string>;
  activeThemeId?: string;
  onToggleTheme?: () => void;
  onRecordExposureEvent: (
    event: Omit<StudyExposureEvent, 'id' | 'schemaVersion' | 'profileId' | 'at'>
  ) => void;
  onRecordAttemptEvent: (
    event: Omit<StudyAttemptEvent, 'id' | 'schemaVersion' | 'profileId' | 'at'>
  ) => void;
  onSessionLifecycle: (
    action: 'start' | 'complete' | 'exit_midway',
    cardsCompleted: number,
    totalCardsPlanned: number
  ) => void;
  onExit: () => void;
}) {
  const [batchSeed, setBatchSeed] = useState(0);
  const [activeLesson, setActiveLesson] = useState<Lesson>(() => lesson);
  const [localExposedIds, setLocalExposedIds] = useState<Record<string, boolean>>(
    () => ({ ...exposedItemIds })
  );
  const [localLastExerciseByItem, setLocalLastExerciseByItem] = useState<
    Record<string, ExerciseType>
  >(() => ({ ...lastExerciseByItem }));
  const [localAttemptCounts, setLocalAttemptCounts] = useState<
    Record<string, number>
  >(() => ({ ...attemptCountsByItem }));

  const [deck, setDeck] = useState<AdaptiveDeckCard[]>(() =>
    buildAdaptiveBatchDeck(session, lesson, weakPoints, {
      weakPointsOnly,
      exposedItemIds,
      shuffleSeed: Date.now()
    })
  );
  const [acknowledgedContrastKeys, setAcknowledgedContrastKeys] = useState<Set<string>>(
    () => new Set()
  );

  // Sincronizar activeLesson si cambia desde fuera mientras no estemos en el resumen de fin de tanda
  useEffect(() => {
    if (!batchFinishedRef.current && lesson.id !== activeLesson.id) {
      setActiveLesson(lesson);
    }
  }, [lesson, activeLesson.id]);

  // Reconstruir mazo al iniciar otra tanda o cambiar de lección activa con nueva semilla de barajado
  useEffect(() => {
    setDeck(
      buildAdaptiveBatchDeck(session, activeLesson, weakPoints, {
        weakPointsOnly,
        exposedItemIds: localExposedIds,
        shuffleSeed: Date.now() + batchSeed * 1000
      })
    );
    setAcknowledgedContrastKeys(new Set());
    setCardIndex(0);
    setBatchFinished(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLesson.id, batchSeed, weakPointsOnly]);

  const [cardIndex, setCardIndex] = useState(0);
  const [rawInput, setRawInput] = useState('');
  const [displayInput, setDisplayInput] = useState('');
  const [usedReveal, setUsedReveal] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const [evaluated, setEvaluated] = useState<{
    correct: boolean;
    expectedDisplay: string;
    expectedIsJp: boolean;
    givenText: string;
    givenIsJp: boolean;
    confusedItem: Item | undefined;
  } | null>(null);
  const [batchFinished, setBatchFinished] = useState(false);
  const [continuousReviewMode, setContinuousReviewMode] = useState(false);
  const [continuationRoundsCount, setContinuationRoundsCount] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const finishActionBtnRef = useRef<HTMLButtonElement | null>(null);
  const contrastBtnRef = useRef<HTMLButtonElement | null>(null);
  const teachingBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextCardBtnRef = useRef<HTMLButtonElement | null>(null);
  const cardsCompletedRef = useRef(0);
  const batchFinishedRef = useRef(false);
  const pendingAttemptUpdateRef = useRef<{
    itemId: string;
    nextAttemptNum: number;
    exerciseType: ExerciseType;
  } | null>(null);

  // Hechos crudos de latencia por intento (nunca se muestran al usuario)
  const cardShownAtRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : Date.now()
  );
  const firstKeyAtRef = useRef<number | null>(null);
  const tabHiddenDuringCardRef = useRef<boolean>(false);

  const activeCard = deck[cardIndex] ?? deck[0];
  const totalCards = deck.length;
  const showingPreStudyContrast = Boolean(
    activeCard?.requiresPreStudyContrast &&
      !acknowledgedContrastKeys.has(activeCard.key)
  );

  // Parte 1.2: Fase teaching (primera exposición) -> NO hay escritura, muestra la pieza completa y un único botón "Entendido" (Enter)
  const isTeachingExposureCard = Boolean(
    activeCard &&
      activeCard.phase === 'teaching' &&
      !localExposedIds[activeCard.item.id]
  );

  // Parte 1.3 y 1.4: Ejercicio determinista P1–P5 para fichas de práctica y repaso
  const activeExercise = useMemo(() => {
    if (!activeCard || isTeachingExposureCard) return null;
    const item = activeCard.item;
    const priorAttempts = localAttemptCounts[item.id] ?? 0;
    const slotNum = activeCard.exerciseSlotNumber ?? priorAttempts + 1;
    const lastEx = localLastExerciseByItem[item.id] ?? null;

    return buildExerciseForItem(item, slotNum, {
      lastExerciseType: lastEx
    });
  }, [activeCard, isTeachingExposureCard, localAttemptCounts, localLastExerciseByItem]);

  useEffect(() => {
    cardsCompletedRef.current = 0;
    batchFinishedRef.current = false;
    onSessionLifecycle('start', 0, totalCards);
    return () => {
      if (!batchFinishedRef.current) {
        onSessionLifecycle('exit_midway', cardsCompletedRef.current, totalCards);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchSeed, activeLesson.id]);

  // Vigilar si la pestaña se oculta mientras una ficha está activa
  useEffect(() => {
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        tabHiddenDuringCardRef.current = true;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Al cambiar de ficha o salir del paso "Antes de seguir", reiniciar mediciones y enfocar
  useEffect(() => {
    setRawInput('');
    setDisplayInput('');
    setUsedReveal(false);
    setRevealOpen(false);
    setEvaluated(null);

    cardShownAtRef.current =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    firstKeyAtRef.current = null;
    tabHiddenDuringCardRef.current =
      typeof document !== 'undefined' && document.visibilityState === 'hidden';

    if (activeCard && !batchFinished) {
      if (isAudioAvailableForItem(activeCard.item)) {
        playTeachingAudio(
          activeCard.item.reading || activeCard.item.jp,
          activeCard.item.audioAssetId
        );
      }
      if (!showingPreStudyContrast && !isTeachingExposureCard) {
        inputRef.current?.focus();
      }
    }
  }, [
    cardIndex,
    batchSeed,
    activeCard?.key,
    batchFinished,
    showingPreStudyContrast,
    isTeachingExposureCard
  ]);

  function advanceToNextCard() {
    if (pendingAttemptUpdateRef.current) {
      const { itemId, nextAttemptNum, exerciseType } = pendingAttemptUpdateRef.current;
      pendingAttemptUpdateRef.current = null;
      setLocalAttemptCounts((prev) => ({
        ...prev,
        [itemId]: nextAttemptNum
      }));
      setLocalLastExerciseByItem((prev) => ({
        ...prev,
        [itemId]: exerciseType
      }));
    }
    const nextIdx = cardIndex + 1;
    cardsCompletedRef.current = nextIdx;
    if (nextIdx >= deck.length) {
      // Evaluar si el bloque completo está 100% asegurado
      const assurance = evaluateBlockAssurance(session.attempts, activeLesson.itemIds);

      // Si aún faltan piezas por asegurar O el usuario activó modo de repaso continuo infinito:
      if (!assurance.isBlockAssured || continuousReviewMode) {
        const nextSlot = 3 + continuationRoundsCount;
        setContinuationRoundsCount((c) => c + 1);
        const lastPlayedItem = deck[deck.length - 1]?.item.id ?? null;
        const targetIds = assurance.isBlockAssured
          ? activeLesson.itemIds
          : assurance.pendingItemIds;
        const nextCards = buildContinuationRoundCards(
          activeLesson,
          targetIds,
          lastPlayedItem,
          Math.random,
          nextSlot
        );
        setDeck((prev) => [...prev, ...nextCards]);
        setCardIndex(nextIdx);
        return;
      }

      batchFinishedRef.current = true;
      setBatchFinished(true);
      onSessionLifecycle('complete', deck.length, deck.length);
    } else {
      setCardIndex(nextIdx);
    }
  }

  function handleAcknowledgeTeachingExposure() {
    if (!activeCard) return;
    const item = activeCard.item;
    const pieceType = classifyPieceType(item);

    onRecordExposureEvent({
      kind: 'exposure',
      itemId: item.id,
      pieceType,
      lessonId: activeCard.lessonId,
      phase: 'teaching',
      versionPolitica: CURRENT_POLICY_VERSION
    });

    setLocalExposedIds((prev) => ({
      ...prev,
      [item.id]: true
    }));

    advanceToNextCard();
  }

  function handleAcknowledgeContrast() {
    if (!activeCard) return;
    setAcknowledgedContrastKeys((prev) => {
      const next = new Set(prev);
      next.add(activeCard.key);
      return next;
    });
  }

  // Atajos globales y navegación por teclado:
  // - En fin de tanda: Enter avanza a la siguiente tanda/paso, Escape sale
  // - En contraste / primera exposición (teaching): Enter confirma "Entendido"
  // - En práctica con respuesta ya evaluada: Enter avanza a la siguiente ficha
  // - En práctica sin evaluar: Espacio reproduce audio si no se está escribiendo; Escape cierra panel "Ver respuesta"
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      if (batchFinished) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleStartAnotherBatch();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          handleExitClick();
          return;
        }
      }
      if (showingPreStudyContrast && e.key === 'Enter' && activeCard) {
        e.preventDefault();
        handleAcknowledgeContrast();
        return;
      }
      if (isTeachingExposureCard && e.key === 'Enter' && activeCard) {
        e.preventDefault();
        handleAcknowledgeTeachingExposure();
        return;
      }
      if (evaluated && e.key === 'Enter') {
        e.preventDefault();
        advanceToNextCard();
        return;
      }
      if (e.key === 'Escape' && revealOpen) {
        e.preventDefault();
        setRevealOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (!inInput && e.key === ' ' && activeCard && isAudioAvailableForItem(activeCard.item)) {
        e.preventDefault();
        playTeachingAudio(
          activeCard.item.reading || activeCard.item.jp,
          activeCard.item.audioAssetId
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    batchFinished,
    showingPreStudyContrast,
    isTeachingExposureCard,
    evaluated,
    revealOpen,
    activeCard,
    lesson,
    activeLesson
  ]);

  // Enfocar automáticamente el control de acción principal visible según la fase activa
  useEffect(() => {
    if (batchFinished) {
      finishActionBtnRef.current?.focus();
    } else if (showingPreStudyContrast) {
      contrastBtnRef.current?.focus();
    } else if (isTeachingExposureCard) {
      teachingBtnRef.current?.focus();
    } else if (evaluated) {
      nextCardBtnRef.current?.focus();
    } else {
      inputRef.current?.focus();
    }
  }, [
    batchFinished,
    showingPreStudyContrast,
    isTeachingExposureCard,
    evaluated,
    cardIndex
  ]);

  function handleInputChange(nextRaw: string) {
    if (firstKeyAtRef.current === null && nextRaw.length > 0) {
      firstKeyAtRef.current =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
    setRawInput(nextRaw);
    if (activeExercise) {
      setDisplayInput(applyExerciseInputConversion(nextRaw, activeExercise));
    } else {
      setDisplayInput(nextRaw);
    }
  }

  function handleOpenReveal() {
    setUsedReveal(true);
    setRevealOpen(true);
  }

  function handlePrimarySubmit(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!activeCard) return;

    if (showingPreStudyContrast) {
      handleAcknowledgeContrast();
      return;
    }

    if (isTeachingExposureCard) {
      handleAcknowledgeTeachingExposure();
      return;
    }

    // Si ya fue comprobada, la acción principal es "Siguiente"
    if (evaluated) {
      advanceToNextCard();
      return;
    }

    if (!activeExercise) return;

    const nowPerf =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    const rawFirstKeyMs =
      firstKeyAtRef.current !== null
        ? Math.max(0, firstKeyAtRef.current - cardShownAtRef.current)
        : null;
    const rawWriteMs =
      firstKeyAtRef.current !== null
        ? Math.max(0, nowPerf - firstKeyAtRef.current)
        : null;

    const sanitizedLatencies = sanitizeAttemptLatencies(
      rawFirstKeyMs,
      rawWriteMs,
      tabHiddenDuringCardRef.current
    );

    const evaluation = evaluateExerciseResponse(rawInput, activeExercise);
    const isCorrect = evaluation.correct;
    const candidateText = evaluation.finalCandidate || rawInput.trim();

    const item = activeCard.item;
    const confusedId = !isCorrect
      ? detectConfusedItem(item.id, candidateText)
      : null;
    const confusedItem = confusedId ? itemFor(confusedId) : undefined;

    const pieceType = activeExercise.pieceType;
    const isSecondAttemptInCard = (activeCard.requeuedCount ?? 0) > 0;
    const nextAttemptNum = (localAttemptCounts[item.id] ?? 0) + 1;

    // Parte 2: La mediana de latencia para "Easy" se calcula por (pieceType, exerciseType), nunca mezclando tipos de ejercicio
    const bucketKey = latencyBucketKey(pieceType, activeExercise.exerciseType);
    const priorSamplesForBucket =
      validLatenciesByExercise[bucketKey] ??
      validLatenciesByType[pieceType] ??
      [];

    const derivedRating = deriveVersionedAttemptRating({
      correct: isCorrect,
      usedReveal,
      isSecondAttemptInCard,
      totalValidLatencyMs: sanitizedLatencies.totalValidLatencyMs,
      priorValidLatenciesForType: priorSamplesForBucket,
      versionPolitica: CURRENT_POLICY_VERSION
    });

    onRecordAttemptEvent({
      kind: 'attempt',
      itemId: item.id,
      pieceType,
      lessonId: activeCard.lessonId,
      phase: activeCard.phase === 'teaching' ? 'practice' : activeCard.phase,
      exerciseType: activeExercise.exerciseType,
      cueKind: activeExercise.cueKind,
      expectedScript: activeExercise.expectedScript,
      conversionOn: activeExercise.conversionOn,
      rawGiven: rawInput.trim(),
      normalizedGiven: candidateText,
      expected: activeExercise.expectedAnswer,
      correct: isCorrect,
      usedReveal,
      attemptNumber: nextAttemptNum,
      derivedRating,
      confusedWithItemId: confusedId,
      msHastaPrimeraTecla: sanitizedLatencies.msHastaPrimeraTecla,
      msEscritura: sanitizedLatencies.msEscritura,
      pestañaOcultaDurante: tabHiddenDuringCardRef.current,
      versionPolitica: CURRENT_POLICY_VERSION,
      isSecondAttemptInCard
    });

    pendingAttemptUpdateRef.current = {
      itemId: item.id,
      nextAttemptNum,
      exerciseType: activeExercise.exerciseType
    };

    // Un Again vuelve a salir más adelante en la misma tanda (tras 3–5 fichas, sin minutos ni cola infinita)
    if (!isCorrect) {
      setDeck((prev) => requeueCardAfterAgain(prev, cardIndex));
    }

    const expectedIsJp = activeExercise.expectedScript === 'kana';
    const givenText = candidateText || '—';
    const givenIsJp = /[\u3040-\u30ff\u4e00-\u9faf]/.test(givenText);

    setEvaluated({
      correct: isCorrect,
      expectedDisplay: evaluation.expectedDisplay,
      expectedIsJp,
      givenText,
      givenIsJp,
      confusedItem
    });
  }

  function handleExitClick() {
    if (!batchFinishedRef.current) {
      onSessionLifecycle('exit_midway', cardsCompletedRef.current, totalCards);
      batchFinishedRef.current = true;
    }
    onExit();
  }

  function handleStartAnotherBatch() {
    batchFinishedRef.current = false;
    setBatchFinished(false);
    setCardIndex(0);
    setActiveLesson(lesson);
    setBatchSeed((s) => s + 1);
  }

  function handleStartContinuousMode() {
    setContinuousReviewMode(true);
    setBatchFinished(false);
    batchFinishedRef.current = false;
    const nextSlot = 3 + continuationRoundsCount;
    setContinuationRoundsCount((c) => c + 1);
    const lastPlayedItem = deck[deck.length - 1]?.item.id ?? null;
    const nextCards = buildContinuationRoundCards(
      activeLesson,
      activeLesson.itemIds,
      lastPlayedItem,
      Math.random,
      nextSlot
    );
    setDeck((prev) => [...prev, ...nextCards]);
    setCardIndex(deck.length);
  }

  // Pantalla de cierre de tanda
  if (batchFinished) {
    const assurance = evaluateBlockAssurance(session.attempts, activeLesson.itemIds);
    const consolidatedCount = assurance.assuredCount;
    const isStepCompleted =
      session.completedLessonIds.includes(activeLesson.id) ||
      lesson.id !== activeLesson.id;

    return (
      <main className="study-viewport-grid max-w-2xl mx-auto px-5">
        <header className="flex items-center justify-between text-xs text-muted h-10">
          <div className="flex items-center gap-3">
            <span>{continuousReviewMode ? 'Repaso continuo' : 'Sesión completada'}</span>
            <span>·</span>
            <span>
              {totalCards} de {totalCards} fichas
            </span>
          </div>
          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={activeThemeId === 'sumi-oscuro' ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
              className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
              title={activeThemeId === 'sumi-oscuro' ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
            >
              {activeThemeId === 'sumi-oscuro' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}
        </header>

        <section
          aria-label="Fin de la tanda"
          className="flex flex-col items-center justify-center text-center space-y-6"
        >
          <div className="ficha-papel w-full max-w-sm p-6 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-ok">
              {isStepCompleted ? 'Paso consolidado · Bloque asegurado' : 'Tanda terminada'}
            </p>
            <h1 className="text-xl font-bold text-ink">
              {totalCards} de {totalCards} fichas completadas
            </h1>
            <p className="text-xs text-muted">
              {renderMixedJpText(activeLesson.title)}:{' '}
              <strong className="text-ink">
                {consolidatedCount} de {activeLesson.itemIds.length}
              </strong>{' '}
              piezas aseguradas sin pistas.
            </p>
            {lesson.id !== activeLesson.id ? (
              <p className="text-xs text-brand font-bold pt-1">
                Siguiente paso desbloqueado: {renderMixedJpText(lesson.title)}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-sm">
            <button
              ref={finishActionBtnRef}
              type="button"
              onClick={handleStartAnotherBatch}
              className="w-full sm:flex-1 py-3 px-4 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer"
            >
              {lesson.id !== activeLesson.id ? 'Siguiente paso' : 'Otra tanda'}
            </button>
            <button
              type="button"
              onClick={handleStartContinuousMode}
              className="w-full sm:flex-1 py-3 px-3 border border-brand text-brand hover:bg-brand hover:text-brand-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
            >
              Seguir repasando
            </button>
            <button
              type="button"
              onClick={handleExitClick}
              className="w-full sm:w-auto py-3 px-4 border border-line text-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer"
            >
              Salir
            </button>
          </div>
        </section>

        <div />
        <div />
        <div />
      </main>
    );
  }

  if (!activeCard) return null;

  const progressPercent = Math.round(((cardIndex + 1) / Math.max(1, totalCards)) * 100);
  const previousConfusedId = lastConfusedByItem[activeCard.item.id];
  const similarOrConfusedItem =
    evaluated?.confusedItem ??
    activeCard.weakPointInfo?.confusedWithItem ??
    (previousConfusedId ? itemFor(previousConfusedId) : undefined);

  // Pantalla previa "Antes de seguir" para punto débil: 100dvh, cero scroll, una sola acción ("Entendido")
  if (showingPreStudyContrast) {
    const pairItem = activeCard.weakPointInfo?.confusedWithItem ?? similarOrConfusedItem;
    const contrastLines = activeCard.weakPointInfo?.contrastLinesEs ?? [];

    return (
      <main className="study-viewport-grid max-w-2xl mx-auto px-4 sm:px-6">
        {/* FILA 1 (40px) */}
        <header className="flex items-center gap-4 h-10">
          <button
            type="button"
            onClick={handleExitClick}
            className="text-xs text-muted hover:text-ink py-1 cursor-pointer shrink-0"
          >
            Salir
          </button>

          <div
            role="progressbar"
            aria-valuenow={cardIndex + 1}
            aria-valuemin={1}
            aria-valuemax={totalCards}
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="flex-1 h-0.5 bg-line overflow-hidden"
          >
            <div
              className="h-full bg-brand transition-all duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="font-mono text-xs text-muted tabular-nums shrink-0"
          >
            Ficha {cardIndex + 1}/{totalCards}
          </span>

          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={activeThemeId === 'sumi-oscuro' ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
              className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
              title={activeThemeId === 'sumi-oscuro' ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
            >
              {activeThemeId === 'sumi-oscuro' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}
        </header>

        {/* FILA 2 (minmax(0, 1fr)): TARJETA DE CONTRASTE LADO A LADO */}
        <section
          aria-label="Antes de seguir"
          className="flex items-center justify-center min-h-0 py-2"
        >
          <article className="ficha-papel w-full max-w-lg px-5 py-4 flex flex-col justify-between space-y-3 max-h-full overflow-hidden">
            <div className="space-y-0.5">
              <span className="text-xs font-bold uppercase tracking-wider text-warn">
                Antes de seguir
              </span>
              <h1 className="text-sm font-bold text-ink">
                Este te cuesta: lo vemos más despacio
              </h1>
            </div>

            <div className={`grid gap-3 ${pairItem ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <div className="p-3 border border-line rounded-[var(--r-sm)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <Jp className="text-2xl font-bold text-ink">
                    {activeCard.item.jp}
                  </Jp>
                  {isAudioAvailableForItem(activeCard.item) ? (
                    <button
                      type="button"
                      onClick={() =>
                        playTeachingAudio(
                          activeCard.item.reading || activeCard.item.jp,
                          activeCard.item.audioAssetId
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer"
                      aria-label="Escuchar audio de la primera pieza"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-brand" />
                      <span>Audio</span>
                    </button>
                  ) : null}
                </div>
                <div className="text-xs font-mono text-muted">
                  {activeCard.item.romaji}
                </div>
                <div className="text-xs font-bold text-ink">
                  {(activeCard.item.meaning ?? activeCard.item.romaji).replace(/[«»]/g, '')}
                </div>
              </div>

              {pairItem ? (
                <div className="p-3 border border-line rounded-[var(--r-sm)] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Jp className="text-2xl font-bold text-brand">
                      {pairItem.jp}
                    </Jp>
                    {isAudioAvailableForItem(pairItem) ? (
                      <button
                        type="button"
                        onClick={() =>
                          playTeachingAudio(
                            pairItem.reading || pairItem.jp,
                            pairItem.audioAssetId
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer"
                        aria-label="Escuchar audio de la segunda pieza"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-brand" />
                        <span>Audio</span>
                      </button>
                    ) : null}
                  </div>
                  <div className="text-xs font-mono text-muted">
                    {pairItem.romaji}
                  </div>
                  <div className="text-xs font-bold text-ink">
                    {(pairItem.meaning ?? pairItem.romaji).replace(/[«»]/g, '')}
                  </div>
                </div>
              ) : null}
            </div>

            {contrastLines.length > 0 ? (
              <div className="pt-2 border-t border-line space-y-1 text-xs text-muted">
                {contrastLines.map((line, i) => (
                  <p key={i} className="leading-snug">
                    {renderMixedJpText(line.replace(/[«»]/g, ''))}
                  </p>
                ))}
              </div>
            ) : null}
          </article>
        </section>

        {/* FILA 3 (auto): reservada limpia */}
        <div />

        {/* FILA 4 (52px fijos) */}
        <section
          aria-live="polite"
          className="feedback-slot px-3 flex items-center text-xs text-muted"
        >
          <span>Escucha ambas piezas y pulsa Entendido para practicar el par</span>
        </section>

        {/* FILA 5 (56px): UNA SOLA ACCIÓN ("Entendido") */}
        <footer className="flex items-center justify-start gap-4 h-14">
          <button
            ref={contrastBtnRef}
            type="button"
            onClick={handleAcknowledgeContrast}
            className="px-6 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
          >
            Entendido
          </button>
        </footer>
      </main>
    );
  }

  // PARTE 1.2: Fase teaching (primera exposición): NO hay escritura. Muestra la palabra/kana/kanji, lectura, significado, explicación, ejemplo y audio con único botón "Entendido" (Enter)
  if (isTeachingExposureCard) {
    const pieceType = classifyPieceType(activeCard.item);
    const meaningEs = (
      activeCard.item.meaning ?? `Sonido «${activeCard.item.romaji}»`
    ).replace(/[«»]/g, '');
    const teachingExplanation =
      activeCard.item.grammarNote ??
      activeCard.item.contrastNote ??
      activeCard.item.mnemonic;
    const contextSentence =
      activeCard.item.contextSentence ?? activeCard.item.contextWithTarget;

    return (
      <main className="study-viewport-grid max-w-2xl mx-auto px-4 sm:px-6">
        {/* FILA 1 (40px) */}
        <header className="flex items-center gap-4 h-10">
          <button
            type="button"
            onClick={handleExitClick}
            className="text-xs text-muted hover:text-ink py-1 cursor-pointer shrink-0"
          >
            Salir
          </button>

          <div
            role="progressbar"
            aria-valuenow={cardIndex + 1}
            aria-valuemin={1}
            aria-valuemax={totalCards}
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="flex-1 h-0.5 bg-line overflow-hidden"
          >
            <div
              className="h-full bg-brand transition-all duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="font-mono text-xs text-muted tabular-nums shrink-0"
          >
            Ficha {cardIndex + 1}/{totalCards}
          </span>

          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={activeThemeId === 'sumi-oscuro' ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
              className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
              title={activeThemeId === 'sumi-oscuro' ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
            >
              {activeThemeId === 'sumi-oscuro' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}
        </header>

        {/* FILA 2 (minmax(0, 1fr)): TARJETA DE PRIMERA EXPOSICIÓN (SIN CAMPO DE ESCRITURA) */}
        <section
          aria-label="Nueva pieza"
          className="flex items-center justify-center min-h-0 py-2"
        >
          <article className="ficha-papel w-full max-w-xl px-7 py-6 sm:px-9 sm:py-8 flex flex-col justify-between min-h-[220px] max-h-full overflow-y-auto space-y-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-muted shrink-0">
              <span className="font-bold text-brand uppercase tracking-wider text-[11px]">
                Nueva pieza · {activeCard.badgeLabel}
              </span>

              {isAudioAvailableForItem(activeCard.item) ? (
                <button
                  type="button"
                  onClick={() =>
                    playTeachingAudio(
                      activeCard.item.reading || activeCard.item.jp,
                      activeCard.item.audioAssetId
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink cursor-pointer"
                  aria-label="Escuchar audio"
                >
                  <Volume2 className="w-4 h-4 text-brand" />
                  <span>
                    {isAudioVerifiedForItem(activeCard.item)
                      ? 'Audio (verificado)'
                      : 'Audio (síntesis local)'}
                  </span>
                </button>
              ) : canUseBrowserJapaneseTts() ? (
                <button
                  type="button"
                  onClick={() =>
                    speakJapaneseWithBrowserTts(
                      activeCard.item.reading || activeCard.item.jp
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink cursor-pointer"
                  aria-label="Escuchar pronunciación de referencia"
                >
                  <Volume2 className="w-4 h-4 text-brand" />
                  <span>Voz TTS</span>
                </button>
              ) : null}
            </div>

            <div className="my-auto py-2 text-center space-y-2">
              {pieceType === 'kanji' && activeCard.item.kanjiExposure ? (
                <div className="space-y-1.5">
                  <Jp
                    as="div"
                    className="text-7xl sm:text-8xl md:text-9xl font-bold text-ink select-all tracking-tight leading-none py-2"
                  >
                    {activeCard.item.kanjiExposure.char}
                  </Jp>
                  <div className="text-sm text-muted">
                    <Jp className="font-bold text-ink mr-2">
                      {activeCard.item.reading}
                    </Jp>
                    <span className="font-mono text-xs">
                      ({activeCard.item.romaji})
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Jp
                    as="div"
                    className="text-7xl sm:text-8xl md:text-9xl font-bold text-ink select-all tracking-tight leading-none py-2"
                  >
                    {activeCard.item.jp}
                  </Jp>
                  <div className="text-sm text-muted">
                    {activeCard.item.reading &&
                    activeCard.item.reading !== activeCard.item.jp ? (
                      <Jp className="font-bold text-ink mr-2">
                        {activeCard.item.reading}
                      </Jp>
                    ) : null}
                    <span className="font-mono tracking-wider">/{activeCard.item.romaji}/</span>
                  </div>
                </div>
              )}

              <p className="text-lg sm:text-xl font-bold text-ink pt-1">
                {renderMixedJpText(meaningEs)}
              </p>
            </div>

            {teachingExplanation || contextSentence ? (
              <div className="pt-3 border-t border-line space-y-2 text-left text-xs">
                {teachingExplanation ? (
                  <p className="text-muted leading-relaxed">
                    {renderMixedJpText(teachingExplanation.replace(/[«»]/g, ''))}
                  </p>
                ) : null}
                {contextSentence ? (
                  <div className="p-3 bg-canvas border border-line rounded-[var(--r-sm)] space-y-1">
                    <Jp as="div" className="text-xs font-bold text-ink">
                      {contextSentence}
                    </Jp>
                    {activeCard.item.contextTranslation ? (
                      <div className="text-muted">
                        {activeCard.item.contextTranslation.replace(/[«»]/g, '')}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="text-right text-[11px] text-muted shrink-0">
              Primera exposición (sin escritura)
            </div>
          </article>
        </section>

        {/* FILA 3 (auto): vacía en teaching (sin campo de respuesta) */}
        <div />

        {/* FILA 4 (52px fijos) */}
        <section
          aria-live="polite"
          className="feedback-slot px-3 flex items-center text-xs text-muted"
        >
          <span>Observa y escucha la pieza nueva · Pulsa Enter cuando estés listo</span>
        </section>

        {/* FILA 5 (56px): ÚNICO BOTÓN PRINCIPAL "Entendido" */}
        <footer className="flex items-center justify-start gap-4 h-14">
          <button
            ref={teachingBtnRef}
            type="button"
            onClick={handleAcknowledgeTeachingExposure}
            className="w-full sm:w-auto px-8 py-3 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-base rounded-[var(--r-sm)] cursor-pointer transition-colors shadow-sm"
          >
            Entendido
          </button>
        </footer>
      </main>
    );
  }

  return (
    <main className="study-viewport-grid max-w-2xl mx-auto px-4 sm:px-6">
      {/* FILA 1 (40px): Salir + línea fina + "3/8" + botón de tema */}
      <header className="flex items-center gap-4 h-10">
        <button
          type="button"
          onClick={handleExitClick}
          className="text-xs text-muted hover:text-ink py-1 cursor-pointer shrink-0"
        >
          Salir
        </button>

        <div
          role="progressbar"
          aria-valuenow={cardIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalCards}
          aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
          className="flex-1 h-0.5 bg-line overflow-hidden"
        >
          <div
            className="h-full bg-brand transition-all duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <span
          aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
          className="font-mono text-xs text-muted tabular-nums shrink-0"
        >
          Ficha {cardIndex + 1}/{totalCards}
        </span>

        {onToggleTheme ? (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={activeThemeId === 'sumi-oscuro' ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
            className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
            title={activeThemeId === 'sumi-oscuro' ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
          >
            {activeThemeId === 'sumi-oscuro' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        ) : null}
      </header>

      {/* FILA 2 (minmax(0, 1fr)): ESCENARIO CON LA TARJETA (.ficha-papel) */}
      <section
        aria-label="Ficha de estudio"
        className="flex items-center justify-center min-h-0 py-2"
      >
        <article className="ficha-papel w-full max-w-xl px-7 py-6 sm:px-9 sm:py-8 flex flex-col justify-between min-h-[190px] max-h-full shadow-sm">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-bold text-ink uppercase tracking-wider text-[11px]">
              {activeExercise?.badgeLabelEs ?? activeCard.badgeLabel}
            </span>

            {isAudioAvailableForItem(activeCard.item) ? (
              <button
                type="button"
                onClick={() =>
                  playTeachingAudio(
                    activeCard.item.reading || activeCard.item.jp,
                    activeCard.item.audioAssetId
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink cursor-pointer"
                aria-label="Escuchar audio"
              >
                <Volume2 className="w-4 h-4 text-brand" />
                <span>
                  {isAudioVerifiedForItem(activeCard.item)
                    ? 'Audio (verificado)'
                    : 'Audio (síntesis local)'}
                </span>
              </button>
            ) : null}
          </div>

          <div className="my-auto py-2 text-center space-y-2">
            {activeExercise?.cuePrimaryIsJp ? (
              <Jp
                as="div"
                className={
                  activeExercise.exerciseType === 'P5'
                    ? 'text-2xl sm:text-3xl font-bold text-ink select-all'
                    : 'text-6xl sm:text-7xl md:text-8xl font-bold text-ink select-all tracking-tight leading-none py-2'
                }
              >
                {activeExercise.cuePrimaryText}
              </Jp>
            ) : (
              <div className="text-2xl sm:text-3xl font-bold text-ink">
                {renderMixedJpText(activeExercise?.cuePrimaryText ?? '')}
              </div>
            )}

            {activeExercise?.cueSecondaryText ? (
              <div className="text-sm text-muted">
                {renderMixedJpText(activeExercise.cueSecondaryText)}
              </div>
            ) : null}
          </div>

          <div className="text-right text-xs text-muted font-mono">
            {activeExercise?.expectedScript === 'romaji'
              ? 'Respuesta en romaji'
              : 'Respuesta en kana'}
          </div>
        </article>
      </section>

      {/* FILA 3 (auto): CAMPO DE UNA LÍNEA SUBRAYADA ("Tu respuesta") */}
      <section aria-label="Respuesta escrita" className="py-1">
        <form onSubmit={handlePrimarySubmit} className="space-y-1 max-w-xl mx-auto">
          <div className="flex items-baseline justify-between">
            <label
              htmlFor="shirube-line-input"
              className="text-xs font-bold text-muted"
            >
              {activeExercise?.inputInstructionEs ?? 'Tu respuesta'}
            </label>
            {activeExercise?.conversionOn &&
            displayInput &&
            displayInput !== rawInput ? (
              <Jp className="text-xs text-brand font-bold">{displayInput}</Jp>
            ) : null}
          </div>

          <input
            id="shirube-line-input"
            ref={inputRef}
            type="text"
            value={displayInput}
            onChange={(e) => handleInputChange(e.target.value)}
            readOnly={Boolean(evaluated)}
            placeholder={
              activeExercise?.placeholderEs ?? 'Escribe tu respuesta...'
            }
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="respuesta-linea w-full text-xl sm:text-2xl font-bold py-1.5"
          />
        </form>
      </section>

      {/* FILA 4 (min 52px): ZONA DE FEEDBACK RESERVADA */}
      <section
        aria-live="polite"
        aria-label="Resultado de la respuesta"
        className={`feedback-slot max-w-xl mx-auto w-full px-4 py-2 flex items-center justify-between text-xs font-bold border ${
          !evaluated
            ? 'border-transparent bg-transparent'
            : evaluated.correct
              ? 'bg-ok-soft border-ok text-ok'
              : 'bg-warn-soft border-warn text-warn'
        }`}
      >
        {evaluated ? (
          evaluated.correct ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug">
              <Check className="w-4 h-4 shrink-0" />
              <span>Correcto</span>
              {evaluated.expectedIsJp ? (
                <Jp className="text-sm font-bold ml-1">
                  {evaluated.expectedDisplay}
                </Jp>
              ) : (
                <span className="font-mono text-sm font-bold ml-1">
                  {evaluated.expectedDisplay}
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Era:{' '}
                {evaluated.expectedIsJp ? (
                  <Jp className="text-sm font-bold">
                    {evaluated.expectedDisplay}
                  </Jp>
                ) : (
                  <span className="font-mono text-sm font-bold">
                    {evaluated.expectedDisplay}
                  </span>
                )}
              </span>
              <span className="text-muted">·</span>
              <span>
                Tu texto:{' '}
                {evaluated.givenIsJp ? (
                  <Jp className="font-bold">{evaluated.givenText}</Jp>
                ) : (
                  <span className="font-mono font-bold">
                    {evaluated.givenText}
                  </span>
                )}
              </span>
            </div>
          )
        ) : (
          <span className="text-xs text-muted font-normal">
            Pulsa Enter para comprobar
          </span>
        )}
      </section>

      {/* FILA 5 (56px): BARRA DE ACCIÓN (UNA SOLA ACCIÓN PRINCIPAL + VER RESPUESTA) */}
      <footer className="flex items-center justify-between gap-4 h-14">
        <button
          ref={nextCardBtnRef}
          type="button"
          onClick={() => handlePrimarySubmit()}
          className="px-6 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
        >
          {evaluated ? 'Siguiente' : 'Comprobar'}
        </button>

        <button
          type="button"
          onClick={() => (revealOpen ? setRevealOpen(false) : handleOpenReveal())}
          className="text-xs font-bold text-muted hover:text-ink py-2 cursor-pointer"
        >
          {revealOpen ? 'Cerrar' : 'Ver respuesta'}
        </button>
      </footer>

      {/* PANEL LATERAL (ESCRITORIO) / HOJA INFERIOR (MÓVIL) SUPERPUESTA PARA "VER RESPUESTA" */}
      {revealOpen ? (
        <aside
          role="dialog"
          aria-label="Significado y parecidas"
          className="overlay-respuesta fixed z-40 bottom-0 left-0 right-0 max-h-[55dvh] md:max-h-none md:top-0 md:left-auto md:w-80 border-t md:border-t-0 md:border-l p-5 overflow-y-auto space-y-4"
        >
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="text-xs font-bold text-muted">Respuesta y contraste</span>
            <button
              type="button"
              onClick={() => setRevealOpen(false)}
              className="p-1 text-muted hover:text-ink cursor-pointer"
              aria-label="Cerrar panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <Jp className="text-2xl font-bold text-brand">
                  {activeCard.item.jp}
                </Jp>
                <Jp className="text-sm text-muted">
                  {activeCard.item.reading}
                </Jp>
                <span className="font-mono text-xs text-muted">
                  ({activeCard.item.romaji})
                </span>
              </div>
              {isAudioAvailableForItem(activeCard.item) ? (
                <button
                  type="button"
                  onClick={() =>
                    playTeachingAudio(
                      activeCard.item.reading || activeCard.item.jp,
                      activeCard.item.audioAssetId
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs text-brand hover:underline cursor-pointer shrink-0"
                  aria-label="Escuchar pronunciación"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>
                    {isAudioVerifiedForItem(activeCard.item)
                      ? 'Audio (verificado)'
                      : 'Audio (síntesis local)'}
                  </span>
                </button>
              ) : canUseBrowserJapaneseTts() ? (
                <button
                  type="button"
                  onClick={() =>
                    speakJapaneseWithBrowserTts(
                      activeCard.item.reading || activeCard.item.jp
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs text-brand hover:underline cursor-pointer shrink-0"
                  aria-label="Escuchar pronunciación de referencia"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Voz TTS</span>
                </button>
              ) : null}
            </div>
            <p className="text-base font-bold text-ink leading-snug">
              {renderMixedJpText(
                (activeCard.item.meaning ?? `Sonido ${activeCard.item.romaji}`).replace(
                  /[«»]/g,
                  ''
                )
              )}
            </p>
          </div>

          {activeCard.item.grammarNote || activeCard.item.contrastNote ? (
            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <span className="font-bold text-ink">Uso y estructura</span>
              {activeCard.item.grammarNote ? (
                <p className="text-muted leading-snug">
                  {renderMixedJpText(activeCard.item.grammarNote.replace(/[«»]/g, ''))}
                </p>
              ) : null}
              {activeCard.item.contrastNote ? (
                <p className="text-muted leading-snug">
                  {renderMixedJpText(activeCard.item.contrastNote.replace(/[«»]/g, ''))}
                </p>
              ) : null}
            </div>
          ) : null}

          {activeCard.item.contextSentence || activeCard.item.contextWithTarget ? (
            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <span className="font-bold text-ink">Ejemplo contextual</span>
              <Jp as="div" className="font-bold text-ink">
                {activeCard.item.contextSentence ?? activeCard.item.contextWithTarget}
              </Jp>
              {activeCard.item.contextTranslation ? (
                <div className="text-muted">
                  {activeCard.item.contextTranslation.replace(/[«»]/g, '')}
                </div>
              ) : null}
            </div>
          ) : null}

          {activeCard.item.kanjiExposure ? (
            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <span className="font-bold text-brand">Kanji enseñado</span>
              <div>
                <Jp className="text-lg font-bold text-ink mr-2">
                  {activeCard.item.kanjiExposure.char}
                </Jp>
                <span className="text-ink font-bold">
                  {activeCard.item.kanjiExposure.meaningEs.replace(/[«»]/g, '')}
                </span>
                {' · '}
                <Jp className="text-muted">
                  {activeCard.item.kanjiExposure.readingUsed}
                </Jp>
              </div>
            </div>
          ) : null}

          {similarOrConfusedItem ? (
            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <span className="font-bold text-warn">
                No confundir con:
              </span>
              <div>
                <Jp className="text-base font-bold text-ink mr-2">
                  {similarOrConfusedItem.jp}
                </Jp>
                <span className="text-ink">
                  {(similarOrConfusedItem.meaning ?? similarOrConfusedItem.romaji).replace(
                    /[«»]/g,
                    ''
                  )}
                </span>
              </div>
            </div>
          ) : null}

          {activeCard.item.comparison ? (
            <div className="pt-2 border-t border-line space-y-2 text-xs">
              <div className="font-bold text-ink">
                {renderMixedJpText(activeCard.item.comparison.title.replace(/[«»]/g, ''))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 border border-line rounded-[var(--r-sm)]">
                  <Jp className="font-bold text-sm text-ink block">
                    {activeCard.item.comparison.left.jp}
                  </Jp>
                  <span className="text-muted">
                    {activeCard.item.comparison.left.meaningEs.replace(/[«»]/g, '')}
                  </span>
                </div>
                <div className="p-2 border border-line rounded-[var(--r-sm)]">
                  <Jp className="font-bold text-sm text-brand block">
                    {activeCard.item.comparison.right.jp}
                  </Jp>
                  <span className="text-muted">
                    {activeCard.item.comparison.right.meaningEs.replace(/[«»]/g, '')}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </aside>
      ) : null}
    </main>
  );
}
