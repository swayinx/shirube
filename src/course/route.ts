import {
  didacticUnits,
  itemFor,
  lessonFor,
  objectiveFor,
  type DidacticPart,
  type DidacticUnit,
  type Item,
  type Lesson
} from './catalog';
import {
  evaluateLessonEligibility,
  evaluateObjectiveEligibility,
  type EligibilityStatus
} from './eligibility';
import { independent, type Session } from './session';

export interface RoutePartSummary {
  part: DidacticPart;
  lesson: Lesson;
  status: EligibilityStatus;
  reason: string;
  items: Item[];
  introducedCount: number;
  independentCount: number;
  totalCount: number;
  isCurrent: boolean;
}

export interface RouteUnitSummary {
  unit: DidacticUnit;
  status: EligibilityStatus;
  parts: RoutePartSummary[];
  independentCount: number;
  totalCount: number;
  masteredObjectivesCount: number;
  totalObjectivesCount: number;
}

export function buildCourseRoute(session: Session): RouteUnitSummary[] {
  return didacticUnits.map((unit) => {
    const partSummaries: RoutePartSummary[] = unit.parts
      .map((part) => {
        const lesson = lessonFor(part.lessonId);
        if (!lesson) return null;
        const eligibility = evaluateLessonEligibility(session, lesson);
        const partItems = part.itemIds
          .map((id) => itemFor(id))
          .filter((item): item is Item => Boolean(item));

        const introducedCount = partItems.filter(
          (it) =>
            session.presentations.some((p) => p.itemId === it.id) ||
            session.attempts.some((a) => a.itemId === it.id)
        ).length;

        const independentCount = partItems.filter((it) =>
          session.attempts.some((a) => a.itemId === it.id && independent(a))
        ).length;

        return {
          part,
          lesson,
          status: eligibility.status,
          reason: eligibility.reason,
          items: partItems,
          introducedCount,
          independentCount,
          totalCount: partItems.length,
          isCurrent: session.currentLessonId === lesson.id
        };
      })
      .filter((p): p is RoutePartSummary => Boolean(p));

    const totalCount = partSummaries.reduce((acc, p) => acc + p.totalCount, 0);
    const independentCount = partSummaries.reduce((acc, p) => acc + p.independentCount, 0);

    const allObjectiveIds = Array.from(
      new Set(unit.parts.flatMap((part) => part.objectiveIds))
    );
    const masteredObjectivesCount = allObjectiveIds.filter((objId) => {
      const realObj = objectiveFor(objId);
      if (realObj) {
        return evaluateObjectiveEligibility(session, realObj).status === 'mastered';
      }
      const lesson = partSummaries.find((p) => p.part.objectiveIds.includes(objId))?.lesson;
      if (!lesson) return false;
      const obj = {
        id: objId,
        title: objId,
        summary: '',
        stage: unit.stage,
        modality: 'reading' as const,
        unitId: unit.id,
        subunitId: '',
        lessonId: lesson.id,
        itemIds: lesson.itemIds,
        prerequisiteObjectiveIds: [],
        editorialRefs: []
      };
      return evaluateObjectiveEligibility(session, obj).status === 'mastered';
    }).length;

    let status: EligibilityStatus = 'locked';
    if (partSummaries.every((p) => p.status === 'mastered')) {
      status = 'mastered';
    } else if (partSummaries.some((p) => p.status === 'in_progress')) {
      status = 'in_progress';
    } else if (partSummaries.some((p) => p.status === 'ready')) {
      status = 'ready';
    }

    return {
      unit,
      status,
      parts: partSummaries,
      independentCount,
      totalCount,
      masteredObjectivesCount,
      totalObjectivesCount: allObjectiveIds.length
    };
  });
}
