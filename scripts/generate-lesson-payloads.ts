import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createTeachingSourceServer } from './lib/teaching-source-server.ts';

const root = process.cwd();
const dir = resolve(root, 'src/course/lesson-payloads');
const sourceIndexPath = resolve(root, 'src/course/catalog-sources.json');
const unitRequirementsPath = resolve(root, 'src/course/unit-requirements.runtime.json');
const check = process.argv.includes('--check');
const hash = value => createHash('sha256').update(value).digest('hex');
const emptyObject = value => value != null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0;
const compactCoverMediaId = (targetId, mediaId, coverStatus) => coverStatus === 'selected-preview' && mediaId === `cover.reference.thematic.${targetId}` ? null : mediaId;
const sourceServer = await createTeachingSourceServer(root, 'lesson-payloads');
const { server } = sourceServer;
try {
  const [catalog, teaching, f12Builder, f12Teaching, reviewCatalog, n5BridgeRuntime, n5InflectionsRuntime, n5VerbTeaching, n4Builder, n4Teaching, n5SmallBuilder] = await Promise.all([
    server.ssrLoadModule('/src/course/catalog.ts'), server.ssrLoadModule('/src/course/teaching.ts'),
    server.ssrLoadModule('/src/course/f12-particles-batch.ts'), server.ssrLoadModule('/src/course/f12-particles-teaching.ts'), server.ssrLoadModule('/src/course/review-catalog.ts'),
    server.ssrLoadModule('/src/course/n5-verb-bridge-runtime.ts'), server.ssrLoadModule('/src/course/n5-inflections-runtime.ts'),
    server.ssrLoadModule('/src/course/n5-verb-teaching.ts'),
    server.ssrLoadModule('/src/course/n4-short-forms-batch.ts'),
    server.ssrLoadModule('/src/course/n4-short-forms-teaching.ts'),
    server.ssrLoadModule('/src/course/n5-small-batches.ts'),
  ]);
  sourceServer.assertSourceBoundary();
  const baseObjectives = catalog.objectives.filter(objective => objective.unitId !== 'ud.n5.verb-bridge');
  const n5ItemIds = new Set(catalog.objectives.filter(objective => objective.unitId === 'ud.n5.verb-bridge').map(objective => objective.itemId));
  const baseItems = catalog.items.filter(item => !n5ItemIds.has(item.id));
  const n5Bridge = n5BridgeRuntime.buildN5VerbBridge(baseItems, baseObjectives);
  const n5Inflections = n5InflectionsRuntime.buildN5Inflections([...baseItems, ...n5Bridge.items], [...baseObjectives, ...n5Bridge.objectives]);
  const n5Lessons = [...n5Bridge.lessons, ...n5Inflections.lessons].map(lesson => ({
    ...lesson, payloadLoading: 'deferred', tasks: lesson.tasks.map(task => ({ ...task, payloadLoading: 'deferred' })),
  }));
  const n5Items = [...n5Bridge.items, ...n5Inflections.items];
  const n5TasksByObjective = new Map<string, Record<string, any>>(n5Lessons.flatMap(lesson => lesson.tasks.map(task => [task.objectiveId, task])));
  const n5Review = reviewCatalog.buildUnitReviews(catalog.didacticUnits,
    [...catalog.lessons.filter(lesson => !lesson.id.startsWith('batch.n5.verb.') && !lesson.id.startsWith('batch.n5.inflection.')), ...n5Lessons],
    catalog.objectives, [...baseItems, ...n5Items]).map(lesson => lesson.id === 'review.unit.ud.n5.verb-bridge'
      ? { ...lesson, tasks: lesson.tasks.map(task => {
        const sourceTask = n5TasksByObjective.get(task.objectiveId);
        return sourceTask ? { ...task, prompt: sourceTask.prompt, acceptedAnswers: sourceTask.acceptedAnswers } : task;
      }) }
      : lesson).find(lesson => lesson.id === 'review.unit.ud.n5.verb-bridge');
  const f12 = f12Builder.buildF12Batch(catalog.items);
  const n5Small = n5SmallBuilder.buildN5SmallBatches(catalog.items, catalog.objectives);
  const f12LessonIds = new Set(f12.lessons.map(lesson => lesson.id));
  const f12ReviewIds = new Set(f12.units.map(unit => `review.unit.${unit.id}`));
  const f12TasksByObjective = new Map<string, Record<string, any>>(f12.lessons.flatMap(lesson => lesson.tasks.map(task => [task.objectiveId, task])));
  const n5SmallObjectiveIds = new Set(n5Small.objectives.map(objective => objective.id));
  const f12Reviews = reviewCatalog.buildUnitReviews(catalog.didacticUnits, [...catalog.lessons.filter(lesson => !f12LessonIds.has(lesson.id) && !f12ReviewIds.has(lesson.id)), ...f12.lessons], [...catalog.objectives.filter(objective => !f12.objectives.some(value => value.id === objective.id) && !n5SmallObjectiveIds.has(objective.id)), ...f12.objectives], [...catalog.items.filter(item => !f12.items.some(value => value.id === item.id)), ...f12.items]).filter(lesson => f12ReviewIds.has(lesson.id) || lesson.id === 'review.all-introduced').map(lesson => ({ ...lesson, tasks: lesson.tasks.map(task => {
    const sourceTask = f12TasksByObjective.get(task.objectiveId);
    if (!sourceTask) return task;
    return { ...task, prompt: sourceTask.prompt, acceptedAnswers: sourceTask.acceptedAnswers, payloadLoading: undefined };
  }) }));
  const n4 = n4Builder.buildN4ShortFormsBatch(catalog.items, catalog.objectives);
  const n4LessonIds = new Set(n4.lessons.map(lesson => lesson.id));
  const n4ReviewIds = new Set(n4.units.map(unit => `review.unit.${unit.id}`));
  const n4TasksByObjective = new Map<string, Record<string, any>>(n4.lessons.flatMap(lesson => lesson.tasks.map(task => [task.objectiveId, task])));
  const n4Reviews = reviewCatalog.buildUnitReviews(catalog.didacticUnits, [...catalog.lessons.filter(lesson => !n4LessonIds.has(lesson.id) && !n4ReviewIds.has(lesson.id)), ...n4.lessons], [...catalog.objectives.filter(objective => !n4.objectives.some(value => value.id === objective.id)), ...n4.objectives], [...catalog.items.filter(item => !n4.items.some(value => value.id === item.id)), ...n4.items]).filter(lesson => n4ReviewIds.has(lesson.id)).map(lesson => ({ ...lesson, tasks: lesson.tasks.map(task => {
    const sourceTask = n4TasksByObjective.get(task.objectiveId);
    if (!sourceTask) return task;
    return { ...task, prompt: sourceTask.prompt, acceptedAnswers: sourceTask.acceptedAnswers, payloadLoading: undefined };
  }) }));
  const n5SmallReviewIds = new Set(n5Small.units.map(unit => `review.unit.${unit.id}`));
  const n5SmallTasksByObjective = new Map<string, Record<string, any>>(n5Small.lessons.flatMap(lesson => lesson.tasks.map(task => [task.objectiveId, task])));
  const n5SmallReviews = reviewCatalog.buildUnitReviews(n5Small.units, n5Small.lessons, n5Small.objectives, n5Small.items).filter(lesson => n5SmallReviewIds.has(lesson.id)).map(lesson => ({ ...lesson, tasks: lesson.tasks.map(task => {
    const sourceTask = n5SmallTasksByObjective.get(task.objectiveId);
    return sourceTask ? { ...task, prompt: sourceTask.prompt, acceptedAnswers: sourceTask.acceptedAnswers } : task;
  }) }));
  const n4LessonById = new Map(n4.lessons.map(lesson => [lesson.id, lesson]));
  const n4ReviewById = new Map(n4Reviews.map(lesson => [lesson.id, lesson]));
  const f12ItemById = new Map(f12.items.map(item => [item.id, item]));
  const n5ItemById = new Map(n5Items.map(item => [item.id, item]));
  const n4ItemById = new Map(n4.items.map(item => [item.id, item]));
  const f12ReviewsWithN5 = f12Reviews.map(lesson => lesson.id === 'review.all-introduced'
    ? { ...lesson, items: lesson.items.map(item => n5Small.items.find(value => value.id === item.id) ?? n5ItemById.get(item.id) ?? n4ItemById.get(item.id) ?? item) }
    : lesson);
  const n5LessonById = new Map(n5Lessons.map(lesson => [lesson.id, lesson]));
  const lessons = catalog.lessons.map(lesson => n5LessonById.has(lesson.id) ? n5LessonById.get(lesson.id)
    : n5Small.lessons.some(value => value.id === lesson.id) ? n5Small.lessons.find(value => value.id === lesson.id)
        : n5SmallReviewIds.has(lesson.id) ? n5SmallReviews.find(value => value.id === lesson.id)
      : lesson.id === 'review.unit.ud.n5.verb-bridge' ? n5Review
      : f12LessonIds.has(lesson.id) ? f12.lessons.find(value => value.id === lesson.id)
        : f12ReviewIds.has(lesson.id) || lesson.id === 'review.all-introduced' ? f12ReviewsWithN5.find(value => value.id === lesson.id) : n4LessonById.has(lesson.id) ? n4LessonById.get(lesson.id) : n4ReviewById.has(lesson.id) ? n4ReviewById.get(lesson.id) : lesson);
  const f12ItemIds = new Set(f12.items.map(item => item.id));
  const n5ItemSet = new Set(n5Items.map(item => item.id));
  const n4ItemIds = new Set(n4.items.map(item => item.id));
  const n5SmallItemIds = new Set(n5Small.items.map(item => item.id));
  const items = [...catalog.items.filter(item => !f12ItemIds.has(item.id) && !n5ItemSet.has(item.id) && !n4ItemIds.has(item.id) && !n5SmallItemIds.has(item.id)), ...n5Items, ...f12.items, ...n4.items, ...n5Small.items];
  const objectiveOverrides = new Map([...f12.objectives, ...n4.objectives].map(objective => [objective.id, objective]));
  const objectives = catalog.objectives.map(objective => objectiveOverrides.get(objective.id) ?? objective);
  const didacticUnits = catalog.didacticUnits;
  const unique = (values, what) => {
    const map = new Map<string, any>();
    for (const value of values) {
      if (map.has(value.id)) throw new Error(`Duplicate ${what} ID: ${value.id}`);
      map.set(value.id, value);
    }
    return map;
  };
  const itemMap = unique(items, 'item'), objectiveMap = unique(objectives, 'objective');
  unique(lessons, 'lesson'); unique(didacticUnits, 'unit');
  const planMap = new Map<string, any>();
  for (const plan of [...teaching.teachingPlans, ...f12Teaching.f12TeachingPlans, ...n5VerbTeaching.n5VerbTeachingPlans, ...n5Inflections.teachingPlans, ...n4Teaching.n4ShortFormsTeachingPlans, ...n5Small.teachingPlans]) {
    if (planMap.has(plan.lessonId)) throw new Error(`Duplicate teaching plan: ${plan.lessonId}`);
    planMap.set(plan.lessonId, plan);
  }
  const canonicalMixed=catalog.lessons.find(lesson=>lesson.reviewBank);
  const hydratedMixed=lessons.find(lesson=>lesson.reviewBank);
  if(!canonicalMixed||!hydratedMixed)throw new Error('Missing mixed review source.');
  const hydratedMixedTasks = new Map<string, Record<string, any>>(hydratedMixed.tasks.map(task => [task.id, task]));
  const hydratedUnitTasks = new Map<string, Record<string, any>>(lessons.filter(lesson => lesson.reviewForUnitId).flatMap(lesson => lesson.tasks.map(task => [task.objectiveId, task])));
  hydratedMixed.tasks=canonicalMixed.tasks.map(task=>{
    const existing=hydratedMixedTasks.get(task.id);
    if(existing)return existing;
    const source=hydratedUnitTasks.get(task.objectiveId);
    if(!source||source.itemId!==task.itemId||source.kind!==task.kind)throw new Error(`Missing mixed review template ${task.id}.`);
    return {...source,id:task.id};
  });
  hydratedMixed.items = [...new Set(hydratedMixed.tasks.map(task => task.itemId))].map(id => itemMap.get(String(id)));

  const files = new Map(), payloadIndex = {};
  for (const lesson of lessons) {
    if (!lesson.review && (!lesson.items.length || !lesson.tasks.length)) throw new Error(`${lesson.id}: curriculum lessons require items and tasks.`);
    const taskItemIds = new Set(lesson.items.map(item => item.id));
    for (const item of lesson.items) {
      if (!itemMap.has(item.id) || JSON.stringify(itemMap.get(item.id)) !== JSON.stringify(item)) throw new Error(`${lesson.id}: unresolved/noncanonical item ${item.id}`);
    }
    const objectiveIds = [...new Set([...lesson.introducedObjectiveIds, ...lesson.tasks.map(task => task.objectiveId)])];
    for (const task of lesson.tasks) {
      if (!taskItemIds.has(task.itemId) || !objectiveMap.has(task.objectiveId)) throw new Error(`${lesson.id}/${task.id}: unresolved task references.`);
    }
    const lessonObjectives = objectiveIds.map(id => objectiveMap.get(id));
    if (lessonObjectives.some(value => !value)) throw new Error(`${lesson.id}: unresolved introduced objective.`);
    const plan = planMap.get(lesson.id);
    for (const objective of lessonObjectives) {
      if (!itemMap.has(objective.itemId) || objective.prerequisites.some(dep => !objectiveMap.has(dep.objectiveId))) throw new Error(`${lesson.id}/${objective.id}: unresolved objective references.`);
    }
    if (plan) for (const step of plan.steps) {
      if (step.itemIds.some(id => !itemMap.has(id)) || step.introducedObjectiveIds.some(id => !objectiveMap.has(id)) || (step.examples ?? []).some(ex => !itemMap.has(ex.itemId))) throw new Error(`${lesson.id}/${step.id}: unresolved teaching references.`);
    }
    const name = `${encodeURIComponent(lesson.id)}.json`;
    const content = `${JSON.stringify({ schema: 1, lessonId: lesson.id, ...(lesson.review ? { review: true } : {}), lessonContent: { ...(lesson.intro ? { intro: lesson.intro } : {}), note: lesson.note }, items: lesson.items.map(item => n5Small.items.find(value => value.id === item.id) ?? item), tasks: lesson.tasks, objectives: lessonObjectives, ...(plan ? { teachingPlan: plan } : {}) }, null, 2)}\n`;
    files.set(name, content);
    payloadIndex[lesson.id] = { path: `./lesson-payloads/${name}`, sha256: hash(content), ...(lesson.reviewBank?{loadStrategy:'unit-by-objective'}:{}) };
  }
  const catalogItems = items.map(({ context, componentIds, source, review, ...item }) => ({
    ...item,
    ...(item.payloadLoading === 'deferred' ? { forms: undefined, meaning: undefined, meanings: undefined, readings: undefined, type: undefined, license: undefined } : {}),
    ...(review.status === 'draft' ? { reviewStatus: 'draft' } : { review }),
  }));
  const catalogObjectives = objectives.map(({ review, ...objective }) => ({ ...objective, ...(review.status === 'draft' ? { reviewStatus: 'draft' } : { review }) }));
  const responseSpecs: any[] = [], responseSpecIds = new Map<string, number>(), taskKinds: string[] = [], taskKindIds = new Map<string, number>(), taskModes: string[] = [], taskModeIds = new Map<string, number>();
  const responseSpecIndex = responseSpec => {
    const key = JSON.stringify(responseSpec);
    if (!responseSpecIds.has(key)) { responseSpecIds.set(key, responseSpecs.length); responseSpecs.push(responseSpec); }
    return responseSpecIds.get(key);
  };
  const taskKindIndex = kind => { if (!taskKindIds.has(kind)) { taskKindIds.set(kind, taskKinds.length); taskKinds.push(kind); } return taskKindIds.get(kind); };
  const taskModeIndex = mode => { if (!taskModeIds.has(mode)) { taskModeIds.set(mode, taskModes.length); taskModes.push(mode); } return taskModeIds.get(mode); };
  const catalogLessons = lessons.map(({ intro, note, art, coverStatus, description: _description, items: lessonItems, ...lesson }) => ({
    ...lesson,
    ...(coverStatus ? { coverStatus } : {}),
    itemIds: lessonItems.map(item => item.id),
    payloadLoading: 1,
    tasks: lesson.tasks.map(({ prompt, stimulus, acceptedAnswers, modelAnswer, selfCheckCriteria, rubricRef, responseSpec, kind, mode, ...task }) => ({
      ...task, kindIndex: taskKindIndex(kind), modeIndex: taskModeIndex(mode), responseSpecIndex: responseSpecIndex(responseSpec), payloadLoading: 'deferred',
    })),
  }));
  const catalogUnits = didacticUnits.map(({ review, ...unit }) => ({
    ...unit,
    parts: unit.parts.map(({ scope: _scope, ...part }) => part),
    cover: (({ note: _note, ...cover }) => cover)(unit.cover),
    review: { status: review.status },
  }));
  const itemIds = new Map(items.map((item, index) => [item.id, index]));
  const objectiveIds = new Map(objectives.map((objective, index) => [objective.id, index]));
  const lessonIds = new Map(lessons.map((lesson, index) => [lesson.id, index]));
  const unitIds = new Map(didacticUnits.map((unit, index) => [unit.id, index]));
  const modalities = [...new Set(objectives.map(objective => objective.modality))];
  const dimensions = [...new Set(objectives.map(objective => objective.dimension))];
  const prerequisiteRelations = [...new Set(objectives.flatMap(objective => objective.prerequisites.map(edge => edge.relation)))];
  const objectiveById = new Map<string, Record<string, any>>(catalogObjectives.map(candidate => [candidate.id, candidate]));
  const itemById = new Map(items.map(candidate => [candidate.id, candidate]));
  const reasonTemplateCode = (reason, objective, edge) => {
    const source = objectiveById.get(edge.objectiveId);
    const sourceItemId = source?.itemId ?? edge.objectiveId;
    const targetItem = itemById.get(objective.itemId);
    const form = targetItem?.form ?? objective.itemId;
    if (reason === `Recuperar ${sourceItemId} antes de ${objective.itemId}.`) return -1;
    if (reason === `Presentar el significado de ${form} antes de pedir su forma.`) return -2;
    if (reason === `Presentar el significado escrito de ${form} antes de recuperar su comprensión auditiva.`) return -3;
    if (reason === `Presentar la estructura de ${form} antes de recuperar su comprensión auditiva.`) return -4;
    return undefined;
  };
  const prerequisiteReasons = [...new Set(objectives.flatMap(objective => objective.prerequisites
    .filter(edge => reasonTemplateCode(edge.reason, objective, edge) === undefined)
    .map(edge => edge.reason)))];
  const taskTemplates: any[] = [], taskTemplateIds = new Map<string, number>();
  const taskTemplateIndex = task => {
    const key = JSON.stringify([task.kindIndex, task.modeIndex, task.responseSpecIndex]);
    if (!taskTemplateIds.has(key)) {
      taskTemplateIds.set(key, taskTemplates.length);
      taskTemplates.push([task.kindIndex, task.modeIndex, task.responseSpecIndex]);
    }
    return taskTemplateIds.get(key);
  };
  const prerequisiteTemplates: any[] = [], prerequisiteTemplateIds = new Map<string, number>();
  const prerequisiteTemplateIndex = (edge, objective) => {
    const reason = reasonTemplateCode(edge.reason, objective, edge) ?? prerequisiteReasons.indexOf(edge.reason);
    const value = [modalities.indexOf(edge.modality), prerequisiteRelations.indexOf(edge.relation), reason];
    const key = JSON.stringify(value);
    if (!prerequisiteTemplateIds.has(key)) {
      prerequisiteTemplateIds.set(key, prerequisiteTemplates.length);
      prerequisiteTemplates.push(value);
    }
    return prerequisiteTemplateIds.get(key);
  };
  const globalReview = catalog.lessons.find(lesson => lesson.id === 'review.all-introduced');
  if (!globalReview) throw new Error('Canonical global review bank is missing.');
  const globalReviewObjectiveIds = globalReview.tasks.map(task => task.objectiveId);
  if (globalReviewObjectiveIds.some(id => !objectiveIds.has(id)) || new Set(globalReviewObjectiveIds).size !== globalReviewObjectiveIds.length) throw new Error('Canonical global review objective order is invalid.');
  const globalReviewIncluded = new Set(globalReviewObjectiveIds);
  const globalReviewExcludedObjectiveIndices = objectives.flatMap((objective, index) =>
    globalReviewIncluded.has(objective.id) ? [] : [index],
  );
  const compactCatalog = {
    schema: 9,
    modalities,
    dimensions,
    prerequisiteRelations,
    prerequisiteReasons,
    prerequisiteTemplates,
    taskTemplates,
    globalReviewExcludedObjectiveIndices,
    globalReviewObjectiveOrder: globalReviewObjectiveIds.map(id=>objectiveIds.get(id)),
    items: catalogItems.map(({ id, form, reading, readings, meaning, meanings, forms, type, license, sourceNote: _sourceNote, readingNote: _readingNote, reviewStatus, review, payloadLoading, ...extra }) => {
      const itemExtra = payloadLoading === 'deferred' || readings === undefined ? extra : { ...extra, readings };
      const compactExtra = payloadLoading === 'deferred' && emptyObject(itemExtra) ? 1 : emptyObject(itemExtra) ? null : itemExtra;
      const row = [id, form, reading, meaning, meanings, forms, type, license, reviewStatus === 'draft' ? null : reviewStatus, review, compactExtra];
      if (reviewStatus === 'draft' && review == null && emptyObject(itemExtra) && payloadLoading !== 'deferred') row.length = 8;
      else if (emptyObject(itemExtra) && payloadLoading !== 'deferred') row.length = 10;
      return row;
    }),
    objectives: catalogObjectives.map(({ id, itemId, unitId, modality, dimension, status, prerequisites, reviewStatus, review, supportEditorialIds, editorialId, ...extra }) => {
      const row = [id === `obj.${itemId}.${dimension}` ? null : id, itemIds.get(itemId), unitIds.get(unitId), modalities.indexOf(modality), dimensions.indexOf(dimension), status === 'draft' ? null : status,
        prerequisites.map(edge => [objectiveIds.get(edge.objectiveId), prerequisiteTemplateIndex(edge, { itemId })]),
        reviewStatus === 'draft' ? null : reviewStatus, review, supportEditorialIds, editorialId, emptyObject(extra) ? null : extra];
      if (reviewStatus === 'draft' && review == null && supportEditorialIds == null && editorialId == null && emptyObject(extra)) row.length = 7;
      return row;
    }),
    lessons: catalogLessons.map(({ id, reference, title, coverMediaId, coverStatus, introducedObjectiveIds, coverTone, tasks, itemIds: lessonItemIds, payloadLoading, review, unitId, status, artAlias, reviewForUnitId, reviewBank, ...extra }) => {
      if (reviewForUnitId !== undefined || reviewBank === true) {
        return [id, reviewForUnitId == null ? null : unitIds.get(reviewForUnitId), reviewBank === true ? true : null];
      }
      const plan = planMap.get(id);
      const taughtObjectiveIds: string[] = [...new Set<string>((plan?.steps ?? []).flatMap(step => step.introducedObjectiveIds))];
      if (!review && !plan) throw new Error(`${id}: teaching plan is required to reconstruct introduced objectives.`);
      const localObjectiveIds = new Map<string, number>(taughtObjectiveIds.map((objectiveId, index) => [objectiveId, index]));
      const taskOnlyObjectiveIndices: number[] = [];
      const lessonExtra = { ...extra, ...(coverStatus ? { coverStatus } : {}) };
      const taskRuns = (() => {
          const runs: Array<[number, any[]]> = [];
          for (const { id: taskId, itemId, objectiveId, kindIndex, modeIndex, responseSpecIndex, audioRef, evidenceRevision } of tasks) {
          if (!lessonItemIds.includes(itemId)) throw new Error(`${id}/${taskId}: item is absent from the lesson item list.`);
          const objectiveIndex = objectiveIds.get(objectiveId) as number | undefined;
          if (objectiveById.get(objectiveId)?.itemId !== itemId || objectiveIndex === undefined) throw new Error(`${id}/${taskId}: task objective does not identify its item.`);
          let localObjectiveIndex = localObjectiveIds.get(objectiveId);
          if (localObjectiveIndex === undefined) {
            let overflowIndex = taskOnlyObjectiveIndices.indexOf(objectiveIndex);
            if (overflowIndex < 0) { overflowIndex = taskOnlyObjectiveIndices.length; taskOnlyObjectiveIndices.push(objectiveIndex); }
            localObjectiveIndex = introducedObjectiveIds.length + overflowIndex;
          }
          const taskIdPrefix = `${taskModes[modeIndex]}.${taskKinds[kindIndex]}.${itemId}`;
          const contentTaskPrefix = `content.${itemId}.`;
          const drillTaskPrefix = `drill.${itemId}.`;
          const compactTaskId = taskId.startsWith(contentTaskPrefix) ? `~c${taskId.slice(contentTaskPrefix.length)}`
            : taskId.startsWith(drillTaskPrefix) ? `~d${taskId.slice(drillTaskPrefix.length)}`
              : taskId.startsWith(taskIdPrefix)
                ? (taskId.length === taskIdPrefix.length ? '' : `~${taskId.slice(taskIdPrefix.length)}`)
                : taskId;
          const contentExamplePrefix = `~clistening.example.ex.${itemId}.`;
          const drillExamplePrefix = `~dlistening.example.ex.${itemId}.`;
          const encodedTaskId = compactTaskId.startsWith(contentExamplePrefix) ? `~c!${compactTaskId.slice(contentExamplePrefix.length)}`
            : compactTaskId.startsWith(drillExamplePrefix) ? `~d!${compactTaskId.slice(drillExamplePrefix.length)}`
              : compactTaskId;
          const compactTask = [encodedTaskId, taskTemplateIndex({ kindIndex, modeIndex, responseSpecIndex })];
          if (audioRef !== undefined) compactTask.push(audioRef);
          if (evidenceRevision !== undefined) {
            if (audioRef === undefined) compactTask.push(null);
            compactTask.push(evidenceRevision);
          }
          const localObjectiveIndexVal: number = localObjectiveIndex ?? 0;
          if (localObjectiveIndex === undefined) throw new Error(`${id}/${taskId}: localObjectiveIndex ausente`);
          const lastRun = runs.at(-1);
          if (lastRun && lastRun[0] === localObjectiveIndexVal) lastRun[1].push(compactTask);
          else runs.push([localObjectiveIndexVal, [compactTask]]);
          }
          return runs;
        })();
      const taskObjectiveIds = [...taughtObjectiveIds, ...taskOnlyObjectiveIndices.map(index => objectives[index].id)];
      const taskItemIds = [...new Set(taskRuns.map(([localObjectiveIndex]) => {
        const objectiveId = taskObjectiveIds[localObjectiveIndex];
        const itemId = objectiveById.get(objectiveId)?.itemId;
        if (!itemId) throw new Error(`${id}: task objective ${objectiveId} has no item.`);
        return itemId;
      }))];
      const compactItemIndices = JSON.stringify(taskItemIds) === JSON.stringify(lessonItemIds)
        ? null
        : lessonItemIds.map(itemId => itemIds.get(itemId));
      const row = [id, reference, title, compactCoverMediaId(id, coverMediaId, coverStatus), null, coverTone,
        taskRuns,
        compactItemIndices, payloadLoading, review, unitId === undefined ? null : unitIds.get(unitId), status, artAlias,
        emptyObject(lessonExtra) ? null : lessonExtra, taskOnlyObjectiveIndices];
      if (emptyObject(lessonExtra) && taskOnlyObjectiveIndices.length === 0) row.length = 13;
      else if (emptyObject(lessonExtra)) row[13] = null;
      if (taskOnlyObjectiveIndices.length === 0 && row.length >= 15) row.length = 14;
      return row;
    }),
    didacticUnits: catalogUnits.map(({ id, title, description: _description, coverTone, status, editorialIds: _editorialIds, objectiveIds: _objectiveIds, parts, lessons: unitLessonIds, cover, requirements, review, payloadLoading, supportObjectiveIds, ...extra }) => {
      const compactCover = cover?.status === 'selected-preview' && cover.mediaId === `cover.reference.thematic.${id}` ? { ...cover, mediaId: null } : cover;
      const row = [id, title, coverTone, status === 'draft' ? null : status,
        parts.map(({ id: partId, editorialId, sourceHref, scope, status: partStatus, lessonIds: partLessonIds, ...partExtra }) => {
          const part = [partId, editorialId, sourceHref, scope, partStatus, partLessonIds.map(lessonId => lessonIds.get(lessonId)), emptyObject(partExtra) ? null : partExtra];
          if (emptyObject(partExtra)) part.length = 6;
          return part;
        }),
        unitLessonIds.map(lessonId => lessonIds.get(lessonId)), compactCover, review,
        payloadLoading, supportObjectiveIds?.map(objectiveId => objectiveIds.get(objectiveId)), emptyObject(extra) ? null : extra];
      if (emptyObject(extra)) row.length = 10;
      return row;
    }),
    learningPathLessonIds: catalog.learningPathLessonIds.map(lessonId => lessonIds.get(lessonId)),
    responseSpecs, taskKinds, taskModes,
  };
  const catalogIndexContent = `${JSON.stringify(compactCatalog, null, 2)}\n`;
  const unitRequirementsContent = `${JSON.stringify({
    units: Object.fromEntries(didacticUnits.map(unit => [unit.id, {
      requirements: unit.requirements,
      description: unit.description,
      coverNote: unit.cover.note,
      reviewNote: unit.review.note,
      partScopes: Object.fromEntries(unit.parts.map(part => [part.id, part.scope])),
    }])),
    lessons: Object.fromEntries(lessons.map(lesson => [lesson.id, lesson.description])),
  }, null, 2)}\n`;
  const itemSources = Object.fromEntries(items.filter(item => item.source).map(item => [item.id, item.source]));
  for (const sourceItem of n5Small.items) if (sourceItem.source) itemSources[sourceItem.id] = sourceItem.source;
  const sourceIndexContent = `${JSON.stringify({ schema: 1, itemSources }, null, 2)}\n`;
  files.set('catalog-index.json', catalogIndexContent);
  const index = `${JSON.stringify({ schema: 1, catalogLessonIds: lessons.map(x => x.id), learningPathLessonIds: catalog.learningPathLessonIds, lessonIds: Object.keys(payloadIndex), payloads: payloadIndex }, null, 2)}\n`;
  files.set('index.json', index);
  const stale: string[] = [];
  if (!check) await mkdir(dir, { recursive: true });
  for (const [name, content] of files) {
    const file = resolve(dir, name);
    if (check) {
      let current = '';
      try { current = await readFile(file, 'utf8'); } catch { /* generated output missing */ }
      if (current !== content) stale.push(name);
    } else await writeFile(file, content);
  }
  if (check) {
    for (const name of await readdir(dir).catch(() => [])) if (!files.has(name)) stale.push(name);
    if (stale.length) throw new Error(`Payloads missing/stale: ${stale.join(', ')}`);
    let currentSources = '';
    try { currentSources = await readFile(sourceIndexPath, 'utf8'); } catch { /* generated output missing */ }
    if (currentSources !== sourceIndexContent) throw new Error('Catalog source index missing/stale.');
    let currentUnitRequirements = '';
    try { currentUnitRequirements = await readFile(unitRequirementsPath, 'utf8'); } catch { /* generated projection missing */ }
    if (currentUnitRequirements !== unitRequirementsContent) throw new Error('Unit requirement projection missing/stale.');
  } else {
    for (const name of await readdir(dir)) if (!files.has(name)) await rm(resolve(dir, name), { force: true, recursive: true });
    await writeFile(sourceIndexPath, sourceIndexContent);
    await writeFile(unitRequirementsPath, unitRequirementsContent);
  }
  console.log(`Lesson payloads ${check ? 'current' : 'generated'}: ${lessons.length} catalog IDs validated, ${Object.keys(payloadIndex).length} deferred payloads, ${files.size} files.`);
} finally { await sourceServer.close(); }
