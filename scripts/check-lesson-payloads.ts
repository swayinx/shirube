import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { createTemporarySsrServer } from './lib/teaching-source-server.ts';
import { isDeepStrictEqual } from 'node:util';

const dir = resolve('src/course/lesson-payloads');
const fail = message => { throw new Error(message); };
const hash = value => createHash('sha256').update(value).digest('hex');
const index = JSON.parse(await readFile(resolve(dir, 'index.json'), 'utf8'));
const runtimeIndex = JSON.parse(await readFile(resolve(dir, 'catalog-index.json'), 'utf8'));
const unitRequirements = JSON.parse(await readFile('src/course/unit-requirements.runtime.json', 'utf8'));
const ssr = await createTemporarySsrServer(process.cwd(), 'check-lesson-payloads');
const { server } = ssr;
let runtimeCatalog, sourceCatalog, payloadContract, shards, teachingIndex;
try {
  [runtimeCatalog, sourceCatalog, payloadContract, shards, teachingIndex] = await Promise.all([
    server.ssrLoadModule('/src/course/catalog-runtime.ts'),
    server.ssrLoadModule('/src/course/catalog.ts'),
    server.ssrLoadModule('/src/course/lesson-payload-contract.ts'),
    server.ssrLoadModule('/src/course/course-shards.ts'),
    server.ssrLoadModule('/src/course/teaching-index.ts'),
  ]);
} finally { await ssr.close(); }
const audioPayload = { schema: 1, lessonId: 'lesson.fixture.audio', lessonContent: { note: '' }, items: [], objectives: [], tasks: [
  { id: 'task.fixture.audio', itemId: 'word.fixture.audio', objectiveId: 'obj.fixture.audio', kind: 'short-answer', mode: 'independent',
    responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' }, audioRef: 'audio.fixture.exact', prompt: 'Escucha y responde.', acceptedAnswers: ['respuesta'] },
] };
const requestedAudioTask = { ...audioPayload.tasks[0], payloadLoading: 'deferred' };
assert.equal(payloadContract.taskFromLessonPayload(audioPayload, requestedAudioTask).audioRef, 'audio.fixture.exact');
assert.throws(() => payloadContract.taskFromLessonPayload(audioPayload, { ...requestedAudioTask, audioRef: 'audio.fixture.other' }),
  TypeError, 'el payload debe conservar exactamente la referencia de audio de la pregunta elegida');
const revisedAudioPayload = { ...audioPayload, tasks: [{ ...audioPayload.tasks[0], evidenceRevision: 2 }] };
const revisedAudioTask = { ...requestedAudioTask, evidenceRevision: 2 };
assert.equal(payloadContract.taskFromLessonPayload(revisedAudioPayload, revisedAudioTask).evidenceRevision, 2);
assert.throws(() => payloadContract.taskFromLessonPayload(audioPayload, revisedAudioTask), TypeError,
  'la hidratación rechaza un runtime con revisión distinta del payload');
assert.throws(() => payloadContract.taskFromLessonPayload(revisedAudioPayload, requestedAudioTask), TypeError,
  'la hidratación rechaza que el runtime omita la revisión vigente');
let absentPayloadRejected = false;
try { payloadContract.requireLessonPayload(undefined, 'lesson.missing'); } catch (error) { absentPayloadRejected = error instanceof RangeError; }
if (!absentPayloadRejected) fail('Undefined lesson payload must become a visible-consumer error, not a loading state.');
const sourceIndex = JSON.parse(await readFile('src/course/catalog-sources.json', 'utf8'));
const sourceItems = new Map<string, Record<string, any>>(sourceCatalog.items.map(item => [item.id, item]));
if (index.schema !== 1 || !Array.isArray(index.catalogLessonIds) || !Array.isArray(index.lessonIds) || !index.payloads || typeof index.payloads !== 'object') fail('Invalid payload index contract.');
if (JSON.stringify(index.catalogLessonIds) !== JSON.stringify(sourceCatalog.lessons.map(lesson => lesson.id))) fail('Catalog projection does not preserve complete catalog lesson order.');
if (new Set(index.lessonIds).size !== index.lessonIds.length) fail('Duplicate lesson IDs in payload index.');
if (index.lessonIds.some(id => !index.catalogLessonIds.includes(id))) fail('Deferred payload ID is absent from complete catalog index.');
if (runtimeIndex.schema !== 9 || JSON.stringify(runtimeCatalog.lessons.map(lesson => lesson.id)) !== JSON.stringify(index.catalogLessonIds)) fail('Compact runtime lesson index does not preserve source catalog identity/order.');
assert.deepStrictEqual(shards.loadedCourseLevels, ['F', 'N5', 'N4', 'N3', 'N2', 'N1'], 'All complete shards must hydrate before session/profile decoding.');
const indexedItemIds = runtimeIndex.items.map(row => row[0]);
const indexedObjectiveIds = runtimeIndex.objectives.map(row => row[0] ?? `obj.${indexedItemIds[row[1]]}.${runtimeIndex.dimensions[row[4]]}`);
assert.deepStrictEqual(runtimeCatalog.items.map(item => item.id), indexedItemIds, 'Shards preserve the complete generated item identity order.');
assert.deepStrictEqual(runtimeCatalog.objectives.map(objective => objective.id), indexedObjectiveIds, 'Shards preserve the complete generated objective identity order.');
assert.deepStrictEqual(runtimeCatalog.didacticUnits.map(unit => unit.id), runtimeIndex.didacticUnits.map(row => row[0]), 'Shards preserve the complete generated unit identity order.');
assert.deepStrictEqual(runtimeCatalog.lessons.map(lesson => lesson.id), runtimeIndex.lessons.map(row => row[0]), 'Shards preserve every Session v1 lesson position, not only the historical prefix.');
const historicalLessonCount = 162;
const canonicalHistoricalIds = sourceCatalog.lessons.slice(0, historicalLessonCount).map(lesson => lesson.id);
const compactHistoricalIds = runtimeCatalog.lessons.slice(0, historicalLessonCount).map(lesson => lesson.id);
if (canonicalHistoricalIds.length !== historicalLessonCount) fail(`The source catalog must contain the ${historicalLessonCount} historical lesson IDs.`);
assert.deepStrictEqual(compactHistoricalIds, canonicalHistoricalIds, `The first ${historicalLessonCount} historical lesson IDs must remain at their persisted Session v1 positions.`);
const sourceLessons = new Map<string, Record<string, any>>(sourceCatalog.lessons.map(lesson => [lesson.id, lesson]));
let evidenceRevisionsChecked = 0;
for (const lesson of runtimeCatalog.lessons.filter(lesson => !lesson.reviewForUnitId && !lesson.reviewBank)) {
  const source = sourceLessons.get(lesson.id);
  if (!source || !isDeepStrictEqual(lesson.items.map(item => item.id), source.items.map(item => item.id))) {
    fail(`${lesson.id}: compact/derived lesson item IDs differ from the canonical lesson order.`);
  }
}
const compactReviewSlots = runtimeIndex.lessons.filter(row => row.length === 3);
const canonicalReviewIds = sourceCatalog.lessons.filter(lesson => lesson.reviewForUnitId || lesson.reviewBank).map(lesson => lesson.id);
if (!isDeepStrictEqual(compactReviewSlots.map(row => row[0]), canonicalReviewIds)) fail('Generated review slots must retain their source positions and ID order.');
const sourceReviews = new Map<string, Record<string, any>>(sourceCatalog.lessons.filter(lesson => lesson.reviewForUnitId || lesson.reviewBank).map(lesson => [lesson.id, lesson]));
for (const lesson of runtimeCatalog.lessons.filter(lesson => lesson.reviewForUnitId || lesson.reviewBank)) {
  const source = sourceReviews.get(lesson.id);
  const identity = tasks => tasks.map(({ id, itemId, objectiveId, kind, mode, responseSpec, audioRef }) => ({ id, itemId, objectiveId, kind, mode, responseSpec, audioRef }));
  if (!compactReviewSlots.some(row => row[0] === lesson.id) || !source || !isDeepStrictEqual(identity(lesson.tasks), identity(source.tasks)) || lesson.tasks.some(task => task.payloadLoading !== 'deferred')) fail(`${lesson.id}: reconstructed review tasks differ from the source bank or are not deferred.`);
}
if (compactReviewSlots.some(row => row.length !== 3)) fail('A compact review slot contains serialized fields beyond its minimal tuple.');
if (new Set(runtimeIndex.taskKinds).size !== runtimeIndex.taskKinds.length || new Set(runtimeIndex.taskModes).size !== runtimeIndex.taskModes.length || new Set(runtimeIndex.responseSpecs.map(spec => JSON.stringify(spec))).size !== runtimeIndex.responseSpecs.length) fail('Runtime task-contract tables contain duplicate values.');
if (JSON.stringify(index.lessonIds) !== JSON.stringify(index.catalogLessonIds)) fail('Every lesson must have a deferred payload.');
if (Object.keys(index.payloads).length !== index.lessonIds.length) fail('Payload index has missing or extra IDs.');
const seenPaths = new Set<string>();
const runtimeObjectives = new Map<string, Record<string, any>>(runtimeCatalog.objectives.map(objective => [objective.id, objective]));
const payloadSources: Record<string, any> = {};
for (const lessonId of index.lessonIds) {
  const entry = index.payloads[lessonId];
  if (!entry || typeof entry.path !== 'string' || typeof entry.sha256 !== 'string') fail(`${lessonId}: missing payload path/hash.`);
  const name = basename(entry.path);
  if (entry.path !== `./lesson-payloads/${name}` || name !== `${encodeURIComponent(lessonId)}.json` || seenPaths.has(name)) fail(`${lessonId}: invalid or duplicate payload path.`);
  seenPaths.add(name);
  const raw = await readFile(resolve(dir, name), 'utf8');
  if (hash(raw) !== entry.sha256) fail(`${lessonId}: payload hash mismatch.`);
  const payload = JSON.parse(raw);
  if (payload.schema !== 1 || payload.lessonId !== lessonId) fail(`${lessonId}: payload identity/schema mismatch.`);
  if (!payload.lessonContent || typeof payload.lessonContent.note !== 'string') fail(`${lessonId}: payload lesson content is missing.`);
  const indexedTeaching = teachingIndex.teachingIndexForLesson(lessonId);
  const teachingObjectives = plan => plan?.steps.map(step => step.introducedObjectiveIds);
  if (!isDeepStrictEqual(teachingObjectives(indexedTeaching), teachingObjectives(payload.teachingPlan))) fail(`${lessonId}: teaching index and deferred payload introduce different objectives.`);
  for (const field of ['items', 'tasks', 'objectives']) if (!Array.isArray(payload[field]) || (!payload.review && !payload[field].length)) fail(`${lessonId}: empty/missing ${field}.`);
  const items = new Set(payload.items.map(item => item.id)), objectives = new Set(payload.objectives.map(objective => objective.id));
  if (items.size !== payload.items.length || objectives.size !== payload.objectives.length) fail(`${lessonId}: duplicate item/objective IDs.`);
  for (const task of payload.tasks) {
    if (!task.id || !items.has(task.itemId) || !objectives.has(task.objectiveId)) fail(`${lessonId}/${task.id}: invalid task reference.`);
    if (task.kind === 'open-response' && (!task.prompt?.trim() || !task.stimulus?.trim() || !task.rubricRef?.trim())) fail(`${lessonId}/${task.id}: open response requires prompt/stimulus/rubric.`);
  }
  for (const objective of payload.objectives) {
    if (!items.has(objective.itemId)) fail(`${lessonId}/${objective.id}: unresolved item.`);
    const indexed = runtimeObjectives.get(objective.id);
    const { reviewStatus: _reviewStatus, ...indexedBody } = indexed ?? {};
    const indexedReview = indexed?.review ?? (indexed?.reviewStatus ? { status: indexed.reviewStatus } : undefined);
    const payloadReview = objective.review?.status === 'draft' ? { status: 'draft' } : objective.review;
    assert.deepStrictEqual(indexed?.prerequisites?.map(edge => edge.reason), objective.prerequisites.map(edge => edge.reason),
      `${lessonId}/${objective.id}: las razones de prerrequisito deben rehidratarse exactamente`);
    if (!indexed || !isDeepStrictEqual({ ...indexedBody, review: indexedReview }, { ...objective, review: payloadReview })) fail(`${lessonId}/${objective.id}: objective/gate differs between index and payload.`);
  }
  const indexedLesson = runtimeCatalog.lessons.find(lesson => lesson.id === lessonId);
  if (!indexedLesson?.payloadLoading || indexedLesson.tasks.some(task => task.payloadLoading !== 'deferred')) fail(`${lessonId}: runtime projection must defer every activity task.`);
  for (const task of indexedLesson.tasks) {
    const full = payload.tasks.find(candidate => candidate.id === task.id);
    const source = sourceLessons.get(lessonId)?.tasks.find(candidate => candidate.id === task.id);
    if (!full || !source || ['itemId', 'objectiveId', 'kind', 'mode', 'audioRef', 'evidenceRevision'].some(field =>
      JSON.stringify(task[field]) !== JSON.stringify(full[field]) || JSON.stringify(task[field]) !== JSON.stringify(source[field]))
      || JSON.stringify(task.responseSpec) !== JSON.stringify(full.responseSpec)) fail(`${lessonId}/${task.id}: task identity/response/evidence revision differs between source, runtime and payload.`);
    if (full.evidenceRevision !== undefined && payloadContract.taskFromLessonPayload(payload, task).evidenceRevision !== full.evidenceRevision) {
      fail(`${lessonId}/${task.id}: hydration dropped the current evidence revision.`);
    }
    if (full.evidenceRevision !== undefined) evidenceRevisionsChecked++;
  }
  for (const indexedItem of indexedLesson.items) {
    const itemId = indexedItem.id;
    const item = runtimeCatalog.items.find(candidate => candidate.id === itemId);
    const full = payload.items.find(candidate => candidate.id === itemId);
    const indexedReview = item?.review ?? (item?.reviewStatus ? { status: item.reviewStatus } : undefined);
    const payloadReview = full?.review?.status === 'draft' ? { status: 'draft' } : full?.review;
    const canonical = sourceItems.get(itemId);
    const contentIsDeferred = item?.payloadLoading === 'deferred';
    const identityFields = ['id', 'form', 'reading'];
    const identityMatches = !!item && !!full && identityFields.every(field => JSON.stringify(item[field]) === JSON.stringify(full[field]));
    const contentMatches = contentIsDeferred
      ? item?.forms === undefined && item?.meaning === undefined && item?.meanings === undefined && item?.readings === undefined && item?.type === undefined && item?.license === undefined && item?.payloadLoading === 'deferred'
      : !!item && !!full && ['forms', 'meaning', 'meanings', 'type', 'license'].every(field => JSON.stringify(item[field]) === JSON.stringify(full[field]));
    const canonicalHasContent = !!canonical && (canonical.form !== '' || canonical.reading !== '');
    const deferredSourceContentMatches = !contentIsDeferred || !canonicalHasContent ||
      ['form', 'reading', 'forms', 'readings', 'meaning', 'meanings', 'type', 'license'].every(field => JSON.stringify(full?.[field]) === JSON.stringify(canonical[field]));
    const contentFields = contentIsDeferred
      ? ['forms', 'meaning', 'meanings', 'readings', 'type', 'license', 'payloadLoading']
      : ['forms', 'meaning', 'meanings', 'type', 'license'];
    const contentDifferences = contentFields.filter(field => contentIsDeferred
      ? item?.[field] !== undefined
      : JSON.stringify(item?.[field]) !== JSON.stringify(full?.[field]));
    const reviewMatches = JSON.stringify(indexedReview) === JSON.stringify(payloadReview);
    const forbiddenFields = ['context', 'componentIds', 'source'].filter(field => field in (item ?? {}));
    if (!item || !full || !identityMatches || !contentMatches || !deferredSourceContentMatches || !reviewMatches || forbiddenFields.length) fail(`${lessonId}/${itemId}: item projection differs (identity=${identityMatches}, content=${contentMatches}:${contentDifferences.join(',') || 'none'}, source=${deferredSourceContentMatches}, review=${reviewMatches}, canonicalDeferred=${contentIsDeferred}, forbidden=${forbiddenFields.join(',') || 'none'}).`);
    if (full.source) payloadSources[itemId] = full.source;
  }
}
const runtimeItemIds = new Set(runtimeCatalog.items.map(item => item.id));
if (sourceIndex.schema !== 1 || Object.entries(sourceIndex.itemSources).some(([id, source]) => !runtimeItemIds.has(id) || !source) || Object.entries(payloadSources).some(([id, source]) => sourceIndex.itemSources[id] !== source)) fail('Generated source index differs from the catalog/payload sources.');
for (const objective of runtimeCatalog.objectives) {
  if (objective.review?.status === 'draft' && 'note' in objective.review) fail(`${objective.id}: runtime index retains editorial draft prose.`);
}
const expectedUnitRuntime = {
  units: Object.fromEntries(sourceCatalog.didacticUnits.map(unit => [unit.id, {
    requirements: unit.requirements,
    description: unit.description,
    coverNote: unit.cover.note,
    reviewNote: unit.review.note,
    partScopes: Object.fromEntries(unit.parts.map(part => [part.id, part.scope])),
  }])),
  lessons: Object.fromEntries(sourceCatalog.lessons.map(lesson => [lesson.id, lesson.description])),
};
if (!isDeepStrictEqual(unitRequirements, expectedUnitRuntime)) fail('Deferred unit requirements/notes/descriptions differ from the canonical catalog.');
if (runtimeCatalog.didacticUnits.some(unit => unit.cover.note !== undefined || unit.review.note !== undefined || unit.parts.some(part => part.scope !== undefined))) fail('Long unit notes must stay out of the eager runtime catalog.');
const runtimeUnits = new Map<string, Record<string, any>>(runtimeCatalog.didacticUnits.map(unit => [unit.id, unit]));
for (const source of sourceCatalog.didacticUnits) {
  const runtime = runtimeUnits.get(source.id);
  if (!runtime || runtime.description !== '' || !isDeepStrictEqual(runtime.editorialIds, source.editorialIds) || !isDeepStrictEqual(runtime.objectiveIds, source.objectiveIds)) fail(`${source.id}: compact unit projection must derive the canonical editorial/objective lists and defer its description.`);
}
if (runtimeCatalog.lessons.some(lesson => lesson.description !== '')) fail('Lesson descriptions must stay out of the eager runtime catalog.');
if (!evidenceRevisionsChecked) fail('No versioned evidence task was checked through source, runtime, payload and hydration.');
const actual = (await readdir(dir)).filter(name => name.endsWith('.json')).sort();
const expected = [...seenPaths, 'index.json', 'catalog-index.json'].sort();
if (JSON.stringify(actual) !== JSON.stringify(expected)) fail('Payload directory contains missing or orphan JSON files.');
console.log(`Lesson payload integrity: OK (${index.lessonIds.length} IDs, ${actual.length} files; ${evidenceRevisionsChecked} evidence revisions preserved through source, runtime, payload and hydration).`);
