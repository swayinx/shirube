import { lazy, Suspense, useEffect, useMemo, useReducer, useRef, useState, type FormEvent } from 'react';
import { Check, Moon, Sun, Volume2, X } from 'lucide-react';
import { itemFor, items as catalogItems, lessonFor, type Item, type Lesson } from '../course/catalog';
import {
  GRAMMAR_BLOCK_INTRO,
  getGrammarTeachingSchema
} from '../course/grammar-schemas';
import grammarContrastsData from '../content/grammar-contrasts.json';
import GrammarContrastCard, {
  diagnoseGrammarContrastConfusion,
  findGuidedContrastForGrammarItem,
  type GrammarContrastCatalog
} from '../ui/GrammarContrastCard';
import type { Session } from '../course/session';
import {
  createInitialCardMachineState,
  decideEnterKeyAction,
  isImeCompositionEvent,
  studyCardReducer
} from '../learning/card-state-machine';
import {
  applyExerciseInputConversion,
  buildExerciseForItem,
  classifyPieceType,
  cleanDisplayEs,
  cleanItemMeaningEs,
  detectInputModeMismatchHint,
  ensureAcceptedMeaningsLoaded,
  evaluateExerciseResponse,
  filterDistinctSpanishSynonyms,
  isAudioAvailableForItem,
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
  modalityCardKey,
  requeueCardAfterAgain,
  sanitizeAttemptLatencies,
  type AdaptiveDeckCard,
  type ReplayedFsrsCardState,
  type StudyAttemptEvent,
  type StudyExposureEvent,
  type StudyPieceType,
  type WeakPointEntry
} from '../learning/study-event-log';
import {
  clearPendingAutoplay,
  getLastAudioDebug,
  playUnifiedItemAudio,
  stopAnyActiveAudio,
  subscribeAudioDebug,
  type AudioDebugSnapshot
} from '../audio';
import { getStrokesForText } from '../learning/kanjivg-strokes';
import { deriveInitialWritingPhase } from '../learning/stroke-matcher';
import { isLocalDevPreviewEnabled } from '../learning/dev-preview';
import Jp, { renderMixedJpText } from '../ui/Jp';
import { resolveTheme } from '../theme';
import P6EquivalenceNotice, { type P6EquivalencePayload } from '../ui/P6EquivalenceNotice';
import {
  GrammarBridgeIntroView,
  GrammarTeachingBody,
  InterlinearSentenceCard,
  SyntaxFormulaStrip
} from '../ui/GrammarBreakdown';

const P6_EQUIVALENCE_FLAGS_KEY = 'shirube.p6-equivalence-flags.v1';

function recordP6EquivalenceFlag(payload: P6EquivalencePayload): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(P6_EQUIVALENCE_FLAGS_KEY);
    const prev: Array<P6EquivalencePayload & { at: string }> = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(prev) ? prev : [];
    list.push({ ...payload, at: new Date().toISOString() });
    const bounded = list.length > 500 ? list.slice(-500) : list;
    window.localStorage.setItem(P6_EQUIVALENCE_FLAGS_KEY, JSON.stringify(bounded));
  } catch {
    // Ignorar errores de almacenamiento restringido; nunca altera study-event-log ni FSRS.
  }
}
import PitchContourSvg, { type PitchSource } from '../ui/PitchContourSvg';

type ProsodyEntry = {
  moras: string[];
  accentKernel: number;
  devoicedIndices?: number[];
  source?: PitchSource;
};

let prosodyEntriesCache: Record<string, ProsodyEntry> | null = null;
let prosodyEntriesPromise: Promise<Record<string, ProsodyEntry>> | null = null;

function loadProsodyEntries(): Promise<Record<string, ProsodyEntry>> {
  if (prosodyEntriesCache) return Promise.resolve(prosodyEntriesCache);
  if (!prosodyEntriesPromise) {
    prosodyEntriesPromise = fetch('/audio/prosody-index.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { entries?: Record<string, ProsodyEntry> } | null) => {
        prosodyEntriesCache = data?.entries ?? {};
        return prosodyEntriesCache;
      })
      .catch(() => {
        prosodyEntriesPromise = null;
        return {};
      });
  }
  return prosodyEntriesPromise;
}

const ManualWritingCanvas = lazy(() => import('../ui/ManualWritingCanvas'));
const SpeechPracticeBox = lazy(() => import('../ui/SpeechPracticeBox'));
const StrokeOrderPreview = lazy(() => import('../ui/StrokeOrderPreview'));

function StrokePreviewFallback({ compact = false }: { compact?: boolean }) {
  const boxSize = compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28';
  return (
    <div
      aria-hidden="true"
      className="p-2 border border-line bg-canvas rounded-[var(--r-sm)] flex flex-col items-center gap-1.5"
    >
      <div className={`${boxSize} bg-paper rounded-[var(--r-sm)] animate-pulse`} />
      <div className="h-4 w-16 bg-paper rounded-[var(--r-sm)] animate-pulse" />
    </div>
  );
}

function canPlayItemAudio(item: Item): boolean {
  return isAudioAvailableForItem(item);
}

const GRAMMAR_CONTRAST_CATALOG = grammarContrastsData as GrammarContrastCatalog;

function formatCleanStepLabel(lesson: Lesson): string {
  return lesson.title.replace(/\s*\([^)]*\)/g, '').trim();
}

/**
 * Resalta visualmente solo los caracteres que difieren cuando ambos términos comparten
 * al menos un carácter (pares mínimos como あき vs えき o あお vs あおい).
 */
function renderDiffJp(
  text: string,
  otherText: string | undefined,
  diffClassName: string
) {
  if (!otherText || otherText === text) return text;
  const aChars = Array.from(text);
  const bChars = Array.from(otherText);
  const sharedAny = aChars.some((ch) => bChars.includes(ch));
  if (!sharedAny) return text;
  const allSameAtSameIndex = aChars.every((ch, idx) => ch === bChars[idx]);
  return (
    <>
      {aChars.map((ch, idx) => {
        const isDiff = allSameAtSameIndex
          ? idx >= bChars.length
          : bChars[idx] !== ch;
        return isDiff ? (
          <span key={idx} className={diffClassName}>
            {ch}
          </span>
        ) : (
          <span key={idx}>{ch}</span>
        );
      })}
    </>
  );
}

