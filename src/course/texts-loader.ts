import {
  ensureAudioStageLoaded,
  getAudioDialogueTurns,
  hasAudioAsset,
  type AudioDialogueTurnTimestamp,
  type AudioStageId
} from '../audio';
import {
  normalizeForAnswerEvaluation,
  normalizeForSpanishEvaluation
} from '../learning/exercise-engine';
import { items as catalogItems, type Item } from './catalog';
import { courseTextPassages } from './texts';

export type TextBand = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type TextPassageKind = 'reading' | 'listening';
export type TextSelfAssessment = 'achieved' | 'partial' | 'needs-review';
export type TextLexicalReadiness = 'comfortable' | 'stretch' | 'unexposed' | 'empty';

export const TEXT_BANDS: readonly TextBand[] = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;

const COMFORTABLE_COVERAGE_THRESHOLD = 85;
const JAPANESE_CHAR_RE = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf]/;
const NON_CONTENT_RE = /[^\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u30fc\u3005]/g;
const FILE_LEVEL_RE = /(?:^|\/)(n[1-5])-/i;

export interface TextPassageSource {
  author: string;
  reference: string;
  accessedAt: string;
}

export interface TextPassageReview {
  status: string;
  note: string;
}

export interface TextDialogueTurn {
  speaker: string;
  audioRef: string;
  voiceId: string;
  audioText: string;
  transcript: string;
}

export interface TextTaskBase {
  id: string;
  mode: string;
  prompt: string;
  evidenceRevision?: number;
}

export interface ClosedTextTask extends TextTaskBase {
  kind: 'short-answer';
  acceptedAnswers: string[];
}

export interface OpenResponseTextTask extends TextTaskBase {
  kind: 'open-response';
  rubricRef: string;
  modelAnswer: string;
  selfCheckCriteria: string[];
}

export type TextTask = ClosedTextTask | OpenResponseTextTask;

interface RawTextPassage {
  id: string;
  kind: TextPassageKind;
  lessonId: string;
  itemId: string;
  genre: string;
  editorialIds: string[];
  source: TextPassageSource;
  license: string;
  status: string;
  review: TextPassageReview;
  body?: string;
  turns?: TextDialogueTurn[];
  tasks: TextTask[];
}

interface RawTextFile {
  schema: number;
  domainId: string;
  batchId: string;
  level: TextBand;
  passages: RawTextPassage[];
}

export interface LoadedTextPassage {
  id: string;
  kind: TextPassageKind;
  level: TextBand;
  domainId: string;
  batchId: string;
  lessonId: string;
  itemId: string;
  genre: string;
  editorialIds: string[];
  source: TextPassageSource;
  license: string;
  status: string;
  review: TextPassageReview;
  body?: string;
  turns?: TextDialogueTurn[];
  tasks: TextTask[];
  /** Verdadero cuando existe pista de diálogo unificada o todos los turnos tienen audio en manifest. */
  hasAudio: boolean;
  availableAudioRefs: string[];
  missingAudioRefs: string[];
  dialogueAudioId?: string;
  dialogueTurns?: AudioDialogueTurnTimestamp[] | null;
}

export interface TextDomainSummary {
  level: TextBand;
  domainId: string;
  passageCount: number;
  readingCount: number;
  listeningCount: number;
}

export interface TextBandSummary {
  level: TextBand;
  passageCount: number;
  readingCount: number;
  listeningCount: number;
  domainCount: number;
}

export interface TextLoadOptions {
  level?: TextBand;
  domainId?: string;
  kind?: TextPassageKind;
}

export interface LexicalCoverageResult {
  /** Porcentaje entero 0..100 de caracteres de contenido japonés cubiertos por ítems expuestos. */
  coveragePercent: number;
  /** Total de caracteres de contenido japonés (sin puntuación ni espacios). */
  totalContentChars: number;
  /** Caracteres cubiertos por superficies/lemas de ítems expuestos. */
  coveredChars: number;
  /** Superficies japonesas únicas expuestas encontradas en el pasaje. */
  matchedSurfaces: string[];
  /** IDs de ítems expuestos que coincidieron en el pasaje. */
  matchedItemIds: string[];
  /** Si el ítem objetivo (`passage.itemId`) ya fue expuesto en el perfil. */
  targetItemExposed: boolean;
  /** Si el pasaje contiene texto japonés analizable. */
  hasAnalyzableText: boolean;
  method: 'exposed-surface-match';
  readiness: TextLexicalReadiness;
}

export interface TextPracticeAttemptBase {
  passageId: string;
  taskId: string;
  kind: TextPassageKind;
  level: TextBand;
  domainId: string;
  userAnswer: string;
  submittedAt: string;
}

