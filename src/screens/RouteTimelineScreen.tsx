import { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  canUseBrowserJapaneseTts,
  playTeachingAudio,
  playUnifiedItemAudio,
  speakJapaneseWithBrowserTts
} from '../audio';
import {
  COURSE_DIALOGUES,
  COURSE_READING_CASES,
  didacticUnits,
  itemFor,
  lessons,
  teachingForLesson,
  type Lesson,
  type StageId
} from '../course/catalog';
import { evaluateLessonEligibility } from '../course/eligibility';
import {
  computeAreaConfidenceSummaries,
  getLevelHonestStatus,
  LEVEL_CONTENT_AUDIT_TABLE,
  MIN_ITEMS_FOR_LEVEL_CONFIDENCE
} from '../course/frequency-coverage';
import type { Session } from '../course/session';
import {
  isAudioAvailableForItem,
  isAudioVerifiedForItem
} from '../learning/exercise-engine';
import type {
  ReplayedFsrsCardState,
  WeakPointEntry
} from '../learning/study-event-log';
import Jp from '../ui/Jp';
import TopContextBar from '../ui/TopContextBar';
import { renderMixedJpText, type ScreenId } from './TodayScreen';

type StepStateLabel = 'hecho' | 'actual' | 'siguiente' | 'bloqueado';
type LessonCategoryFilter = 'todos' | 'gramatica' | 'kana' | 'vocabulario' | 'kanji';

