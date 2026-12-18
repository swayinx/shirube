import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X
} from 'lucide-react';
import { playAudioAssetById, stopAnyActiveAudio } from '../audio';
import {
  JLPT_LEVELS,
  JLPT_MONDAI_LABELS_ES,
  hasPlayableQuestionAudio,
  type JlptExam,
  type JlptLevel,
  type JlptQuestion
} from '../jlpt/exam-schema';
import {
  PASS_SECTION_MIN,
  SECTION_MAX_SCORE,
  TOTAL_MAX_SCORE,
  TOTAL_PASS_MIN_BY_LEVEL,
  scoreJlptExam
} from '../jlpt/exam-scoring';
import n5SampleData from '../jlpt/exams/n5-sample.json';
import n4SampleData from '../jlpt/exams/n4-sample.json';
import n3SampleData from '../jlpt/exams/n3-sample.json';
import Jp from '../ui/Jp';

export interface JlptMockScreenProps {
  onBack: () => void;
  initialLevel?: 'N5' | 'N4' | 'N3';
}

type MockPhase = 'intro' | 'exam' | 'report';
type ReviewFilter = 'all' | 'missed';

const EXAM_BANK: Readonly<Record<JlptLevel, JlptExam>> = {
  N5: n5SampleData as unknown as JlptExam,
  N4: n4SampleData as unknown as JlptExam,
  N3: n3SampleData as unknown as JlptExam
};

const JP_SEGMENT_RE =
  /([\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u3000-\u303f\u30fc\u3005\u301c\uff01-\uff60]+)/g;
const JP_TEST_RE =
  /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u30fc\u3005]/;

