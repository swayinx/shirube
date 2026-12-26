import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { isImeCompositionEvent } from '../learning/card-state-machine';
import {
  hasAudioAsset,
  playAudioAssetById,
  playUnifiedItemAudio
} from '../audio';
import {
  didacticUnits,
  isCatalogStageLoaded,
  itemFor,
  lessons,
  loadCourseDialogues,
  loadCourseReadingCases,
  onCatalogHydrated,
  type CourseDialogueEntry,
  type CourseReadingCaseEntry,
  type Lesson,
  type StageId
} from '../course/catalog';
import { ensureStageReady } from '../course/stage-loader';
import { resolveCoverUrl } from '../course/covers';
import { evaluateLessonEligibility } from '../course/eligibility';
import {
  computeAreaConfidenceSummaries,
  getLevelHonestStatus,
  LEVEL_CONTENT_AUDIT_TABLE,
  MIN_ITEMS_FOR_LEVEL_CONFIDENCE
} from '../course/frequency-coverage';
import type { Session } from '../course/session';
import {
  cleanDisplayEs,
  isAudioAvailableForItem
} from '../learning/exercise-engine';
import {
  isLocalDevPreviewEnabled,
  isLocalhostOrigin,
  readDevPreviewParams,
  setLocalDevPreview
} from '../learning/dev-preview';
import type {
  ReplayedFsrsCardState,
  WeakPointEntry
} from '../learning/study-event-log';
import BlindSpotsPracticePanel from '../ui/BlindSpotsPracticePanel';
import Jp from '../ui/Jp';
import TopContextBar from '../ui/TopContextBar';
import { renderMixedJpText, type ScreenId } from './TodayScreen';

type StepStateLabel = 'hecho' | 'actual' | 'siguiente' | 'disponible' | 'bloqueado';
type LessonCategoryFilter = 'todos' | 'gramatica' | 'kana' | 'vocabulario' | 'kanji';

const ORDERED_STAGES: StageId[] = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];
const CASE_JP_TEST_RE =
  /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u30fc\u3005]/;

function classifyLessonCategory(lesson: Lesson): LessonCategoryFilter {
  if (
    lesson.batchId === 'lote-1-kana' ||
    lesson.id.includes('-kana-') ||
    lesson.id === 'lesson-f01-vocales' ||
    lesson.id === 'lesson-f02-fila-k'
  ) {
    return 'kana';
  }
  if (
    lesson.batchId === 'lote-4-kanji-500' ||
    lesson.batchId === 'lote-7-kanji-1001-2500' ||
    lesson.id.includes('-kanji-')
  ) {
    return 'kanji';
  }
  if (
    lesson.batchId === 'lote-3-nf01' ||
    lesson.id.startsWith('lesson-nf01-') ||
    lesson.id.startsWith('lesson-nf02-')
  ) {
    return 'vocabulario';
  }
  return 'gramatica';
}

const CATEGORY_LABELS: Record<LessonCategoryFilter, string> = {
  todos: 'Todos',
  gramatica: 'Gramática, diálogos y uso',
  kana: 'Kana (Hiragana/Katakana)',
  vocabulario: 'Vocabulario frecuente',
  kanji: 'Kanji por frecuencia'
};

