import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, Square, Volume2 } from 'lucide-react';
import {
  findActiveTurnIndex,
  playAudioAssetById,
  playAudioAssetSequence,
  stopAnyActiveAudio
} from '../audio';
import { ensureStageReady } from '../course/stage-loader';
import { isImeCompositionEvent } from '../learning/card-state-machine';
import {
  TEXT_BANDS,
  computeLexicalCoverage,
  createClosedTextAttemptInput,
  createOpenResponseTextAttemptInput,
  evaluatePassageReadiness,
  getTextBandSummaries,
  isClosedTextTask,
  loadTextPassages,
  type ClosedTextPracticeAttemptInput,
  type LoadedTextPassage,
  type OpenResponseTextPracticeAttemptInput,
  type TextBand,
  type TextPassageKind,
  type TextPracticeAttemptInput,
  type TextSelfAssessment
} from '../course/texts-loader';
import Jp from '../ui/Jp';

export interface TextsPracticeScreenProps {
  onBack: () => void;
  exposedItemIds: Record<string, boolean>;
  onRecordTextAttempt?: (attempt: TextPracticeAttemptInput) => void;
  initialLevel?: TextBand;
}

type KindFilter = 'all' | TextPassageKind;

const JP_SEGMENT_RE =
  /([\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u3000-\u303f\u30fc\u3005\uff01-\uff60]+)/g;
const JP_TEST_RE =
  /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u30fc\u3005]/;

function renderMixedJp(text: string): ReactNode[] {
  return text.split(JP_SEGMENT_RE).map((part, index) => {
    if (JP_TEST_RE.test(part)) {
      return <Jp key={index}>{part}</Jp>;
    }
    return <span key={index}>{part}</span>;
  });
}

function formatKindLabel(kind: TextPassageKind): string {
  return kind === 'reading' ? 'Lectura' : 'Escucha';
}

function formatReadinessLabel(percent: number, hasAnalyzableText: boolean): string {
  if (!hasAnalyzableText) return 'Sin texto analizable';
  if (percent === 0) return 'Sin exposición previa';
  return `Cobertura estimada: ${percent}%`;
}

const SELF_ASSESSMENT_OPTIONS: ReadonlyArray<{
  value: TextSelfAssessment;
  label: string;
}> = [
  { value: 'achieved', label: 'Logrado' },
  { value: 'partial', label: 'Parcial' },
  { value: 'needs-review', label: 'Repasar' }
];