export interface ClosedTextPracticeAttemptInput extends TextPracticeAttemptBase {
  responseType: 'closed';
  correct: boolean;
  matchedAnswer?: string;
}

export interface OpenResponseTextPracticeAttemptInput extends TextPracticeAttemptBase {
  responseType: 'open-response';
  /** Las tareas de respuesta abierta nunca producen puntuación automática. */
  autoScored: false;
  correct?: never;
  score?: never;
  selfCheckCheckedCount: number;
  selfCheckTotalCount: number;
  selfAssessment: TextSelfAssessment;
}

export type TextPracticeAttemptInput =
  | ClosedTextPracticeAttemptInput
  | OpenResponseTextPracticeAttemptInput;

export type ExposedItemsInput =
  | Readonly<Record<string, boolean>>
  | ReadonlySet<string>
  | readonly string[];

export type CoverageCatalogItem = Pick<Item, 'id' | 'jp' | 'form' | 'reading' | 'writingForms'>;

const textFileLoaders = import.meta.glob<RawTextFile>('../content/texts/*.json', {
  import: 'default'
});

const fileCache = new Map<string, Promise<RawTextFile | null>>();

function parseLevelFromFilePath(filePath: string): TextBand | undefined {
  const match = FILE_LEVEL_RE.exec(filePath);
  if (!match) return undefined;
  const candidate = match[1].toUpperCase() as TextBand;
  return TEXT_BANDS.includes(candidate) ? candidate : undefined;
}

function hydratePassage(file: RawTextFile, raw: RawTextPassage): LoadedTextPassage {
  const turns = Array.isArray(raw.turns) ? raw.turns : undefined;
  const allAudioRefs = turns ? turns.map((turn) => turn.audioRef).filter(Boolean) : [];
  const availableAudioRefs = allAudioRefs.filter((ref) => hasAudioAsset(ref));
  const missingAudioRefs = allAudioRefs.filter((ref) => !hasAudioAsset(ref));
  const hasUnifiedDialogue = hasAudioAsset(raw.id);
  const dialogueTurns = hasUnifiedDialogue ? getAudioDialogueTurns(raw.id) : null;
  const hasAudio =
    raw.kind === 'listening' &&
    (hasUnifiedDialogue || (allAudioRefs.length > 0 && missingAudioRefs.length === 0));

  return {
    id: raw.id,
    kind: raw.kind,
    level: file.level,
    domainId: file.domainId,
    batchId: file.batchId,
    lessonId: raw.lessonId,
    itemId: raw.itemId,
    genre: raw.genre,
    editorialIds: raw.editorialIds,
    source: raw.source,
    license: raw.license,
    status: raw.status,
    review: raw.review,
    body: raw.body,
    turns,
    tasks: raw.tasks,
    hasAudio,
    availableAudioRefs,
    missingAudioRefs,
    dialogueAudioId: hasUnifiedDialogue ? raw.id : undefined,
    dialogueTurns
  };
}

function loadTextFile(filePath: string): Promise<RawTextFile | null> {
  const cached = fileCache.get(filePath);
  if (cached) return cached;

  const loader = textFileLoaders[filePath];
  if (!loader) return Promise.resolve(null);

  const promise = loader();
  fileCache.set(filePath, promise);
  return promise;
}

export function clearTextLoaderCache(): void {
  fileCache.clear();
}

/**
 * Resume de forma síncrona cuántos pasajes reales existen por banda JLPT
 * usando el índice compacto `texts-runtime.generated.json`.
 * Las bandas sin archivos (N2, N1) aparecen explícitamente en 0.
 */
export function getTextBandSummaries(): TextBandSummary[] {
  const domainsByBand = new Map<TextBand, Set<string>>();
  const readingByBand = new Map<TextBand, number>();
  const listeningByBand = new Map<TextBand, number>();

  for (const band of TEXT_BANDS) {
    domainsByBand.set(band, new Set());
    readingByBand.set(band, 0);
    listeningByBand.set(band, 0);
  }

  for (const entry of courseTextPassages) {
    const level = entry.level.toUpperCase() as TextBand;
    if (!TEXT_BANDS.includes(level)) continue;
    domainsByBand.get(level)!.add(entry.domainId);
    if (entry.kind === 'reading') {
      readingByBand.set(level, (readingByBand.get(level) ?? 0) + 1);
    } else if (entry.kind === 'listening') {
      listeningByBand.set(level, (listeningByBand.get(level) ?? 0) + 1);
    }
  }

  return TEXT_BANDS.map((level) => {
    const readingCount = readingByBand.get(level) ?? 0;
    const listeningCount = listeningByBand.get(level) ?? 0;
    return {
      level,
      passageCount: readingCount + listeningCount,
      readingCount,
      listeningCount,
      domainCount: domainsByBand.get(level)?.size ?? 0
    };
  });
}