function renderMixedJp(text: string): ReactNode[] {
  return text.split(JP_SEGMENT_RE).map((part, idx) => {
    if (JP_TEST_RE.test(part)) {
      return <Jp key={idx}>{part}</Jp>;
    }
    return <span key={idx}>{part}</span>;
  });
}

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
  const [phase, setPhase] = useState<MockPhase>('intro');
  const [sectionIndex, setSectionIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [playedOnceIds, setPlayedOnceIds] = useState<Record<string, boolean>>({});
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const exam = EXAM_BANK[level];
  const currentSection = exam.sections[sectionIndex];
  const currentQuestion = currentSection?.questions[questionIndex];

  const report = useMemo(() => {
    if (phase !== 'report') return null;
    return scoreJlptExam(exam, answers);
  }, [phase, exam, answers]);

  const missingAudioCount = useMemo(() => {
    return exam.sections
      .flatMap((s) => s.questions)
      .filter((q) => q.section === 'listening' && !hasPlayableQuestionAudio(q)).length;
  }, [exam]);

  useEffect(() => {
    return () => {
      stopAnyActiveAudio();
    };
  }, []);

  const advanceSectionOrFinish = useCallback(() => {
    stopAnyActiveAudio();
    setConfirmAbandon(false);
    setIsPaused(false);
    if (sectionIndex + 1 < exam.sections.length) {
      const nextIdx = sectionIndex + 1;
      setSectionIndex(nextIdx);
      setQuestionIndex(0);
      setSecondsLeft(exam.sections[nextIdx].timeLimitSeconds);
    } else {
      setPhase('report');
    }
  }, [exam.sections, sectionIndex]);

  useEffect(() => {
    if (phase !== 'exam' || isPaused) return;
    if (secondsLeft <= 0) {
      advanceSectionOrFinish();
      return;
    }
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [phase, isPaused, secondsLeft, advanceSectionOrFinish]);

  const selectOption = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || isPaused) return;
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
    },
    [currentQuestion, isPaused]
  );

  useEffect(() => {
    if (phase !== 'exam' || isPaused || confirmAbandon || !currentQuestion) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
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
  }, [phase, isPaused, confirmAbandon, currentQuestion, selectOption]);

  const startExam = () => {
    stopAnyActiveAudio();
    setAnswers({});
    setPlayedOnceIds({});
    setSectionIndex(0);
    setQuestionIndex(0);
    setSecondsLeft(exam.sections[0].timeLimitSeconds);
    setIsPaused(false);
    setConfirmAbandon(false);
    setReviewFilter('all');
    setPhase('exam');
  };

  const abandonToIntro = () => {
    stopAnyActiveAudio();
    setIsPaused(false);
    setConfirmAbandon(false);
    setPhase('intro');
  };

  const handlePlayListeningOnce = (question: JlptQuestion) => {
    if (playedOnceIds[question.id]) return;
    if (!hasPlayableQuestionAudio(question)) return;
    const started = playAudioAssetById(question.audioAssetId);
    if (started) {
      setPlayedOnceIds((prev) => ({ ...prev, [question.id]: true }));
    }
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
              className="inline-flex items-center gap-2 rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt"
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

          <div className="flex gap-2" role="tablist" aria-label="Nivel JLPT">
            {JLPT_LEVELS.map((lvl) => {
              const active = lvl === level;
              return (
                <button
                  key={lvl}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLevel(lvl)}
                  className={`rounded border px-4 py-2 text-sm font-semibold transition-colors ${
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
                {totalQuestions} reactivos · mínimo global {TOTAL_PASS_MIN_BY_LEVEL[level]}/{TOTAL_MAX_SCORE}
              </span>
            </div>

            <div className="divide-y divide-line border-t border-b border-line">
              {exam.sections.map((sec) => (
                <div key={sec.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{sec.titleEs}</p>
                    <p className="text-meta text-muted">
                      <Jp>{sec.titleJp}</Jp> · {sec.questions.length} preguntas · corte {PASS_SECTION_MIN}/{SECTION_MAX_SCORE}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono text-sm text-ink">
                    {formatCountdown(sec.timeLimitSeconds)}
                  </div>
                </div>
              ))}
            </div>

            {missingAudioCount > 0 && (
              <div className="flex items-start gap-2.5 rounded border border-warn bg-warn-soft px-3.5 py-2.5 text-sm text-ink">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
                <p>
                  {missingAudioCount} preguntas de escucha aún no tienen audio multi-voz en{' '}
                  <code className="text-meta">src/audio/manifest.json</code>. Requieren ejecutar{' '}
                  <code className="text-meta">scripts/build-multivoice-audio.py</code> con VOICEVOX activo. Durante el examen la transcripción permanece oculta y solo se abre en la revisión final.
                </p>
              </div>
            )}

            <p className="text-meta text-muted">
              Estimación interna lineal: no es puntuación IRT oficial de JEES/Japan Foundation. Este es el único modo de Shirube con temporizador regresivo por sección.
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={startExam}
                className="inline-flex items-center gap-2 rounded bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink hover:opacity-90"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Iniciar simulacro {level}
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (phase === 'exam' && currentSection && currentQuestion) {
    const selectedIdx = answers[currentQuestion.id];
    const isLastInSection = questionIndex === currentSection.questions.length - 1;
    const isLastSection = sectionIndex === exam.sections.length - 1;
    const isListening = currentQuestion.section === 'listening';
    const hasAudio = hasPlayableQuestionAudio(currentQuestion);
    const alreadyPlayed = Boolean(playedOnceIds[currentQuestion.id]);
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
                className="inline-flex items-center gap-1.5 rounded border border-line px-2.5 py-1 text-meta text-ink hover:bg-surface-alt"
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
              <button
                type="button"
                onClick={() => {
                  stopAnyActiveAudio();
                  setIsPaused((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-2.5 py-1 text-meta text-ink hover:bg-surface-alt"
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
                    className="rounded border border-line bg-paper px-3 py-1 text-meta text-ink hover:bg-surface-alt"
                  >
                    Seguir
                  </button>
                  <button
                    type="button"
                    onClick={abandonToIntro}
                    className="rounded bg-danger px-3 py-1 text-meta font-semibold text-brand-ink hover:opacity-90"
                  >
                    Confirmar abandono
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>

        <main className="mx-auto max-w-3xl px-4 py-6 space-y-5">
          {isPaused ? (
            <section className="rounded-lg border border-line bg-paper p-8 text-center space-y-4">
              <h2 className="text-h2 text-ink">Simulacro en pausa</h2>
              <p className="text-body text-muted">
                El temporizador de {currentSection.titleEs} está detenido y el reactivo permanece oculto.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="inline-flex items-center gap-2 rounded bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:opacity-90"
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

                {isListening && (
                  <div className="rounded border border-line bg-surface-alt p-4 space-y-2.5">
                    {hasAudio ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="text-sm text-ink">
                            Audio de examen: una sola pasada, sin rebobinar ni transcripción.
                          </span>
                          <button
                            type="button"
                            disabled={alreadyPlayed}
                            onClick={() => handlePlayListeningOnce(currentQuestion)}
                            className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-semibold ${
                              alreadyPlayed
                                ? 'border border-line bg-paper text-muted cursor-not-allowed'
                                : 'bg-brand text-brand-ink hover:opacity-90'
                            }`}
                          >
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                            {alreadyPlayed ? 'Audio ya reproducido' : 'Reproducir (1 pasada)'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-start gap-2.5 text-sm text-ink">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
                        <p>{currentQuestion.audioNoteEs}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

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
                      className={`flex w-full items-center gap-3 rounded border px-4 py-3 text-left text-sm transition-colors ${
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={questionIndex === 0}
                  onClick={() => {
                    stopAnyActiveAudio();
                    setQuestionIndex((i) => Math.max(0, i - 1));
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-3 py-2 text-sm text-ink hover:bg-surface-alt disabled:opacity-40 disabled:cursor-not-allowed"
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
                    className="inline-flex items-center gap-1.5 rounded bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:opacity-90"
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={advanceSectionOrFinish}
                    className="inline-flex items-center gap-1.5 rounded bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:opacity-90"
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

  if (phase === 'report' && report) {
    const visibleReviews =
      reviewFilter === 'missed'
        ? report.questionReviews.filter((r) => !r.isCorrect)
        : report.questionReviews;

    const statusHeadline = report.passed
      ? 'Aprobado (estimado)'
      : report.failureReason === 'section_cutoff'
        ? 'No aprobado por corte de sección'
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
              className="inline-flex items-center gap-2 rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startExam}
                className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt"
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
                className="rounded border border-line bg-paper px-3 py-1.5 text-sm text-ink hover:bg-surface-alt"
              >
                Cambiar nivel
              </button>
            </div>
          </div>

          <section className="rounded-lg border border-line bg-paper p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-meta text-muted">Resultado del simulacro JLPT {report.level}</p>
                <h1 className={`text-h1 ${report.passed ? 'text-ok' : 'text-danger'}`}>
                  {statusHeadline}
                </h1>
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl font-bold text-ink">
                  {report.totalScaledScore}/{report.totalMaxScore}
                </p>
                <p className="text-meta text-muted">
                  Mínimo global: {report.totalPassMin} · Aciertos: {report.totalCorrect}/{report.totalQuestions}
                </p>
              </div>
            </div>

            {report.failureReason === 'section_cutoff' && (
              <div className="rounded border border-danger bg-danger-soft px-3.5 py-2.5 text-sm text-ink">
                El total estimado supera el mínimo de {report.totalPassMin} puntos, pero no se alcanzó el corte eliminatorio de {report.passSectionMin}/{SECTION_MAX_SCORE} en una o más secciones.
              </div>
            )}

            <div className="space-y-3 border-t border-line pt-4">
              {report.sectionScores.map((sec) => {
                const pct = Math.min(100, Math.round((sec.scaledScore / sec.maxScore) * 100));
                const passPct = Math.round((sec.passMin / sec.maxScore) * 100);
                return (
                  <div key={sec.sectionId} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-ink">{sec.labelEs}</span>
                      <span className={sec.passedSection ? 'text-ok font-mono' : 'text-danger font-mono'}>
                        {sec.scaledScore}/{sec.maxScore} · {sec.correct}/{sec.total} aciertos
                        {sec.passedSection ? '' : ` (bajo corte ${sec.passMin})`}
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full overflow-hidden rounded bg-surface-alt border border-line">
                      <div
                        className={sec.passedSection ? 'h-full bg-ok' : 'h-full bg-danger'}
                        style={{ width: `${pct}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-ink"
                        style={{ left: `${passPct}%` }}
                        title={`Corte ${sec.passMin}/${sec.maxScore}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-line pt-4 space-y-2">
              <h2 className="text-sm font-semibold text-ink">Desglose por formato Mondai</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {report.mondaiBreakdown.map((m) => (
                  <div
                    key={m.mondai}
                    className="flex items-center justify-between rounded border border-line bg-surface-alt px-3 py-2 text-sm"
                  >
                    <span className="text-ink">{m.labelEs}</span>
                    <span className="font-mono text-meta text-muted">
                      {m.correct}/{m.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="border-t border-line pt-3 text-meta text-muted">
              {report.disclaimerEs}
            </p>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h2 text-ink">Revisión detallada</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`rounded border px-3 py-1 text-meta ${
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
                  className={`rounded border px-3 py-1 text-meta ${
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
                              className="inline-flex items-center gap-1.5 rounded border border-line bg-paper px-2.5 py-1 text-meta text-ink hover:bg-surface-alt"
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