export default function StudyStageScreen({
  session,
  lesson,
  weakPoints,
  exposedItemIds,
  fsrsCardsByItemModality,
  fireImplicitCredits,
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
  fsrsCardsByItemModality?: Record<string, ReplayedFsrsCardState>;
  fireImplicitCredits?: Record<string, number>;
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
  const [prosodyEntries, setProsodyEntries] = useState<Record<string, ProsodyEntry>>(
    () => prosodyEntriesCache ?? {}
  );
  const [acceptedMeaningsReady, setAcceptedMeaningsReady] = useState(false);
  const [devAudioDebug, setDevAudioDebug] = useState<AudioDebugSnapshot | null>(() =>
    isLocalDevPreviewEnabled() ? getLastAudioDebug() : null
  );

  useEffect(() => {
    let active = true;
    const stage = lesson.stage ?? 'Fundamentos';
    setAcceptedMeaningsReady(false);
    void ensureAcceptedMeaningsLoaded(stage)
      .then(() => {
        if (active) setAcceptedMeaningsReady(true);
      })
      .catch(() => {
        if (active) setAcceptedMeaningsReady(false);
      });
    return () => {
      active = false;
    };
  }, [lesson.stage]);

  useEffect(() => {
    if (!isLocalDevPreviewEnabled()) return;
    return subscribeAudioDebug((snap) => setDevAudioDebug(snap));
  }, []);
  useEffect(() => {
    if (prosodyEntriesCache) return;
    let active = true;
    void loadProsodyEntries().then((entries) => {
      if (active) setProsodyEntries(entries);
    });
    return () => {
      active = false;
    };
  }, []);
  const [batchSeed, setBatchSeed] = useState(0);
  const isDarkTheme = resolveTheme(activeThemeId).scheme === 'dark';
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
      fsrsCardsByItemModality,
      fireImplicitCredits,
      shuffleSeed: Date.now()
    })
  );
  const [acknowledgedContrastKeys, setAcknowledgedContrastKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [grammarIntroDismissed, setGrammarIntroDismissed] = useState(false);
  const [forceShowGrammarIntro, setForceShowGrammarIntro] = useState(false);
  const [grammarTeachStep, setGrammarTeachStep] = useState<0 | 1 | 2 | 3>(0);
  const [nonGrammarTeachStep, setNonGrammarTeachStep] = useState<0 | 1>(0);
  const [grammarContrastDone, setGrammarContrastDone] = useState(false);

  // Congelar activeLesson durante una tanda activa para que la consolidación del paso
  // en el padre no aborte una ficha evaluada antes de que el usuario pulse Siguiente.
  // Se sincroniza al iniciar otra tanda o al completar la actual.

  const isInitialDeckMountRef = useRef(true);

  // Reconstruir mazo al iniciar otra tanda o cambiar de lección activa con nueva semilla de barajado
  useEffect(() => {
    if (isInitialDeckMountRef.current) {
      isInitialDeckMountRef.current = false;
      return;
    }
    setDeck(
      buildAdaptiveBatchDeck(session, activeLesson, weakPoints, {
        weakPointsOnly,
        exposedItemIds: localExposedIds,
        fsrsCardsByItemModality,
        fireImplicitCredits,
        shuffleSeed: Date.now() + batchSeed * 1000
      })
    );
    setAcknowledgedContrastKeys(new Set());
    setGrammarIntroDismissed(false);
    setForceShowGrammarIntro(false);
    setCardIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLesson.id, batchSeed, weakPointsOnly]);

  const [cardIndex, setCardIndex] = useState(0);
  const [practiceModality, setPracticeModality] = useState<'keyboard' | 'writing' | 'speech'>('keyboard');
  const [userPreferredModality, setUserPreferredModality] = useState<'keyboard' | 'writing' | 'speech' | null>(null);
  const userPreferredModalityRef = useRef<'keyboard' | 'writing' | 'speech' | null>(null);
  userPreferredModalityRef.current = userPreferredModality;
  const [continuousReviewMode, setContinuousReviewMode] = useState(false);
  const [continuationRoundsCount, setContinuationRoundsCount] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const finishActionBtnRef = useRef<HTMLButtonElement | null>(null);
  const grammarIntroBtnRef = useRef<HTMLButtonElement | null>(null);
  const contrastBtnRef = useRef<HTMLButtonElement | null>(null);
  const teachingBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextCardBtnRef = useRef<HTMLButtonElement | null>(null);
  const revealCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const prevRevealOpenRef = useRef(false);
  const cardsCompletedRef = useRef(0);
  const batchFinishedRef = useRef(false);
  const lifecycleKeyRef = useRef<string | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enterLockUntilKeyUpRef = useRef<boolean>(false);
  const isComposingRef = useRef<boolean>(false);
  const lastCompositionEndAtRef = useRef<number>(0);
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

  // Parte 1.2: Fase teaching (primera exposición): muestra introducción de bloque al llegar a gramática
  const isTeachingExposureCard = Boolean(
    activeCard &&
      activeCard.phase === 'teaching' &&
      !localExposedIds[activeCard.item.id]
  );

  const showingGrammarBlockIntro = Boolean(
    forceShowGrammarIntro ||
      (!showingPreStudyContrast &&
        isTeachingExposureCard &&
        activeCard?.item.kind === 'grammar' &&
        !grammarIntroDismissed)
  );

  const cardInitialMode: 'intro' | 'question' =
    showingGrammarBlockIntro || showingPreStudyContrast || isTeachingExposureCard ? 'intro' : 'question';
  const cardInstanceKey = activeCard
    ? `${batchSeed}:${cardIndex}:${activeCard.key}:${
        showingGrammarBlockIntro
          ? 'grammar-bridge'
          : showingPreStudyContrast
            ? 'contrast'
            : isTeachingExposureCard
              ? 'teaching'
              : 'practice'
      }`
    : `${batchSeed}:empty`;

  const [cardState, dispatchCard] = useReducer(
    studyCardReducer,
    undefined,
    () => createInitialCardMachineState(cardInstanceKey, cardInitialMode)
  );

  const batchFinished = cardState.mode === 'summary';
  const rawInput = cardState.rawInput;
  const displayInput = cardState.displayInput;
  const usedReveal = cardState.usedReveal;
  const revealOpen = cardState.revealOpen;
  const emptySubmitHint = cardState.emptySubmitHint;
  const evaluated = cardState.evaluated;
  const glowPulseId = cardState.glowPulseId;

  // Parte 1.3 y 1.4: Ejercicio determinista P1–P5 para fichas de práctica y repaso
  const activeExercise = useMemo(() => {
    if (!activeCard || isTeachingExposureCard) return null;
    const item = activeCard.item;
    const priorAttempts = localAttemptCounts[item.id] ?? 0;
    const slotNum = activeCard.exerciseSlotNumber ?? priorAttempts + 1;
    const lastEx = localLastExerciseByItem[item.id] ?? null;

    return buildExerciseForItem(item, slotNum, {
      lastExerciseType: lastEx,
      fsrsCardsByItemModality,
      stage: item.stage
    });
  }, [activeCard, isTeachingExposureCard, localAttemptCounts, localLastExerciseByItem, fsrsCardsByItemModality, acceptedMeaningsReady]);

  useEffect(() => {
    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    const key = `${activeLesson.id}:${batchSeed}`;
    if (lifecycleKeyRef.current !== key) {
      cardsCompletedRef.current = 0;
      batchFinishedRef.current = false;
      lifecycleKeyRef.current = key;
      onSessionLifecycle('start', 0, totalCards);
    }
    return () => {
      // Difiere el exit_midway un macrotask para ignorar el desmontaje/remontaje sintético de React.StrictMode.
      exitTimerRef.current = setTimeout(() => {
        exitTimerRef.current = null;
        if (!batchFinishedRef.current && lifecycleKeyRef.current === key) {
          lifecycleKeyRef.current = null;
          onSessionLifecycle('exit_midway', cardsCompletedRef.current, totalCards);
        }
      }, 0);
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

  const lastPlayedCardKeyRef = useRef<string | null>(null);
  const [shadowingActive, setShadowingActive] = useState(false);
  const shadowingTimerRef = useRef<number | null>(null);
  const shadowingRunIdRef = useRef(0);

  function cancelShadowing() {
    shadowingRunIdRef.current += 1;
    if (shadowingTimerRef.current !== null) {
      window.clearTimeout(shadowingTimerRef.current);
      shadowingTimerRef.current = null;
    }
    setShadowingActive(false);
  }

  function startShadowing(item: Item) {
    cancelShadowing();
    clearPendingAutoplay();
    const runId = shadowingRunIdRef.current;
    let firstEnded = false;

    const triggerReplayAfterPause = () => {
      if (firstEnded || shadowingRunIdRef.current !== runId) return;
      firstEnded = true;
      if (shadowingTimerRef.current !== null) {
        window.clearTimeout(shadowingTimerRef.current);
        shadowingTimerRef.current = null;
      }
      shadowingTimerRef.current = window.setTimeout(() => {
        shadowingTimerRef.current = null;
        if (shadowingRunIdRef.current !== runId) return;
        playUnifiedItemAudio(item, { force: true });
        setShadowingActive(false);
      }, 350);
    };

    setShadowingActive(true);
    // Fallback de seguridad si el audio no dispara 'ended'
    shadowingTimerRef.current = window.setTimeout(triggerReplayAfterPause, 2500);
    playUnifiedItemAudio(item, {
      force: true,
      onEnded: triggerReplayAfterPause
    });
  }

  // Al cambiar únicamente la identidad real de la ficha (cardInstanceKey), sincronizar máquina y audio
  useEffect(() => {
    if (batchFinished) return;
    cancelShadowing();
    dispatchCard({
      type: 'SYNC_CARD',
      cardInstanceKey,
      initialMode: cardInitialMode
    });
    let nextModality: 'keyboard' | 'writing' | 'speech' = userPreferredModalityRef.current ?? 'keyboard';
    if (
      userPreferredModalityRef.current === null &&
      activeCard &&
      !isTeachingExposureCard
    ) {
      const pieceType = classifyPieceType(activeCard.item);
      if (
        (pieceType === 'kana' || pieceType === 'kanji') &&
        getStrokesForText(activeCard.item.jp).length > 0
      ) {
        const hwCard = fsrsCardsByItemModality?.[modalityCardKey(activeCard.item.id, 'handwriting')];
        const hasCleanRecognitionHit = session.attempts.some(
          (a) =>
            a.itemId === activeCard.item.id &&
            a.correct &&
            !a.assisted &&
            !a.correction &&
            (a.exerciseType === 'P4' ||
              a.exerciseType === 'P6' ||
              a.exerciseType === 'P3')
        );
        if (hasCleanRecognitionHit && (!hwCard || hwCard.reps === 0 || hwCard.stabilityDays < 2)) {
          nextModality = 'writing';
        }
      }
    }
    setPracticeModality(nextModality);
    setGrammarTeachStep(0);
    setNonGrammarTeachStep(0);
    setGrammarContrastDone(false);

    cardShownAtRef.current =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    firstKeyAtRef.current = null;
    tabHiddenDuringCardRef.current =
      typeof document !== 'undefined' && document.visibilityState === 'hidden';

    if (activeCard) {
      const canAutoPlayCurrent = Boolean(
        !showingGrammarBlockIntro &&
          (showingPreStudyContrast ||
            isTeachingExposureCard ||
            activeExercise?.audioPolicy.allowAutoPlayOnShow)
      );
      if (canAutoPlayCurrent) {
        if (lastPlayedCardKeyRef.current !== cardInstanceKey) {
          lastPlayedCardKeyRef.current = cardInstanceKey;
          playUnifiedItemAudio(activeCard.item, { autoPlay: true });
        }
      } else {
        lastPlayedCardKeyRef.current = null;
        clearPendingAutoplay();
        stopAnyActiveAudio();
      }
      if (!showingGrammarBlockIntro && !showingPreStudyContrast && !isTeachingExposureCard) {
        inputRef.current?.focus();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardInstanceKey, batchFinished]);

  // Enfocar "Siguiente" tras evaluar (modo teclado) y gestionar foco entrada/salida del diálogo "Ver respuesta".
  useEffect(() => {
    if (evaluated && !revealOpen && practiceModality === 'keyboard') {
      nextCardBtnRef.current?.focus({ preventScroll: true });
    }
  }, [evaluated, revealOpen, practiceModality]);

  useEffect(() => {
    if (revealOpen && !prevRevealOpenRef.current) {
      previousFocusRef.current =
        typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      revealCloseBtnRef.current?.focus({ preventScroll: true });
    } else if (!revealOpen && prevRevealOpenRef.current) {
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      if (target && target.isConnected) {
        target.focus({ preventScroll: true });
      } else if (!evaluated && practiceModality === 'keyboard') {
        inputRef.current?.focus({ preventScroll: true });
      }
    }
    prevRevealOpenRef.current = revealOpen;
  }, [revealOpen, evaluated, practiceModality]);

  // Limpiar cualquier reproducción activa al desmontar (y resetear ref para sobrevivir a StrictMode)
  useEffect(() => {
    return () => {
      lastPlayedCardKeyRef.current = null;
      cancelShadowing();
      stopAnyActiveAudio();
      clearPendingAutoplay();
    };
  }, []);

  function advanceToNextCard() {
    cancelShadowing();
    stopAnyActiveAudio();
    clearPendingAutoplay();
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
      // Solo encadena automáticamente si el usuario activó explícitamente repaso continuo infinito
      if (continuousReviewMode) {
        const assurance = evaluateBlockAssurance(session.attempts, activeLesson.itemIds);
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
      dispatchCard({ type: 'ENTER_SUMMARY' });
      onSessionLifecycle('complete', deck.length, deck.length);
    } else {
      setCardIndex(nextIdx);
    }
  }

  const cleanWritingHitsForActiveItem = useMemo(() => {
    if (!activeCard) return 0;
    const itemId = activeCard.item.id;
    let count = 0;
    for (let i = 0; i < session.attempts.length; i++) {
      const a = session.attempts[i]!;
      if (
        a.itemId === itemId &&
        a.modality === 'handwriting' &&
        a.correct &&
        !a.assisted &&
        !a.correction
      ) {
        count += 1;
      }
    }
    return count;
  }, [activeCard, session.attempts]);

  const activeTeachingGrammarSchema =
    isTeachingExposureCard && activeCard ? getGrammarTeachingSchema(activeCard.item) : null;
  const activeGuidedContrast = useMemo(
    () =>
      isTeachingExposureCard && activeCard
        ? findGuidedContrastForGrammarItem(activeCard.item, GRAMMAR_CONTRAST_CATALOG.contrasts)
        : null,
    [isTeachingExposureCard, activeCard]
  );
  const activeGrammarBaseMaxStep: 0 | 1 | 2 = !activeTeachingGrammarSchema
    ? 0
    : activeTeachingGrammarSchema.wordTransform
      ? 2
      : 1;
  const activeGrammarContrastStep: number | null = activeGuidedContrast
    ? activeTeachingGrammarSchema
      ? activeGrammarBaseMaxStep + 1
      : 1
    : null;
  const isOnGuidedContrastStep =
    isTeachingExposureCard &&
    activeGrammarContrastStep !== null &&
    grammarTeachStep === activeGrammarContrastStep;

  function handleAcknowledgeTeachingExposure() {
    if (!activeCard) return;
    const item = activeCard.item;
    const maxStep = (activeGrammarContrastStep ?? activeGrammarBaseMaxStep) as 0 | 1 | 2 | 3;
    if ((activeTeachingGrammarSchema || activeGuidedContrast) && grammarTeachStep < maxStep) {
      stopAnyActiveAudio();
      clearPendingAutoplay();
      setGrammarTeachStep((prev) => Math.min(maxStep, prev + 1) as 0 | 1 | 2 | 3);
      return;
    }
    if (!activeTeachingGrammarSchema && !activeGuidedContrast && nonGrammarTeachStep === 0) {
      stopAnyActiveAudio();
      clearPendingAutoplay();
      setNonGrammarTeachStep(1);
      return;
    }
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
    stopAnyActiveAudio();
    clearPendingAutoplay();
    if (!activeCard) return;
    setAcknowledgedContrastKeys((prev) => {
      const next = new Set(prev);
      next.add(activeCard.key);
      return next;
    });
  }

  function handleAcknowledgeGrammarIntro() {
    setGrammarIntroDismissed(true);
    setForceShowGrammarIntro(false);
  }

  const handlePrimarySubmitRef = useRef(handlePrimarySubmit);
  handlePrimarySubmitRef.current = handlePrimarySubmit;
  const advanceToNextCardRef = useRef(advanceToNextCard);
  advanceToNextCardRef.current = advanceToNextCard;
  const handleAcknowledgeGrammarIntroRef = useRef(handleAcknowledgeGrammarIntro);
  handleAcknowledgeGrammarIntroRef.current = handleAcknowledgeGrammarIntro;
  const handleAcknowledgeContrastRef = useRef(handleAcknowledgeContrast);
  handleAcknowledgeContrastRef.current = handleAcknowledgeContrast;
  const handleAcknowledgeTeachingExposureRef = useRef(handleAcknowledgeTeachingExposure);
  handleAcknowledgeTeachingExposureRef.current = handleAcknowledgeTeachingExposure;
  const handleStartAnotherBatchRef = useRef(handleStartAnotherBatch);
  handleStartAnotherBatchRef.current = handleStartAnotherBatch;

  // Atajos globales y navegación estricta en 2 pasos con Enter (Enter = comprobar, soltar + Enter = siguiente):
  useEffect(() => {
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        enterLockUntilKeyUpRef.current = false;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape' && revealOpen) {
        e.preventDefault();
        dispatchCard({ type: 'CLOSE_REVEAL' });
        return;
      }
      if (e.key === 'Escape' && batchFinished) {
        e.preventDefault();
        handleExitClick();
        return;
      }

      if (e.key === 'Enter' && (!isOnGuidedContrastStep || grammarContrastDone)) {
        const nowPerf =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
        const decision = decideEnterKeyAction({
          mode: cardState.mode,
          revealOpen,
          practiceModality,
          rawInput,
          isRepeat: e.repeat,
          isComposing: e.isComposing || isComposingRef.current,
          keyCode: e.keyCode,
          now: nowPerf,
          lastCompositionEndAt: lastCompositionEndAtRef.current,
          enterLockedUntilKeyUp: enterLockUntilKeyUpRef.current,
          evaluatedAt: cardState.evaluatedAt
        });
        if (decision === 'ignore') {
          if (e.repeat || enterLockUntilKeyUpRef.current) {
            e.preventDefault();
            e.stopPropagation();
          }
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (decision === 'close_reveal') {
          enterLockUntilKeyUpRef.current = true;
          dispatchCard({ type: 'CLOSE_REVEAL' });
          return;
        }
        if (decision === 'block_empty') {
          enterLockUntilKeyUpRef.current = true;
          dispatchCard({ type: 'BLOCK_EMPTY_SUBMIT' });
          return;
        }
        enterLockUntilKeyUpRef.current = true;
        if (decision === 'start_another_batch') {
          handleStartAnotherBatchRef.current();
        } else if (decision === 'acknowledge_intro') {
          if (showingGrammarBlockIntro) {
            handleAcknowledgeGrammarIntroRef.current();
          } else if (showingPreStudyContrast) {
            handleAcknowledgeContrastRef.current();
          } else {
            handleAcknowledgeTeachingExposureRef.current();
          }
        } else if (decision === 'evaluate_question') {
          handlePrimarySubmitRef.current();
        } else if (decision === 'advance_evaluated') {
          advanceToNextCardRef.current();
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (
        !inInput &&
        !batchFinished &&
        !showingGrammarBlockIntro &&
        !e.repeat &&
        !isImeCompositionEvent(e, lastCompositionEndAtRef.current) &&
        e.key === ' ' &&
        activeCard
      ) {
        const allowSpaceAudio = Boolean(
          showingPreStudyContrast ||
            isTeachingExposureCard ||
            evaluated ||
            activeExercise?.audioPolicy.allowSpaceShortcutBeforeAnswer
        );
        if (allowSpaceAudio) {
          e.preventDefault();
          playUnifiedItemAudio(activeCard.item, { force: true });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    cardState.mode,
    cardState.evaluatedAt,
    batchFinished,
    showingGrammarBlockIntro,
    showingPreStudyContrast,
    isTeachingExposureCard,
    isOnGuidedContrastStep,
    grammarContrastDone,
    evaluated,
    revealOpen,
    rawInput,
    activeCard,
    practiceModality,
    lesson,
    activeLesson
  ]);

  // Enfocar automáticamente el control principal; al evaluar en práctica no robamos foco al input para evitar doble disparo con Enter
  useEffect(() => {
    if (batchFinished) {
      finishActionBtnRef.current?.focus();
    } else if (showingGrammarBlockIntro) {
      grammarIntroBtnRef.current?.focus();
    } else if (showingPreStudyContrast) {
      contrastBtnRef.current?.focus();
    } else if (isTeachingExposureCard) {
      teachingBtnRef.current?.focus();
    } else if (!evaluated && practiceModality === 'keyboard') {
      inputRef.current?.focus();
    }
  }, [
    batchFinished,
    showingGrammarBlockIntro,
    showingPreStudyContrast,
    isTeachingExposureCard,
    evaluated,
    cardIndex,
    practiceModality
  ]);

  function handleInputChange(nextRaw: string) {
    if (firstKeyAtRef.current === null && nextRaw.length > 0) {
      firstKeyAtRef.current =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
    const nextDisplay = activeExercise
      ? applyExerciseInputConversion(nextRaw, activeExercise)
      : nextRaw;
    dispatchCard({
      type: 'SET_INPUT',
      rawInput: nextRaw,
      displayInput: nextDisplay
    });
  }

  function handleOpenReveal() {
    dispatchCard({ type: 'OPEN_REVEAL' });
  }

  function handlePrimarySubmit(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!activeCard) return;

    if (showingGrammarBlockIntro) {
      handleAcknowledgeGrammarIntro();
      return;
    }

    if (showingPreStudyContrast) {
      handleAcknowledgeContrast();
      return;
    }

    if (isTeachingExposureCard) {
      handleAcknowledgeTeachingExposure();
      return;
    }

    // Si ya fue comprobada, la acción principal es "Siguiente" (con guardia anti doble disparo)
    if (evaluated) {
      const nowPerf =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (nowPerf - cardState.evaluatedAt < 180) return;
      advanceToNextCard();
      return;
    }

    if (practiceModality !== 'keyboard') {
      advanceToNextCard();
      return;
    }

    if (rawInput.trim().length === 0) {
      dispatchCard({ type: 'BLOCK_EMPTY_SUBMIT' });
      inputRef.current?.focus();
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
    const isRequeuedInSameBatch = (activeCard.requeuedCount ?? 0) > 0;
    const isSecondAttemptInCard = isRequeuedInSameBatch && !usedReveal;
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
    const wasIndependentClean = isCorrect && !usedReveal && !isSecondAttemptInCard;
    const itemMeaningEs = cleanItemMeaningEs(item);
    const cleanAcceptedSynonyms = filterDistinctSpanishSynonyms(
      item.acceptedMeanings,
      evaluation.expectedDisplay,
      activeExercise.expectedScript
    );
    const confusedMeaningsEs = confusedItem
      ? [cleanItemMeaningEs(confusedItem)].filter(Boolean)
      : undefined;
    const helpfulTipEs =
      (activeExercise.pieceType === 'kana'
        ? item.phoneticTipEs ?? item.contrastNote ?? item.mnemonic
        : item.contrastNote ?? item.mnemonic ?? item.phoneticTipEs) ?? null;
    const willRequeue = !isCorrect && (activeCard.requeuedCount ?? 0) === 0;
    const grammarContrastDiagnosis =
      !isCorrect && item.kind === 'grammar' && !evaluation.orthographyCorrectionEs
        ? diagnoseGrammarContrastConfusion({
            item,
            rawGiven: rawInput,
            finalCandidate: candidateText,
            expectedScript: activeExercise.expectedScript,
            cuePrimaryText: activeExercise.cuePrimaryText,
            contrasts: GRAMMAR_CONTRAST_CATALOG.contrasts,
            grammarItems: catalogItems.filter((ci) => ci.kind === 'grammar')
          })
        : null;

    const evalNow =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    dispatchCard({
      type: 'EVALUATE',
      now: evalNow,
      result: {
        correct: isCorrect,
        wasIndependentClean,
        expectedDisplay: evaluation.expectedDisplay,
        expectedIsJp,
        givenText,
        givenIsJp,
        confusedItem,
        orthographyCorrectionEs: evaluation.orthographyCorrectionEs,
        grammarContrastDiagnosisEs: grammarContrastDiagnosis?.explanationEs,
        matchedVariantNoteEs: evaluation.matchedVariantNoteEs,
        itemJp: item.jp,
        itemReading: item.reading && item.reading !== item.jp ? item.reading : null,
        itemRomaji: item.romaji,
        itemMeaningEs,
        confusedMeaningsEs,
        helpfulTipEs,
        acceptedSynonymsEs: cleanAcceptedSynonyms,
        willRequeue
      }
    });

    // Política anti-atajo: reproducir audio de confirmación DESPUÉS de responder en P1/P3/P4/P5
    if (activeExercise.audioPolicy.playFeedbackAudioAfterSubmit && canPlayItemAudio(item)) {
      playUnifiedItemAudio(item, { force: true });
    }
  }

  function handleExitClick() {
    cancelShadowing();
    stopAnyActiveAudio();
    clearPendingAutoplay();
    if (!batchFinishedRef.current) {
      onSessionLifecycle('exit_midway', cardsCompletedRef.current, totalCards);
      batchFinishedRef.current = true;
    }
    onExit();
  }

  function handleStartAnotherBatch() {
    batchFinishedRef.current = false;
    const nextBatchSeed = batchSeed + 1;
    const nextDeck = buildAdaptiveBatchDeck(session, lesson, weakPoints, {
      weakPointsOnly,
      exposedItemIds: localExposedIds,
      fsrsCardsByItemModality,
      fireImplicitCredits,
      shuffleSeed: nextBatchSeed
    });
    const firstCard = nextDeck[0];
    const nextInitialMode =
      firstCard &&
      (firstCard.phase === 'teaching' || firstCard.requiresPreStudyContrast)
        ? 'intro'
        : 'question';
    setCardIndex(0);
    setActiveLesson(lesson);
    setBatchSeed(nextBatchSeed);
    dispatchCard({
      type: 'SYNC_CARD',
      cardInstanceKey: `${nextBatchSeed}:0:reset`,
      initialMode: nextInitialMode
    });
  }

  function handleReinforcePending(pendingItemIds: string[]) {
    if (pendingItemIds.length === 0) return;
    batchFinishedRef.current = false;
    const nextSlot = 3 + continuationRoundsCount;
    setContinuationRoundsCount((c) => c + 1);
    const lastPlayedItem = deck[deck.length - 1]?.item.id ?? null;
    const nextCards = buildContinuationRoundCards(
      activeLesson,
      pendingItemIds,
      lastPlayedItem,
      Math.random,
      nextSlot
    );
    const nextIndex = deck.length;
    setDeck((prev) => [...prev, ...nextCards]);
    setCardIndex(nextIndex);
    dispatchCard({
      type: 'SYNC_CARD',
      cardInstanceKey: `${batchSeed}:${nextIndex}:reinforce`,
      initialMode: 'question'
    });
  }

  function handleStartContinuousMode() {
    setContinuousReviewMode(true);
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
    const nextIndex = deck.length;
    setDeck((prev) => [...prev, ...nextCards]);
    setCardIndex(nextIndex);
    dispatchCard({
      type: 'SYNC_CARD',
      cardInstanceKey: `${batchSeed}:${nextIndex}:cont`,
      initialMode: 'question'
    });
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
              aria-label={isDarkTheme ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
              className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
              title={isDarkTheme ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
            >
              {isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}

        </header>

        <section
          aria-label="Fin de la tanda"
          className="flex flex-col items-center justify-center text-center space-y-6"
        >
          {isLocalDevPreviewEnabled() && devAudioDebug ? (
            <div
              data-testid="dev-audio-debug"
              className="text-[11px] font-mono text-muted border border-line bg-canvas px-2 py-0.5 rounded-[var(--r-sm)] max-w-full truncate"
            >
              {JSON.stringify(devAudioDebug)}
            </div>
          ) : null}
          <div className="ficha-papel w-full max-w-md p-6 space-y-3 text-left">
            <div className="text-center space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-ok">
                {isStepCompleted ? 'Paso completado' : 'Tanda terminada'}
              </p>
              <h1 className="text-xl font-bold text-ink">
                {totalCards} de {totalCards} fichas completadas
              </h1>
              <p className="text-xs text-muted">
                {renderMixedJpText(activeLesson.title)} ·{' '}
                <strong className="text-ink">
                  {consolidatedCount} de {activeLesson.itemIds.length}
                </strong>{' '}
                piezas listas
                {!isStepCompleted
                  ? ` (${assurance.requiredHitsPerItem} aciertos sin ayuda por pieza).`
                  : '.'}
              </p>
            </div>

            <ul className="divide-y divide-line border-t border-b border-line max-h-44 overflow-y-auto text-xs">
              {activeLesson.itemIds.map((itemId) => {
                const it = itemFor(itemId);
                const detail = assurance.itemStats[itemId];
                if (!it || !detail) return null;
                return (
                  <li key={itemId} className="py-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Jp className="font-bold text-sm text-ink shrink-0">{it.jp}</Jp>
                      <span className="font-mono text-[11px] text-muted truncate">
                        {it.romaji}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] text-muted">
                        {detail.independentCleanHits}/{detail.requiredHits}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          detail.isAssured ? 'text-ok' : 'text-warn'
                        }`}
                      >
                        {detail.isAssured
                          ? 'Consolidado'
                          : detail.missingReasonsEs[0] ?? 'Pendiente'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {lesson.id !== activeLesson.id ? (
              <p className="text-xs text-brand font-bold text-center pt-1">
                Siguiente paso desbloqueado: {renderMixedJpText(lesson.title)}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-sm">
            {!assurance.isBlockAssured ? (
              <button
                ref={finishActionBtnRef}
                type="button"
                onClick={() => handleReinforcePending(assurance.pendingItemIds)}
                className="w-full sm:flex-1 py-3 px-4 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer"
              >
                Reforzar pendientes
              </button>
            ) : (
              <button
                ref={finishActionBtnRef}
                type="button"
                onClick={handleStartAnotherBatch}
                className="w-full sm:flex-1 py-3 px-4 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer"
              >
                {lesson.id !== activeLesson.id ? 'Siguiente paso' : 'Otra tanda'}
              </button>
            )}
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

  // Pantalla previa de refuerzo visual para punto débil: jerarquía grande y diferencia inmediata
  if (showingPreStudyContrast) {
    const pairItem = activeCard.weakPointInfo?.confusedWithItem ?? similarOrConfusedItem;
    const contrastLines = activeCard.weakPointInfo?.contrastLinesEs ?? [];
    const reasonSummary = activeCard.weakPointInfo?.reasonLabelEs
      ? activeCard.weakPointInfo.reasonLabelEs.charAt(0).toUpperCase() +
        activeCard.weakPointInfo.reasonLabelEs.slice(1)
      : 'Refuerzo antes de practicar';
    const isConfusionMode = Boolean(
      activeCard.weakPointInfo?.reasonKind === 'confusion' ||
        (pairItem && activeCard.weakPointInfo?.confusedWithItemId === pairItem.id)
    );

    return (
      <main className="study-viewport-grid max-w-4xl mx-auto px-4 sm:px-6">
        {/* FILA 1 (40px) */}
        <header className="flex items-center gap-3 sm:gap-4 h-10">
          <button
            type="button"
            onClick={handleExitClick}
            className="text-xs text-muted hover:text-ink py-1 cursor-pointer shrink-0"
          >
            Salir
          </button>

          <span className="hidden sm:inline text-xs text-muted truncate max-w-[16rem] shrink-0">
            {formatCleanStepLabel(activeLesson)}
          </span>

          <div
            role="progressbar"
            aria-valuenow={cardIndex + 1}
            aria-valuemin={1}
            aria-valuemax={totalCards}
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="flex-1 h-0.5 bg-line overflow-hidden"
          >
            <div
              className="h-full bg-brand transition-[width] duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="font-mono text-xs text-muted tabular-nums shrink-0"
          >
            {cardIndex + 1}/{totalCards}
          </span>

          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDarkTheme ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
              className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
              title={isDarkTheme ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
            >
              {isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}

        </header>

        {/* FILA 2 (minmax(0, 1fr)): TARJETA DE CONTRASTE AMPLIA Y CLARA */}
        <div className="my-auto w-full max-w-3xl mx-auto flex flex-col justify-center gap-4 pb-[6dvh] sm:pb-[8dvh] pt-2">
          {isLocalDevPreviewEnabled() && devAudioDebug ? (
            <div
              data-testid="dev-audio-debug"
              className="text-[11px] font-mono text-muted border border-line bg-canvas px-2 py-0.5 rounded-[var(--r-sm)] max-w-full truncate"
            >
              {JSON.stringify(devAudioDebug)}
            </div>
          ) : null}
          <section aria-label="Antes de seguir">
            <article className="ficha-papel w-full px-6 py-6 sm:px-8 sm:py-7 flex flex-col justify-between space-y-5 shadow-sm">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-brand">
                  Te cuesta distinguirlas · Obsérvala antes de seguir
                </span>
                <h1 className="text-lg sm:text-xl font-bold text-ink leading-snug">
                  {renderMixedJpText(reasonSummary)}
                </h1>
              </div>

              <div className={`grid gap-4 ${pairItem ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                <div className="p-5 sm:p-6 border-2 border-brand bg-brand-soft/45 rounded-[var(--r-sm)] flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand">
                      La que te toca recordar
                    </span>
                    {canPlayItemAudio(activeCard.item) ? (
                      <button
                        type="button"
                        onPointerDown={() => clearPendingAutoplay()}
                        onClick={() =>
                          playUnifiedItemAudio(activeCard.item, { force: true })
                        }
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-ink hover:text-brand cursor-pointer"
                        aria-label="Escuchar audio de la pieza que debes recordar"
                      >
                        <Volume2 className="w-4 h-4 text-brand" />
                        <span>Escuchar</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="py-1 space-y-1">
                    <Jp className="text-5xl sm:text-6xl font-bold text-ink tracking-tight leading-none block">
                      {renderDiffJp(activeCard.item.jp, pairItem?.jp, 'text-brand')}
                    </Jp>
                    <div className="text-sm sm:text-base font-mono text-muted">
                      {activeCard.item.romaji}
                    </div>
                  </div>

                  <div className="text-xl sm:text-2xl font-bold text-ink leading-tight">
                    {cleanDisplayEs(activeCard.item.meaning ?? activeCard.item.romaji)}
                  </div>
                </div>

                {pairItem ? (
                  <div className="p-5 sm:p-6 border border-line bg-canvas/70 rounded-[var(--r-sm)] flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted">
                        {isConfusionMode ? 'La confundiste con' : 'No confundir con'}
                      </span>
                      {canPlayItemAudio(pairItem) ? (
                        <button
                          type="button"
                          onPointerDown={() => clearPendingAutoplay()}
                          onClick={() =>
                            playUnifiedItemAudio(pairItem, { force: true })
                          }
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted hover:text-ink cursor-pointer"
                          aria-label="Escuchar audio de la otra pieza"
                        >
                          <Volume2 className="w-4 h-4 text-muted" />
                          <span>Escuchar</span>
                        </button>
                      ) : null}
                    </div>

                    <div className="py-1 space-y-1">
                      <Jp className="text-5xl sm:text-6xl font-bold text-ink/85 tracking-tight leading-none block">
                        {renderDiffJp(pairItem.jp, activeCard.item.jp, 'underline decoration-2 decoration-warn underline-offset-8')}
                      </Jp>
                      <div className="text-sm sm:text-base font-mono text-muted">
                        {pairItem.romaji}
                      </div>
                    </div>

                    <div className="text-xl sm:text-2xl font-semibold text-ink/85 leading-tight">
                      {cleanDisplayEs(pairItem.meaning ?? pairItem.romaji)}
                    </div>
                  </div>
                ) : null}
              </div>

              {contrastLines.length > 0 ? (
                <div className="pt-3 border-t border-line space-y-1.5 text-sm sm:text-base text-ink/90">
                  {contrastLines.map((line, i) => (
                    <p key={i} className="leading-relaxed">
                      {renderMixedJpText(cleanDisplayEs(line))}
                    </p>
                  ))}
                </div>
              ) : null}
            </article>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <button
              ref={contrastBtnRef}
              type="button"
              onClick={handleAcknowledgeContrast}
              className="px-7 py-3 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm sm:text-base rounded-[var(--r-sm)] cursor-pointer transition-colors"
            >
              Entendido
            </button>
            <span className="text-sm text-muted">
              Escucha ambas piezas y pulsa Enter para seguir
            </span>
          </footer>
        </div>
      </main>
    );
  }

  // PARTE 1.2A: Tarjeta puente al entrar a un bloque de partículas o conectores gramaticales
  if (showingGrammarBlockIntro) {
    return (
      <main className="study-viewport-grid max-w-5xl mx-auto px-4 sm:px-6">
        <header className="flex items-center gap-3 sm:gap-4 h-10">
          <button
            type="button"
            onClick={handleExitClick}
            className="text-xs text-muted hover:text-ink py-1 cursor-pointer shrink-0"
          >
            Salir
          </button>

          <span className="hidden sm:inline text-xs text-muted truncate max-w-[16rem] shrink-0">
            {formatCleanStepLabel(activeLesson)}
          </span>

          <div
            role="progressbar"
            aria-valuenow={cardIndex + 1}
            aria-valuemin={1}
            aria-valuemax={totalCards}
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="flex-1 h-0.5 bg-line overflow-hidden"
          >
            <div
              className="h-full bg-syntax-connector transition-[width] duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="font-mono text-xs text-muted tabular-nums shrink-0"
          >
            {cardIndex + 1}/{totalCards}
          </span>

          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDarkTheme ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
              className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
              title={isDarkTheme ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
            >
              {isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}

        </header>

        {isLocalDevPreviewEnabled() && devAudioDebug ? (
          <div
            data-testid="dev-audio-debug"
            className="text-[11px] font-mono text-muted border border-line bg-canvas px-2 py-0.5 rounded-[var(--r-sm)] max-w-full truncate self-start"
          >
            {JSON.stringify(devAudioDebug)}
          </div>
        ) : null}
        <GrammarBridgeIntroView
          data={GRAMMAR_BLOCK_INTRO}
          onContinue={handleAcknowledgeGrammarIntro}
          continueBtnRef={grammarIntroBtnRef}
        />
      </main>
    );
  }

  // PARTE 1.2B: Fase teaching (primera exposición): diseño amplio, jerarquía legible y renderizado gramatical estructurado
  if (isTeachingExposureCard) {
    const pieceType = classifyPieceType(activeCard.item);
    const grammarSchema = activeTeachingGrammarSchema;
    const guidedContrast = activeGuidedContrast;
    const grammarMaxStep = (activeGrammarContrastStep ?? activeGrammarBaseMaxStep) as 0 | 1 | 2 | 3;
    const grammarStepLabelEs = !grammarSchema && !guidedContrast
      ? null
      : isOnGuidedContrastStep
        ? `Paso ${grammarMaxStep + 1}/${grammarMaxStep + 1} · Contraste guiado`
        : !grammarSchema
          ? `Paso 1/${grammarMaxStep + 1} · Símbolo`
          : grammarTeachStep === 0
            ? `Paso 1/${grammarMaxStep + 1} · Símbolo`
            : grammarTeachStep === 1 && grammarSchema.wordTransform
              ? `Paso 2/${grammarMaxStep + 1} · Cómo transforma`
              : `Paso ${activeGrammarBaseMaxStep + 1}/${grammarMaxStep + 1} · Ejemplos`;
    const teachingCtaLabelEs = isOnGuidedContrastStep
      ? grammarContrastDone
        ? 'Practicar este conector'
        : 'Saltar contraste y practicar'
      : !grammarSchema
        ? guidedContrast
          ? 'Ver contraste guiado'
          : 'Entendido'
        : grammarTeachStep === 0
          ? grammarSchema.wordTransform
            ? 'Ver cómo cambia una palabra'
            : 'Ver patrón y ejemplos'
          : grammarTeachStep === 1 && grammarSchema.wordTransform
            ? 'Ver patrón y ejemplos'
            : guidedContrast
              ? 'Ver contraste guiado'
              : 'Practicar este conector';
    const meaningEs = cleanDisplayEs(
      activeCard.item.meaning ?? `Sonido ${activeCard.item.romaji}`
    );
    const cardLesson =
      activeCard.lessonId === activeLesson.id ? activeLesson : lessonFor(activeCard.lessonId);
    const planNoteEs = cardLesson?.goal ?? cardLesson?.realUse ?? null;
    const primaryNote =
      pieceType === 'kana' || pieceType === 'kanji'
        ? activeCard.item.phoneticTipEs ?? activeCard.item.grammarNote ?? planNoteEs
        : activeCard.item.grammarNote ?? activeCard.item.phoneticTipEs ?? planNoteEs;
    const keyTip = activeCard.item.contrastNote ?? activeCard.item.mnemonic;
    const isContrastTip = Boolean(activeCard.item.contrastNote);
    const comparisonSpec = activeCard.item.comparison;
    const contextSentence =
      activeCard.item.contextSentence ?? activeCard.item.contextWithTarget;
    const showContextLine = Boolean(
      contextSentence && contextSentence.trim() !== activeCard.item.jp.trim()
    );
    const cleanContextTranslation = cleanDisplayEs(
      (activeCard.item.contextTranslation ?? '').replace(/\s*\([^)]*100\s*%[^)]*\)\.?/gi, '')
    );
    const showStrokeDiagram =
      pieceType === 'kana' ||
      pieceType === 'kanji' ||
      Boolean(activeCard.item.kanjiExposure?.char);
    const strokeTargetChar = activeCard.item.kanjiExposure?.char ?? activeCard.item.jp;
    const isLargeSingleGlyph = activeCard.item.jp.length <= 2;

    return (
      <main
        className={`study-viewport-grid ${
          grammarSchema ? 'max-w-5xl' : 'max-w-4xl'
        } mx-auto px-4 sm:px-6`}
      >
        {/* FILA 1 (40px) */}
        <header className="flex items-center gap-3 sm:gap-4 h-10">
          <button
            type="button"
            onClick={handleExitClick}
            className="text-xs text-muted hover:text-ink py-1 cursor-pointer shrink-0"
          >
            Salir
          </button>

          <span className="hidden sm:inline text-xs text-muted truncate max-w-[16rem] shrink-0">
            {formatCleanStepLabel(activeLesson)}
          </span>

          <div
            role="progressbar"
            aria-valuenow={cardIndex + 1}
            aria-valuemin={1}
            aria-valuemax={totalCards}
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="flex-1 h-0.5 bg-line overflow-hidden"
          >
            <div
              className={`h-full ${grammarSchema ? 'bg-syntax-connector' : 'bg-brand'} transition-[width] duration-150`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span
            aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
            className="font-mono text-xs text-muted tabular-nums shrink-0"
          >
            {cardIndex + 1}/{totalCards}
          </span>

          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDarkTheme ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
              className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
              title={isDarkTheme ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
            >
              {isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}
        </header>

        {/* FILA 2 (minmax(0, 1fr)): TARJETA AMPLIA + BOTÓN EN ZONA ÓPTICA SUPERIOR */}
        <div
          className={`my-auto w-full ${
            grammarSchema
              ? 'max-w-3xl mx-auto flex flex-col justify-center gap-4 py-2'
              : 'max-w-3xl mx-auto flex flex-col justify-center gap-4 pb-[5dvh] sm:pb-[7dvh] pt-2'
          }`}
        >
          {isLocalDevPreviewEnabled() && devAudioDebug ? (
            <div
              data-testid="dev-audio-debug"
              className="text-[10px] font-mono text-muted border border-line bg-paper px-2 py-0.5 rounded-[var(--r-sm)] break-all"
            >
              {JSON.stringify(devAudioDebug)}
            </div>
          ) : null}
          <section aria-label={grammarSchema ? `Nueva ${grammarSchema.badgeTypeEs}` : 'Nueva pieza'}>
            <article
              className={`ficha-papel w-full flex flex-col justify-between shadow-sm ${
                grammarSchema
                  ? 'px-6 py-6 sm:px-10 sm:py-7 space-y-4 border-2 border-syntax-connector/45'
                  : 'px-6 py-6 sm:px-9 sm:py-7 space-y-4'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between text-xs text-muted shrink-0 gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {grammarSchema ? (
                    <span className="px-2.5 py-0.5 font-bold text-syntax-connector bg-syntax-connector-soft border border-syntax-connector/40 uppercase tracking-wider text-xs rounded-[var(--r-sm)] shrink-0">
                      Nueva {grammarSchema.badgeTypeEs}
                    </span>
                  ) : (
                    <span className="font-bold text-brand uppercase tracking-wider text-xs truncate">
                      Nueva pieza · {activeCard.badgeLabel}
                    </span>
                  )}

                  {grammarStepLabelEs ? (
                    <span className="px-1.5 py-0.5 text-[11px] font-medium text-muted shrink-0">
                      {grammarStepLabelEs}
                    </span>
                  ) : activeCard.waveLabelEs ? (
                    <span className="px-1.5 py-0.5 text-[11px] font-medium text-muted shrink-0">
                      {activeCard.waveLabelEs}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {grammarSchema ? (
                    <button
                      type="button"
                      onClick={() => setForceShowGrammarIntro(true)}
                      className="text-xs font-semibold text-syntax-connector hover:underline underline-offset-4 cursor-pointer"
                    >
                      ¿Qué es un conector?
                    </button>
                  ) : null}

                  {!grammarSchema && canPlayItemAudio(activeCard.item) ? (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onPointerDown={() => clearPendingAutoplay()}
                        onClick={() => {
                          cancelShadowing();
                          playUnifiedItemAudio(activeCard.item, { force: true });
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-line bg-canvas text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer transition-colors"
                        aria-label="Escuchar pronunciación"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-brand" />
                        <span>Escuchar</span>
                      </button>
                      <button
                        type="button"
                        onPointerDown={() => clearPendingAutoplay()}
                        onClick={() => startShadowing(activeCard.item)}
                        className={`inline-flex items-center px-2.5 py-1 text-xs border rounded-[var(--r-sm)] cursor-pointer transition-colors ${
                          shadowingActive
                            ? 'border-brand bg-canvas text-brand font-semibold'
                            : 'border-line bg-canvas text-muted hover:text-ink hover:border-brand'
                        }`}
                        aria-label="Practicar repetición guiada en voz alta"
                        aria-live="polite"
                      >
                        <span>{shadowingActive ? 'Repite en voz alta' : 'Shadowing'}</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              {isOnGuidedContrastStep && guidedContrast ? (
                <GrammarContrastCard
                  key={`${activeCard.key}-${guidedContrast.id}`}
                  contrast={guidedContrast}
                  showHeader={false}
                  onAnswer={() => setGrammarContrastDone(true)}
                  onComplete={handleAcknowledgeTeachingExposure}
                />
              ) : grammarSchema ? (
                <GrammarTeachingBody
                  jp={activeCard.item.jp}
                  meaningEs={meaningEs}
                  schema={grammarSchema}
                  step={Math.min(2, grammarTeachStep) as 0 | 1 | 2}
                  canPlaySymbolAudio={canPlayItemAudio(activeCard.item)}
                  onPlaySymbolAudio={() => playUnifiedItemAudio(activeCard.item, { force: true })}
                />
              ) : (
                <div className="py-1 text-center space-y-1.5">
                  {pieceType === 'kanji' && activeCard.item.kanjiExposure ? (
                    <div className="space-y-1">
                      <Jp
                        as="div"
                        className="text-7xl sm:text-8xl font-bold text-ink select-all tracking-tight leading-none py-1"
                      >
                        {activeCard.item.kanjiExposure.char}
                      </Jp>
                      {activeCard.item.reading ? (
                        <Jp as="div" className="text-lg font-bold text-ink leading-tight">
                          {activeCard.item.reading}
                        </Jp>
                      ) : null}
                      <div className="font-mono text-xs sm:text-sm text-muted leading-tight">
                        {activeCard.item.romaji}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Jp
                        as="div"
                        className={`${
                          isLargeSingleGlyph ? 'text-7xl sm:text-8xl' : 'text-5xl sm:text-6xl'
                        } font-bold text-ink select-all tracking-tight leading-none py-1`}
                      >
                        {activeCard.item.jp}
                      </Jp>

                      {activeCard.item.reading &&
                      activeCard.item.reading !== activeCard.item.jp ? (
                        <Jp as="div" className="text-base sm:text-lg font-bold text-ink leading-tight">
                          {activeCard.item.reading}
                        </Jp>
                      ) : null}

                      <div className="font-mono text-xs sm:text-sm text-muted tracking-wider leading-tight">
                        {activeCard.item.romaji}
                      </div>

                      {activeCard.item.audioAssetId &&
                      prosodyEntries[activeCard.item.audioAssetId]?.moras?.length >= 2 ? (
                        <div className="pt-1 flex justify-center">
                          <PitchContourSvg
                            moras={prosodyEntries[activeCard.item.audioAssetId].moras}
                            accentKernel={
                              prosodyEntries[activeCard.item.audioAssetId].accentKernel
                            }
                            devoicedIndices={
                              prosodyEntries[activeCard.item.audioAssetId].devoicedIndices
                            }
                            source={prosodyEntries[activeCard.item.audioAssetId].source}
                          />
                        </div>
                      ) : null}
                    </div>
                  )}

                  <p className="text-xl sm:text-2xl font-bold text-ink pt-0.5">
                    {renderMixedJpText(meaningEs)}
                  </p>
                </div>
              )}

              {!isOnGuidedContrastStep && !grammarSchema && nonGrammarTeachStep === 1 && (primaryNote || keyTip || showContextLine || comparisonSpec || showStrokeDiagram) ? (
                showStrokeDiagram ? (
                  <div className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-5 items-center text-left text-sm sm:text-base">
                    <div className="space-y-3 min-w-0">
                      {primaryNote ? (
                        <div className="space-y-1">
                          <span className="font-bold text-ink text-sm uppercase tracking-wide">
                            {activeCard.item.phoneticTipEs && pieceType === 'kana'
                              ? 'Cómo suena y se articula'
                              : 'Cómo se usa'}
                          </span>
                          <p className="text-muted leading-relaxed">
                            {renderMixedJpText(cleanDisplayEs(primaryNote))}
                          </p>
                        </div>
                      ) : null}

                      {keyTip ? (
                        <div className="space-y-1">
                          <span className="font-bold text-ink text-sm uppercase tracking-wide">
                            Clave para no confundirlo
                          </span>
                          <p className={`${isContrastTip ? 'text-warn font-medium' : 'text-muted'} leading-relaxed`}>
                            {renderMixedJpText(cleanDisplayEs(keyTip))}
                          </p>
                        </div>
                      ) : showContextLine ? (
                        <div className="px-3.5 py-2.5 bg-canvas border border-line rounded-[var(--r-sm)] text-muted leading-relaxed">
                          <Jp className="text-lg font-bold text-ink mr-2">{contextSentence}</Jp>
                          {cleanContextTranslation ? <span>— {cleanContextTranslation}</span> : null}
                        </div>
                      ) : comparisonSpec ? (
                        <div className="px-3.5 py-2.5 bg-canvas border border-line rounded-[var(--r-sm)] text-sm flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center">
                          <div className="flex flex-col items-center">
                            <Jp className="text-lg font-bold text-ink leading-tight">{comparisonSpec.left.jp}</Jp>
                            <span className="font-mono text-xs text-muted leading-tight">{comparisonSpec.left.reading}</span>
                            <span className="text-xs font-semibold text-ink mt-0.5">{cleanDisplayEs(comparisonSpec.left.meaningEs)}</span>
                          </div>
                          <span className="text-muted font-bold">vs</span>
                          <div className="flex flex-col items-center">
                            <Jp className="text-lg font-bold text-brand leading-tight">{comparisonSpec.right.jp}</Jp>
                            <span className="font-mono text-xs text-muted leading-tight">{comparisonSpec.right.reading}</span>
                            <span className="text-xs font-semibold text-ink mt-0.5">{cleanDisplayEs(comparisonSpec.right.meaningEs)}</span>
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex justify-center sm:justify-end">
                      <Suspense fallback={<StrokePreviewFallback compact />}>
                        <StrokeOrderPreview jp={strokeTargetChar} compact />
                      </Suspense>
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-5 items-start text-left text-sm sm:text-base">
                    <div className="space-y-3 min-w-0">
                      {primaryNote ? (
                        <div className="space-y-1">
                          <span className="font-bold text-ink text-sm uppercase tracking-wide">
                            Cómo suena y se usa
                          </span>
                          <p className="text-muted leading-relaxed">
                            {renderMixedJpText(cleanDisplayEs(primaryNote))}
                          </p>
                        </div>
                      ) : null}

                      {showContextLine ? (
                        <div className="px-3.5 py-2.5 bg-canvas border border-line rounded-[var(--r-sm)] text-muted leading-relaxed">
                          <Jp className="text-lg font-bold text-ink block">{contextSentence}</Jp>
                          {cleanContextTranslation ? (
                            <span className="text-sm">{cleanContextTranslation}</span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-3 min-w-0">
                      {keyTip ? (
                        <div className="space-y-1">
                          <span className="font-bold text-ink text-sm uppercase tracking-wide">
                            Clave y contraste
                          </span>
                          <p className={`${isContrastTip ? 'text-warn font-medium' : 'text-muted'} leading-relaxed`}>
                            {renderMixedJpText(cleanDisplayEs(keyTip))}
                          </p>
                        </div>
                      ) : null}

                      {comparisonSpec ? (
                        <div className="p-3 bg-canvas border border-line rounded-[var(--r-sm)] text-sm flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center">
                          <div className="flex flex-col items-center">
                            <Jp className="text-lg font-bold text-ink leading-tight">{comparisonSpec.left.jp}</Jp>
                            <span className="font-mono text-xs text-muted leading-tight">{comparisonSpec.left.reading}</span>
                            <span className="text-xs font-semibold text-ink mt-0.5">{cleanDisplayEs(comparisonSpec.left.meaningEs)}</span>
                          </div>
                          <span className="text-muted font-bold">vs</span>
                          <div className="flex flex-col items-center">
                            <Jp className="text-lg font-bold text-brand leading-tight">{comparisonSpec.right.jp}</Jp>
                            <span className="font-mono text-xs text-muted leading-tight">{comparisonSpec.right.reading}</span>
                            <span className="text-xs font-semibold text-ink mt-0.5">{cleanDisplayEs(comparisonSpec.right.meaningEs)}</span>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              ) : null}
            </article>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {!isOnGuidedContrastStep && !grammarSchema && nonGrammarTeachStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setNonGrammarTeachStep(0)}
                  className="px-4 py-2.5 text-sm border border-line text-muted hover:text-ink rounded-[var(--r-sm)] cursor-pointer"
                >
                  Volver al símbolo
                </button>
              ) : null}
              <button
                ref={teachingBtnRef}
                type="button"
                onClick={handleAcknowledgeTeachingExposure}
                className="w-full sm:w-auto px-7 py-2.5 text-sm sm:text-base bg-brand hover:bg-brand-hover text-brand-ink font-bold rounded-[var(--r-sm)] cursor-pointer transition-colors shadow-sm"
              >
                {!isOnGuidedContrastStep && !grammarSchema && !guidedContrast
                  ? nonGrammarTeachStep === 0
                    ? 'Ver detalle y ejemplos'
                    : 'Entendido, continuar'
                  : teachingCtaLabelEs}
              </button>
            </div>
            <span className="text-xs sm:text-sm text-muted">
              {isOnGuidedContrastStep
                ? 'Práctica guiada (no cuenta como repaso independiente)'
                : 'Observa y escucha'}
              {!isOnGuidedContrastStep || grammarContrastDone ? (
                <span className="hidden sm:inline"> · Pulsa Enter cuando estés listo</span>
              ) : null}
            </span>
          </footer>
        </div>
      </main>
    );
  }

  const liveMismatchHint =
    !evaluated &&
    practiceModality === 'keyboard' &&
    activeCard &&
    activeExercise
      ? detectInputModeMismatchHint(rawInput, activeCard.item, activeExercise)
      : null;

  const pageGlowClass = !evaluated
    ? ''
    : evaluated.correct && evaluated.wasIndependentClean && !evaluated.matchedVariantNoteEs
      ? 'study-page-glow-ok'
      : evaluated.correct || Boolean(evaluated.orthographyCorrectionEs)
        ? 'study-page-glow-warn'
        : 'study-page-glow-err';

  const cardFeedbackBorderClass = !evaluated
    ? ''
    : evaluated.correct && evaluated.wasIndependentClean && !evaluated.matchedVariantNoteEs
      ? 'border-ok'
      : evaluated.correct
        ? 'border-warn'
        : 'border-danger';

  return (
    <main className="study-viewport-grid max-w-3xl mx-auto px-4 sm:px-6">
      {pageGlowClass ? (
        <div
          key={glowPulseId}
          className={`fixed inset-0 pointer-events-none z-30 ${pageGlowClass}`}
          aria-hidden="true"
        />
      ) : null}

      {/* FILA 1 (40px): Salir + paso + progreso + "3/8" + botón de tema */}
      <header className="flex items-center gap-3 sm:gap-4 h-10">
        <button
          type="button"
          onClick={handleExitClick}
          className="text-xs text-muted hover:text-ink py-1 cursor-pointer shrink-0"
        >
          Salir
        </button>

        <span className="hidden sm:inline text-xs text-muted truncate max-w-[14rem] shrink-0">
          {formatCleanStepLabel(activeLesson)}
        </span>

        <div
          role="progressbar"
          aria-valuenow={cardIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalCards}
          aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
          className="flex-1 h-0.5 bg-line overflow-hidden"
        >
          <div
            className="h-full bg-brand transition-[width] duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <span
          aria-label={`Ficha ${cardIndex + 1} de ${totalCards}`}
          className="font-mono text-xs text-muted tabular-nums shrink-0"
        >
          {cardIndex + 1}/{totalCards}
        </span>

        {onToggleTheme ? (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDarkTheme ? 'Cambiar a modo claro (Washi)' : 'Cambiar a modo oscuro (Sumi)'}
            className="p-1.5 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors shrink-0"
            title={isDarkTheme ? 'Modo claro (Washi)' : 'Modo oscuro (Sumi)'}
          >
            {isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        ) : null}
      </header>

      {/* FILA 2 (minmax(0, 1fr)): BLOQUE HIPERFOCO ANCLADO ARRIBA PARA EVITAR CLS AL MOSTRAR FEEDBACK */}
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-2.5 pt-[5dvh] sm:pt-[6dvh] pb-6">
        <section aria-label="Ficha de estudio">
          <article className={`ficha-papel w-full px-6 py-5 sm:px-8 sm:py-6 flex flex-col justify-between min-h-[190px] sm:min-h-[210px] shadow-sm transition-colors ${cardFeedbackBorderClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-bold text-ink uppercase tracking-wider text-[11px]">
                {activeExercise?.badgeLabelEs ?? activeCard.badgeLabel}
              </span>
              {activeCard.waveLabelEs ? (
                <span className="px-1.5 py-0.5 text-[10px] font-medium text-muted bg-canvas border border-line rounded-[var(--r-sm)] shrink-0">
                  {activeCard.waveLabelEs}
                </span>
              ) : null}
            </div>

            {canPlayItemAudio(activeCard.item) ? (
              evaluated || activeExercise?.audioPolicy.allowManualAudioBeforeAnswer ? (
                <button
                  type="button"
                  onPointerDown={() => clearPendingAutoplay()}
                  onClick={() => {
                    playUnifiedItemAudio(activeCard.item, { force: true });
                    if (!evaluated && practiceModality === 'keyboard') {
                      inputRef.current?.focus();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink cursor-pointer"
                  aria-label="Escuchar pronunciación"
                >
                  <Volume2 className="w-4 h-4 text-brand" />
                  <span>Escuchar</span>
                </button>
              ) : (
                <span className="text-[11px] text-muted">
                  Audio al comprobar
                </span>
              )
            ) : null}
          </div>

          <div className="my-auto py-3 text-center space-y-2">
            {activeExercise?.exerciseType === 'P2' ? (
              <div className="py-1 flex flex-col items-center gap-2.5">
                {canPlayItemAudio(activeCard.item) ? (
                  <>
                    <button
                      type="button"
                      onPointerDown={() => clearPendingAutoplay()}
                      onClick={() => {
                        playUnifiedItemAudio(activeCard.item, { force: true });
                        if (!evaluated && practiceModality === 'keyboard') {
                          inputRef.current?.focus();
                        }
                      }}
                      className="inline-flex items-center gap-3 px-6 py-3.5 rounded-[var(--r-sm)] border border-brand bg-brand-soft hover:bg-brand text-brand hover:text-brand-ink transition-colors cursor-pointer"
                      aria-label="Reproducir dictado en japonés"
                    >
                      <Volume2 className="w-6 h-6 shrink-0" />
                      <span className="text-base sm:text-lg font-bold">
                        Reproducir audio
                      </span>
                    </button>
                    <p className="text-xs text-muted">
                      Escucha con atención y escribe lo que oigas en japonés
                    </p>
                  </>
                ) : (
                  <p role="status" className="text-sm text-muted">
                    Audio no disponible para esta pieza.
                  </p>
                )}
              </div>
            ) : activeExercise?.cuePrimaryIsJp ? (
              <Jp
                as="div"
                className={
                  activeExercise.exerciseType === 'P5' || activeExercise.cuePrimaryText.length > 6
                    ? 'text-2xl sm:text-3xl md:text-4xl font-bold text-ink select-all'
                    : 'text-7xl sm:text-8xl font-bold text-ink select-all tracking-tight leading-none py-2'
                }
              >
                {activeExercise.cuePrimaryText}
              </Jp>
            ) : (
              <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink">
                {renderMixedJpText(activeExercise?.cuePrimaryText ?? '')}
              </div>
            )}

            {activeExercise?.cueSecondaryText ? (
              <div className="text-sm sm:text-base text-muted">
                {renderMixedJpText(activeExercise.cueSecondaryText)}
              </div>
            ) : null}
          </div>
        </article>
      </section>

      {/* FILA 3 (auto): CONSIGNA LIMPIA + SELECTOR DISCRETO + INPUT AMPLIO */}
      <section aria-label="Respuesta escrita" className="py-1 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 max-w-2xl mx-auto">
          {practiceModality === 'keyboard' ? (
            <label
              htmlFor="shirube-line-input"
              className="text-sm font-semibold text-muted"
            >
              {activeExercise?.inputInstructionEs ?? 'Tu respuesta'}
            </label>
          ) : (
            <span className="text-sm font-semibold text-muted">
              {practiceModality === 'writing' ? 'Escritura guiada' : 'Práctica en voz alta'}
            </span>
          )}

          <div
            role="tablist"
            aria-label="Modalidad de práctica"
            className="flex items-center gap-3 text-xs shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={practiceModality === 'keyboard'}
              onClick={() => {
                setUserPreferredModality('keyboard');
                setPracticeModality('keyboard');
              }}
              className={`py-0.5 border-b cursor-pointer transition-colors ${
                practiceModality === 'keyboard'
                  ? 'border-brand text-brand font-bold'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Teclado
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={practiceModality === 'writing'}
              onClick={() => {
                setUserPreferredModality('writing');
                setPracticeModality('writing');
              }}
              className={`py-0.5 border-b cursor-pointer transition-colors ${
                practiceModality === 'writing'
                  ? 'border-brand text-brand font-bold'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Trazos
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={practiceModality === 'speech'}
              onClick={() => {
                setUserPreferredModality('speech');
                setPracticeModality('speech');
              }}
              className={`py-0.5 border-b cursor-pointer transition-colors ${
                practiceModality === 'speech'
                  ? 'border-brand text-brand font-bold'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Voz
            </button>
          </div>
        </div>

        {practiceModality === 'keyboard' ? (
          <form onSubmit={(e) => e.preventDefault()} className="max-w-2xl mx-auto">
            <input
              id="shirube-line-input"
              ref={inputRef}
              type="text"
              lang={activeExercise?.expectedScript === 'kana' ? 'ja' : 'es'}
              value={displayInput}
              onChange={(e) => handleInputChange(e.target.value)}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={() => {
                isComposingRef.current = false;
                lastCompositionEndAtRef.current =
                  typeof performance !== 'undefined' ? performance.now() : Date.now();
              }}
              readOnly={Boolean(evaluated)}
              placeholder={
                activeExercise?.placeholderEs ?? 'Escribe tu respuesta...'
              }
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className={`respuesta-linea w-full text-3xl sm:text-4xl font-bold py-2.5 px-2 bg-paper/50 rounded-t-[var(--r-sm)] ${
                activeExercise?.expectedScript === 'kana' ? 'font-jp ' : ''
              }${
                evaluated
                  ? evaluated.correct
                    ? '!border-ok'
                    : '!border-danger'
                  : ''
              }`}
            />
            <div className="min-h-[1.25rem] mt-1.5">
              {liveMismatchHint ? (
                <p
                  role="status"
                  className="text-sm text-warn font-medium"
                >
                  {liveMismatchHint}
                </p>
              ) : null}
            </div>
          </form>
        ) : practiceModality === 'writing' ? (
          <Suspense
            fallback={
              <div className="border border-line bg-canvas p-4 rounded-[var(--r-sm)] max-w-xl mx-auto h-[296px] flex items-center justify-center text-xs text-muted">
                Cargando lienzo de trazos…
              </div>
            }
          >
            <ManualWritingCanvas
              targetText={activeCard.item.jp}
              strokeHint={activeCard.item.strokeHint}
              initialPhase={deriveInitialWritingPhase(cleanWritingHitsForActiveItem)}
              onSelfChecked={(outcome, meta) => {
                // Demo y Calco (con guía visible) nunca cuentan como recuperación independiente FSRS
                if (!meta.isIndependent) {
                  return;
                }
                const isOk = outcome === 'ok';
                const pieceType = classifyPieceType(activeCard.item);
                const nextAttemptNum = (localAttemptCounts[activeCard.item.id] ?? 0) + 1;
                onRecordAttemptEvent({
                  kind: 'attempt',
                  itemId: activeCard.item.id,
                  pieceType,
                  lessonId: activeCard.lessonId,
                  phase: activeCard.phase === 'teaching' ? 'practice' : activeCard.phase,
                  exerciseType: 'HW',
                  cueKind: pieceType === 'kanji' ? 'kanji' : 'kana',
                  expectedScript: 'kana',
                  conversionOn: false,
                  rawGiven: isOk ? activeCard.item.jp : '',
                  normalizedGiven: isOk ? activeCard.item.jp : '',
                  expected: activeCard.item.jp,
                  correct: isOk,
                  usedReveal: false,
                  attemptNumber: nextAttemptNum,
                  derivedRating: isOk ? 'Good' : 'Again',
                  confusedWithItemId: null,
                  versionPolitica: CURRENT_POLICY_VERSION,
                  isSecondAttemptInCard: false
                });
                setLocalAttemptCounts((prev) => ({
                  ...prev,
                  [activeCard.item.id]: nextAttemptNum
                }));
              }}
            />
          </Suspense>
        ) : (
          <Suspense
            fallback={
              <div className="border border-line bg-canvas p-4 rounded-[var(--r-sm)] max-w-xl mx-auto min-h-[104px] flex items-center justify-center text-xs text-muted">
                Cargando práctica de voz…
              </div>
            }
          >
            <SpeechPracticeBox
              item={activeCard.item}
              allowAudioCue={Boolean(
                evaluated || activeExercise?.audioPolicy.allowManualAudioBeforeAnswer
              )}
            />
          </Suspense>
        )}
      </section>

      {/* FILA 4 (min 52px): ZONA DE FEEDBACK LEGIBLE Y CONCISA (MÁX. 2 LÍNEAS) */}
      <section
        aria-live="polite"
        aria-label="Resultado de la respuesta"
        className={`feedback-slot max-w-2xl mx-auto w-full px-5 py-3 flex flex-col justify-center gap-1.5 border ${
          !evaluated
            ? 'border-transparent bg-transparent'
            : evaluated.correct && evaluated.wasIndependentClean && !evaluated.matchedVariantNoteEs
              ? 'bg-ok-soft border-ok text-ok'
              : evaluated.correct
                ? 'bg-warn-soft border-warn text-warn'
                : 'bg-danger-soft border-danger text-ink'
        }`}
      >
        {evaluated ? (
          evaluated.correct ? (
            (() => {
              const liveStat = evaluateBlockAssurance(
                session.attempts,
                [activeCard.item.id]
              ).itemStats[activeCard.item.id];
              const cleanTotal = liveStat?.independentCleanHits ?? 0;
              const requiredTotal = liveStat?.requiredHits ?? 3;
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm sm:text-base font-bold leading-snug">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>
                          {evaluated.wasIndependentClean
                            ? evaluated.matchedVariantNoteEs
                              ? 'Correcto (variante)'
                              : 'Correcto'
                            : 'Correcto con apoyo'}
                        </span>
                      </span>
                      {!evaluated.expectedIsJp && evaluated.itemJp ? (
                        <span className="text-sm font-normal text-ink/80">
                          (<Jp className="font-semibold">{evaluated.itemJp}</Jp>)
                        </span>
                      ) : evaluated.expectedIsJp && evaluated.itemRomaji ? (
                        <span className="font-mono text-sm font-normal text-ink/80">
                          {evaluated.itemRomaji}
                        </span>
                      ) : null}
                    </div>
                    <span
                      aria-label={`${cleanTotal} de ${requiredTotal} aciertos limpios`}
                      className="inline-flex items-center gap-1.5 font-mono text-xs opacity-90 shrink-0"
                    >
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        {Array.from({ length: requiredTotal }, (_, i) => (
                          <span
                            key={i}
                            className={`w-1.5 h-1.5 rounded-full border ${
                              i < cleanTotal
                                ? 'bg-current border-current'
                                : 'bg-transparent border-current opacity-40'
                            }`}
                          />
                        ))}
                      </span>
                      <span>
                        {cleanTotal}/{requiredTotal}
                      </span>
                    </span>
                  </div>
                  {!evaluated.wasIndependentClean ? (
                    <p className="text-sm font-normal text-ink leading-tight">
                      Volverá sin ayuda para consolidar.
                    </p>
                  ) : evaluated.matchedVariantNoteEs ? (
                    <p className="text-sm font-normal text-ink leading-tight">
                      {renderMixedJpText(evaluated.matchedVariantNoteEs)}
                    </p>
                  ) : null}
                </>
              );
            })()
          ) : (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 leading-snug">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="text-sm sm:text-base font-bold text-danger">Era</span>
                  {evaluated.expectedIsJp ? (
                    <>
                      <Jp className="text-xl sm:text-2xl font-bold text-ink">
                        {evaluated.expectedDisplay}
                      </Jp>
                      {evaluated.itemRomaji ? (
                        <span className="font-mono text-sm text-muted">
                          {evaluated.itemRomaji}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <strong className="text-lg sm:text-xl font-bold text-ink">
                        {evaluated.expectedDisplay}
                      </strong>
                      {evaluated.itemJp ? (
                        <span className="inline-flex items-baseline gap-1.5 text-sm text-muted">
                          <Jp className="font-semibold text-ink">{evaluated.itemJp}</Jp>
                          {evaluated.itemRomaji ? (
                            <span className="font-mono text-xs text-muted">{evaluated.itemRomaji}</span>
                          ) : null}
                        </span>
                      ) : null}
                    </>
                  )}
                  <span className="text-muted">·</span>
                  <span className="text-base sm:text-lg text-muted">
                    Tu texto:{' '}
                    {evaluated.givenIsJp ? (
                      <Jp className="font-semibold line-through text-ink/75">
                        {evaluated.givenText}
                      </Jp>
                    ) : (
                      <span className="font-mono font-semibold line-through text-ink/75">
                        {evaluated.givenText}
                      </span>
                    )}
                  </span>
                </div>
                {evaluated.willRequeue ? (
                  <span className="text-xs text-muted shrink-0">
                    Vuelve luego
                  </span>
                ) : null}
              </div>

              {evaluated.orthographyCorrectionEs ? (
                <p className="text-sm font-medium text-warn leading-snug">
                  {renderMixedJpText(cleanDisplayEs(evaluated.orthographyCorrectionEs))}
                </p>
              ) : evaluated.grammarContrastDiagnosisEs ? (
                <p
                  data-grammar-contrast-diagnosis="true"
                  className="text-sm text-ink leading-snug"
                >
                  {renderMixedJpText(cleanDisplayEs(evaluated.grammarContrastDiagnosisEs))}
                </p>
              ) : evaluated.confusedItem ? (
                <p className="text-sm text-ink leading-snug">
                  <span className="font-semibold text-warn">Confusión común:</span>{' '}
                  <Jp className="font-bold">{evaluated.itemJp ?? activeCard.item.jp}</Jp>{' '}
                  <span className="text-muted">
                    ({evaluated.itemMeaningEs ?? evaluated.expectedDisplay})
                  </span>
                  {'  ≠  '}
                  <Jp className="font-bold text-danger">{evaluated.confusedItem.jp}</Jp>{' '}
                  <span className="text-muted">
                    ({evaluated.confusedMeaningsEs?.[0] ?? evaluated.confusedItem.romaji})
                  </span>
                </p>
              ) : evaluated.acceptedSynonymsEs && evaluated.acceptedSynonymsEs.length > 0 ? (
                <p className="text-sm text-muted leading-snug">
                  También: {evaluated.acceptedSynonymsEs.join(', ')}
                </p>
              ) : null}

              {activeExercise?.expectedScript === 'spanish' ? (
                <P6EquivalenceNotice
                  itemId={activeCard.item.id}
                  given={evaluated.givenText}
                  expected={evaluated.expectedDisplay}
                  acceptedMeanings={activeExercise.acceptedAnswers}
                  promptJp={activeCard.item.jp}
                  onFlagEquivalent={recordP6EquivalenceFlag}
                />
              ) : null}
            </>
          )
        ) : emptySubmitHint ? (
          <span className="text-sm text-warn font-medium">
            Escribe una respuesta antes de comprobar o pulsa <strong className="font-semibold text-ink">No lo recuerdo</strong>
          </span>
        ) : (
          <span className="text-sm text-muted font-normal">
            {practiceModality === 'keyboard'
              ? 'Escribe tu respuesta y pulsa Enter'
              : 'Practica libremente y pulsa Siguiente al terminar'}
          </span>
        )}
      </section>

        {/* FILA 5: BARRA DE ACCIÓN LIMPIA */}
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            ref={nextCardBtnRef}
            type="button"
            onClick={() => handlePrimarySubmit()}
            className="px-6 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
          >
            {evaluated
              ? 'Siguiente'
              : practiceModality === 'keyboard'
                ? 'Comprobar'
                : 'Siguiente'}
          </button>

          <div className="flex items-center gap-5">
            {evaluated && canPlayItemAudio(activeCard.item) ? (
              <button
                type="button"
                onPointerDown={() => clearPendingAutoplay()}
                onClick={() => playUnifiedItemAudio(activeCard.item, { force: true })}
                className="text-xs font-medium text-muted hover:text-ink py-2 cursor-pointer"
              >
                Escuchar
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => (revealOpen ? dispatchCard({ type: 'CLOSE_REVEAL' }) : handleOpenReveal())}
              className="text-xs font-bold text-muted hover:text-ink py-2 cursor-pointer"
            >
              {revealOpen
                ? 'Cerrar detalle'
                : evaluated
                  ? 'Ver detalle'
                  : 'No lo recuerdo'}
            </button>
          </div>
        </footer>
      </div>

      {/* PANEL LATERAL (ESCRITORIO) / HOJA INFERIOR (MÓVIL) SUPERPUESTA PARA "VER RESPUESTA" */}
      {revealOpen ? (() => {
        const revealGrammar = getGrammarTeachingSchema(activeCard.item);
        return (
        <aside
          role="dialog"
          aria-label="Significado y parecidas"
          className={`overlay-respuesta fixed z-40 bottom-0 left-0 right-0 max-h-[60dvh] md:max-h-none md:top-0 md:left-auto ${
            revealGrammar ? 'md:w-[26rem]' : 'md:w-80'
          } border-t md:border-t-0 md:border-l p-5 overflow-y-auto space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="text-xs font-bold text-muted">Detalle de la ficha</span>
            <button
              ref={revealCloseBtnRef}
              type="button"
              onClick={() => dispatchCard({ type: 'CLOSE_REVEAL' })}
              className="p-1 text-muted hover:text-ink cursor-pointer"
              aria-label="Cerrar panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <Jp as="div" className="text-2xl font-bold text-brand leading-none">
                  {activeCard.item.jp}
                </Jp>
                <div className="flex items-baseline gap-2">
                  {activeCard.item.reading && activeCard.item.reading !== activeCard.item.jp ? (
                    <Jp className="text-xs font-semibold text-ink">
                      {activeCard.item.reading}
                    </Jp>
                  ) : null}
                  <span className="font-mono text-xs text-muted">
                    {activeCard.item.romaji}
                  </span>
                </div>
              </div>
              {canPlayItemAudio(activeCard.item) &&
              (Boolean(evaluated) || Boolean(activeExercise?.audioPolicy.allowManualAudioBeforeAnswer)) ? (
                <button
                  type="button"
                  onPointerDown={() => clearPendingAutoplay()}
                  onClick={() => playUnifiedItemAudio(activeCard.item, { force: true })}
                  className="inline-flex items-center gap-1 text-xs text-brand hover:underline cursor-pointer shrink-0"
                  aria-label="Escuchar pronunciación"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Escuchar</span>
                </button>
              ) : null}
            </div>
            <p className="text-base font-bold text-ink leading-snug pt-0.5">
              {renderMixedJpText(
                cleanDisplayEs(activeCard.item.meaning ?? `Sonido ${activeCard.item.romaji}`)
              )}
            </p>
          </div>

          {revealGrammar ? (
            <div className="pt-2 border-t border-line space-y-3">
              {revealGrammar.pronunciationBadgeEs ? (
                <div className="px-2.5 py-1 rounded-[var(--r-sm)] bg-syntax-connector-soft border border-syntax-connector/40 text-xs font-mono font-bold text-syntax-connector flex flex-wrap items-center gap-2">
                  <span>{revealGrammar.pronunciationBadgeEs}</span>
                  {revealGrammar.keyboardKeyHint ? (
                    <kbd className="px-1.5 py-0.5 rounded-[var(--r-sm)] bg-paper border border-syntax-connector/35 text-[11px] font-mono leading-none">
                      tecla {revealGrammar.keyboardKeyHint}
                    </kbd>
                  ) : null}
                </div>
              ) : null}
              <SyntaxFormulaStrip segments={revealGrammar.formulaSegments} />
              {revealGrammar.examples[0] ? (
                <InterlinearSentenceCard example={revealGrammar.examples[0]} />
              ) : null}
            </div>
          ) : activeCard.item.grammarNote || activeCard.item.contrastNote ? (
            <div className="pt-2 border-t border-line space-y-1 text-sm">
              <span className="font-bold text-ink">Uso y estructura</span>
              {activeCard.item.grammarNote ? (
                <p className="text-muted leading-snug">
                  {renderMixedJpText(cleanDisplayEs(activeCard.item.grammarNote))}
                </p>
              ) : null}
              {activeCard.item.contrastNote ? (
                <p className="text-muted leading-snug">
                  {renderMixedJpText(cleanDisplayEs(activeCard.item.contrastNote))}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="pt-2 border-t border-line">
            <Suspense fallback={<StrokePreviewFallback compact />}>
              <StrokeOrderPreview
                jp={activeCard.item.kanjiExposure?.char ?? activeCard.item.jp}
                strokeHint={activeCard.item.strokeHint}
                compact
              />
            </Suspense>
          </div>

          {activeCard.item.contextSentence || activeCard.item.contextWithTarget ? (
            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <span className="font-bold text-ink">Ejemplo contextual</span>
              <Jp as="div" className="font-bold text-ink">
                {activeCard.item.contextSentence ?? activeCard.item.contextWithTarget}
              </Jp>
              {activeCard.item.contextTranslation ? (
                <div className="text-muted">
                  {cleanDisplayEs(activeCard.item.contextTranslation)}
                </div>
              ) : null}
            </div>
          ) : null}

          {activeCard.item.kanjiExposure && activeCard.item.stage !== 'Fundamentos' ? (
            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <span className="font-bold text-brand">Kanji enseñado</span>
              <div>
                <Jp className="text-lg font-bold text-ink mr-2">
                  {activeCard.item.kanjiExposure.char}
                </Jp>
                <span className="text-ink font-bold">
                  {cleanDisplayEs(activeCard.item.kanjiExposure.meaningEs)}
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
                  {cleanDisplayEs(similarOrConfusedItem.meaning ?? similarOrConfusedItem.romaji)}
                </span>
              </div>
            </div>
          ) : null}

          {activeCard.item.comparison ? (
            <div className="pt-2 border-t border-line space-y-2 text-xs">
              <div className="font-bold text-ink">
                {renderMixedJpText(cleanDisplayEs(activeCard.item.comparison.title))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 border border-line rounded-[var(--r-sm)]">
                  <Jp className="font-bold text-sm text-ink block">
                    {activeCard.item.comparison.left.jp}
                  </Jp>
                  <span className="text-muted">
                    {cleanDisplayEs(activeCard.item.comparison.left.meaningEs)}
                  </span>
                </div>
                <div className="p-2 border border-line rounded-[var(--r-sm)]">
                  <Jp className="font-bold text-sm text-brand block">
                    {activeCard.item.comparison.right.jp}
                  </Jp>
                  <span className="text-muted">
                    {cleanDisplayEs(activeCard.item.comparison.right.meaningEs)}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </aside>
        );
      })() : null}
    </main>
  );
}