/**
 * Lista los dominios reales disponibles (opcionalmente filtrados por banda).
 */
export function listTextDomains(level?: TextBand): TextDomainSummary[] {
  const map = new Map<string, TextDomainSummary>();
  for (const entry of courseTextPassages) {
    const entryLevel = entry.level.toUpperCase() as TextBand;
    if (!TEXT_BANDS.includes(entryLevel)) continue;
    if (level && entryLevel !== level) continue;
    const key = `${entryLevel}::${entry.domainId}`;
    const existing = map.get(key) ?? {
      level: entryLevel,
      domainId: entry.domainId,
      passageCount: 0,
      readingCount: 0,
      listeningCount: 0
    };
    existing.passageCount += 1;
    if (entry.kind === 'reading') existing.readingCount += 1;
    else if (entry.kind === 'listening') existing.listeningCount += 1;
    map.set(key, existing);
  }
  return Array.from(map.values()).sort((a, b) => a.domainId.localeCompare(b.domainId));
}

/**
 * Carga de forma perezosa los pasajes reales de `src/content/texts/*.json`
 * filtrando por banda, dominio y/o modalidad.
 * Si una banda no tiene datos (p. ej. N2 o N1), devuelve `[]` sin cargar archivos ni rellenar.
 */
export async function loadTextPassages(
  options: TextLoadOptions = {}
): Promise<LoadedTextPassage[]> {
  const { level, domainId, kind } = options;

  let allowedLevels: Set<TextBand> | null = null;
  if (level) {
    allowedLevels = new Set([level]);
  } else if (domainId) {
    const levelsForDomain = new Set<TextBand>();
    for (const entry of courseTextPassages) {
      if (entry.domainId === domainId) {
        const entryLevel = entry.level.toUpperCase() as TextBand;
        if (TEXT_BANDS.includes(entryLevel)) levelsForDomain.add(entryLevel);
      }
    }
    if (levelsForDomain.size === 0) return [];
    allowedLevels = levelsForDomain;
  }

  const candidatePaths = Object.keys(textFileLoaders)
    .sort()
    .filter((filePath) => {
      if (!allowedLevels) return true;
      const fileLevel = parseLevelFromFilePath(filePath);
      return fileLevel ? allowedLevels.has(fileLevel) : false;
    });

  if (candidatePaths.length === 0) return [];

  const rawFiles = (await Promise.all(candidatePaths.map((filePath) => loadTextFile(filePath)))).filter(
    (rawFile): rawFile is RawTextFile => rawFile !== null
  );
  const stagesToEnsure: AudioStageId[] = Array.from(
    new Set(rawFiles.map((rawFile) => rawFile.level).filter((lvl) => TEXT_BANDS.includes(lvl)))
  );
  await Promise.all(stagesToEnsure.map((stage) => ensureAudioStageLoaded(stage)));

  const allLoaded = rawFiles.flatMap((rawFile) =>
    (rawFile.passages ?? []).map((raw) => hydratePassage(rawFile, raw))
  );

  return allLoaded.filter((passage) => {
    if (level && passage.level !== level) return false;
    if (domainId && passage.domainId !== domainId) return false;
    if (kind && passage.kind !== kind) return false;
    return true;
  });
}

/**
 * Carga perezosa de un pasaje individual por su ID, consultando primero el índice runtime.
 */
export async function loadTextPassageById(id: string): Promise<LoadedTextPassage | undefined> {
  const meta = courseTextPassages.find((entry) => entry.id === id);
  if (!meta) return undefined;
  const level = meta.level.toUpperCase() as TextBand;
  const passages = await loadTextPassages({ level, domainId: meta.domainId });
  return passages.find((passage) => passage.id === id);
}

export function isClosedTextTask(task: TextTask): task is ClosedTextTask {
  return task.kind === 'short-answer';
}

export function isOpenResponseTextTask(task: TextTask): task is OpenResponseTextTask {
  return task.kind === 'open-response';
}

/**
 * Evalúa una tarea cerrada (`short-answer`) frente a sus respuestas aceptadas.
 */
