import { teachingIndex as generated } from './course-shards';
import { lessons, objectives, reviewLessonIds } from './catalog-runtime';

export type TeachingIndexReview =
  | { status: 'draft'; note: string }
  | { status: 'approved'; reviewer: string; reviewedAt: string; scope: Array<'teaching'|'sources'>; note?: string };
export type TeachingIndexStep = { id: string; introducedObjectiveIds: string[]; legacyStepIds?: string[]; previousRevisions?: Array<{ id: string; introducedObjectiveIds: string[] }> };
export type TeachingPlanIndex = {
  lessonId: string;
  steps: TeachingIndexStep[];
  previousIntroducedObjectiveIds?: string[];
  review: TeachingIndexReview;
  publicationIssues: string[];
  publicationReady: boolean;
};

type GeneratedPlan = [lessonIndex: number, steps: Array<[id: string, introducedObjectiveIndices: number[], legacyStepIds?: string[], previousRevisions?: Array<[id: string, objectiveIndices: number[]]>]>, reviewIndex: number, publicationIssueIndices: number[], previousIntroducedObjectiveIndices?: number[]];
type GeneratedIndex = { publicationIssueStrings: string[]; reviewRecords?: TeachingIndexReview[]; plans: Array<GeneratedPlan | (Omit<TeachingPlanIndex, 'publicationReady'> & { publicationIssueIndices?: number[] })> };
const data = generated as unknown as GeneratedIndex;
const knownLessons = new Set(lessons.map(lesson => lesson.id));
const reviewLessons = new Set(reviewLessonIds);
const plans = new Map<string, Omit<TeachingPlanIndex, 'publicationReady'>>(
  data.plans.map(value => {
    if (!Array.isArray(value)) {
      const { publicationIssueIndices, publicationIssues: legacyPublicationIssues, ...plan } = value;
      return [plan.lessonId, {
        ...plan,
        publicationIssues: publicationIssueIndices === undefined ? legacyPublicationIssues ?? [] : publicationIssueIndices.map(index => {
          const issue = data.publicationIssueStrings[index];
          if (typeof issue !== 'string') throw new RangeError(`Unknown publication issue index for ${plan.lessonId}`);
          return issue;
        }),
      }];
    }
    const [lessonIndex, compactSteps, reviewIndex, publicationIssueIndices, previousIntroducedObjectiveIndices] = value;
    const lessonId = lessons[lessonIndex]?.id;
    const review = data.reviewRecords?.[reviewIndex];
    if (!lessonId || !review) throw new RangeError('Invalid compact teaching plan reference.');
    const steps = compactSteps.map(([encodedId, objectiveIndices, legacyStepIds, previousRevisions]) => {
      const id = encodedId.startsWith('~') ? `teach.${lessonId}.${encodedId.slice(1)}` : encodedId;
      const introducedObjectiveIds = objectiveIndices.map(index => {
        const objectiveId = objectives[index]?.id;
        if (!objectiveId) throw new RangeError(`Unknown objective index in teaching plan ${lessonId}`);
        return objectiveId;
      });
      const revisions = previousRevisions?.map(([revisionId, indices]) => ({ id: revisionId, introducedObjectiveIds: indices.map(index => objectives[index]?.id).filter((id): id is string => !!id) }));
      return { id, introducedObjectiveIds, ...(legacyStepIds?.length ? { legacyStepIds } : {}), ...(revisions?.length ? { previousRevisions: revisions } : {}) };
    });
    return [lessonId, {
      lessonId, steps, review,
      ...(previousIntroducedObjectiveIndices !== undefined ? { previousIntroducedObjectiveIds: previousIntroducedObjectiveIndices.map(index => objectives[index]?.id).filter((id): id is string => !!id) } : {}),
      publicationIssues: publicationIssueIndices.map(index => {
      const value = data.publicationIssueStrings[index];
      if (typeof value !== 'string') throw new RangeError(`Unknown publication issue index for ${lessonId}`);
      return value;
      }),
    }];
  }),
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
