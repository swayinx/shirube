import generated from './teaching-index.generated.json';

export type TeachingIndexReview =
  | { status: 'draft'; note: string }
  | { status: 'approved'; reviewer: string; reviewedAt: string; scope: Array<'teaching'|'sources'>; note?: string };
export type TeachingIndexStep = { id: string; introducedObjectiveIds: string[] };
export type TeachingPlanIndex = {
  lessonId: string;
  steps: TeachingIndexStep[];
  review: TeachingIndexReview;
  publicationIssues: string[];
  publicationReady: boolean;
};

type GeneratedPlan = Omit<TeachingPlanIndex, 'publicationReady'|'publicationIssues'> & { publicationIssueIndices?: number[]; publicationIssues?: string[] };
type GeneratedIndex = { lessonIds: string[]; reviewLessonIds: string[]; publicationIssueStrings: string[]; plans: GeneratedPlan[] };
const data = generated as GeneratedIndex;
const knownLessons = new Set(data.lessonIds);
const reviewLessons = new Set(data.reviewLessonIds);
const plans = new Map<string, Omit<TeachingPlanIndex, 'publicationReady'>>(
  data.plans.map(({ publicationIssueIndices, publicationIssues: legacyPublicationIssues, ...plan }) => [plan.lessonId, {
    ...plan,
    publicationIssues: publicationIssueIndices === undefined ? legacyPublicationIssues ?? [] : publicationIssueIndices.map(index => {
      const value = data.publicationIssueStrings[index];
      if (typeof value !== 'string') throw new RangeError(`Unknown publication issue index for ${plan.lessonId}`);
      return value;
    }),
  }]),
);

/** Índice síncrono para cursores de sesión: omite párrafos, ejemplos y fuentes. */
export function teachingIndexForLesson(lessonId: string): TeachingPlanIndex | undefined {
  const plan = plans.get(lessonId);
  return plan ? { ...plan, publicationReady: plan.publicationIssues.length === 0 } : undefined;
}

/** Gate síncrono de publicación derivado del validador completo de teaching.ts. */
export function teachingPublicationIssuesFromIndex(lessonId: string): string[] {
  if (!knownLessons.has(lessonId)) return ['La actividad no existe en el catálogo.'];
  if (reviewLessons.has(lessonId)) return [];
  return plans.get(lessonId)?.publicationIssues ?? ['Falta un plan de enseñanza para esta actividad.'];
}

export const teachingIndexSourceHashes = {
  fundamentalsBatch: generated.sourceSha256,
  teachingSource: generated.teachingSourceSha256,
};