export default function TextsPracticeScreen({
  onBack,
  exposedItemIds,
  onRecordTextAttempt,
  initialLevel = 'N5'
}: TextsPracticeScreenProps) {
  const bandSummaries = useMemo(() => getTextBandSummaries(), []);
  const [selectedLevel, setSelectedLevel] = useState<TextBand>(initialLevel);
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [passages, setPassages] = useState<LoadedTextPassage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activePassage, setActivePassage] = useState<LoadedTextPassage | null>(null);
  const [taskIndex, setTaskIndex] = useState(0);
  const [answerDraft, setAnswerDraft] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [transcriptVisible, setTranscriptVisible] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeTurnIndex, setActiveTurnIndex] = useState(-1);
  const [audioLoadError, setAudioLoadError] = useState<string | null>(null);
  const [checkedCriteria, setCheckedCriteria] = useState<Record<number, boolean>>({});
  const [selfAssessment, setSelfAssessment] = useState<TextSelfAssessment>('partial');
  const [lastClosedAttempt, setLastClosedAttempt] =
    useState<ClosedTextPracticeAttemptInput | null>(null);
  const [sessionAttempts, setSessionAttempts] = useState<TextPracticeAttemptInput[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [pendingOutOfSequencePassage, setPendingOutOfSequencePassage] =
    useState<LoadedTextPassage | null>(null);

  useEffect(() => {
    return () => {
      stopAnyActiveAudio();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    ensureStageReady(selectedLevel)
      .then(() =>
        loadTextPassages({
          level: selectedLevel,
          kind: kindFilter === 'all' ? undefined : kindFilter
        })
      )
      .then((loaded) => {
        if (cancelled) return;
        setPassages(loaded);
        setIsLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setPassages([]);
        setLoadError('No se pudieron cargar los pasajes de esta banda.');
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedLevel, kindFilter]);

  const passageCoverages = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeLexicalCoverage>>();
    for (const passage of passages) {
      map.set(passage.id, computeLexicalCoverage(passage, exposedItemIds));
    }
    return map;
  }, [passages, exposedItemIds]);

  const sortedPassages = useMemo(() => {
    return passages
      .map((passage, idx) => ({
        passage,
        idx,
        coveragePercent: passageCoverages.get(passage.id)?.coveragePercent ?? 0
      }))
      .sort((a, b) => b.coveragePercent - a.coveragePercent || a.idx - b.idx)
      .map((entry) => entry.passage);
  }, [passages, passageCoverages]);

  const activeCoverage = useMemo(() => {
    if (!activePassage) return null;
    return (
      passageCoverages.get(activePassage.id) ??
      computeLexicalCoverage(activePassage, exposedItemIds)
    );
  }, [activePassage, passageCoverages, exposedItemIds]);

  const currentTask = activePassage ? activePassage.tasks[taskIndex] ?? null : null;

  const resetTaskState = () => {
    stopAnyActiveAudio();
    setIsPlayingAudio(false);
    setActiveTurnIndex(-1);
    setAudioLoadError(null);
    setAnswerDraft('');
    setIsSubmitted(false);
    setTranscriptVisible(false);
    setCheckedCriteria({});
    setSelfAssessment('partial');
    setLastClosedAttempt(null);
  };

  const openPassage = (passage: LoadedTextPassage) => {
    resetTaskState();
    setActivePassage(passage);
    setTaskIndex(0);
    setSessionAttempts([]);
    setIsCompleted(false);
  };

  const exitPassage = () => {
    resetTaskState();
    setActivePassage(null);
    setTaskIndex(0);
    setSessionAttempts([]);
    setIsCompleted(false);
  };

  const handleToggleAudio = () => {
    if (!activePassage || !activePassage.hasAudio) return;
    if (isPlayingAudio) {
      stopAnyActiveAudio();
      setIsPlayingAudio(false);
      setActiveTurnIndex(-1);
      return;
    }
    setAudioLoadError(null);
    const callbacks = {
      onEnded: () => {
        setIsPlayingAudio(false);
        setActiveTurnIndex(-1);
      },
      onError: () => {
        setIsPlayingAudio(false);
        setActiveTurnIndex(-1);
        setAudioLoadError('No se pudo cargar el audio de este pasaje.');
      },
      onTimeUpdate: (currentMs: number) => {
        if (activePassage.dialogueTurns) {
          setActiveTurnIndex(findActiveTurnIndex(activePassage.dialogueTurns, currentMs));
        }
      }
    };
    const started = activePassage.dialogueAudioId
      ? playAudioAssetById(activePassage.dialogueAudioId, callbacks)
      : playAudioAssetSequence(activePassage.availableAudioRefs, 90, callbacks);
    setIsPlayingAudio(started);
    if (!started) {
      setAudioLoadError('No se pudo iniciar la reproducción de audio.');
    }
  };

  const handleSubmitClosed = () => {
    if (!activePassage || !currentTask || !isClosedTextTask(currentTask)) return;
    if (!answerDraft.trim()) return;

    const attempt = createClosedTextAttemptInput({
      passage: activePassage,
      task: currentTask,
      userAnswer: answerDraft
    });
    setLastClosedAttempt(attempt);
    setSessionAttempts((prev) => [...prev, attempt]);
    setIsSubmitted(true);
    if (activePassage.kind === 'listening') {
      setTranscriptVisible(true);
    }
    onRecordTextAttempt?.(attempt);
  };

  const handleRevealOpenResponse = () => {
    if (!activePassage || !currentTask || isClosedTextTask(currentTask)) return;
    if (!answerDraft.trim()) return;

    setIsSubmitted(true);
    if (activePassage.kind === 'listening') {
      setTranscriptVisible(true);
    }
  };

  const advanceAfterTask = (recordedAttempt?: OpenResponseTextPracticeAttemptInput) => {
    if (!activePassage) return;
    if (recordedAttempt) {
      setSessionAttempts((prev) => [...prev, recordedAttempt]);
      onRecordTextAttempt?.(recordedAttempt);
    }
    const nextIndex = taskIndex + 1;
    resetTaskState();
    if (nextIndex >= activePassage.tasks.length) {
      setIsCompleted(true);
    } else {
      setTaskIndex(nextIndex);
    }
  };

  const handleConfirmOpenResponse = () => {
    if (!activePassage || !currentTask || isClosedTextTask(currentTask)) return;
    const checkedCount = Object.values(checkedCriteria).filter(Boolean).length;
    const attempt = createOpenResponseTextAttemptInput({
      passage: activePassage,
      task: currentTask,
      userAnswer: answerDraft,
      selfCheckCheckedCount: checkedCount,
      selfAssessment
    });
    advanceAfterTask(attempt);
  };

  const handleRepeatPassage = () => {
    if (!activePassage) return;
    openPassage(activePassage);
  };

  const selectedBandSummary = bandSummaries.find((s) => s.level === selectedLevel);

  // Vista 3: resumen final del pasaje
  if (activePassage && isCompleted) {
    const closedAttempts = sessionAttempts.filter(
      (a): a is ClosedTextPracticeAttemptInput => a.responseType === 'closed'
    );
    const closedMatches = closedAttempts.filter((a) => a.correct).length;
    const openAttempts = sessionAttempts.filter(
      (a): a is OpenResponseTextPracticeAttemptInput => a.responseType === 'open-response'
    );

    return (
      <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
        <div className="mx-auto w-full max-w-2xl space-y-6">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={exitPassage}
              className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Pasajes</span>
            </button>
            <span className="text-xs text-muted uppercase tracking-wide">
              {activePassage.level} · {formatKindLabel(activePassage.kind)}
            </span>
          </div>

          <div className="bg-paper border border-line rounded-[var(--r-sm)] p-6 space-y-5">
            <h1 className="text-xl font-bold text-ink">Pasaje completado</h1>

            <div className="space-y-3 text-sm text-muted">
              {closedAttempts.length > 0 && (
                <p>
                  Respuestas cerradas:{' '}
                  <strong className={closedMatches === closedAttempts.length ? 'text-ok' : 'text-ink'}>
                    {closedMatches} de {closedAttempts.length}
                  </strong>{' '}
                  coincidentes.
                </p>
              )}
              {openAttempts.length > 0 && (
                <p>
                  Respuestas abiertas:{' '}
                  <strong className="text-ink">{openAttempts.length}</strong> registradas con
                  autoevaluación guiada (sin puntuación automática).
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={exitPassage}
                className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
              >
                Elegir otro pasaje
              </button>
              <button
                type="button"
                onClick={handleRepeatPassage}
                className="px-5 py-2.5 bg-paper border border-line text-ink hover:text-brand font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
              >
                Repetir pasaje
              </button>
              <button
                type="button"
                onClick={() => {
                  exitPassage();
                  onBack();
                }}
                className="px-4 py-2.5 text-sm text-muted hover:text-ink cursor-pointer transition-colors"
              >
                Volver
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Vista 2: práctica guiada (una sola pregunta visible a la vez)
  if (activePassage && currentTask) {
    const isClosed = isClosedTextTask(currentTask);
    const totalTasks = activePassage.tasks.length;
    const isListening = activePassage.kind === 'listening';
    const showTranscript = !isListening || (isSubmitted && transcriptVisible);
    const canToggleTranscript = isListening && isSubmitted;

    return (
      <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
        <div className="mx-auto w-full max-w-2xl space-y-6">
          <header className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={exitPassage}
              className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Pasajes</span>
            </button>
            <span className="text-xs text-muted">
              {activePassage.level} · {formatKindLabel(activePassage.kind)} · Pregunta{' '}
              {taskIndex + 1} / {totalTasks}
            </span>
          </header>

          <section
            aria-label={isListening ? 'Audio y transcripción del pasaje' : 'Texto del pasaje'}
            className="bg-paper border border-line rounded-[var(--r-sm)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted capitalize">{activePassage.genre}</span>
              {activeCoverage && (
                <span
                  className={
                    activeCoverage.coveragePercent >= 85
                      ? 'text-xs text-ok'
                      : 'text-xs text-muted'
                  }
                >
                  {formatReadinessLabel(
                    activeCoverage.coveragePercent,
                    activeCoverage.hasAnalyzableText
                  )}
                </span>
              )}
            </div>

            {isListening ? (
              <div className="space-y-4">
                {activePassage.hasAudio ? (
                  <button
                    type="button"
                    onClick={handleToggleAudio}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
                  >
                    {isPlayingAudio ? (
                      <>
                        <Square className="h-4 w-4" aria-hidden="true" />
                        <span>Detener audio</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        <span>Reproducir diálogo</span>
                      </>
                    )}
                  </button>
                ) : (
                  <p role="status" className="text-sm text-warn border border-line rounded-[var(--r-sm)] px-4 py-3 bg-canvas">
                    Audio no disponible aún para este pasaje. No se simula reproducción.
                  </p>
                )}

                {audioLoadError && (
                  <p role="status" className="text-sm text-warn border border-line rounded-[var(--r-sm)] px-4 py-2.5 bg-canvas">
                    {audioLoadError}
                  </p>
                )}

                {showTranscript ? (
                  <div className="space-y-3 pt-1">
                    {canToggleTranscript && (
                      <button
                        type="button"
                        onClick={() => setTranscriptVisible(false)}
                        className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink cursor-pointer"
                      >
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ocultar transcripción</span>
                      </button>
                    )}
                    <div className="space-y-2.5 border-t border-line pt-3">
                      {(activePassage.turns ?? []).map((turn, idx) => {
                        const isActiveTurn = activeTurnIndex === idx;
                        const speakerLabel = activePassage.dialogueTurns?.[idx]?.speaker ?? turn.speaker;
                        return (
                          <div
                            key={turn.audioRef || `${idx}-${speakerLabel}`}
                            aria-current={isActiveTurn ? 'true' : undefined}
                            className={
                              isActiveTurn
                                ? 'space-y-0.5 rounded-[var(--r-sm)] border border-brand bg-brand-soft px-3 py-2'
                                : 'space-y-0.5 px-1 py-0.5'
                            }
                          >
                            <span className="text-xs text-muted">{speakerLabel}</span>
                            <Jp as="p" className="text-lg leading-relaxed text-ink">
                              {turn.transcript}
                            </Jp>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-line pt-3 flex items-center justify-between gap-3">
                    <p className="text-sm text-muted">
                      La transcripción permanece oculta hasta que envíes tu respuesta.
                    </p>
                    {canToggleTranscript && (
                      <button
                        type="button"
                        onClick={() => setTranscriptVisible(true)}
                        className="inline-flex items-center gap-1.5 text-xs text-ink hover:text-muted cursor-pointer shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mostrar</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {(activePassage.body ?? '')
                  .split('\n')
                  .filter((line) => line.trim().length > 0)
                  .map((line, index) => (
                    <p key={index} className="text-xl leading-relaxed text-ink">
                      {renderMixedJp(line)}
                    </p>
                  ))}
              </div>
            )}
          </section>

          <section
            aria-label="Pregunta actual"
            className="bg-paper border border-line rounded-[var(--r-sm)] p-6 space-y-4"
          >
            <h1 className="text-base font-semibold leading-relaxed text-ink">
              {renderMixedJp(currentTask.prompt)}
            </h1>

            {isClosed ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="texts-short-answer" className="sr-only">
                    Tu respuesta
                  </label>
                  <input
                    id="texts-short-answer"
                    type="text"
                    lang={
                      JP_TEST_RE.test(currentTask.acceptedAnswers.join(''))
                        ? 'ja'
                        : 'es'
                    }
                    value={answerDraft}
                    disabled={isSubmitted}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (isImeCompositionEvent(e) || isSubmitted) return;
                      if (e.key === 'Enter' && answerDraft.trim()) {
                        e.preventDefault();
                        handleSubmitClosed();
                      }
                    }}
                    placeholder="Escribe tu respuesta"
                    className={`w-full px-3.5 py-2.5 bg-canvas border border-line rounded-[var(--r-sm)] text-ink text-base focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-70${
                      JP_TEST_RE.test(currentTask.acceptedAnswers.join(''))
                        ? ' font-jp'
                        : ''
                    }`}
                  />
                </div>

                {!isSubmitted ? (
                  <button
                    type="button"
                    disabled={!answerDraft.trim()}
                    onClick={handleSubmitClosed}
                    className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Comprobar respuesta
                  </button>
                ) : (
                  <div className="space-y-4 border-t border-line pt-4">
                    <p
                      role="status"
                      className={
                        lastClosedAttempt?.correct
                          ? 'text-sm font-semibold text-ok'
                          : 'text-sm font-semibold text-warn'
                      }
                    >
                      {lastClosedAttempt?.correct
                        ? 'Coincide con una respuesta aceptada.'
                        : 'No coincide con las respuestas aceptadas.'}
                    </p>
                    <p className="text-sm text-muted">
                      Respuestas aceptadas:{' '}
                      <span className="text-ink">
                        {currentTask.acceptedAnswers.map((ans, idx) => (
                          <span key={ans}>
                            {idx > 0 ? ', ' : ''}
                            {renderMixedJp(ans)}
                          </span>
                        ))}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => advanceAfterTask()}
                      className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
                    >
                      {taskIndex + 1 < totalTasks ? 'Siguiente pregunta' : 'Finalizar pasaje'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="texts-open-answer" className="sr-only">
                    Respuesta escrita
                  </label>
                  <textarea
                    id="texts-open-answer"
                    lang="ja"
                    rows={3}
                    value={answerDraft}
                    disabled={isSubmitted}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                    placeholder="Escribe tu respuesta en japonés"
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-[var(--r-sm)] text-ink text-base font-jp leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-70"
                  />
                </div>

                {!isSubmitted ? (
                  <button
                    type="button"
                    disabled={!answerDraft.trim()}
                    onClick={handleRevealOpenResponse}
                    className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Mostrar respuesta de referencia
                  </button>
                ) : (
                  <div className="space-y-4 border-t border-line pt-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted">Respuesta de referencia</p>
                      <Jp as="p" className="text-lg text-ink leading-relaxed">
                        {currentTask.modelAnswer}
                      </Jp>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs text-muted">
                        Autoevaluación guiada (sin puntuación automática)
                      </p>
                      <ul className="space-y-2">
                        {currentTask.selfCheckCriteria.map((criterion, idx) => {
                          const checked = Boolean(checkedCriteria[idx]);
                          return (
                            <li key={idx}>
                              <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setCheckedCriteria((prev) => ({
                                      ...prev,
                                      [idx]: !prev[idx]
                                    }))
                                  }
                                  className="mt-1 accent-brand"
                                />
                                <span>{renderMixedJp(criterion)}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs text-muted">Tu valoración</p>
                      <div className="flex flex-wrap gap-2" role="group" aria-label="Valoración personal">
                        {SELF_ASSESSMENT_OPTIONS.map((option) => {
                          const selected = selfAssessment === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setSelfAssessment(option.value)}
                              className={
                                selected
                                  ? 'inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand text-brand-ink text-sm font-semibold rounded-[var(--r-sm)] cursor-pointer'
                                  : 'inline-flex items-center gap-1.5 px-3.5 py-2 bg-canvas border border-line text-ink hover:text-muted text-sm rounded-[var(--r-sm)] cursor-pointer'
                              }
                            >
                              {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                              <span>{option.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmOpenResponse}
                      className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer transition-colors"
                    >
                      {taskIndex + 1 < totalTasks
                        ? 'Registrar y siguiente'
                        : 'Registrar y finalizar'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // Vista 1: selección de banda y pasaje
  return (
    <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver</span>
          </button>
          <span className="text-xs text-muted">
            {selectedBandSummary
              ? `${selectedBandSummary.passageCount} pasajes en ${selectedLevel}`
              : selectedLevel}
          </span>
        </header>

        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-ink">Lectura y escucha</h1>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Banda JLPT">
            {TEXT_BANDS.map((band) => {
              const summary = bandSummaries.find((s) => s.level === band);
              const count = summary?.passageCount ?? 0;
              const isSelected = band === selectedLevel;
              return (
                <button
                  key={band}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedLevel(band)}
                  className={
                    isSelected
                      ? 'px-3.5 py-1.5 bg-brand text-brand-ink font-semibold text-sm rounded-[var(--r-sm)] cursor-pointer'
                      : 'px-3.5 py-1.5 bg-paper border border-line text-ink hover:text-muted text-sm rounded-[var(--r-sm)] cursor-pointer'
                  }
                >
                  {band} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Modalidad">
            {(['all', 'reading', 'listening'] as const).map((filter) => {
              const isSelected = kindFilter === filter;
              const label =
                filter === 'all' ? 'Todo' : filter === 'reading' ? 'Lectura' : 'Escucha';
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setKindFilter(filter)}
                  className={
                    isSelected
                      ? 'px-3 py-1 text-xs font-semibold text-ink border border-line bg-paper rounded-[var(--r-sm)] cursor-pointer'
                      : 'px-3 py-1 text-xs text-muted hover:text-ink rounded-[var(--r-sm)] cursor-pointer'
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="bg-paper border border-line rounded-[var(--r-sm)] p-6 text-sm text-muted">
            Cargando pasajes...
          </div>
        ) : loadError ? (
          <div className="bg-paper border border-line rounded-[var(--r-sm)] p-6 text-sm text-danger">
            {loadError}
          </div>
        ) : passages.length === 0 ? (
          <div className="bg-paper border border-line rounded-[var(--r-sm)] p-6 space-y-2">
            <p className="text-base font-semibold text-ink">
              Sin pasajes disponibles en {selectedLevel}
            </p>
            <p className="text-sm text-muted">
              Aún no hay textos reales publicados para este filtro. No se muestran contenidos de
              relleno.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {sortedPassages.map((passage) => {
              const coverage = passageCoverages.get(passage.id);
              const readiness = coverage
                ? evaluatePassageReadiness(coverage)
                : { status: 'locked' as const, coveragePercent: 0, targetItemExposed: false, uncoveredSurfaces: [] };
              const isLocked = readiness.status === 'locked';
              const isConfirming = pendingOutOfSequencePassage?.id === passage.id;
              const noAudio = passage.kind === 'listening' && !passage.hasAudio;
              return (
                <li key={passage.id} className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (isLocked) {
                        setPendingOutOfSequencePassage(isConfirming ? null : passage);
                        return;
                      }
                      setPendingOutOfSequencePassage(null);
                      openPassage(passage);
                    }}
                    className={`w-full text-left bg-paper border rounded-[var(--r-sm)] p-4 transition-colors cursor-pointer space-y-1.5 ${
                      isLocked ? 'border-line opacity-90 hover:border-warn' : 'border-line hover:border-brand'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-base font-semibold text-ink capitalize">
                        {passage.genre}
                      </span>
                      <span className="text-xs text-muted shrink-0">
                        {formatKindLabel(passage.kind)} · {passage.tasks.length} preg.
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span
                        className={
                          !isLocked
                            ? 'text-ok'
                            : 'text-muted'
                        }
                      >
                        {formatReadinessLabel(
                          coverage?.coveragePercent ?? 0,
                          coverage?.hasAnalyzableText ?? false
                        )}
                      </span>
                      {isLocked && (
                        <span className="text-warn">Fuera de secuencia (i+1)</span>
                      )}
                      {noAudio && <span className="text-warn">Sin audio disponible</span>}
                    </div>
                  </button>
                  {isConfirming && (
                    <div
                      role="alert"
                      className="bg-warn-soft border border-warn rounded-[var(--r-sm)] p-3 text-xs text-ink space-y-2"
                    >
                      <p>
                        Este pasaje está fuera de secuencia ({coverage?.coveragePercent ?? 0}% de cobertura
                        {!coverage?.targetItemExposed ? ', ítem objetivo aún sin exponer' : ''}).
                        ¿Quieres abrirlo de todos modos?
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPendingOutOfSequencePassage(null);
                            openPassage(passage);
                          }}
                          className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold rounded-[var(--r-sm)] cursor-pointer"
                        >
                          Abrir fuera de secuencia
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingOutOfSequencePassage(null)}
                          className="px-3 py-1.5 border border-line bg-paper text-ink hover:text-muted rounded-[var(--r-sm)] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
