import { didacticUnits, itemFor, lessons, objectives, type Lesson, type Modality, type ModalityRequirement, type ObjectiveDimension } from './catalog-runtime';
import { evaluateAttempt, independent, type Attempt, type Session } from './session';

export type ObjectiveEvidence = {
  objectiveId: string;
  itemId: string;
  form: string;
  correct: number;
  total: number;
  percent: number | null;
  helped: number;
  redirected: number;
  wrong: number;
  omitted: number;
};
export type EvidenceRow = {
  modality: Modality;
  dimension: ObjectiveDimension;
  objectives: ObjectiveEvidence[];
  correct: number;
  total: number;
  percent: number | null;
  coveredObjectives: number;
  totalObjectives: number;
  helped: number;
  redirected: number;
  wrong: number;
  omitted: number;
};
export type UnitEvidence = {
  unitId: string;
  rows: EvidenceRow[];
  notEvaluated: Array<{ modality: Modality; basis: string }>;
};

type Counts = Pick<ObjectiveEvidence, 'correct'|'total'|'helped'|'redirected'|'wrong'|'omitted'>;
const emptyCounts = (): Counts => ({ correct: 0, total: 0, helped: 0, redirected: 0, wrong: 0, omitted: 0 });
const percent = ({ correct, total }: Counts) => total ? correct / total * 100 : null;

function evidenceForObjectiveSet(objectiveIds: readonly string[], session: Pick<Session, 'attempts'>): EvidenceRow[] {
  const objectiveById = new Map(objectives.map(objective => [objective.id, objective]));
  const selected = [...new Set(objectiveIds)];
  const unitObjectives = selected.map(id => {
    const objective = objectiveById.get(id);
    if (!objective) throw new RangeError(`Unknown objective: ${id}`);
    return objective;
  });
  const objectiveSet = new Set(selected);
  const tasks = new Map<string, { objectiveId: string; itemId: string }>();
  for (const lesson of lessons) for (const task of lesson.tasks) {
    tasks.set(`${lesson.id}\u0000${task.id}`, { objectiveId: task.objectiveId, itemId: task.itemId });
  }

  // Los intentos son append-only: el orden del arreglo registra el orden de ocurrencia.
  // `at` conserva la fecha real, pero un reloj local puede retroceder y no ordena intentos.
  const first = new Map<string, Attempt>();
  for (const attempt of session.attempts) {
    const identity = `${attempt.lessonId}\u0000${attempt.taskId}`;
    const task = tasks.get(identity);
    const objectiveId = attempt.objectiveId ?? task?.objectiveId;
    if (!task || task.itemId !== attempt.itemId || !objectiveById.has(objectiveId!) || !objectiveSet.has(objectiveId!) || !Number.isSafeInteger(attempt.round) || attempt.round < 0 || !Number.isFinite(Date.parse(attempt.at))) continue;
    const key = `${identity}\u0000${attempt.round}`;
    if (!first.has(key)) first.set(key, attempt);
  }

  const statsByObjective = new Map<string, Counts>(unitObjectives.map(objective => [objective.id, emptyCounts()]));
  for (const attempt of first.values()) {
    const task = tasks.get(`${attempt.lessonId}\u0000${attempt.taskId}`)!;
    const objectiveId = attempt.objectiveId ?? task.objectiveId;
    const stats = statsByObjective.get(objectiveId)!;
    const evaluated = evaluateAttempt(attempt);
    if (evaluated.outcome === 'submitted-for-review') continue;
    if (evaluated.outcome === 'redirected' || evaluated.diagnosis === 'target-mismatch') {
      stats.redirected++;
    } else if (!independent(evaluated)) {
      stats.helped++;
    } else {
      stats.total++;
      if (evaluated.outcome === 'correct') stats.correct++;
      else if (evaluated.outcome === 'wrong') stats.wrong++;
      else stats.omitted++;
    }
  }

  const grouped = new Map<string, typeof unitObjectives>();
  for (const objective of unitObjectives) {
    const key = `${objective.modality}\u0000${objective.dimension}`;
    grouped.set(key, [...(grouped.get(key) ?? []), objective]);
  }
  const rows: EvidenceRow[] = [...grouped.values()].map(group => {
    const objectiveRows = group.map(objective => {
      const item = itemFor(objective.itemId);
      const counts = statsByObjective.get(objective.id)!;
      return { objectiveId: objective.id, itemId: objective.itemId, form: item.form, ...counts, percent: percent(counts) };
    });
    const sum = objectiveRows.reduce((total, row) => {
      for (const key of ['correct','total','helped','redirected','wrong','omitted'] as const) total[key] += row[key];
      return total;
    }, emptyCounts());
    return {
      modality: group[0].modality, dimension: group[0].dimension, objectives: objectiveRows,
      ...sum, percent: percent(sum), coveredObjectives: objectiveRows.filter(row => row.total > 0).length,
      totalObjectives: objectiveRows.length,
    };
  });

  return rows;
}

/** Descriptive evidence for explicit objectives, including review tasks that retain their objectiveId. */
export function evidenceForObjectives(objectiveIds: readonly string[], session: Pick<Session, 'attempts'>): EvidenceRow[] {
  return evidenceForObjectiveSet(objectiveIds, session);
}

/** Evidence for this lesson's objectives, including attempts in other activities and reviews. */
export function evidenceForLesson(lesson: Lesson, session: Pick<Session, 'attempts'>): EvidenceRow[] {
  const ids = lesson.review
    ? lesson.tasks.map(task => task.objectiveId)
    : [...lesson.introducedObjectiveIds, ...lesson.tasks.map(task => task.objectiveId)];
  return evidenceForObjectiveSet(ids, session);
}

/** Proyecta solo evidencia de los objetivos explícitos de una unidad. Los repasos se incluyen por objectiveId. */
export function evidenceForUnit(unitId: string, session: Session, requirements: ModalityRequirement[]): UnitEvidence {
  const unit = didacticUnits.find(candidate => candidate.id === unitId);
  if (!unit) throw new RangeError(`Unknown didactic unit: ${unitId}`);
  return {
    unitId,
    rows: evidenceForObjectives([...unit.objectiveIds, ...(unit.supportObjectiveIds ?? [])], session),
    notEvaluated: requirements.filter(requirement => requirement.status !== 'present-demo')
      .map(({ modality, basis }) => ({ modality, basis })),
  };
}