export default function RouteTimelineScreen({
  session,
  currentLesson,
  fsrsCards,
  weakPoints,
  activeThemeId,
  onToggleTheme,
  onSelectLesson,
  onStartWeakPointsBatch,
  onOpenPracticeLab,
  onNavigate,
  onPreloadScreen
}: {
  session: Session;
  currentLesson: Lesson;
  fsrsCards?: Record<string, ReplayedFsrsCardState>;
  weakPoints: WeakPointEntry[];
  activeThemeId?: string;
  onToggleTheme?: () => void;
  onSelectLesson: (lessonId: string) => void;
  onStartWeakPointsBatch: () => void;
  onOpenPracticeLab?: (lab: 'textos' | 'contrastes' | 'pitch' | 'jlpt' | 'output') => void;
  onNavigate: (screen: ScreenId) => void;
  onPreloadScreen?: (screen: ScreenId) => void;
}) {
  const localhostOrigin = isLocalhostOrigin();
  const [devPreviewEnabled, setDevPreviewEnabled] = useState<boolean>(() =>
    isLocalDevPreviewEnabled()
  );
  const devPreviewParams = useMemo(
    () => (devPreviewEnabled ? readDevPreviewParams() : {}),
    [devPreviewEnabled]
  );
  const devPreviewLesson = useMemo(
    () =>
      devPreviewParams.lesson
        ? lessons.find((l) => l.id === devPreviewParams.lesson)
        : undefined,
    [devPreviewParams.lesson]
  );

  const [activeStage, setActiveStage] = useState<StageId>(
    () =>
      devPreviewLesson?.stage ??
      devPreviewParams.stage ??
      currentLesson.stage ??
      'Fundamentos'
  );
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [isLoadingActiveStage, setIsLoadingActiveStage] = useState(
    () => !isCatalogStageLoaded(devPreviewLesson?.stage ?? devPreviewParams.stage ?? currentLesson.stage ?? 'Fundamentos')
  );
  const [stageLoadError, setStageLoadError] = useState<string | null>(null);

  useEffect(() => {
    return onCatalogHydrated(() => {
      setCatalogRevision((prev) => prev + 1);
    });
  }, []);

  useEffect(() => {
    if (isCatalogStageLoaded(activeStage)) {
      setIsLoadingActiveStage(false);
      setStageLoadError(null);
      return;
    }
    let cancelled = false;
    setIsLoadingActiveStage(true);
    setStageLoadError(null);
    void ensureStageReady(activeStage)
      .then(() => {
        if (cancelled) return;
        setCatalogRevision((prev) => prev + 1);
        setIsLoadingActiveStage(false);
      })
      .catch(() => {
        if (cancelled) return;
        setStageLoadError(`No se pudieron cargar las lecciones de ${activeStage}.`);
        setIsLoadingActiveStage(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeStage]);
  const [expandedLessonId, setExpandedLessonId] = useState<string>(
    devPreviewLesson?.id ?? session.currentLessonId
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showAreaSummary, setShowAreaSummary] = useState(false);
  const [showAreaFormula, setShowAreaFormula] = useState(false);
  const [showWeakPoints, setShowWeakPoints] = useState(false);
  const [showBlindSpots, setShowBlindSpots] = useState(false);
  const [showStageDetails, setShowStageDetails] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<LessonCategoryFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [stageLimits, setStageLimits] = useState<Record<string, number>>({});
  const [openDialoguesByStage, setOpenDialoguesByStage] = useState<Record<string, boolean>>({});
  const [courseDialogues, setCourseDialogues] = useState<CourseDialogueEntry[]>([]);
  const [courseReadingCases, setCourseReadingCases] = useState<CourseReadingCaseEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([loadCourseDialogues(), loadCourseReadingCases()])
      .then(([dialogues, readingCases]) => {
        if (cancelled) return;
        setCourseDialogues(dialogues);
        setCourseReadingCases(readingCases);
      })
      .catch(() => {
        // Si fallara la carga diferida, la vista permanece utilizable sin diálogos.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const [caseInputs, setCaseInputs] = useState<Record<string, string>>({});
  const [caseResults, setCaseResults] = useState<
    Record<string, { ok: boolean; expected: string }>
  >({});

  function checkReadingCaseAnswer(
    caseId: string,
    acceptedAnswers: string[]
  ) {
    const raw = (caseInputs[caseId] ?? '').trim().toLowerCase().replace(/[。、！？!?.]/g, '');
    if (!raw) return;
    const ok = acceptedAnswers.some(
      (ans) =>
        ans.trim().toLowerCase().replace(/[。、！？!?.]/g, '') === raw
    );
    setCaseResults((prev) => ({
      ...prev,
      [caseId]: {
        ok,
        expected: acceptedAnswers[0] ?? ''
      }
    }));
  }

  const areaSummaries = useMemo(() => {
    void catalogRevision;
    return computeAreaConfidenceSummaries(session, fsrsCards ?? {});
  }, [catalogRevision, session, fsrsCards]);

  const totalCourseLessons = useMemo(() => {
    void catalogRevision;
    return LEVEL_CONTENT_AUDIT_TABLE.reduce((acc, r) => acc + r.lessonsCount, 0);
  }, [catalogRevision]);
  const totalCourseUnits = useMemo(() => {
    void catalogRevision;
    return didacticUnits.length;
  }, [catalogRevision]);
  const totalCourseItems = useMemo(() => {
    void catalogRevision;
    return LEVEL_CONTENT_AUDIT_TABLE.reduce(
      (acc, r) => acc + r.itemsWithLessonCount,
      0
    );
  }, [catalogRevision]);

  const currentIdx = Math.max(
    0,
    lessons.findIndex((l) => l.id === session.currentLessonId)
  );

  const normalizedQuery = deferredSearchQuery.trim().toLowerCase();
  const hasActiveFilters = Boolean(
    normalizedQuery || categoryFilter !== 'todos' || selectedUnitId
  );

  const stageViews = useMemo(() => {
    void catalogRevision;
    return ORDERED_STAGES.map((stageId) => {
      const allStageLessons = lessons.filter(
        (l) => (l.stage ?? 'Fundamentos') === stageId
      );
      const stageUnits = didacticUnits.filter((u) => u.stage === stageId);
      const activeUnitInStage = stageUnits.find((u) => u.id === selectedUnitId);

      const filteredStageLessons = allStageLessons.filter((l) => {
        if (
          activeUnitInStage &&
          !activeUnitInStage.parts.some((p) => p.lessonId === l.id)
        ) {
          return false;
        }
        if (
          categoryFilter !== 'todos' &&
          classifyLessonCategory(l) !== categoryFilter
        ) {
          return false;
        }
        if (normalizedQuery) {
          const haystack = `${l.id} ${l.title} ${l.subtitle ?? ''} ${l.goal ?? ''}`.toLowerCase();
          if (haystack.includes(normalizedQuery)) return true;
          return l.itemIds.some((id) => {
            const it = itemFor(id);
            if (!it) return false;
            return (
              it.jp.toLowerCase().includes(normalizedQuery) ||
              it.reading.toLowerCase().includes(normalizedQuery) ||
              it.romaji.toLowerCase().includes(normalizedQuery) ||
              (it.meaning ?? '').toLowerCase().includes(normalizedQuery) ||
              (it.grammarNote ?? '').toLowerCase().includes(normalizedQuery)
            );
          });
        }
        return true;
      });

      return {
        stageId,
        allStageLessons,
        stageUnits,
        activeUnitInStage,
        filteredStageLessons
      };
    });
  }, [catalogRevision, categoryFilter, normalizedQuery, selectedUnitId]);

  const activeStageView =
    stageViews.find((s) => s.stageId === activeStage) ?? stageViews[0];

  function selectStage(stageId: StageId) {
    setActiveStage(stageId);
    setSelectedUnitId(null);
  }

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0">
      <TopContextBar
        activeScreen="mapa"
        currentLesson={currentLesson}
        onNavigate={onNavigate}
        onPreload={onPreloadScreen}
        activeThemeId={activeThemeId}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-6 space-y-5">
        {/* Foco único superior: selector de nivel */}
        <section
          aria-label="Selector de nivel"
          className="space-y-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-base sm:text-lg font-bold text-ink">
              Ruta de aprendizaje
            </h1>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('todos');
                  setSearchQuery('');
                  setSelectedUnitId(null);
                }}
                className="text-xs text-brand font-bold hover:underline cursor-pointer"
              >
                Restablecer filtros
              </button>
            ) : null}
          </div>

          <nav
            aria-label="Niveles del curso"
            className="flex flex-wrap items-center gap-1.5"
          >
            {ORDERED_STAGES.map((stageId) => {
              const isSelected = activeStageView.stageId === stageId;
              const isCurrentStage = currentLesson.stage === stageId;
              return (
                <button
                  key={stageId}
                  type="button"
                  onClick={() => selectStage(stageId)}
                  aria-pressed={isSelected}
                  className={`px-2.5 py-1 text-xs border rounded-[var(--r-sm)] cursor-pointer transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-brand bg-brand-soft text-brand font-bold'
                      : 'border-line bg-paper text-ink hover:border-brand'
                  }`}
                >
                  {stageId}
                  {isCurrentStage ? (
                    <span
                      aria-label="nivel actual"
                      title="Nivel actual"
                      className="inline-block w-1.5 h-1.5 rounded-full bg-brand ml-1.5 align-middle"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </section>

        {/* Filtros y búsqueda avanzada en la parte superior del Mapa */}
        <div className="border border-line bg-paper rounded-[var(--r-sm)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
            className="w-full px-4 py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer hover:bg-canvas"
          >
            <span className="text-xs font-bold text-ink">
              Buscar o filtrar pasos
            </span>
            <span className="text-xs text-muted">
              {showFilters ? 'Ocultar' : hasActiveFilters ? 'Filtros activos' : 'Abrir'}
            </span>
          </button>
          {showFilters ? (
            <div className="px-4 pb-4 pt-3 border-t border-line space-y-3">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(CATEGORY_LABELS) as LessonCategoryFilter[]).map(
                  (cat) => {
                    const isActive = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(cat);
                          setSelectedUnitId(null);
                        }}
                        aria-pressed={isActive}
                        className={`px-3 py-1.5 text-xs border rounded-[var(--r-sm)] cursor-pointer transition-colors ${
                          isActive
                            ? 'border-brand bg-brand-soft text-brand font-bold'
                            : 'border-line bg-canvas text-ink hover:border-brand'
                        }`}
                      >
                        {CATEGORY_LABELS[cat]}
                      </button>
                    );
                  }
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tema, palabra, diálogo o kanji..."
                  aria-label="Buscar en el mapa de aprendizaje"
                  className="flex-1 min-w-0 px-3 py-2 text-xs bg-canvas border border-line rounded-[var(--r-sm)] text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('todos');
                      setSearchQuery('');
                      setSelectedUnitId(null);
                    }}
                    className="text-xs text-brand font-bold hover:underline cursor-pointer shrink-0"
                  >
                    Restablecer
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* Barra de vista previa local (solo localhost + flag activo) */}
        {devPreviewEnabled ? (
          <section
            aria-label="Vista previa local"
            className="border border-line bg-paper rounded-[var(--r-sm)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-xs font-bold text-ink">
              Vista previa local (sin alterar progreso)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {ORDERED_STAGES.map((stageId) => {
                const isSelected = activeStageView.stageId === stageId;
                return (
                  <button
                    key={`dev-${stageId}`}
                    type="button"
                    onClick={() => {
                      setCategoryFilter('todos');
                      setSearchQuery('');
                      selectStage(stageId);
                    }}
                    className={`px-2 py-0.5 text-xs border rounded-[var(--r-sm)] cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-brand bg-brand-soft text-brand font-bold'
                        : 'border-line bg-canvas text-ink hover:border-brand'
                    }`}
                  >
                    {stageId}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setLocalDevPreview(false);
                  setDevPreviewEnabled(false);
                }}
                className="text-xs text-muted hover:text-ink underline underline-offset-4 cursor-pointer ml-1"
              >
                Desactivar
              </button>
            </div>
          </section>
        ) : null}

        {/* Lista de pasos del nivel activo */}
        {(() => {
          const {
            stageId,
            allStageLessons,
            stageUnits,
            activeUnitInStage,
            filteredStageLessons
          } = activeStageView;
          const auditRow = LEVEL_CONTENT_AUDIT_TABLE.find(
            (r) => r.stage === stageId
          );
          const completedInStage = allStageLessons.filter((l) =>
            session.completedLessonIds.includes(l.id)
          ).length;
          const honestStatus = getLevelHonestStatus(
            stageId,
            completedInStage
          );
          const hasLessons = filteredStageLessons.length > 0;
          const stageLimit = stageLimits[stageId] ?? 100;
          const visibleStageLessons = filteredStageLessons.slice(
            0,
            stageLimit
          );

          const grammarStepsCount = allStageLessons.filter(
            (l) => classifyLessonCategory(l) === 'gramatica'
          ).length;
          const kanaStepsCount = allStageLessons.filter(
            (l) => classifyLessonCategory(l) === 'kana'
          ).length;
          const vocabStepsCount = allStageLessons.filter(
            (l) => classifyLessonCategory(l) === 'vocabulario'
          ).length;
          const kanjiStepsCount = allStageLessons.filter(
            (l) => classifyLessonCategory(l) === 'kanji'
          ).length;

          const stageDialogues = courseDialogues.filter(
            (d) => d.stage === stageId
          );
          const stageCases = courseReadingCases.filter(
            (c) => c.stage === stageId
          );
          const isDialoguesOpen = Boolean(openDialoguesByStage[stageId]);
          const primaryDialogueLessonId =
            stageDialogues[0]?.lessonId ?? stageCases[0]?.lessonId;

          return (
            <section
              id={`route-stage-${stageId}`}
              aria-label={`Pasos de ${stageId}`}
              className="border border-line bg-paper rounded-[var(--r-sm)] p-4 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-line">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="text-sm font-bold text-ink">{stageId}</h2>
                  {activeUnitInStage ? (
                    <span className="text-xs text-brand font-bold">
                      · {activeUnitInStage.code}:{' '}
                      {renderMixedJpText(activeUnitInStage.title)}
                    </span>
                  ) : null}
                </div>
                <div className="text-xs text-muted font-mono tabular-nums">
                  {honestStatus.labelEs}
                </div>
              </div>

              {isLoadingActiveStage ? (
                <div
                  aria-busy="true"
                  aria-label={`Cargando ${stageId}`}
                  className="py-6 space-y-3"
                >
                  <p className="text-xs text-muted">Cargando contenido de {stageId}…</p>
                  <div className="h-4 w-3/4 rounded-[var(--r-sm)] skeleton-block" />
                  <div className="h-4 w-2/3 rounded-[var(--r-sm)] skeleton-block" />
                  <div className="h-4 w-1/2 rounded-[var(--r-sm)] skeleton-block" />
                </div>
              ) : stageLoadError ? (
                <div className="py-4 text-center space-y-2">
                  <p className="text-xs text-warn">{stageLoadError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoadingActiveStage(true);
                      setStageLoadError(null);
                      void ensureStageReady(stageId)
                        .then(() => {
                          setCatalogRevision((prev) => prev + 1);
                          setIsLoadingActiveStage(false);
                        })
                        .catch(() => {
                          setStageLoadError(`No se pudieron cargar las lecciones de ${stageId}.`);
                          setIsLoadingActiveStage(false);
                        });
                    }}
                    className="text-xs text-brand font-bold hover:underline cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : !hasLessons ? (
                <div className="py-4 text-center space-y-2">
                  <p className="text-xs text-muted">
                    No hay pasos en {stageId} que coincidan con el filtro actual.
                  </p>
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('todos');
                        setSearchQuery('');
                        setSelectedUnitId(null);
                      }}
                      className="text-xs text-brand font-bold hover:underline cursor-pointer"
                    >
                      Restablecer filtros
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  <ol
                    aria-label={`Pasos de ${stageId}`}
                    className="border-l-2 border-line ml-2 pl-5 space-y-4 pt-1"
                  >
                    {visibleStageLessons.map((lesson) => {
                      const idxWithinStage = allStageLessons.findIndex(
                        (l) => l.id === lesson.id
                      );
                      const globalIdx = lessons.findIndex(
                        (l) => l.id === lesson.id
                      );
                      const isCompleted =
                        session.completedLessonIds.includes(lesson.id);
                      const isCurrent =
                        lesson.id === session.currentLessonId;
                      const isNext =
                        !isCompleted &&
                        !isCurrent &&
                        globalIdx === currentIdx + 1;
                      const eligibility = evaluateLessonEligibility(
                        session,
                        lesson
                      );

                      const status: StepStateLabel = isCompleted
                        ? 'hecho'
                        : isCurrent
                          ? 'actual'
                          : isNext
                            ? 'siguiente'
                            : eligibility.status !== 'locked'
                              ? 'disponible'
                              : 'bloqueado';

                      const isExpanded = expandedLessonId === lesson.id;
                      const subtitleText =
                        lesson.subtitle &&
                        lesson.subtitle.trim() !== lesson.title.trim()
                          ? lesson.subtitle.trim()
                          : '';

                      return (
                        <li
                          key={lesson.id}
                          className="relative space-y-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full ${
                              status === 'actual'
                                ? 'bg-brand'
                                : status === 'hecho'
                                  ? 'bg-ok'
                                  : 'bg-line'
                            }`}
                          />

                          <div className="flex items-baseline justify-between gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedLessonId((prev) =>
                                  prev === lesson.id ? '' : lesson.id
                                )
                              }
                              className={`text-left text-sm leading-snug cursor-pointer ${
                                status === 'actual'
                                  ? 'font-bold text-brand'
                                  : 'font-bold text-ink'
                              }`}
                            >
                              <span>
                                Paso {idxWithinStage + 1} de{' '}
                                {allStageLessons.length} ·{' '}
                                {renderMixedJpText(lesson.title.trim())}
                              </span>
                            </button>

                            <div className="flex items-center gap-2 shrink-0 text-xs">
                              <span
                                className={
                                  status === 'actual'
                                    ? 'font-bold text-brand'
                                    : status === 'hecho'
                                      ? 'font-bold text-ok'
                                      : 'text-muted'
                                }
                              >
                                {status}
                              </span>
                              {devPreviewEnabled ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectLesson(lesson.id)}
                                  className="text-brand font-bold hover:underline cursor-pointer"
                                >
                                  Abrir en Estudio
                                </button>
                              ) : null}
                              {!isExpanded ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedLessonId(lesson.id)
                                  }
                                  className="text-muted hover:text-ink underline cursor-pointer"
                                >
                                  Ver más
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {isExpanded ? (
                            <div className="pt-1 pb-2 space-y-2.5 text-xs text-muted">
                              <div className="flex items-start gap-3">
                                {resolveCoverUrl(lesson.coverId) ? (
                                  <img
                                    src={resolveCoverUrl(lesson.coverId) ?? undefined}
                                    alt={lesson.coverAlt ?? lesson.title}
                                    title={lesson.coverCaption ?? lesson.title}
                                    className="w-14 h-14 rounded-[var(--r-sm)] border border-line bg-canvas object-contain shrink-0"
                                  />
                                ) : null}
                                <div className="space-y-1 min-w-0">
                                  {subtitleText ? (
                                    <p className="text-ink leading-relaxed">
                                      {renderMixedJpText(subtitleText)}
                                    </p>
                                  ) : null}
                                  <div>
                                    {lesson.itemIds.length} piezas ·{' '}
                                    {lesson.tasks.length} ejercicios escritos
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                {lesson.itemIds.map((id) => {
                                  const it = itemFor(id);
                                  if (!it) return null;
                                  const hasWav = isAudioAvailableForItem(it);
                                  const noteText =
                                    it.grammarNote ?? it.contrastNote;
                                  const exSentence =
                                    it.contextSentence ??
                                    it.contextWithTarget;

                                  return (
                                    <div
                                      key={id}
                                      className="p-2.5 border border-line bg-canvas rounded-[var(--r-sm)] space-y-1 text-ink"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="space-y-0.5 min-w-0">
                                          <Jp as="div" className="font-bold text-base text-brand leading-tight">
                                            {it.jp}
                                          </Jp>
                                          <div className="font-mono text-xs text-muted leading-tight">
                                            {it.reading && it.reading !== it.jp
                                              ? `${it.reading} · ${it.romaji}`
                                              : it.romaji}
                                          </div>
                                        </div>
                                        {hasWav ? (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              playUnifiedItemAudio(it, { force: true })
                                            }
                                            className="inline-flex items-center gap-1 text-xs text-brand hover:underline cursor-pointer shrink-0"
                                            aria-label="Escuchar pronunciación"
                                          >
                                            <Volume2 className="w-3 h-3" />
                                            <span>Escuchar</span>
                                          </button>
                                        ) : null}
                                      </div>
                                      <div className="font-bold text-ink leading-snug pt-0.5">
                                        {renderMixedJpText(
                                          cleanDisplayEs(it.meaning ?? it.romaji)
                                        )}
                                      </div>
                                      {noteText ? (
                                        <p className="text-muted leading-snug">
                                          {renderMixedJpText(cleanDisplayEs(noteText))}
                                        </p>
                                      ) : null}
                                      {exSentence ? (
                                        <div className="pt-1 border-t border-line text-muted">
                                          <Jp className="font-bold text-ink block">
                                            {exSentence}
                                          </Jp>
                                          {it.contextTranslation ? (
                                            <span>
                                              {cleanDisplayEs(it.contextTranslation)}
                                            </span>
                                          ) : null}
                                        </div>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>

                              {status === 'bloqueado' ? (
                                <div className="text-warn font-bold">
                                  Requisito: {eligibility.reason}
                                </div>
                              ) : null}

                              <div className="pt-1">
                                <button
                                  type="button"
                                  onClick={() => onSelectLesson(lesson.id)}
                                  className="px-4 py-1.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-xs rounded-[var(--r-sm)] cursor-pointer"
                                >
                                  Estudiar este paso
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>

                  {filteredStageLessons.length > visibleStageLessons.length ? (
                    <div className="pt-2 pl-5 flex flex-wrap items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setStageLimits((prev) => ({
                            ...prev,
                            [stageId]: (prev[stageId] ?? 100) + 100
                          }))
                        }
                        className="px-3 py-1.5 border border-line bg-canvas hover:border-brand text-ink font-bold rounded-[var(--r-sm)] cursor-pointer"
                      >
                        Mostrar 100 pasos más ({visibleStageLessons.length} de{' '}
                        {filteredStageLessons.length})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStageLimits((prev) => ({
                            ...prev,
                            [stageId]: filteredStageLessons.length
                          }))
                        }
                        className="text-brand hover:underline cursor-pointer"
                      >
                        Ver los {filteredStageLessons.length} pasos de {stageId}
                      </button>
                    </div>
                  ) : null}
                </>
              )}

              {/* Detalles secundarios del nivel actual colapsados por defecto */}
              {(stageUnits.length > 0 || auditRow) ? (
                <div className="pt-2 border-t border-line space-y-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowStageDetails((prev) => !prev)}
                    aria-expanded={showStageDetails}
                    className="w-full flex items-baseline justify-between gap-2 text-left text-muted hover:text-ink cursor-pointer"
                  >
                    <span className="font-bold">
                      Unidades y desglose de {stageId} ({stageUnits.length} unidades)
                    </span>
                    <span className="underline underline-offset-4">
                      {showStageDetails ? 'Ocultar' : 'Ver'}
                    </span>
                  </button>

                  {showStageDetails ? (
                    <div className="space-y-3 pt-1">
                      {auditRow ? (
                        <div className="text-xs text-muted flex flex-wrap gap-x-4 gap-y-1">
                          {grammarStepsCount > 0 && (
                            <span>
                              Gramática y uso:{' '}
                              <strong className="text-ink">
                                {grammarStepsCount} pasos
                              </strong>
                            </span>
                          )}
                          {kanaStepsCount > 0 && (
                            <span>
                              Kana:{' '}
                              <strong className="text-ink">
                                {kanaStepsCount} pasos
                              </strong>
                            </span>
                          )}
                          {vocabStepsCount > 0 && (
                            <span>
                              Vocabulario:{' '}
                              <strong className="text-ink">
                                {vocabStepsCount} pasos
                              </strong>
                            </span>
                          )}
                          {kanjiStepsCount > 0 && (
                            <span>
                              Kanji:{' '}
                              <strong className="text-ink">
                                {kanjiStepsCount} pasos ({auditRow.kanjiWithLessonCount} kanji)
                              </strong>
                            </span>
                          )}
                          <span>
                            Oraciones:{' '}
                            <strong className="text-ink">
                              {auditRow.sentencesCount}
                            </strong>
                          </span>
                        </div>
                      ) : null}

                      {stageUnits.length > 0 ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-muted uppercase tracking-wider">
                              Filtrar por unidad de {stageId}
                            </span>
                            {activeUnitInStage ? (
                              <button
                                type="button"
                                onClick={() => setSelectedUnitId(null)}
                                className="text-brand hover:underline cursor-pointer"
                              >
                                Ver todas
                              </button>
                            ) : null}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {stageUnits.map((unit) => {
                              const isUnitSelected = selectedUnitId === unit.id;
                              const unitCoverUrl = resolveCoverUrl(unit.coverId);
                              return (
                                <button
                                  key={unit.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedUnitId((prev) =>
                                      prev === unit.id ? null : unit.id
                                    )
                                  }
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border rounded-[var(--r-sm)] text-left cursor-pointer transition-colors ${
                                    isUnitSelected
                                      ? 'border-brand bg-brand-soft text-brand font-bold'
                                      : 'border-line bg-canvas text-ink hover:border-brand'
                                  }`}
                                >
                                  {unitCoverUrl ? (
                                    <img
                                      src={unitCoverUrl}
                                      alt={unit.coverAlt ?? unit.title}
                                      className="w-5 h-5 rounded-[var(--r-sm)] border border-line bg-paper object-contain shrink-0"
                                    />
                                  ) : null}
                                  <span>{unit.code}: </span>
                                  <span className="font-bold">
                                    {renderMixedJpText(unit.title)}
                                  </span>{' '}
                                  <span className="text-muted font-mono">
                                    ({unit.parts.length})
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Diálogos y casos prácticos del nivel, colapsados por defecto */}
              {stageDialogues.length > 0 || stageCases.length > 0 ? (
                <div className="pt-2 border-t border-line space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDialoguesByStage((prev) => ({
                          ...prev,
                          [stageId]: !prev[stageId]
                        }))
                      }
                      aria-expanded={isDialoguesOpen}
                      className="text-left text-muted hover:text-ink cursor-pointer"
                    >
                      <span className="font-bold text-ink">
                        Diálogos y casos prácticos
                      </span>
                      <span className="text-muted ml-2">
                        {stageDialogues.length} diálogos · {stageCases.length} casos
                      </span>
                    </button>
                    <div className="flex items-center gap-3">
                      {primaryDialogueLessonId ? (
                        <button
                          type="button"
                          onClick={() => onSelectLesson(primaryDialogueLessonId)}
                          className="text-brand font-bold hover:underline cursor-pointer"
                        >
                          Practicar en Estudio
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          setOpenDialoguesByStage((prev) => ({
                            ...prev,
                            [stageId]: !prev[stageId]
                          }))
                        }
                        className="text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                      >
                        {isDialoguesOpen ? 'Ocultar' : 'Abrir'}
                      </button>
                    </div>
                  </div>

                  {isDialoguesOpen ? (
                    <div className="space-y-3 pt-2 border-t border-line">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {stageDialogues.map((dlg) => (
                          <div
                            key={dlg.id}
                            className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-2"
                          >
                            <div className="font-bold text-ink">
                              {renderMixedJpText(dlg.titleEs)}
                            </div>
                            <div className="text-muted">
                              Registro: {renderMixedJpText(dlg.registerEs)}
                            </div>
                            <ol className="space-y-1.5 pt-1 border-t border-line">
                              {dlg.turns.map((turn, tIdx) => {
                                const turnAudioId = `dlg-${dlg.id}-${tIdx}`;
                                const hasTurnAsset = hasAudioAsset(turnAudioId);
                                return (
                                  <li
                                    key={tIdx}
                                    className="flex flex-col gap-0.5"
                                  >
                                    <div className="flex items-baseline justify-between gap-2">
                                      <div>
                                        <span className="font-bold text-muted mr-1.5">
                                          {turn.speaker}:
                                        </span>
                                        <Jp className="font-bold text-ink">
                                          {turn.jp}
                                        </Jp>
                                      </div>
                                      {hasTurnAsset ? (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            playAudioAssetById(turnAudioId);
                                          }}
                                          className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer shrink-0"
                                          aria-label={`Escuchar turno de ${turn.speaker}`}
                                        >
                                          <Volume2 className="w-3 h-3 text-brand" />
                                          <span>Escuchar</span>
                                        </button>
                                      ) : null}
                                    </div>
                                    <div className="text-muted pl-3">
                                      {turn.es}
                                    </div>
                                  </li>
                                );
                              })}
                            </ol>
                            {dlg.pragmaticNoteEs ? (
                              <p className="pt-1 border-t border-line text-muted leading-snug">
                                {renderMixedJpText(dlg.pragmaticNoteEs)}
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>

                      {stageCases.length > 0 ? (
                        <div className="space-y-1.5">
                          <div className="font-bold text-muted uppercase tracking-wider">
                            Casos de lectura y escritura
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {stageCases.map((cs) => {
                              const result = caseResults[cs.id];
                              const caseAudioId = `read-${cs.id}`;
                              const hasCaseAsset = hasAudioAsset(caseAudioId);
                              return (
                                <div
                                  key={cs.id}
                                  className="p-2.5 border border-line bg-canvas rounded-[var(--r-sm)] space-y-1.5 flex flex-col justify-between"
                                >
                                  <div className="space-y-1">
                                    <div className="flex items-baseline justify-between gap-2">
                                      <div className="font-bold text-ink">
                                        {renderMixedJpText(cs.titleEs)}
                                      </div>
                                      {hasCaseAsset ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            playAudioAssetById(caseAudioId)
                                          }
                                          className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer shrink-0"
                                          aria-label={`Escuchar caso ${cs.titleEs}`}
                                        >
                                          <Volume2 className="w-3 h-3 text-brand" />
                                          <span>Escuchar</span>
                                        </button>
                                      ) : null}
                                    </div>
                                    <p className="text-muted leading-snug">
                                      {renderMixedJpText(cs.activityEs)}
                                    </p>
                                    <div className="text-ink pt-1 border-t border-line">
                                      <span className="font-bold">Objetivo: </span>
                                      {renderMixedJpText(cs.evidenceEs)}
                                    </div>
                                  </div>

                                  <div className="pt-1.5 border-t border-line space-y-1.5">
                                    <label
                                      htmlFor={`case-input-${cs.id}`}
                                      className="block font-bold text-ink leading-snug"
                                    >
                                      {renderMixedJpText(cs.promptEs)}
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        id={`case-input-${cs.id}`}
                                        type="text"
                                        lang={
                                          CASE_JP_TEST_RE.test(cs.acceptedAnswers.join(''))
                                            ? 'ja'
                                            : 'es'
                                        }
                                        value={caseInputs[cs.id] ?? ''}
                                        onChange={(e) =>
                                          setCaseInputs((prev) => ({
                                            ...prev,
                                            [cs.id]: e.target.value
                                          }))
                                        }
                                        onKeyDown={(e) => {
                                          if (isImeCompositionEvent(e)) return;
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            checkReadingCaseAnswer(
                                              cs.id,
                                              cs.acceptedAnswers
                                            );
                                          }
                                        }}
                                        placeholder="Escribe tu respuesta..."
                                        className={`flex-1 min-w-0 px-2 py-1 text-xs bg-paper border border-line rounded-[var(--r-sm)] text-ink placeholder:text-muted focus:outline-none focus:border-brand${
                                          CASE_JP_TEST_RE.test(cs.acceptedAnswers.join(''))
                                            ? ' font-jp'
                                            : ''
                                        }`}
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          checkReadingCaseAnswer(
                                            cs.id,
                                            cs.acceptedAnswers
                                          )
                                        }
                                        className="px-2.5 py-1 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-xs rounded-[var(--r-sm)] cursor-pointer shrink-0"
                                      >
                                        Comprobar
                                      </button>
                                    </div>
                                    {result ? (
                                      <div
                                        className={`text-xs font-bold ${
                                          result.ok ? 'text-ok' : 'text-err'
                                        }`}
                                      >
                                        {result.ok ? (
                                          'Correcto'
                                        ) : (
                                          <span>
                                            Modelo esperado:{' '}
                                            {renderMixedJpText(result.expected)}
                                          </span>
                                        )}
                                      </div>
                                    ) : null}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>
          );
        })()}

        {/* Bloques secundarios colapsados por defecto */}
        <section aria-label="Herramientas secundarias" className="space-y-2">
          {onOpenPracticeLab ? (
            <div className="border border-line bg-paper rounded-[var(--r-sm)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-ink">
                Práctica complementaria
              </span>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenPracticeLab('textos')}
                  className="text-brand font-semibold hover:underline underline-offset-4 cursor-pointer"
                >
                  Lectura y escucha
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPracticeLab('contrastes')}
                  className="text-brand font-semibold hover:underline underline-offset-4 cursor-pointer"
                >
                  Contrastes y bloques
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPracticeLab('pitch')}
                  className="text-brand font-semibold hover:underline underline-offset-4 cursor-pointer"
                >
                  Acento tonal
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPracticeLab('jlpt')}
                  className="text-brand font-semibold hover:underline underline-offset-4 cursor-pointer"
                >
                  Simulacro JLPT
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPracticeLab('output')}
                  className="text-brand font-semibold hover:underline underline-offset-4 cursor-pointer"
                >
                  Producción con rúbrica
                </button>
              </div>
            </div>
          ) : null}

          {/* Acordeón 2: Resumen de áreas y fórmula */}
          <div className="border border-line bg-paper rounded-[var(--r-sm)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAreaSummary((prev) => !prev)}
              aria-expanded={showAreaSummary}
              className="w-full px-4 py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer hover:bg-canvas"
            >
              <span className="text-xs font-bold text-ink">
                Progreso por área ({totalCourseUnits} unidades · {totalCourseLessons} pasos · {totalCourseItems} piezas)
              </span>
              <span className="text-xs text-muted shrink-0">
                {showAreaSummary ? 'Ocultar' : 'Abrir'}
              </span>
            </button>
            {showAreaSummary ? (
              <div className="px-4 pb-4 pt-3 border-t border-line space-y-3">
                <div className="divide-y divide-line">
                  {areaSummaries.map((area) => (
                    <div
                      key={area.id}
                      className="py-2 flex items-baseline justify-between gap-4 text-xs"
                    >
                      <span className="font-bold text-ink">{area.labelEs}</span>
                      {area.hasLessons ? (
                        <span className="font-mono text-ink tabular-nums">
                          {area.confidencePercent ?? 0}% · visto {area.seenCount} de{' '}
                          {area.totalItemsInLessons}
                        </span>
                      ) : (
                        <span className="text-muted">{area.statusTextEs}</span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="pt-1 border-t border-line space-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowAreaFormula((prev) => !prev)}
                    className="text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                  >
                    {showAreaFormula ? 'Ocultar cálculo' : '¿Cómo se calcula?'}
                  </button>
                  {showAreaFormula ? (
                    <div className="text-muted space-y-1">
                      <p>
                        Cada porcentaje estima qué tan firme tienes lo practicado en esa área
                        según tus aciertos y el tiempo transcurrido desde el último repaso.
                      </p>
                      <p>
                        Los niveles con menos de {MIN_ITEMS_FOR_LEVEL_CONFIDENCE} piezas aún en
                        desarrollo no muestran porcentaje global.
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          {/* Acordeón 3: Puntos débiles */}
          <div className="border border-line bg-paper rounded-[var(--r-sm)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowWeakPoints((prev) => !prev)}
              aria-expanded={showWeakPoints}
              className="w-full px-4 py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer hover:bg-canvas"
            >
              <span className="text-xs font-bold text-ink">
                Puntos débiles ({weakPoints.length})
              </span>
              <span className="text-xs text-muted shrink-0">
                {showWeakPoints ? 'Ocultar' : 'Abrir'}
              </span>
            </button>
            {showWeakPoints ? (
              <div className="px-4 pb-4 pt-3 border-t border-line space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-xs text-muted">
                    Piezas que fallaste varias veces o sueles confundir con otra.
                  </p>
                  {weakPoints.length > 0 ? (
                    <button
                      type="button"
                      onClick={onStartWeakPointsBatch}
                      className="px-4 py-1.5 bg-brand hover:bg-brand-hover text-brand-ink font-bold text-xs rounded-[var(--r-sm)] cursor-pointer shrink-0"
                    >
                      Reforzar ahora
                    </button>
                  ) : null}
                </div>

                {weakPoints.length === 0 ? (
                  <p className="text-xs text-ink pt-1 border-t border-line">
                    No tienes puntos débiles registrados en este momento.
                  </p>
                ) : (
                  <ul className="divide-y divide-line border-t border-line">
                    {weakPoints.map((wp) => (
                      <li
                        key={wp.itemId}
                        className="py-2.5 flex items-baseline justify-between gap-4 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-baseline gap-2">
                            <Jp className="text-sm font-bold text-ink">
                              {wp.item.jp}
                            </Jp>
                            <span className="text-ink font-bold">
                              {cleanDisplayEs(wp.item.meaning ?? wp.item.romaji)}
                            </span>
                            <span className="text-muted">
                              · {wp.stage} · {renderMixedJpText(wp.themeTitleEs)}
                            </span>
                          </div>
                          <div className="text-warn font-bold">
                            {renderMixedJpText(wp.reasonLabelEs)}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          {/* Acordeón 4: Puntos ciegos y puente a inmersión */}
          <div className="border border-line bg-paper rounded-[var(--r-sm)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowBlindSpots((prev) => !prev)}
              aria-expanded={showBlindSpots}
              className="w-full px-4 py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer hover:bg-canvas"
            >
              <span className="text-xs font-bold text-ink">
                Puntos ciegos y puente a inmersión
              </span>
              <span className="text-xs text-muted shrink-0">
                {showBlindSpots ? 'Ocultar' : 'Abrir práctica'}
              </span>
            </button>
            {showBlindSpots ? (
              <div className="px-4 pb-4 pt-3 border-t border-line">
                <BlindSpotsPracticePanel />
              </div>
            ) : null}
          </div>
        </section>

        {/* Enlace discreto al pie en localhost cuando la vista previa está desactivada */}
        {localhostOrigin && !devPreviewEnabled ? (
          <footer className="pt-2 text-center">
            <button
              type="button"
              onClick={() => {
                setLocalDevPreview(true);
                setDevPreviewEnabled(true);
              }}
              className="text-xs text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
            >
              Activar vista previa local
            </button>
          </footer>
        ) : null}
      </main>
    </div>
  );
}
