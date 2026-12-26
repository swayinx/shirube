import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X
} from 'lucide-react';
import { isImeCompositionEvent } from '../learning/card-state-machine';
import {
  ensureAudioStageLoaded,
  isAudioStageLoaded,
  playAudioAssetById,
  playTeachingAudio,
  stopAnyActiveAudio
} from '../audio';
import {
  JLPT_LEVELS,
  JLPT_MONDAI_LABELS_ES,
  JLPT_OFFICIAL_SPECS,
  getListeningPauseMs,
  hasPlayableQuestionAudio,
  shouldUseBlankListeningCanvas,
  type JlptExam,
  type JlptLevel,
  type JlptQuestion,
  type JlptSectionId
} from '../jlpt/exam-schema';
import {
  canPauseInMode,
  scoreJlptExam,
  type JlptExamRunMode,
  type JlptPacingStatus
} from '../jlpt/exam-scoring';
import {
  createMockAttemptId,
  getOptInReviewQueueFromMock,
  listMockAttempts,
  saveMockAttempt,
  updateMockErrorTag,
  updateMockOptInReviewIds,
  type MockErrorTag,
  type StoredMockAttempt
} from '../jlpt/mock-store';
import Jp, { JP_CHAR_TEST_RE, renderMixedJpText as renderMixedJp } from '../ui/Jp';

export interface JlptMockScreenProps {
  onBack: () => void;
  initialLevel?: JlptLevel;
}

type MockPhase = 'intro' | 'exam' | 'mock_review';
type ReviewFilter = 'all' | 'missed';

const ERROR_TAG_OPTIONS: ReadonlyArray<{
  tag: MockErrorTag;
  label: string;
  description: string;
}> = [
  { tag: 'A', label: 'Tipo A', description: 'Desconocimiento' },
  { tag: 'B', label: 'Tipo B', description: 'Velocidad/distracción' },
  { tag: 'C', label: 'Tipo C', description: 'Trampa/confusión' }
];