export function evaluateClosedTextTask(
  task: ClosedTextTask,
  userAnswer: string
): { correct: boolean; matchedAnswer?: string } {
  const raw = userAnswer.trim();
  if (!raw) return { correct: false };

  const isJapaneseInput = JAPANESE_CHAR_RE.test(raw);
  const normalizedUser = isJapaneseInput
    ? normalizeForAnswerEvaluation(raw)
    : normalizeForSpanishEvaluation(raw);

  if (!normalizedUser) return { correct: false };

  for (const candidate of task.acceptedAnswers) {
    const normalizedCandidate = JAPANESE_CHAR_RE.test(candidate)
      ? normalizeForAnswerEvaluation(candidate)
      : normalizeForSpanishEvaluation(candidate);
    if (normalizedCandidate && normalizedUser === normalizedCandidate) {
      return { correct: true, matchedAnswer: candidate };
    }
  }

  return { correct: false };
}

export function createClosedTextAttemptInput(params: {
  passage: Pick<LoadedTextPassage, 'id' | 'kind' | 'level' | 'domainId'>;
  task: ClosedTextTask;
  userAnswer: string;
  submittedAt?: string;
}): ClosedTextPracticeAttemptInput {
  const evaluation = evaluateClosedTextTask(params.task, params.userAnswer);
  return {
    responseType: 'closed',
    passageId: params.passage.id,
    taskId: params.task.id,
    kind: params.passage.kind,
    level: params.passage.level,
    domainId: params.passage.domainId,
    userAnswer: params.userAnswer.trim(),
    submittedAt: params.submittedAt ?? new Date().toISOString(),
    correct: evaluation.correct,
    ...(evaluation.matchedAnswer ? { matchedAnswer: evaluation.matchedAnswer } : {})
  };
}

export function createOpenResponseTextAttemptInput(params: {
  passage: Pick<LoadedTextPassage, 'id' | 'kind' | 'level' | 'domainId'>;
  task: OpenResponseTextTask;
  userAnswer: string;
  selfCheckCheckedCount: number;
  selfAssessment: TextSelfAssessment;
  submittedAt?: string;
}): OpenResponseTextPracticeAttemptInput {
  const totalCount = params.task.selfCheckCriteria.length;
  const clampedChecked = Math.max(0, Math.min(totalCount, Math.trunc(params.selfCheckCheckedCount)));
  return {
    responseType: 'open-response',
    autoScored: false,
    passageId: params.passage.id,
    taskId: params.task.id,
    kind: params.passage.kind,
    level: params.passage.level,
    domainId: params.passage.domainId,
    userAnswer: params.userAnswer.trim(),
    submittedAt: params.submittedAt ?? new Date().toISOString(),
    selfCheckCheckedCount: clampedChecked,
    selfCheckTotalCount: totalCount,
    selfAssessment: params.selfAssessment
  };
}

function normalizeExposedIdSet(input: ExposedItemsInput): Set<string> {
  if (input instanceof Set) return new Set(input);
  if (Array.isArray(input)) return new Set(input);
  const result = new Set<string>();
  for (const [id, isExposed] of Object.entries(input)) {
    if (isExposed) result.add(id);
  }
  return result;
}

function normalizeJapaneseContent(text: string): string {
  return text.normalize('NFKC').replace(NON_CONTENT_RE, '');
}

function extractPassageJapaneseText(
  passage: Pick<LoadedTextPassage, 'kind' | 'body' | 'turns'>
): string {
  if (passage.kind === 'listening') {
    return (passage.turns ?? []).map((turn) => turn.transcript || turn.audioText || '').join('');
  }
  return passage.body ?? '';
}

function extractItemSurfaces(item: CoverageCatalogItem): string[] {
  const candidates = new Set<string>();
  const addCandidate = (value: string | undefined, allowSingleChar: boolean) => {
    if (!value) return;
    const cleaned = normalizeJapaneseContent(value);
    if (!cleaned || !JAPANESE_CHAR_RE.test(cleaned)) return;
    // Evita que caracteres aislados (1 kanji o 1 kana dentro de palabras distintas) inflen la cobertura i+1.
    if (!allowSingleChar && cleaned.length < 2) return;
    candidates.add(cleaned);
  };

  addCandidate(item.jp, false);
  addCandidate(item.form, false);
  // Evita sobrecontar una lectura monomoraica de kanji (ej. 木 -> き) o kana suelto dentro de palabras distintas
  addCandidate(item.reading, false);

  if (Array.isArray(item.writingForms)) {
    for (const wf of item.writingForms) {
      addCandidate(wf.formJp, false);
      if (wf.kanjiForm) addCandidate(wf.kanjiForm, false);
    }
  }

  return Array.from(candidates);
}

export interface PassageReadinessEvaluation {
  status: 'locked' | 'stretch' | 'comfortable';
  coveragePercent: number;
  targetItemExposed: boolean;
  uncoveredSurfaces: string[];
}

