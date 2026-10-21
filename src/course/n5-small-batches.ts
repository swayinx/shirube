import numbers from './n5-numbers-prices-batch.json';
import time from './n5-time-agenda-batch.json';
import counters from './n5-counters-batch.json';
import journeys from './n5-journeys-action-place-batch.json';
import type { DidacticUnit, Item, Lesson, Objective, Task } from './catalog';
import type { TeachingPlan } from './teaching';

const bundles = [numbers, time, journeys];

function partCoverage(editorialId: string, sourceLessons: readonly { id: string; editorialId?: string; tasks: readonly { objectiveId?: string; mode: string }[] }[], sourceObjectives: readonly { id: string; editorialId?: string }[]) {
  const objectiveIds = new Set(sourceObjectives.filter(objective => objective.editorialId === editorialId).map(objective => objective.id));
  const lessons = sourceLessons.filter(lesson => lesson.editorialId === editorialId || lesson.tasks.some(task => objectiveIds.has(task.objectiveId ?? '')));
  const independentTasks = lessons.flatMap(lesson => lesson.tasks).filter(task => task.mode === 'independent' && objectiveIds.has(task.objectiveId ?? '')).length;
  return { lessonIds: lessons.map(lesson => lesson.id), independentTasks, status: independentTasks >= 2 ? 'implemented' as const : lessons.length ? 'partial' as const : 'planned' as const };
}

