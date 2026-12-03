import reviewPolicy from './review-policy.json';
import { shortAnswerResponseSupported } from './response-contract';
import type { DidacticUnit, Item, Lesson, Objective, Task } from './catalog';

type ReviewTaskKind = Task['kind'];
type ReviewPolicyLegacyConfig = {
  supportedDimensions?: Record<Objective['dimension'], ReviewTaskKind>;
  supportedModalities?: Record<Objective['dimension'], Objective['modality']>;
  responseSpecs?: Record<Objective['dimension'], Task['responseSpec']>;
  unsupportedReviewExemptions?: Objective['dimension'][];
};
const legacyReviewPolicy = reviewPolicy as unknown as ReviewPolicyLegacyConfig;
const supportedDimensions = (legacyReviewPolicy.supportedDimensions ?? {
  'kana-decoding': 'reading',
  'written-form-production': 'writing',
  'lexical-meaning-retrieval': 'meaning',
  'kana-structure-retrieval': 'short-answer',
  'written-structure-retrieval': 'short-answer',
  'listening-comprehension': 'short-answer'
}) as Record<Objective['dimension'], ReviewTaskKind>;
const supportedModalities = (legacyReviewPolicy.supportedModalities ?? {
  'kana-decoding': 'reading',
  'written-form-production': 'written-production',
  'lexical-meaning-retrieval': 'reading',
  'kana-structure-retrieval': 'reading',
  'written-structure-retrieval': 'written-production',
  'listening-comprehension': 'listening'
}) as Record<Objective['dimension'], Objective['modality']>;
const responseSpecs = (legacyReviewPolicy.responseSpecs ?? {
  'kana-decoding': { input: 'keyboard', language: 'ja', system: 'romaji' },
  'written-form-production': { input: 'keyboard', language: 'ja', system: 'hiragana' },
  'lexical-meaning-retrieval': { input: 'keyboard', language: 'es', system: 'free-text' },
  'kana-structure-retrieval': { input: 'keyboard', language: 'ja', system: 'hiragana' },
  'written-structure-retrieval': { input: 'keyboard', language: 'ja', system: 'hiragana' },
  'listening-comprehension': { input: 'keyboard', language: 'es', system: 'free-text' }
}) as Record<Objective['dimension'], Task['responseSpec']>;
const unsupportedReviewExemptions = new Set<Objective['dimension']>(
  legacyReviewPolicy.unsupportedReviewExemptions ?? (['inferential-comprehension', 'register-production'] as Objective['dimension'][])
);
const compatibleResponse = (kind: ReviewTaskKind, response: Task['responseSpec'], objective: Objective) => response.input === 'keyboard' && (
  kind === 'short-answer' ? shortAnswerResponseSupported(response, objective.dimension === 'written-structure-retrieval')
    : kind === 'reading' ? response.language === 'ja' && response.system === 'romaji'
    : kind === 'meaning' ? response.language === 'es' && response.system === 'free-text'
      : response.language === 'ja' && (response.system === 'hiragana' || response.system === 'katakana')
);

/** Crea bancos por unidad y una cola transversal; el orden de objectives fija sus cursores Session v1. */
export function buildUnitReviews(
  units: readonly Pick<DidacticUnit, 'id'|'title'|'payloadLoading'>[],
  lessons: readonly Lesson[],
  objectives: readonly Objective[],
  items: readonly Item[],
): Lesson[] {
  const itemById = new Map(items.map(item => [item.id, item]));
  const curricularTasks = lessons.flatMap(lesson => lesson.tasks);
  const reviewTaskFor = (objective: Objective) => {
    const kind = supportedDimensions[objective.dimension];
    const item = itemById.get(objective.itemId);
    if (!kind || !item || objective.modality !== supportedModalities[objective.dimension]) return undefined;
    const declaredTask = curricularTasks.find(task => task.objectiveId === objective.id && task.kind === kind);
    const responseSpec = declaredTask?.responseSpec ?? responseSpecs[objective.dimension];
    if (!responseSpec || !compatibleResponse(kind, responseSpec, objective)) return undefined;
    return {
      item,
      task: {
        id: `review.${objective.id}`,
        itemId: objective.itemId,
        kind,
        mode: 'review' as const,
        objectiveId: objective.id,
        responseSpec,
        ...(declaredTask?.prompt ? { prompt: declaredTask.prompt } : {}),
        ...(declaredTask?.stimulus ? { stimulus: declaredTask.stimulus } : {}),
        ...(declaredTask?.kind === 'short-answer' ? { acceptedAnswers: declaredTask.acceptedAnswers } : {}),
        ...(declaredTask?.evidenceRevision !== undefined ? { evidenceRevision: declaredTask.evidenceRevision } : {}),
        ...(declaredTask?.payloadLoading === 'deferred' ? { payloadLoading: 'deferred' as const } : {}),
      } satisfies Task,
    };
  };
  const collect = (entries: readonly Objective[]) => entries.flatMap(objective => {
    const generated = reviewTaskFor(objective);
    return generated ? [{ objective, ...generated }] : [];
  });

  const unitBanks = units.map(unit => {
    const unitObjectives = objectives.filter(objective => objective.unitId === unit.id);
    const supported = collect(unitObjectives);
    if (unitObjectives.some(objective => !unsupportedReviewExemptions.has(objective.dimension)) && supported.length === 0) {
      throw new RangeError(`No review tasks are supported for unit ${unit.id}`);
    }
    return {
      id: `review.unit.${unit.id}`,
      reference: 'Repaso por objetivos',
      title: `Repaso · ${unit.title}`,
      description: 'Recuperación escrita de objetivos presentados, filtrada por tarea y sus requisitos observados.',
      intro: '',
      note: '',
      introducedObjectiveIds: [],
      coverTone: 'review' as const,
      items: [...new Map(supported.map(entry => [entry.item.id, entry.item])).values()],
      tasks: supported.map(entry => ({ ...entry.task, id: `review.${entry.objective.id}` })),
      reviewForUnitId: unit.id,
      ...(unit.payloadLoading ? { payloadLoading: unit.payloadLoading } : {}),
      review: true,
    } satisfies Lesson;
  });

  const allSupported = collect(objectives);
  if (objectives.some(objective => !unsupportedReviewExemptions.has(objective.dimension)) && allSupported.length === 0) throw new RangeError('No review tasks are supported for the global bank');
  const globalBank: Lesson & { reviewBank: boolean } = {
    id: 'review.all-introduced',
    reference: 'Repaso transversal',
    title: 'Mezcla de objetivos presentados',
    description: 'Recuperación escrita voluntaria de objetivos elegibles de distintas unidades.',
    intro: '',
    note: '',
    introducedObjectiveIds: [],
    coverTone: 'review',
    items: [...new Map(allSupported.map(entry => [entry.item.id, entry.item])).values()],
    tasks: allSupported.map(entry => ({ ...entry.task, id: `review.all.${entry.objective.id}`, ...(entry.task.payloadLoading === 'deferred' ? { payloadLoading: 'deferred' as const } : {}) })),
    reviewBank: true,
    review: true,
  };
  return [...unitBanks, globalBank];
}