const ORDERED_STAGES: StageId[] = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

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
  onNavigate: (screen: ScreenId) => void;
  onPreloadScreen?: (screen: ScreenId) => void;
}) {
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>(
    () => ({ [currentLesson.stage ?? 'Fundamentos']: true })
  );
  const [expandedLessonId, setExpandedLessonId] = useState<string>(
    session.currentLessonId
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [showAreaFormula, setShowAreaFormula] = useState(false);
  const [showWeakPoints, setShowWeakPoints] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<LessonCategoryFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageLimits, setStageLimits] = useState<Record<string, number>>({});
  const [openDialoguesByStage, setOpenDialoguesByStage] = useState<Record<string, boolean>>(
    () => ({ [currentLesson.stage ?? 'Fundamentos']: true })
  );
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

  const areaSummaries = useMemo(
    () => computeAreaConfidenceSummaries(session, fsrsCards ?? {}),
    [session, fsrsCards]
  );

  const totalCourseLessons = lessons.length;
  const totalCourseUnits = didacticUnits.length;
  const totalCourseItems = useMemo(
    () =>
      LEVEL_CONTENT_AUDIT_TABLE.reduce(
        (acc, r) => acc + r.itemsWithLessonCount,
        0
      ),
    []
  );

  const currentIdx = Math.max(
    0,
    lessons.findIndex((l) => l.id === session.currentLessonId)
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const allStagesExpanded = ORDERED_STAGES.every((st) => Boolean(expandedStages[st]));

  function toggleStage(stageId: StageId) {
    setExpandedStages((prev) => ({
      ...prev,
      [stageId]: !prev[stageId]
    }));
  }

  function toggleAllStages() {
    if (allStagesExpanded) {
      setExpandedStages({ [currentLesson.stage ?? 'Fundamentos']: true });
    } else {
      const next: Record<string, boolean> = {};
      for (const st of ORDERED_STAGES) next[st] = true;
      setExpandedStages(next);
    }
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

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-6 space-y-6">
        {/* Cabecera: Confianza por área */}
        <section
          aria-label="Confianza por área"
          className="border border-line bg-paper p-4 space-y-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-sm font-bold text-ink">
                Confianza por área y mapa curricular completo
              </h1>
              <p className="text-xs text-muted mt-0.5">
                Recorrido completo:{' '}
                <strong className="text-ink">{totalCourseUnits} unidades temáticas</strong>,{' '}
                <strong className="text-ink">{totalCourseLessons} pasos</strong> y{' '}
                <strong className="text-ink">{totalCourseItems} ítems verificados</strong> en 6 niveles (Fundamentos a N1).
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => setShowWeakPoints((prev) => !prev)}
                className="text-brand font-bold hover:underline underline-offset-4 cursor-pointer"
              >
                {showWeakPoints
                  ? 'Ocultar puntos débiles'
                  : `Puntos débiles (${weakPoints.length})`}
              </button>
              <button
                type="button"
                onClick={() => setShowAreaFormula((prev) => !prev)}
                className="text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                {showAreaFormula ? 'Ocultar cálculo' : '¿Cómo se calcula?'}
              </button>
            </div>
          </div>

          <div className="divide-y divide-line border-t border-line">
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

          {showAreaFormula ? (
            <div className="pt-2 border-t border-line text-xs text-muted space-y-1">
              <p>
                La confianza de cada área es el promedio de la probabilidad de
                recuperación FSRS{' '}
                <span className="font-mono text-ink">
                  R(t, S) = (1 + (19/81) · (t / S))^-0.5
                </span>{' '}
                sobre los ítems ya practicados de esa área, junto con el conteo
                de ítems vistos frente al total con lección activa.
              </p>
              <p>
                Los niveles con menos de {MIN_ITEMS_FOR_LEVEL_CONFIDENCE} ítems
                con lección activa se etiquetan como «Contenido inicial: X ítems»
                y no muestran porcentaje de confianza de nivel.
              </p>
            </div>
          ) : null}
        </section>

        {/* Lista de Puntos débiles */}
        {showWeakPoints ? (
          <section
            aria-label="Puntos débiles"
            className="border border-warn bg-warn-soft p-4 space-y-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-warn">Puntos débiles</h2>
                <p className="text-xs text-ink">
                  Ítems con 3 o más fallos recientes o 2 o más confusiones con
                  otra pieza conocida.
                </p>
              </div>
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
                          {(wp.item.meaning ?? wp.item.romaji).replace(
                            /[«»]/g,
                            ''
                          )}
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
          </section>
        ) : null}

        {/* Barra de filtrado por categoría temática y buscador */}
        <section
          aria-label="Filtros del mapa curricular"
          className="border border-line bg-paper p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Explorar temario por área o unidad
            </span>
            <div className="flex items-center gap-3 text-xs">
              {(categoryFilter !== 'todos' || normalizedQuery || selectedUnitId) && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('todos');
                    setSearchQuery('');
                    setSelectedUnitId(null);
                  }}
                  className="text-brand hover:underline cursor-pointer"
                >
                  Restablecer filtros
                </button>
              )}
              <button
                type="button"
                onClick={toggleAllStages}
                className="text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                {allStagesExpanded ? 'Contraer niveles' : 'Expandir los 6 niveles'}
              </button>
            </div>
          </div>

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

          <div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tema, gramática, palabra, diálogo o kanji (ej. partículas, saludos, reserva, nf01)..."
              aria-label="Buscar en el mapa de aprendizaje"
              className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-[var(--r-sm)] text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
          </div>
        </section>

        {/* Secciones por nivel (Fundamentos, N5..N1) con unidades temáticas, conteos reales y pasos completos */}
        <section aria-label="Niveles de la ruta" className="space-y-3">
          {ORDERED_STAGES.map((stageId) => {
            const allStageLessons = lessons.filter(
              (l) => (l.stage ?? 'Fundamentos') === stageId
            );
            const stageUnits = didacticUnits.filter((u) => u.stage === stageId);
            const activeUnitInStage = stageUnits.find(
              (u) => u.id === selectedUnitId
            );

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
                const haystack = `${l.title} ${l.subtitle ?? ''} ${l.goal ?? ''}`.toLowerCase();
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
            const isStageExpanded =
              Boolean(expandedStages[stageId]) ||
              Boolean(normalizedQuery) ||
              Boolean(activeUnitInStage);
            const hasLessons = filteredStageLessons.length > 0;
            const stageLimit = stageLimits[stageId] ?? 100;
            const visibleStageLessons = filteredStageLessons.slice(
              0,
              stageLimit
            );

            // Conteos por categoría dentro de este nivel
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

            return (
              <div
                key={stageId}
                className="border border-line bg-paper overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleStage(stageId)}
                  aria-expanded={isStageExpanded}
                  className="w-full px-4 py-3 flex flex-wrap items-baseline justify-between gap-3 text-left cursor-pointer hover:bg-canvas"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-sm font-bold text-ink">{stageId}</span>
                    <span className="text-xs text-muted">
                      ({stageUnits.length} unidades temáticas)
                    </span>
                    {currentLesson.stage === stageId ? (
                      <span className="text-xs font-bold text-brand">
                        · Nivel actual
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs text-muted font-mono tabular-nums">
                    {honestStatus.labelEs}
                  </div>
                </button>

                {isStageExpanded ? (
                  <div className="px-4 pb-4 pt-2 border-t border-line space-y-3">
                    {auditRow ? (
                      <div className="text-xs text-muted flex flex-wrap gap-x-4 gap-y-1 pb-2 border-b border-line">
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
                          Oraciones contextuales:{' '}
                          <strong className="text-ink">
                            {auditRow.sentencesCount}
                          </strong>
                        </span>
                      </div>
                    ) : null}

                    {/* Unidades temáticas del nivel */}
                    {stageUnits.length > 0 ? (
                      <div className="space-y-1.5 pb-2 border-b border-line">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-muted uppercase tracking-wider">
                            Unidades temáticas de {stageId}
                          </span>
                          {activeUnitInStage ? (
                            <button
                              type="button"
                              onClick={() => setSelectedUnitId(null)}
                              className="text-brand hover:underline cursor-pointer"
                            >
                              Ver todas las unidades de {stageId}
                            </button>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {stageUnits.map((unit) => {
                            const isUnitSelected = selectedUnitId === unit.id;
                            return (
                              <button
                                key={unit.id}
                                type="button"
                                onClick={() =>
                                  setSelectedUnitId((prev) =>
                                    prev === unit.id ? null : unit.id
                                  )
                                }
                                className={`px-2.5 py-1 text-xs border rounded-[var(--r-sm)] text-left cursor-pointer transition-colors ${
                                  isUnitSelected
                                    ? 'border-brand bg-brand-soft text-brand font-bold'
                                    : 'border-line bg-canvas text-ink hover:border-brand'
                                }`}
                              >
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

                    {/* Diálogos situacionales y casos de comprensión lectora / producción escrita del nivel */}
                    {(() => {
                      const stageDialogues = COURSE_DIALOGUES.filter(
                        (d) => d.stage === stageId
                      );
                      const stageCases = COURSE_READING_CASES.filter(
                        (c) => c.stage === stageId
                      );
                      if (stageDialogues.length === 0 && stageCases.length === 0) {
                        return null;
                      }
                      const isOpen = Boolean(openDialoguesByStage[stageId]);
                      const primaryLessonId =
                        stageDialogues[0]?.lessonId ?? stageCases[0]?.lessonId;
                      return (
                        <div className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-ink">
                                Diálogos situacionales y casos de comprensión ({stageId})
                              </span>
                              <span className="text-muted ml-2">
                                {stageDialogues.length} diálogos · {stageCases.length} casos prácticos
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              {primaryLessonId ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectLesson(primaryLessonId)}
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
                                className="text-muted hover:text-ink underline cursor-pointer"
                              >
                                {isOpen ? 'Ocultar lectura' : 'Ver diálogos y casos'}
                              </button>
                            </div>
                          </div>

                          {isOpen ? (
                            <div className="space-y-3 pt-2 border-t border-line">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {stageDialogues.map((dlg) => (
                                  <div
                                    key={dlg.id}
                                    className="p-3 border border-line bg-paper rounded-[var(--r-sm)] space-y-2"
                                  >
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span className="font-bold text-ink">
                                        {renderMixedJpText(dlg.titleEs)}
                                      </span>
                                      <span className="text-muted font-mono shrink-0">
                                        {dlg.id}
                                      </span>
                                    </div>
                                    <div className="text-muted">
                                      Registro: {renderMixedJpText(dlg.registerEs)}
                                    </div>
                                    <ol className="space-y-1.5 pt-1 border-t border-line">
                                      {dlg.turns.map((turn, tIdx) => (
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
                                            {canUseBrowserJapaneseTts() ? (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  speakJapaneseWithBrowserTts(turn.jp)
                                                }
                                                className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer shrink-0"
                                                aria-label={`Escuchar turno de ${turn.speaker}`}
                                              >
                                                <Volume2 className="w-3 h-3 text-brand" />
                                                <span>Voz TTS</span>
                                              </button>
                                            ) : null}
                                          </div>
                                          <div className="text-muted pl-3">
                                            {turn.es}
                                          </div>
                                        </li>
                                      ))}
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
                                    Casos de lectura y producción escrita ({stageId})
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    {stageCases.map((cs) => {
                                      const result = caseResults[cs.id];
                                      return (
                                        <div
                                          key={cs.id}
                                          className="p-2.5 border border-line bg-paper rounded-[var(--r-sm)] space-y-1.5 flex flex-col justify-between"
                                        >
                                          <div className="space-y-1">
                                            <div className="flex items-baseline justify-between gap-2">
                                              <span className="font-bold text-ink">
                                                {renderMixedJpText(cs.titleEs)}
                                              </span>
                                              <span className="text-muted font-mono shrink-0">
                                                {cs.id}
                                              </span>
                                            </div>
                                            <p className="text-muted leading-snug">
                                              {renderMixedJpText(cs.activityEs)}
                                            </p>
                                            <div className="text-ink pt-1 border-t border-line">
                                              <span className="font-bold">Evidencia: </span>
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
                                                value={caseInputs[cs.id] ?? ''}
                                                onChange={(e) =>
                                                  setCaseInputs((prev) => ({
                                                    ...prev,
                                                    [cs.id]: e.target.value
                                                  }))
                                                }
                                                onKeyDown={(e) => {
                                                  if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    checkReadingCaseAnswer(
                                                      cs.id,
                                                      cs.acceptedAnswers
                                                    );
                                                  }
                                                }}
                                                placeholder="Respuesta escrita..."
                                                className="flex-1 min-w-0 px-2 py-1 text-xs bg-canvas border border-line rounded-[var(--r-sm)] text-ink placeholder:text-muted focus:outline-none focus:border-brand"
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
                      );
                    })()}

                    {!hasLessons ? (
                      <p className="text-xs text-muted">
                        No hay pasos en {stageId} que coincidan con el filtro actual.
                      </p>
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
                                : isNext || eligibility.status !== 'locked'
                                  ? 'siguiente'
                                  : 'bloqueado';

                            const isExpanded = expandedLessonId === lesson.id;
                            const planCount =
                              teachingForLesson(lesson.id)?.steps.length ??
                              lesson.itemIds.length;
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
                                    {subtitleText ? (
                                      <p className="text-ink leading-relaxed">
                                        {renderMixedJpText(subtitleText)}
                                      </p>
                                    ) : null}

                                    <div>
                                      {lesson.itemIds.length} piezas en este paso ·{' '}
                                      {planCount} exposiciones y{' '}
                                      {lesson.tasks.length} ejercicios escritos
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                      {lesson.itemIds.map((id) => {
                                        const it = itemFor(id);
                                        if (!it) return null;
                                        const hasWav = isAudioAvailableForItem(it);
                                        const isWavVerified = isAudioVerifiedForItem(it);
                                        const hasTts = canUseBrowserJapaneseTts();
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
                                            <div className="flex items-baseline justify-between gap-2">
                                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                                <Jp className="font-bold text-base text-brand">
                                                  {it.jp}
                                                </Jp>
                                                {it.reading &&
                                                it.reading !== it.jp ? (
                                                  <Jp className="text-xs text-muted">
                                                    {it.reading}
                                                  </Jp>
                                                ) : null}
                                                <span className="font-mono text-xs text-muted">
                                                  /{it.romaji}/
                                                </span>
                                              </div>
                                              {hasWav ? (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    playTeachingAudio(
                                                      it.reading || it.jp,
                                                      it.audioAssetId
                                                    )
                                                  }
                                                  className="inline-flex items-center gap-1 text-xs text-brand hover:underline cursor-pointer shrink-0"
                                                  aria-label="Escuchar audio"
                                                >
                                                  <Volume2 className="w-3 h-3" />
                                                  <span>
                                                    {isWavVerified
                                                      ? 'Audio (verificado)'
                                                      : 'Audio (síntesis local)'}
                                                  </span>
                                                </button>
                                              ) : hasTts ? (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    speakJapaneseWithBrowserTts(
                                                      it.reading || it.jp
                                                    )
                                                  }
                                                  className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer shrink-0"
                                                  aria-label="Escuchar voz TTS"
                                                >
                                                  <Volume2 className="w-3 h-3" />
                                                  <span>Voz TTS</span>
                                                </button>
                                              ) : null}
                                            </div>
                                            <div className="font-bold text-ink">
                                              {renderMixedJpText(
                                                (
                                                  it.meaning ?? it.romaji
                                                ).replace(/[«»]/g, '')
                                              )}
                                            </div>
                                            {noteText ? (
                                              <p className="text-muted leading-snug">
                                                {renderMixedJpText(
                                                  noteText.replace(/[«»]/g, '')
                                                )}
                                              </p>
                                            ) : null}
                                            {exSentence ? (
                                              <div className="pt-1 border-t border-line text-muted">
                                                <Jp className="font-bold text-ink block">
                                                  {exSentence}
                                                </Jp>
                                                {it.contextTranslation ? (
                                                  <span>
                                                    {it.contextTranslation.replace(
                                                      /[«»]/g,
                                                      ''
                                                    )}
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
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