function formatAttemptDate(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return iso;
  return date.toLocaleString('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

const examCache = new Map<JlptLevel, JlptExam>();
const examLoadPromises = new Map<JlptLevel, Promise<JlptExam>>();

function importJlptExamByLevel(level: JlptLevel): Promise<{ default?: unknown }> {
  switch (level) {
    case 'N5':
      return import('../jlpt/exams/n5-sample.json') as Promise<{ default?: unknown }>;
    case 'N4':
      return import('../jlpt/exams/n4-sample.json') as Promise<{ default?: unknown }>;
    case 'N3':
      return import('../jlpt/exams/n3-sample.json') as Promise<{ default?: unknown }>;
    case 'N2':
      return import('../jlpt/exams/n2-sample.json') as Promise<{ default?: unknown }>;
    case 'N1':
      return import('../jlpt/exams/n1-sample.json') as Promise<{ default?: unknown }>;
  }
}

function isJlptExam(value: unknown): value is JlptExam {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.schemaVersion === '1.0' &&
    typeof candidate.id === 'string' &&
    typeof candidate.level === 'string' &&
    Array.isArray(candidate.sections)
  );
}

function ensureJlptExamLoaded(level: JlptLevel): Promise<JlptExam> {
  const cached = examCache.get(level);
  if (cached) {
    return Promise.resolve(cached);
  }
  const existing = examLoadPromises.get(level);
  if (existing) {
    return existing;
  }
  const promise = importJlptExamByLevel(level)
    .then((mod) => {
      const candidate = mod.default ?? mod;
      if (!isJlptExam(candidate)) {
        throw new Error(`Formato de simulacro JLPT inválido para ${level}.`);
      }
      examCache.set(level, candidate);
      return candidate;
    })
    .catch((err) => {
      examLoadPromises.delete(level);
      throw err;
    });
  examLoadPromises.set(level, promise);
  return promise;
}

function createEmptyJlptExam(level: JlptLevel): JlptExam {
  const spec = JLPT_OFFICIAL_SPECS[level];
  return {
    schemaVersion: '1.0',
    id: `empty-${level.toLowerCase()}`,
    level,
    titleEs: `Simulacro JLPT ${level}`,
    subtitleEs: '',
    isSample: true,
    officialItemCount: spec.officialItemCount,
    strictExamMode: false,
    sourceNoteEs: '',
    sections: []
  };
}

const PACING_LABELS_ES: Readonly<Record<JlptPacingStatus, string>> = {
  under_pace: 'Por debajo del ritmo',
  on_pace: 'En ritmo',
  over_time: 'Tiempo agotado',
  untracked: 'Sin registro'
};

const JP_TEST_RE = JP_CHAR_TEST_RE;

function renderOptionText(text: string, textLang?: 'ja' | 'es'): ReactNode {
  if ((textLang ?? 'ja') === 'ja' && JP_TEST_RE.test(text)) {
    return <Jp>{text}</Jp>;
  }
  return renderMixedJp(text);
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderStarSlots(question: JlptQuestion): ReactNode {
  const spec = question.starReorder;
  if (!spec) return null;
  return (
    <div className="space-y-4">
      <div className="text-body leading-relaxed text-ink">
        <Jp>{spec.prefix}</Jp>
        <span className="inline-flex flex-wrap items-center gap-2 align-middle mx-1">
          {[0, 1, 2, 3].map((slotIdx) => {
            const isStar = slotIdx === spec.starPosition;
            return (
              <span
                key={slotIdx}
                className={`inline-flex min-w-14 items-center justify-center border-b-2 px-2 py-0.5 text-center text-sm font-semibold ${
                  isStar ? 'border-brand text-brand' : 'border-line text-muted'
                }`}
              >
                {isStar ? '★' : slotIdx + 1}
              </span>
            );
          })}
        </span>
        <Jp>{spec.suffix}</Jp>
      </div>
      <div className="flex flex-wrap gap-2">
        {spec.fragments.map((frag, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-1.5 rounded border border-line bg-surface-alt px-3 py-1.5 text-sm text-ink"
          >
            <span className="text-meta text-muted">{idx + 1}.</span>
            <Jp>{frag}</Jp>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function JlptMockScreen({
  onBack,
  initialLevel = 'N5'
}: JlptMockScreenProps) {
  const [level, setLevel] = useState<JlptLevel>(initialLevel);
  const [runMode, setRunMode] = useState<JlptExamRunMode>('guided_practice');
  const [phase, setPhase] = useState<MockPhase>('intro');
  const [sectionIndex, setSectionIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sectionElapsed, setSectionElapsed] = useState<Partial<Record<JlptSectionId, number>>>({});
  const [isPaused, setIsPaused] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [playedOnceIds, setPlayedOnceIds] = useState<Record<string, boolean>>({});
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [audioManifestVersion, setAudioManifestVersion] = useState(0);
  const [isLoadingAudioManifest, setIsLoadingAudioManifest] = useState(
    () => !isAudioStageLoaded(initialLevel)
  );
  const [loadedExam, setLoadedExam] = useState<JlptExam | null>(
    () => examCache.get(initialLevel) ?? null
  );
  const [examLoadError, setExamLoadError] = useState<string | null>(null);
  const [examStartedAt, setExamStartedAt] = useState<string | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<StoredMockAttempt | null>(null);
  const [attemptHistory, setAttemptHistory] = useState<StoredMockAttempt[]>([]);
  const [listeningPauseLeft, setListeningPauseLeft] = useState<number | null>(null);
  const [listeningPauseDone, setListeningPauseDone] = useState(false);
  const activeQuestionIdRef = useRef<string | null>(null);
  const phaseRef = useRef<MockPhase>('intro');

  useEffect(() => {
    let cancelled = false;
    setExamLoadError(null);
    const cached = examCache.get(level);
    if (cached) {
      setLoadedExam(cached);
    } else {
      setLoadedExam(null);
    }
    if (!isAudioStageLoaded(level)) {
      setIsLoadingAudioManifest(true);
    } else {
      setIsLoadingAudioManifest(false);
    }

    void Promise.all([ensureJlptExamLoaded(level), ensureAudioStageLoaded(level)])
      .then(([examData]) => {
        if (cancelled) return;
        setLoadedExam(examData);
        setAudioManifestVersion((prev) => prev + 1);
        setIsLoadingAudioManifest(false);
      })
      .catch(() => {
        if (cancelled) return;
        setExamLoadError(`No se pudo cargar el banco de simulacro de ${level}.`);
        setIsLoadingAudioManifest(false);
      });
    return () => {
      cancelled = true;
    };
  }, [level]);

  const exam = useMemo(() => loadedExam ?? createEmptyJlptExam(level), [loadedExam, level]);
  const officialSpec = JLPT_OFFICIAL_SPECS[level];
  const currentSection = exam.sections[sectionIndex];
  const currentQuestion = currentSection?.questions[questionIndex];
  const pauseAllowed = canPauseInMode(runMode);
  const isStrictMode = runMode === 'strict_exam';

  activeQuestionIdRef.current = currentQuestion?.id ?? null;
  phaseRef.current = phase;

  useEffect(() => {
    let cancelled = false;
    void listMockAttempts()
      .then((items) => {
        if (!cancelled) setAttemptHistory(items);
      })
      .catch(() => {
        // Silencioso si IndexedDB no está disponible
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setListeningPauseLeft(null);
    setListeningPauseDone(false);
  }, [currentQuestion?.id, sectionIndex, phase]);

  useEffect(() => {
    if (listeningPauseLeft === null || listeningPauseLeft <= 0) return;
    const timerId = window.setInterval(() => {
      setListeningPauseLeft((prev) => {
        if (prev === null || prev <= 1) {
          setListeningPauseDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [listeningPauseLeft]);

  const report = phase === 'mock_review' ? (activeAttempt?.report ?? null) : null;

  const missingAudioCount = useMemo(() => {
    void audioManifestVersion;
    if (isLoadingAudioManifest) return 0;
    return exam.sections
      .flatMap((s) => s.questions)
      .filter((q) => q.section === 'listening' && !hasPlayableQuestionAudio(q)).length;
  }, [exam, audioManifestVersion, isLoadingAudioManifest]);

  useEffect(() => {
    return () => {
      stopAnyActiveAudio();
    };
  }, []);

  const advanceSectionOrFinish = useCallback(() => {
    stopAnyActiveAudio();
    setConfirmAbandon(false);
    setIsPaused(false);
    setListeningPauseLeft(null);
    setListeningPauseDone(false);
    if (sectionIndex + 1 < exam.sections.length) {
      const nextIdx = sectionIndex + 1;
      setSectionIndex(nextIdx);
      setQuestionIndex(0);
      setSecondsLeft(exam.sections[nextIdx].timeLimitSeconds);
    } else {
      const finishedReport = scoreJlptExam(exam, answers, {
        sectionElapsedSeconds: sectionElapsed,
        runMode
      });
      const completedAt = new Date().toISOString();
      const attempt: StoredMockAttempt = {
        attemptId: createMockAttemptId(exam.id),
        examId: exam.id,
        level: exam.level,
        runMode,
        evaluationMode: finishedReport.evaluationMode,
        startedAt: examStartedAt ?? completedAt,
        completedAt,
        scoreTotal: finishedReport.totalScaledScore,
        passed: finishedReport.passed,
        report: finishedReport,
        errorTags: {},
        optInReviewIds: []
      };
      setActiveAttempt(attempt);
      setAttemptHistory((prev) => [attempt, ...prev.filter((a) => a.attemptId !== attempt.attemptId)]);
      setPhase('mock_review');
      void saveMockAttempt(attempt)
        .then((saved) => {
          setActiveAttempt((curr) => (curr?.attemptId === saved.attemptId ? saved : curr));
          setAttemptHistory((prev) => [saved, ...prev.filter((a) => a.attemptId !== saved.attemptId)]);
        })
        .catch(() => {
          // Ya permanece visible en estado local si IndexedDB falla
        });
    }
  }, [exam, answers, sectionElapsed, runMode, sectionIndex, examStartedAt]);

  useEffect(() => {
    if (phase !== 'exam' || (pauseAllowed && isPaused) || !currentSection) return;
    if (secondsLeft <= 0) {
      advanceSectionOrFinish();
      return;
    }
    const activeSectionId = currentSection.id;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      setSectionElapsed((prev) => ({
        ...prev,
        [activeSectionId]: (prev[activeSectionId] ?? 0) + 1
      }));
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [phase, pauseAllowed, isPaused, secondsLeft, currentSection, advanceSectionOrFinish]);

  const selectOption = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || (pauseAllowed && isPaused)) return;
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
    },
    [currentQuestion, pauseAllowed, isPaused]
  );

  useEffect(() => {
    if (phase !== 'exam' || (pauseAllowed && isPaused) || confirmAbandon || !currentQuestion) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isImeCompositionEvent(event)) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      const num = Number(event.key);
      if (Number.isInteger(num) && num >= 1 && num <= currentQuestion.options.length) {
        event.preventDefault();
        selectOption(num - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, pauseAllowed, isPaused, confirmAbandon, currentQuestion, selectOption]);

  const startExam = () => {
    if (!loadedExam || exam.sections.length === 0) return;
    stopAnyActiveAudio();
    const initialElapsed: Partial<Record<JlptSectionId, number>> = {};
    for (const sec of exam.sections) {
      initialElapsed[sec.id] = 0;
    }
    setAnswers({});
    setPlayedOnceIds({});
    setSectionElapsed(initialElapsed);
    setSectionIndex(0);
    setQuestionIndex(0);
    setSecondsLeft(exam.sections[0].timeLimitSeconds);
    setIsPaused(false);
    setConfirmAbandon(false);
    setReviewFilter('all');
    setListeningPauseLeft(null);
    setListeningPauseDone(false);
    setActiveAttempt(null);
    setExamStartedAt(new Date().toISOString());
    setPhase('exam');
  };

  const abandonToIntro = () => {
    stopAnyActiveAudio();
    setIsPaused(false);
    setConfirmAbandon(false);
    setListeningPauseLeft(null);
    setListeningPauseDone(false);
    setPhase('intro');
  };

  const openHistoryAttempt = (attempt: StoredMockAttempt) => {
    stopAnyActiveAudio();
    setReviewFilter('all');
    setActiveAttempt(attempt);
    if (attempt.level !== level) {
      setLevel(attempt.level);
    }
    setPhase('mock_review');
  };

  const handleTagError = async (questionId: string, tag: MockErrorTag) => {
    if (!activeAttempt) return;
    const current = activeAttempt.errorTags[questionId];
    const nextTag: MockErrorTag | null = current === tag ? null : tag;
    const nextTags = { ...activeAttempt.errorTags };
    if (nextTag === null) {
      delete nextTags[questionId];
    } else {
      nextTags[questionId] = nextTag;
    }
    const nextOptIn =
      nextTag !== 'A' && activeAttempt.optInReviewIds
        ? activeAttempt.optInReviewIds.filter((id) => id !== questionId)
        : activeAttempt.optInReviewIds;
    const optimistic: StoredMockAttempt = {
      ...activeAttempt,
      errorTags: nextTags,
      optInReviewIds: nextOptIn
    };
    setActiveAttempt(optimistic);
    setAttemptHistory((prev) =>
      prev.map((a) => (a.attemptId === optimistic.attemptId ? optimistic : a))
    );
    const persisted = await updateMockErrorTag(activeAttempt.attemptId, questionId, nextTag).catch(
      () => null
    );
    if (persisted) {
      setActiveAttempt((curr) => (curr?.attemptId === persisted.attemptId ? persisted : curr));
      setAttemptHistory((prev) =>
        prev.map((a) => (a.attemptId === persisted.attemptId ? persisted : a))
      );
    }
  };

  const handleToggleOptInReview = async (questionId: string) => {
    if (!activeAttempt || activeAttempt.errorTags[questionId] !== 'A') return;
    const currentIds = activeAttempt.optInReviewIds ?? [];
    const nextIds = currentIds.includes(questionId)
      ? currentIds.filter((id) => id !== questionId)
      : [...currentIds, questionId];
    const optimistic: StoredMockAttempt = {
      ...activeAttempt,
      optInReviewIds: nextIds
    };
    setActiveAttempt(optimistic);
    setAttemptHistory((prev) =>
      prev.map((a) => (a.attemptId === optimistic.attemptId ? optimistic : a))
    );
    const persisted = await updateMockOptInReviewIds(activeAttempt.attemptId, nextIds).catch(
      () => null
    );
    if (persisted) {
      setActiveAttempt((curr) => (curr?.attemptId === persisted.attemptId ? persisted : curr));
      setAttemptHistory((prev) =>
        prev.map((a) => (a.attemptId === persisted.attemptId ? persisted : a))
      );
    }
  };

  const handlePlayListening = (question: JlptQuestion) => {
    if (isStrictMode && playedOnceIds[question.id]) return;
    if (!hasPlayableQuestionAudio(question)) return;
    setListeningPauseLeft(null);
    setListeningPauseDone(false);
    if (isStrictMode) {
      setPlayedOnceIds((prev) => ({ ...prev, [question.id]: true }));
    }
    const pauseSeconds = Math.max(1, Math.ceil(getListeningPauseMs(question) / 1000));
    playTeachingAudio('', question.audioAssetId ?? undefined, undefined, () => {
      if (
        isStrictMode &&
        phaseRef.current === 'exam' &&
        activeQuestionIdRef.current === question.id
      ) {
        setListeningPauseDone(false);
        setListeningPauseLeft(pauseSeconds);
      }
    });
  };

  const questionMap = useMemo(() => {
    const map = new Map<string, JlptQuestion>();
    for (const sec of exam.sections) {
      for (const q of sec.questions) {
        map.set(q.id, q);
      }
    }
    return map;
  }, [exam]);

  if (!loadedExam) {
    return (
      <div className="min-h-dvh bg-canvas text-ink">
        <div className="mx-auto max-w-2xl px-4 py-8 space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                stopAnyActiveAudio();
                onBack();
              }}
              className="inline-flex items-center gap-2 rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver
            </button>
          </div>
          {examLoadError ? (
            <div className="border border-line bg-paper p-5 rounded-[var(--r-sm)] space-y-3">
              <p className="text-sm text-warn">{examLoadError}</p>
              <button
                type="button"
                onClick={() => {
                  setExamLoadError(null);
                  void Promise.all([ensureJlptExamLoaded(level), ensureAudioStageLoaded(level)])
                    .then(([examData]) => {
                      setLoadedExam(examData);
                      setAudioManifestVersion((prev) => prev + 1);
                      setIsLoadingAudioManifest(false);
                    })
                    .catch(() => {
                      setExamLoadError(`No se pudo cargar el banco de simulacro de ${level}.`);
                    });
                }}
                className="px-4 py-2 bg-brand text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : (
            <div
              aria-busy="true"
              aria-label={`Cargando simulacro ${level}`}
              className="border border-line bg-paper p-5 rounded-[var(--r-sm)] space-y-3"
            >
              <p className="text-sm text-muted">Cargando simulacro {level}…</p>
              <div className="h-5 w-1/2 rounded-[var(--r-sm)] skeleton-block" />
              <div className="h-4 w-2/3 rounded-[var(--r-sm)] skeleton-block" />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'intro') {
    const totalQuestions = exam.sections.reduce((acc, s) => acc + s.questions.length, 0);
    return (
      <div className="min-h-dvh bg-canvas text-ink">
        <div className="mx-auto max-w-2xl px-4 py-8 space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                stopAnyActiveAudio();
                onBack();
              }}
              className="inline-flex items-center gap-2 rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver
            </button>
            <span className="text-meta text-muted">Modo opt-in aislado</span>
          </div>

          <header className="space-y-2">
            <h1 className="text-h1 text-ink">Simulacro JLPT</h1>
            <p className="text-body text-muted">
              Evaluación cronometrada independiente del estudio diario. No registra eventos en FSRS ni altera tu racha ni tus repasos.
            </p>
          </header>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Nivel JLPT">
            {JLPT_LEVELS.map((lvl) => {
              const active = lvl === level;
              return (
                <button
                  key={lvl}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLevel(lvl)}
                  className={`rounded border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-brand bg-brand text-brand-ink'
                      : 'border-line bg-paper text-ink hover:bg-surface-alt'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>

          <section className="rounded-lg border border-line bg-paper p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-h2 text-ink">{exam.titleEs}</h2>
              <span className="text-meta text-muted">
                {exam.isSample
                  ? `Muestra: ${totalQuestions} de ~${exam.officialItemCount} reactivos oficiales`
                  : `${totalQuestions} reactivos · mínimo global ${officialSpec.totalPassMin}/${officialSpec.totalMaxScore}`}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-meta font-semibold text-muted">Modalidad de ejecución</p>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Modalidad de simulacro">
                <button
                  type="button"
                  role="radio"
                  aria-checked={runMode === 'guided_practice'}
                  onClick={() => setRunMode('guided_practice')}
                  className={`rounded border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    runMode === 'guided_practice'
                      ? 'border-brand bg-brand-soft text-ink'
                      : 'border-line bg-surface-alt text-ink hover:bg-paper'
                  }`}
                >
                  <p className="font-semibold">Práctica guiada</p>
                  <p className="text-meta text-muted">Permite pausar y volver a escuchar el audio.</p>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={runMode === 'strict_exam'}
                  disabled={!exam.strictExamMode}
                  onClick={() => setRunMode('strict_exam')}
                  className={`rounded border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    runMode === 'strict_exam'
                      ? 'border-brand bg-brand-soft text-ink'
                      : 'border-line bg-surface-alt text-ink hover:bg-paper'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 font-semibold">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Simulacro estricto
                  </p>
                  <p className="text-meta text-muted">Sin pausa y audio bloqueado tras una pasada.</p>
                </button>
              </div>
            </div>

            <div className="divide-y divide-line border-t border-b border-line">
              {exam.sections.map((sec) => (
                <div key={sec.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{sec.titleEs}</p>
                    <p className="text-meta text-muted">
                      <Jp>{sec.titleJp}</Jp> · {sec.questions.length} reactivos · oficial {sec.officialDurationMinutes} min
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono text-sm text-ink">
                    {formatCountdown(sec.timeLimitSeconds)}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded border border-line bg-surface-alt px-3.5 py-2.5 text-meta text-muted space-y-1">
              <p className="font-semibold text-ink">
                Estructura oficial de calificación {level} ({officialSpec.totalPassMin}/{officialSpec.totalMaxScore} mínimo global)
              </p>
              <p>
                {officialSpec.blocks
                  .map((b) => `${b.labelEs}: 0–${b.maxScore} (corte ${b.passMin})`)
                  .join(' · ')}
              </p>
            </div>

            {missingAudioCount > 0 && (
              <div className="flex items-start gap-2.5 rounded border border-warn bg-warn-soft px-3.5 py-2.5 text-sm text-ink">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
                <p>
                  {missingAudioCount} preguntas de escucha aún no tienen audio disponible. Durante el examen la transcripción permanece oculta y solo se abre en la revisión final.
                </p>
              </div>
            )}

            <p className="text-meta text-muted">
              {exam.isSample
                ? 'Por tratarse de una muestra corta, el informe final entrega precisión diagnóstica por Mondai y control de tiempo, sin veredicto de Aprobado/Reprobado.'
                : 'Estimación interna lineal: no equivale a la puntuación IRT oficial de JEES/Japan Foundation.'}
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={startExam}
                className="inline-flex items-center gap-2 rounded bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink hover:opacity-90 cursor-pointer"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Iniciar {isStrictMode ? 'simulacro estricto' : 'práctica guiada'} {level}
              </button>
            </div>
          </section>

          {attemptHistory.length > 0 && (
            <details className="rounded-lg border border-line bg-paper px-5 py-3">
              <summary className="cursor-pointer text-sm font-semibold text-ink">
                Historial de simulacros guardados ({attemptHistory.length})
              </summary>
              <div className="mt-3 divide-y divide-line border-t border-line">
                {attemptHistory.map((item) => {
                  const pct = Math.round(item.report.overallAccuracy * 100);
                  const modeLabel = item.runMode === 'strict_exam' ? 'Estricto' : 'Guiado';
                  const scoreLabel =
                    item.evaluationMode === 'diagnostic_sample' || item.scoreTotal === null
                      ? `${pct}%`
                      : `${item.scoreTotal}/${item.report.totalMaxScore}`;
                  return (
                    <div
                      key={item.attemptId}
                      className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">
                          JLPT {item.level} · {modeLabel} · {scoreLabel}
                        </p>
                        <p className="text-meta text-muted">{formatAttemptDate(item.completedAt)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openHistoryAttempt(item)}
                        className="rounded border border-line bg-surface-alt px-3 py-1 text-meta text-ink hover:bg-paper cursor-pointer"
                      >
                        Abrir revisión
                      </button>
                    </div>
                  );
                })}
              </div>
            </details>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'exam' && currentSection && currentQuestion) {
    const selectedIdx = answers[currentQuestion.id];
    const isLastInSection = questionIndex === currentSection.questions.length - 1;
    const isLastSection = sectionIndex === exam.sections.length - 1;
    const isListening = currentQuestion.section === 'listening';
    const useBlankCanvas = shouldUseBlankListeningCanvas(currentQuestion.mondai, runMode);
    const hasAudio = hasPlayableQuestionAudio(currentQuestion);
    const alreadyPlayed = Boolean(playedOnceIds[currentQuestion.id]);
    const listeningLocked = isStrictMode && alreadyPlayed;
    const isLowTime = secondsLeft <= 30;
    const answeredInSection = currentSection.questions.filter(
      (q) => answers[q.id] !== undefined
    ).length;

    return (
      <div className="min-h-dvh bg-canvas text-ink">
        <header className="sticky top-0 z-10 border-b border-line bg-paper">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmAbandon((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded border border-line px-2.5 py-1 text-meta text-ink hover:bg-surface-alt cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Abandonar
              </button>
              <div className="text-meta text-muted">
                <span className="font-semibold text-ink">{level}</span>
                {' · '}
                {currentSection.titleEs}
                {' · '}
                {questionIndex + 1}/{currentSection.questions.length}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isStrictMode && (
                <span className="inline-flex items-center gap-1 rounded border border-line bg-surface-alt px-2 py-1 text-meta text-muted">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Estricto
                </span>
              )}
              <div
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-sm font-semibold ${
                  isLowTime
                    ? 'border-danger bg-danger-soft text-danger'
                    : 'border-line bg-surface-alt text-ink'
                }`}
                aria-live="off"
                aria-label={`Tiempo restante de sección ${formatCountdown(secondsLeft)}`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatCountdown(secondsLeft)}
              </div>
              {pauseAllowed && (
                <button
                  type="button"
                  onClick={() => {
                    stopAnyActiveAudio();
                    setIsPaused((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-2.5 py-1 text-meta text-ink hover:bg-surface-alt cursor-pointer"
                >
                  {isPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Reanudar
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      Pausar
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {confirmAbandon && (
            <div className="border-t border-line bg-warn-soft px-4 py-2">
              <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-sm text-ink">
                <span>¿Salir del simulacro? Las respuestas actuales se descartarán.</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmAbandon(false)}
                    className="rounded border border-line bg-paper px-3 py-1 text-meta text-ink hover:bg-surface-alt cursor-pointer"
                  >
                    Seguir
                  </button>
                  <button
                    type="button"
                    onClick={abandonToIntro}
                    className="rounded bg-danger px-3 py-1 text-meta font-semibold text-brand-ink hover:opacity-90 cursor-pointer"
                  >
                    Confirmar abandono
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>

        <main className="mx-auto max-w-3xl px-4 py-6 space-y-5">
          {pauseAllowed && isPaused ? (
            <section className="rounded-lg border border-line bg-paper p-8 text-center space-y-4">
              <h2 className="text-h2 text-ink">Práctica en pausa</h2>
              <p className="text-body text-muted">
                El temporizador de {currentSection.titleEs} está detenido y el reactivo permanece oculto.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="inline-flex items-center gap-2 rounded bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:opacity-90 cursor-pointer"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Reanudar sección
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-lg border border-line bg-paper p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <span className="text-meta font-semibold text-muted">
                  {JLPT_MONDAI_LABELS_ES[currentQuestion.mondai]}
                </span>
                <span className="text-meta text-muted">
                  Respondidas en sección: {answeredInSection}/{currentSection.questions.length}
                </span>
              </div>

              <div className="space-y-4">
                {!useBlankCanvas && (
                  <>
                    <h2 className="text-h2 text-ink">{renderMixedJp(currentQuestion.promptEs)}</h2>

                    {currentQuestion.passageJp && (
                      <div className="rounded border border-line bg-surface-alt p-4 space-y-2">
                        {currentQuestion.passageTitleJp && (
                          <p className="text-sm font-semibold text-ink">
                            <Jp>{currentQuestion.passageTitleJp}</Jp>
                          </p>
                        )}
                        <p className="whitespace-pre-line text-body leading-relaxed text-ink">
                          <Jp>{currentQuestion.passageJp}</Jp>
                        </p>
                      </div>
                    )}

                    {currentQuestion.promptJp && (
                      <p className="rounded border border-line bg-surface-alt px-4 py-3 text-lg leading-relaxed text-ink">
                        <Jp>{currentQuestion.promptJp}</Jp>
                      </p>
                    )}

                    {currentQuestion.mondai === 'star-reorder' && renderStarSlots(currentQuestion)}
                  </>
                )}

                {isListening && (
                  <div className="rounded border border-line bg-surface-alt p-4 space-y-2.5">
                    {hasAudio ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-sm text-ink">
                          {isStrictMode
                            ? useBlankCanvas
                              ? 'Lienzo despejado de escucha: una sola pasada, sin texto hasta la revisión.'
                              : 'Audio en simulacro estricto: una sola pasada, sin rebobinar ni transcripción.'
                            : 'Audio en práctica guiada: puedes reproducirlo de nuevo sin mostrar la transcripción.'}
                        </span>
                        <button
                          type="button"
                          disabled={listeningLocked}
                          onClick={() => handlePlayListening(currentQuestion)}
                          className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-semibold ${
                            listeningLocked
                              ? 'border border-line bg-paper text-muted cursor-not-allowed'
                              : 'bg-brand text-brand-ink hover:opacity-90 cursor-pointer'
                          }`}
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                          {listeningLocked
                            ? 'Audio ya reproducido'
                            : isStrictMode
                              ? 'Reproducir (1 pasada)'
                              : 'Reproducir audio'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5 text-sm text-ink">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
                        <p>{currentQuestion.audioNoteEs}</p>
                      </div>
                    )}
                    {isStrictMode && listeningPauseLeft !== null && listeningPauseLeft > 0 && (
                      <p
                        role="status"
                        aria-live="polite"
                        className="font-mono text-meta text-muted"
                      >
                        Pausa de respuesta: {listeningPauseLeft} s
                      </p>
                    )}
                    {isStrictMode && listeningPauseDone && (
                      <p role="status" aria-live="polite" className="text-meta text-muted">
                        Pausa completada. Selecciona tu respuesta y continúa.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {useBlankCanvas ? (
                <div
                  className="grid grid-cols-2 gap-3 sm:grid-cols-4 py-4"
                  role="radiogroup"
                  aria-label="Opciones de respuesta"
                >
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = selectedIdx === idx;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`Opción ${idx + 1}`}
                        onClick={() => selectOption(idx)}
                        className={`flex h-16 items-center justify-center rounded border font-mono text-lg font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-brand bg-brand text-brand-ink'
                            : 'border-line bg-paper text-ink hover:bg-surface-alt'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2" role="radiogroup" aria-label="Opciones de respuesta">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = selectedIdx === idx;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => selectOption(idx)}
                        className={`flex w-full items-center gap-3 rounded border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-brand bg-brand-soft text-ink'
                            : 'border-line bg-paper text-ink hover:bg-surface-alt'
                        }`}
                      >
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border text-meta font-semibold ${
                            isSelected
                              ? 'border-brand bg-brand text-brand-ink'
                              : 'border-line bg-surface-alt text-muted'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-body text-ink">
                          {renderOptionText(opt.text, opt.textLang)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={questionIndex === 0}
                  onClick={() => {
                    stopAnyActiveAudio();
                    setQuestionIndex((i) => Math.max(0, i - 1));
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-3 py-2 text-sm text-ink hover:bg-surface-alt cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Anterior
                </button>

                {!isLastInSection ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopAnyActiveAudio();
                      setQuestionIndex((i) => Math.min(currentSection.questions.length - 1, i + 1));
                    }}
                    className="inline-flex items-center gap-1.5 rounded bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:opacity-90 cursor-pointer"
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={advanceSectionOrFinish}
                    className="inline-flex items-center gap-1.5 rounded bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:opacity-90 cursor-pointer"
                  >
                    {isLastSection ? 'Entregar simulacro' : 'Finalizar sección'}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    );
  }

  if (phase === 'mock_review' && report && activeAttempt) {
    const visibleReviews =
      reviewFilter === 'missed'
        ? report.questionReviews.filter((r) => !r.isCorrect)
        : report.questionReviews;
    const optInTypeAQueue = getOptInReviewQueueFromMock(activeAttempt);
    const allTypeACount = Object.values(activeAttempt.errorTags).filter((t) => t === 'A').length;

    const isDiagnostic = report.evaluationMode === 'diagnostic_sample';
    const overallPct = Math.round(report.overallAccuracy * 100);

    const statusHeadline = isDiagnostic
      ? 'Diagnóstico de muestra'
      : report.passed
        ? 'Aprobado (estimado)'
        : report.failureReason === 'section_cutoff'
          ? 'No aprobado por corte de bloque'
          : report.failureReason === 'total_below_min'
            ? 'No aprobado por puntaje global'
            : 'No aprobado (corte y puntaje global)';

    return (
      <div className="min-h-dvh bg-canvas text-ink">
        <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                stopAnyActiveAudio();
                onBack();
              }}
              className="inline-flex items-center gap-2 rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startExam}
                className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Repetir {level}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAnyActiveAudio();
                  setPhase('intro');
                }}
                className="rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt cursor-pointer"
              >
                Cambiar nivel
              </button>
            </div>
          </div>

          <section className="rounded-lg border border-line bg-paper p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="space-y-1">
                <p className="text-meta text-muted">
                  JLPT {report.level} ·{' '}
                  {report.runMode === 'strict_exam' ? 'Simulacro estricto' : 'Práctica guiada'}
                </p>
                <h1
                  className={`text-h1 ${
                    isDiagnostic ? 'text-ink' : report.passed ? 'text-ok' : 'text-danger'
                  }`}
                >
                  {statusHeadline}
                </h1>
              </div>

              <div className="text-right">
                {isDiagnostic ? (
                  <>
                    <p className="font-mono text-2xl font-bold text-ink">{overallPct}%</p>
                    <p className="text-meta text-muted">
                      Aciertos: {report.totalCorrect}/{report.totalQuestions} · En blanco: {report.totalUnanswered}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-mono text-2xl font-bold text-ink">
                      {report.totalScaledScore}/{report.totalMaxScore}
                    </p>
                    <p className="text-meta text-muted">
                      Mínimo global: {report.totalPassMin} · Aciertos: {report.totalCorrect}/{report.totalQuestions}
                    </p>
                  </>
                )}
              </div>
            </div>

            {isDiagnostic && (
              <div className="rounded border border-line bg-surface-alt px-3.5 py-2.5 text-sm text-ink">
                Muestra diagnóstica con {report.totalQuestions} de ~{report.officialItemCount} reactivos oficiales. No se muestra veredicto binario de Aprobado/Reprobado ni escala 0–180 para evitar falsas certezas.
              </div>
            )}

            {!isDiagnostic && report.failureReason === 'section_cutoff' && (
              <div className="rounded border border-danger bg-danger-soft px-3.5 py-2.5 text-sm text-ink">
                El total estimado supera el mínimo de {report.totalPassMin} puntos, pero no se alcanzó el corte eliminatorio oficial en uno o más bloques.
              </div>
            )}

            <div className="space-y-3 border-t border-line pt-4">
              <h2 className="text-sm font-semibold text-ink">
                {isDiagnostic
                  ? `Precisión por bloque oficial ${report.level}`
                  : `Puntuación por bloque oficial ${report.level}`}
              </h2>
              {report.scoringBlocks.map((block) => {
                const barPct = isDiagnostic
                  ? Math.round(block.accuracy * 100)
                  : Math.min(100, Math.round(((block.scaledScore ?? 0) / block.maxScore) * 100));
                const passPct = Math.round((block.passMin / block.maxScore) * 100);
                return (
                  <div key={block.blockId} className="space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-ink">{block.labelEs}</span>
                      {isDiagnostic ? (
                        <span className="font-mono text-meta text-muted">
                          {block.correct}/{block.total} ({barPct}%) · corte oficial {block.passMin}/{block.maxScore}
                        </span>
                      ) : (
                        <span
                          className={
                            block.passedBlock ? 'text-ok font-mono' : 'text-danger font-mono'
                          }
                        >
                          {block.scaledScore}/{block.maxScore} · {block.correct}/{block.total} aciertos
                          {block.passedBlock ? '' : ` (bajo corte ${block.passMin})`}
                        </span>
                      )}
                    </div>
                    <div className="relative h-2.5 w-full overflow-hidden rounded border border-line bg-surface-alt">
                      <div
                        className={
                          isDiagnostic
                            ? 'h-full bg-brand'
                            : block.passedBlock
                              ? 'h-full bg-ok'
                              : 'h-full bg-danger'
                        }
                        style={{ width: `${barPct}%` }}
                      />
                      {!isDiagnostic && (
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-ink"
                          style={{ left: `${passPct}%` }}
                          title={`Corte ${block.passMin}/${block.maxScore}`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-line pt-4 space-y-2">
              <h2 className="text-sm font-semibold text-ink">Gestión del tiempo por sección</h2>
              <div className="space-y-2">
                {report.timeManagement.map((tm) => (
                  <div
                    key={tm.sectionId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-surface-alt px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">{tm.labelEs}</p>
                      <p className="text-meta text-muted">
                        {tm.averageSecondsPerQuestion !== null
                          ? `Promedio ${tm.averageSecondsPerQuestion} s/reactivo · objetivo ${tm.targetSecondsPerQuestion} s/reactivo`
                          : `Objetivo ${tm.targetSecondsPerQuestion} s/reactivo`}
                      </p>
                    </div>
                    <div className="text-right font-mono text-meta">
                      <p className="text-ink">
                        {tm.elapsedSeconds !== null ? formatCountdown(tm.elapsedSeconds) : '--:--'} /{' '}
                        {formatCountdown(tm.targetSeconds)}
                      </p>
                      <p className={tm.pacingStatus === 'over_time' ? 'text-danger' : 'text-muted'}>
                        {PACING_LABELS_ES[tm.pacingStatus]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-line pt-4 space-y-2">
              <h2 className="text-sm font-semibold text-ink">Precisión por formato Mondai</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {report.mondaiBreakdown.map((m) => (
                  <div
                    key={m.mondai}
                    className="flex items-center justify-between rounded border border-line bg-surface-alt px-3 py-2 text-sm"
                  >
                    <span className="text-ink">{m.labelEs}</span>
                    <span className="font-mono text-meta text-muted">
                      {m.correct}/{m.total} ({m.accuracyPct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="border-t border-line pt-3 text-meta text-muted">
              {report.disclaimerEs}
            </p>
            <div className="rounded border border-line bg-surface-alt px-3.5 py-2.5 text-meta text-ink">
              Este simulacro se guarda de forma aislada y no altera el FSRS diario ni registra eventos automáticos de estudio.
            </div>
          </section>

          <section className="rounded-lg border border-line bg-paper p-5 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">
                Ítems Tipo A marcados (opt-in)
              </h2>
              <span className="font-mono text-meta text-muted">
                {optInTypeAQueue.length} marcados · {allTypeACount} Tipo A totales
              </span>
            </div>
            {optInTypeAQueue.length === 0 ? (
              <p className="text-meta text-muted">
                Etiqueta una pregunta fallada como Tipo A (Desconocimiento) y márcala si deseas conservarla en esta lista de repaso opt-in.
              </p>
            ) : (
              <ul className="space-y-1 text-meta text-ink">
                {optInTypeAQueue.map((item) => (
                  <li key={item.questionId}>
                    <span className="font-mono font-semibold">{item.questionId}</span>
                    {' · '}
                    {JLPT_MONDAI_LABELS_ES[item.mondai]}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-meta text-muted">
              Lista manual de referencia: no escribe automáticamente en el FSRS.
            </p>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h2 text-ink">Revisión detallada</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`rounded border px-3 py-1 text-meta cursor-pointer ${
                    reviewFilter === 'all'
                      ? 'border-brand bg-brand text-brand-ink'
                      : 'border-line bg-paper text-ink hover:bg-surface-alt'
                  }`}
                >
                  Todas ({report.questionReviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('missed')}
                  className={`rounded border px-3 py-1 text-meta cursor-pointer ${
                    reviewFilter === 'missed'
                      ? 'border-brand bg-brand text-brand-ink'
                      : 'border-line bg-paper text-ink hover:bg-surface-alt'
                  }`}
                >
                  Falladas y en blanco ({report.totalQuestions - report.totalCorrect})
                </button>
              </div>
            </div>

            {visibleReviews.length === 0 ? (
              <div className="rounded-lg border border-line bg-paper p-6 text-center text-sm text-muted">
                No hay reactivos fallados ni sin responder.
              </div>
            ) : (
              visibleReviews.map((rev) => {
                const q = questionMap.get(rev.questionId);
                if (!q) return null;
                const canReplayAudio = q.section === 'listening' && hasPlayableQuestionAudio(q);
                const correctOpt = q.options[rev.correctIndex];
                const selectedOpt =
                  rev.selectedIndex !== null ? q.options[rev.selectedIndex] : null;

                return (
                  <article
                    key={rev.questionId}
                    className="rounded-lg border border-line bg-paper p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-meta font-semibold text-muted">
                        {JLPT_MONDAI_LABELS_ES[q.mondai]} · {q.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-meta font-semibold ${
                          rev.isCorrect
                            ? 'bg-ok-soft text-ok'
                            : rev.isUnanswered
                              ? 'bg-warn-soft text-warn'
                              : 'bg-danger-soft text-danger'
                        }`}
                      >
                        {rev.isCorrect ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Correcta
                          </>
                        ) : rev.isUnanswered ? (
                          'Sin responder'
                        ) : (
                          'Incorrecta'
                        )}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-ink">{renderMixedJp(q.promptEs)}</p>

                    {q.promptJp && (
                      <p className="rounded border border-line bg-surface-alt px-3 py-2 text-sm text-ink">
                        <Jp>{q.promptJp}</Jp>
                      </p>
                    )}

                    {q.section === 'listening' && q.transcriptJp && (
                      <div className="rounded border border-line bg-surface-alt p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-meta font-semibold text-muted">
                            Transcripción (habilitada en revisión)
                          </span>
                          {canReplayAudio ? (
                            <button
                              type="button"
                              onClick={() => playAudioAssetById(q.audioAssetId)}
                              className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-2.5 py-1 text-meta text-ink hover:bg-surface-alt cursor-pointer"
                            >
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Escuchar
                            </button>
                          ) : (
                            <span className="text-meta text-muted">Sin audio local</span>
                          )}
                        </div>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                          <Jp>{q.transcriptJp}</Jp>
                        </p>
                      </div>
                    )}

                    <div className="space-y-1 text-sm">
                      {!rev.isCorrect && selectedOpt && (
                        <p className="text-danger">
                          Tu respuesta:{' '}
                          <span className="font-semibold">
                            {renderOptionText(selectedOpt.text, selectedOpt.textLang)}
                          </span>
                        </p>
                      )}
                      {correctOpt && (
                        <p className="text-ok">
                          Respuesta correcta:{' '}
                          <span className="font-semibold">
                            {renderOptionText(correctOpt.text, correctOpt.textLang)}
                          </span>
                        </p>
                      )}
                    </div>

                    {rev.selectedWhyWrongEs && (
                      <div className="rounded border border-danger bg-danger-soft px-3 py-2 text-sm text-ink">
                        <span className="font-semibold">Por qué tu elección no aplica: </span>
                        {renderMixedJp(rev.selectedWhyWrongEs)}
                      </div>
                    )}

                    <p className="text-sm text-ink">{renderMixedJp(rev.explanationEs)}</p>

                    {!rev.isCorrect && (
                      <div className="space-y-2 border-t border-line pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-meta font-semibold text-muted">Clasificar error:</span>
                          {ERROR_TAG_OPTIONS.map((opt) => {
                            const selected = activeAttempt.errorTags[rev.questionId] === opt.tag;
                            return (
                              <button
                                key={opt.tag}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => void handleTagError(rev.questionId, opt.tag)}
                                className={`rounded border px-2.5 py-1 text-meta transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-brand bg-brand text-brand-ink font-semibold'
                                    : 'border-line bg-surface-alt text-ink hover:bg-paper'
                                }`}
                              >
                                {opt.label}: {opt.description}
                              </button>
                            );
                          })}
                        </div>
                        {activeAttempt.errorTags[rev.questionId] === 'A' && (
                          <label className="inline-flex cursor-pointer items-center gap-2 text-meta text-ink">
                            <input
                              type="checkbox"
                              checked={Boolean(activeAttempt.optInReviewIds?.includes(rev.questionId))}
                              onChange={() => void handleToggleOptInReview(rev.questionId)}
                              className="h-4 w-4 accent-brand"
                            />
                            Marcar para revisar después (opt-in, no altera FSRS)
                          </label>
                        )}
                      </div>
                    )}

                    <details className="border-t border-line pt-2">
                      <summary className="cursor-pointer text-meta font-semibold text-muted hover:text-ink">
                        Ver explicación de los {rev.distractorNotes.length} distractores
                      </summary>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {rev.distractorNotes.map((d) => (
                          <li key={d.optionId} className="text-muted">
                            <span className="font-semibold text-ink">
                              {renderOptionText(d.text, d.textLang)}
                            </span>
                            {': '}
                            {renderMixedJp(d.whyWrongEs)}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </article>
                );
              })
            )}
          </section>
        </div>
      </div>
    );
  }

  return null;
}