export function buildN5SmallBatches(baseItems: Item[] = [], baseObjectives: Objective[] = []) {
  const items: Item[] = bundles.flatMap(source => source.items.map(item => ({ ...item, review: item.review as Item['review'] })));
  const itemById = new Map(items.map(item => [item.id, item]));
  const objectives: Objective[] = bundles.flatMap(source => source.objectives.map(sourceObjective => {
    const objective = sourceObjective as Objective;
    const objectiveDependencies = (sourceObjective as typeof sourceObjective & { objectiveDependencies?: string[] }).objectiveDependencies ?? [];
    return {
    ...objective,
    prerequisites: [...objective.prerequisites, ...objectiveDependencies.map(objectiveId => ({
      objectiveId, modality: 'written-production' as const, relation: 'independent-recall' as const,
      reason: 'Recupera primero el cardinal correspondiente antes de producir su precio con 円.',
    }))] as Objective['prerequisites'],
    review: objective.review as Objective['review'],
  } satisfies Objective; }));
  const lessons: Lesson[] = bundles.flatMap(source => source.lessons.map(lesson => {
    const plan = source.teachingPlans.find(value => value.lessonId === lesson.id);
    const taughtItemIds = [...new Set([...lesson.itemIds, ...(plan?.steps ?? []).flatMap(step => step.itemIds)])];
    return ({
    id: lesson.id, reference: lesson.editorialId, title: lesson.title, description: lesson.description,
    intro: lesson.intro, note: lesson.note, coverTone: 'application', coverStatus: 'pending-selection',
    introducedObjectiveIds: [...new Set((plan?.steps ?? []).flatMap(step => step.introducedObjectiveIds))],
    items: taughtItemIds.map(id => { const item = itemById.get(id); if (!item) throw new RangeError(`Unknown N5 small-batch item: ${id}`); return item; }),
    tasks: lesson.tasks.map(task => ({ id: task.id, itemId: task.itemId, kind: task.kind as Task['kind'], mode: task.mode as Task['mode'], objectiveId: task.objectiveId, responseSpec: task.responseSpec as Task['responseSpec'], prompt: task.prompt, stimulus: task.stimulus, acceptedAnswers: task.acceptedAnswers })),
  }); }));
  const units: DidacticUnit[] = bundles.flatMap(source => source.units.map(unit => ({
    id: unit.id, title: unit.title, description: unit.scope, coverTone: 'application', status: 'draft',
    editorialIds: unit.editorialIds,
    parts: unit.editorialIds.map(editorialId => {
      const coverage = partCoverage(editorialId, source.lessons, source.objectives);
      return {
        id: `part.${editorialId.toLowerCase().replaceAll('.', '-')}`,
        editorialId, sourceHref: `temario-02-n5-n4.md#${editorialId.split('.').slice(0, 2).join('-')}`,
        scope: source.scope.included.filter(entry => entry.includes(editorialId)).join(' ') || unit.scope,
        status: coverage.status, lessonIds: coverage.lessonIds,
      };
    }),
    lessons: unit.lessons, objectiveIds: source.objectives.filter(objective => unit.editorialIds.includes(objective.editorialId)).map(objective => objective.id),
    cover: { status: 'pending-selection', unique: true, note: 'Portada propia pendiente de selección; derechos y revisión humana pendientes, sin relleno.' },
    review: { status: 'draft', note: 'Contenido parcial; revisión humana, medios y derechos pendientes.' },
    requirements: (source.modalityRequirements ?? []).map(({ modality, status, note }) => ({
      modality: modality as DidacticUnit['requirements'][number]['modality'],
      status: status as DidacticUnit['requirements'][number]['status'],
      basis: note,
    })),
  })));
  const counterItems: Item[] = counters.coverage.filter((row, index, all) => all.findIndex(value => value.itemId === row.itemId) === index).map(row => {
    const task = counters.tasks.find(value => value.id === row.taskIds[0])!;
    return { id: row.itemId, form: task.answer, reading: task.answer, meaning: row.target, context: row.referents[0], source: 'source.jpf.marugoto.starter.wordbook', review: { status: 'draft', note: 'Revisión lingüística, alcance y fuente pendientes.' } };
  });
  const counterObjectives: Objective[] = counters.coverage.filter((row, index, all) => all.findIndex(value => value.objectiveId === row.objectiveId) === index).map(row => {
    const item = counterItems.find(value => value.id === row.itemId)!;
    const units: string[] = [];
    for (const char of [...item.form]) {
      if (!/[\u3041-\u3096]/u.test(char)) continue;
      if (/[ゃゅょ]/u.test(char)) { units[units.length - 1] += char; continue; }
      units.push(char);
    }
    const prerequisites = [...new Set(units)].map(char => {
      if (char === 'っ') {
        const sokuon = baseObjectives.find(value => value.id === 'obj.pattern.f07.tsusmall.kana-structure-retrieval');
        if (sokuon) return { objectiveId: sokuon.id, modality: 'reading' as const, relation: 'independent-recall' as const, reason: 'Reconoce el sokuon っ incluido en la forma escrita.' };
      }
      const canonical = baseItems.find(value => value.id.startsWith('kana.') && value.form === char);
      const objective = canonical && baseObjectives.find(value => value.itemId === canonical.id && value.dimension === 'kana-decoding');
      if (!objective && baseItems.length) throw new RangeError(`Missing canonical kana prerequisite ${char} for ${row.objectiveId}`);
      if (!objective) return null;
      return { objectiveId: objective.id, modality: 'reading' as const, relation: 'independent-recall' as const, reason: `Decodifica el kana ${char} que aparece en la respuesta escrita.` };
    }).filter((value): value is NonNullable<typeof value> => value !== null);
    return { id: row.objectiveId, itemId: row.itemId, unitId: 'ud.n5.counters', modality: 'written-production', dimension: 'written-structure-retrieval', status: 'draft', prerequisites, review: { status: 'draft', note: 'Objetivo, requisitos y fuente requieren revisión humana.' } };
  });
  const counterLessons: Lesson[] = counters.editorialIds.map(editorialId => {
    const id = `lesson.n5counter.${editorialId.toLowerCase().replaceAll('.', '-')}`;
    const rows = counters.coverage.filter(row => row.editorialId === editorialId);
    const rowTasks = new Set(rows.flatMap(row => row.taskIds));
    return { id, reference: editorialId, title: `N5 · ${editorialId} · Contadores`, description: `Selección parcial de contadores de ${editorialId}.`, intro: 'Estudia cada forma antes de recuperarla.', note: 'Una respuesta por tarea; hiragana por teclado.', coverTone: 'application', coverStatus: 'pending-selection', payloadLoading: 'deferred', introducedObjectiveIds: [...new Set(rows.map(row => row.objectiveId))], items: [...new Set(rows.map(row => row.itemId))].map(itemId => counterItems.find(item => item.id === itemId)!), tasks: counters.tasks.filter(task => rowTasks.has(task.id)).map(task => ({ id: task.id, itemId: task.itemId, kind: task.kind as Task['kind'], mode: task.mode as Task['mode'], objectiveId: task.objectiveId, responseSpec: task.responseSpec as Task['responseSpec'], prompt: task.prompt, stimulus: task.stimulus, acceptedAnswers: task.acceptedAnswers })) };
  });
  const counterUnit: DidacticUnit = { id: 'ud.n5.counters', title: 'Contadores · selección inicial', description: 'Práctica parcial de contadores y formas irregulares seleccionadas.', coverTone: 'application', status: 'draft', editorialIds: counters.editorialIds, parts: counters.editorialIds.map(editorialId => { const taskIds = new Set(counters.coverage.filter(row => row.editorialId === editorialId).flatMap(row => row.taskIds)); const independentTasks = counters.tasks.filter(task => taskIds.has(task.id) && task.mode === 'independent').length; return { id: `part.${editorialId.toLowerCase().replaceAll('.', '-')}`, editorialId, sourceHref: `temario-02-n5-n4.md#${editorialId.split('.').slice(0, 2).join('-')}`, scope: counters.scope.included.find(value => value.includes(editorialId)) ?? 'Selección de tareas escritas.', status: independentTasks >= 2 ? 'implemented' : 'partial', lessonIds: counterLessons.filter(lesson => lesson.reference === editorialId).map(lesson => lesson.id) }; }), lessons: counterLessons.map(lesson => lesson.id), objectiveIds: counterObjectives.map(objective => objective.id), cover: { status: 'pending-selection', unique: true, note: 'Portada propia pendiente; sin relleno. Derechos y revisión pendientes.' }, review: { status: 'draft', note: 'Revisión humana, alcance y derechos pendientes.' }, requirements: [
    { modality: 'reading', status: 'not-applicable', basis: 'No se pregunta lectura kana aislada; esta aparece como prerequisito.' },
    { modality: 'listening', status: 'not-applicable', basis: 'No se enseña ni evalúa escucha.' },
    { modality: 'keyboard', status: 'proposed', basis: 'El teclado es entrada de producción escrita, no dimensión evaluada.' },
    { modality: 'handwriting', status: 'not-applicable', basis: 'No se evalúa escritura manual.' },
    { modality: 'written-production', status: 'present-demo', basis: 'Recuperación escrita en hiragana por teclado; borrador parcial.' },
    { modality: 'speaking', status: 'not-applicable', basis: 'No se enseña ni evalúa habla/pronunciación.' },
  ] };
  const counterTeaching: TeachingPlan[] = counterLessons.map(lesson => ({ lessonId: lesson.id, review: { status: 'draft', note: 'Enseñanza pendiente de revisión humana.' }, sourceRefs: counters.sources.filter(source => source.id === 'marugoto-starter-a1-wordbook').map(source => ({ id: source.id, title: source.title, url: source.url, accessedAt: source.accessed, claims: [source.supports] })), steps: counters.coverage.filter(row => row.editorialId === lesson.reference).map(row => {
    const task = counters.tasks.find(candidate => row.taskIds.includes(candidate.id));
    if (!task) throw new RangeError(`Missing teaching task for ${row.teachingId}`);
    return { id: row.teachingId, kind: 'explanation', title: row.target, paragraphs: [row.teaching.steps[0].text], itemIds: [row.itemId], introducedObjectiveIds: [row.objectiveId], examples: [{ id: `${row.teachingId}.example`, itemId: row.itemId, context: row.referents[0], note: `Modelo: ${task.answer}` }] };
  }) }));
  const teachingPlans: TeachingPlan[] = [...bundles.flatMap(source => source.teachingPlans.map(plan => ({
    lessonId: plan.lessonId, review: ((plan as typeof plan & { review?: TeachingPlan['review'] }).review ?? { status: 'draft', note: 'Revisión humana pendiente.' }) as TeachingPlan['review'],
    sourceRefs: source.sourceRefs.map(ref => ({ id: ref.id, title: ref.title, url: ref.url, publishedAt: (ref as typeof ref & { publishedAt?: string | null }).publishedAt ?? undefined, accessedAt: ref.accessedAt, claims: ref.claims })),
    steps: plan.steps.map(step => ({ id: step.id, kind: step.kind as TeachingPlan['steps'][number]['kind'], title: step.title, paragraphs: step.paragraphs, itemIds: step.itemIds, introducedObjectiveIds: step.introducedObjectiveIds, examples: step.examples?.map(example => ({ id: example.id, itemId: example.itemId, context: example.context, note: (example as typeof example & { note?: string }).note })) })),
  }))), ...counterTeaching];
  const journeyUnit = units.find(unit => unit.id === 'ud.n5.journeys-action-place');
  const priorUnits = units.filter(unit => unit.id !== journeyUnit?.id);
  return { items: [...items, ...counterItems], objectives: [...objectives, ...counterObjectives], lessons: [...lessons, ...counterLessons], units: [...priorUnits, counterUnit, ...(journeyUnit ? [journeyUnit] : [])], teachingPlans, learningPathLessonIds: [...bundles.flatMap(source => source.lessons.map(lesson => lesson.id)), ...counterLessons.map(lesson => lesson.id)] };
}
