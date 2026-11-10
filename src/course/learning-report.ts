import { items, objectives, itemFor, lessonFor } from './catalog';
import { evaluateObjectiveEligibility, itemMasterySummary } from './eligibility';
import { independent, type Attempt, type Session } from './session';

export interface LearningHistoryReport {
  totalAttempts: number;
  independentSuccesses: number;
  assistedSuccesses: number;
  incorrectAttempts: number;
  introducedItemsCount: number;
  consolidatedItemsCount: number;
  totalCatalogItemsCount: number;
  objectivesSummary: Array<{
    id: string;
    title: string;
    stage: string;
    modality: string;
    status: string;
    reason: string;
    independentSuccessCount: number;
    distinctItemsPracticed: number;
    totalItems: number;
  }>;
  itemsBreakdown: Array<{
    itemId: string;
    jp: string;
    romaji: string;
    meaning?: string;
    stage: string;
    status: 'unseen' | 'introduced' | 'practicing' | 'consolidated';
    attempts: number;
    independentHits: number;
    assistedHits: number;
  }>;
  recentAttempts: Array<{
    attempt: Attempt;
    itemLabel: string;
    lessonTitle: string;
    outcomeLabel: string;
  }>;
}

export function buildLearningReport(session: Session): LearningHistoryReport {
  const independentSuccesses = session.attempts.filter(independent).length;
  const assistedSuccesses = session.attempts.filter(
    (a) => a.correct && (a.assisted || a.correction)
  ).length;
  const incorrectAttempts = session.attempts.filter((a) => !a.correct).length;

  const itemsBreakdown = items.map((item) => {
    const summary = itemMasterySummary(session, item.id);
    return {
      itemId: item.id,
      jp: item.jp,
      romaji: item.romaji,
      meaning: item.meaning,
      stage: item.stage ?? 'Fundamentos',
      status: summary.status,
      attempts: summary.attempts,
      independentHits: summary.independentHits,
      assistedHits: summary.assistedHits
    };
  });

  const introducedItemsCount = itemsBreakdown.filter((i) => i.status !== 'unseen').length;
  const consolidatedItemsCount = itemsBreakdown.filter((i) => i.status === 'consolidated').length;

  const objectivesSummary = objectives.map((obj) => {
    const el = evaluateObjectiveEligibility(session, obj);
    return {
      id: obj.id,
      title: obj.title,
      stage: obj.stage,
      modality: obj.modality,
      status: el.status,
      reason: el.reason,
      independentSuccessCount: el.independentSuccessCount,
      distinctItemsPracticed: el.distinctItemsPracticed,
      totalItems: el.totalItems
    };
  });

  const recentAttempts = [...session.attempts]
    .reverse()
    .slice(0, 25)
    .map((attempt) => {
      const item = itemFor(attempt.itemId);
      const lesson = lessonFor(attempt.lessonId);
      let outcomeLabel = 'Por reforzar';
      if (independent(attempt)) {
        outcomeLabel = 'Independiente (sin pistas)';
      } else if (attempt.correct && attempt.assisted) {
        outcomeLabel = 'Con pista / apoyo';
      } else if (attempt.correct && attempt.correction) {
        outcomeLabel = 'Corrección guiada';
      }

      return {
        attempt,
        itemLabel: item
          ? item.meaning
            ? `${item.jp} (${item.meaning})`
            : `${item.jp} (${item.romaji})`
          : attempt.itemId,
        lessonTitle: lesson ? `${lesson.code} · ${lesson.title}` : attempt.lessonId,
        outcomeLabel
      };
    });

  return {
    totalAttempts: session.attempts.length,
    independentSuccesses,
    assistedSuccesses,
    incorrectAttempts,
    introducedItemsCount,
    consolidatedItemsCount,
    totalCatalogItemsCount: items.length,
    objectivesSummary,
    itemsBreakdown,
    recentAttempts
  };
}