/**
 * Evalúa si un pasaje está listo para abrirse en secuencia i+1.
 * Devuelve `locked` si no alcanza el umbral mínimo o si el ítem objetivo aún no fue expuesto.
 */
export function evaluatePassageReadiness(
  coverage: LexicalCoverageResult,
  minComfortablePercent: number = COMFORTABLE_COVERAGE_THRESHOLD
): PassageReadinessEvaluation {
  const uncoveredSurfaces: string[] = [];
  if (!coverage.hasAnalyzableText) {
    return {
      status: 'locked',
      coveragePercent: 0,
      targetItemExposed: coverage.targetItemExposed,
      uncoveredSurfaces
    };
  }
  if (coverage.coveragePercent < minComfortablePercent || !coverage.targetItemExposed) {
    return {
      status: 'locked',
      coveragePercent: coverage.coveragePercent,
      targetItemExposed: coverage.targetItemExposed,
      uncoveredSurfaces
    };
  }
  return {
    status: 'comfortable',
    coveragePercent: coverage.coveragePercent,
    targetItemExposed: coverage.targetItemExposed,
    uncoveredSurfaces
  };
}

/**
 * Estima el porcentaje real de caracteres de contenido japonés del pasaje
 * cubiertos por los lemas/superficies de `exposedItemIds` (orientación i+1).
 * Nunca inventa pisos ni valores por defecto.
 */
export function computeLexicalCoverage(
  passage: Pick<LoadedTextPassage, 'kind' | 'body' | 'turns' | 'itemId'>,
  exposedItemIds: ExposedItemsInput,
  itemsSource: Iterable<CoverageCatalogItem> = catalogItems
): LexicalCoverageResult {
  const cleanText = normalizeJapaneseContent(extractPassageJapaneseText(passage));
  const totalContentChars = cleanText.length;
  const exposedSet = normalizeExposedIdSet(exposedItemIds);
  const targetItemExposed = exposedSet.has(passage.itemId);

  if (totalContentChars === 0) {
    return {
      coveragePercent: 0,
      totalContentChars: 0,
      coveredChars: 0,
      matchedSurfaces: [],
      matchedItemIds: [],
      targetItemExposed,
      hasAnalyzableText: false,
      method: 'exposed-surface-match',
      readiness: 'empty'
    };
  }

  if (exposedSet.size === 0) {
    return {
      coveragePercent: 0,
      totalContentChars,
      coveredChars: 0,
      matchedSurfaces: [],
      matchedItemIds: [],
      targetItemExposed: false,
      hasAnalyzableText: true,
      method: 'exposed-surface-match',
      readiness: 'unexposed'
    };
  }

  const surfaceToItemIds = new Map<string, string[]>();
  for (const item of itemsSource) {
    if (!exposedSet.has(item.id)) continue;
    for (const surface of extractItemSurfaces(item)) {
      const list = surfaceToItemIds.get(surface);
      if (list) {
        if (!list.includes(item.id)) list.push(item.id);
      } else {
        surfaceToItemIds.set(surface, [item.id]);
      }
    }
  }

  const surfaces = Array.from(surfaceToItemIds.keys()).sort((a, b) => b.length - a.length);
  const coveredMask = new Array<boolean>(totalContentChars).fill(false);
  const matchedSurfaceSet = new Set<string>();
  const matchedItemIdSet = new Set<string>();

  for (const surface of surfaces) {
    let searchFrom = 0;
    while (searchFrom <= totalContentChars - surface.length) {
      const foundAt = cleanText.indexOf(surface, searchFrom);
      if (foundAt === -1) break;
      for (let i = foundAt; i < foundAt + surface.length; i += 1) {
        coveredMask[i] = true;
      }
      matchedSurfaceSet.add(surface);
      for (const id of surfaceToItemIds.get(surface) ?? []) {
        matchedItemIdSet.add(id);
      }
      searchFrom = foundAt + 1;
    }
  }

  const coveredChars = coveredMask.reduce((acc, flag) => acc + (flag ? 1 : 0), 0);
  const coveragePercent = Math.round((coveredChars / totalContentChars) * 100);
  const readiness: TextLexicalReadiness =
    coveragePercent === 0
      ? 'unexposed'
      : coveragePercent >= COMFORTABLE_COVERAGE_THRESHOLD
        ? 'comfortable'
        : 'stretch';

  return {
    coveragePercent,
    totalContentChars,
    coveredChars,
    matchedSurfaces: Array.from(matchedSurfaceSet),
    matchedItemIds: Array.from(matchedItemIdSet),
    targetItemExposed,
    hasAnalyzableText: true,
    method: 'exposed-surface-match',
    readiness
  };
}
