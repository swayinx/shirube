#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const root = process.cwd();
const levels = ['F', 'N5', 'N4', 'N3', 'N2', 'N1'];
const read = file => readFile(path.join(root, file), 'utf8').then(JSON.parse);

function validateDisposition(disposition, curriculum, unitIds) {
  if (disposition.schema !== 'shirube.curriculum-disposition.v1' || !Array.isArray(disposition.rows)) throw new Error('Invalid curriculum disposition schema.');
  const expected = curriculum.flatMap(chapter => chapter.subtopics.map(id => ({ id, level: chapter.level })));
  const expectedById = new Map(expected.map(row => [row.id, row]));
  const byId = new Map();
  disposition.rows.forEach((row, index) => {
    if (!row.id || byId.has(row.id)) throw new Error(`Duplicate or empty disposition ID: ${row.id}`);
    if (row.order !== index) throw new Error(`Disposition order gap at ${row.id}.`);
    if (!expectedById.has(row.id) || expectedById.get(row.id).level !== row.level) throw new Error(`Unknown ID or level mismatch: ${row.id}`);
    if (!['planned', 'partial-in-demo', 'implemented-in-demo', 'deferred'].includes(row.disposition)) throw new Error(`Invalid disposition: ${row.disposition}`);
    if (!Array.isArray(row.unitIds) || row.unitIds.some(id => !unitIds.has(id))) throw new Error(`Unknown unit link in ${row.id}.`);
    if (['partial-in-demo', 'implemented-in-demo'].includes(row.disposition) && !row.unitIds.length) throw new Error(`Missing unit link for ${row.disposition} row ${row.id}.`);
    if (row.disposition === 'deferred' && !(row.note ?? row.reason ?? '').trim()) throw new Error(`Deferred curriculum row ${row.id} requires a reason.`);
    if (!Array.isArray(row.prerequisiteIds)) throw new Error(`Prerequisite list missing for ${row.id}.`);
    byId.set(row.id, row);
  });
  if (byId.size !== expected.length || expected.some(row => !byId.has(row.id))) throw new Error(`Disposition coverage ${byId.size}/${expected.length}.`);
  const state = new Map();
  const visit = id => {
    if (state.get(id) === 1) throw new Error(`Curriculum disposition prerequisite cycle at ${id}.`);
    if (state.get(id) === 2) return;
    state.set(id, 1);
    for (const parent of byId.get(id).prerequisiteIds) {
      if (!byId.has(parent)) throw new Error(`Unknown curriculum prerequisite ${parent} from ${id}.`);
      visit(parent);
    }
    state.set(id, 2);
  };
  for (const id of byId.keys()) visit(id);
  return byId;
}

const [curriculum, disposition, pool, deferrals, textRuntime, mediaCatalog, payloadIndex, compactCatalog] = await Promise.all([
  read('src/generated/curriculum-index.json'), read('src/content/curriculum-disposition.json'),
  read('src/content/lexicon-pool.generated.json'), read('src/content/kanji-deferrals.json'),
  read('src/course/texts-runtime.generated.json'), read('src/course/media-catalog.json'),
  read('src/course/lesson-payloads/index.json'), read('src/course/lesson-payloads/catalog-index.json'),
]);
const unitIds = new Set(compactCatalog.didacticUnits.map(row => row[0]));
const dispositionById = validateDisposition(disposition, curriculum, unitIds);
const allCurricularIds = new Set(curriculum.flatMap(chapter => chapter.subtopics));
const fn1 = [...dispositionById.values()].filter(row => levels.includes(row.level));
const transversal = [...dispositionById.values()].filter(row => row.level === 'T');
assert.equal(fn1.length, 1444, 'G1-J requires 1,444 unique IDs F–N1.');
assert.equal(transversal.length, 160, 'G1-J requires 160 unique T IDs.');
assert.equal(allCurricularIds.size, 1604);
assert.equal(pool.schema, 'shirube.lexicon-pool.v1');
assert.equal(pool.selection.meaningsCopied, false);
assert.deepEqual(pool.selection.corpusSourcesUsed, []);
assert.equal(pool.kanjiWordOverrides.map(row => `${row.character}:${row.word}`).join(','), '段:階段,腹:空腹,矢:矢印');
assert.equal(deferrals.schema, 'shirube.kanji-deferrals.v1');
  assert(Array.isArray(deferrals.deferrals));
for (const entry of deferrals.deferrals) if (!(entry.note ?? entry.reason ?? '').trim()) throw new Error(`Kanji deferral ${entry.character ?? 'unknown'} requires a reason.`);
assert.equal(textRuntime.schema, 'shirube.texts.v1');
assert(mediaCatalog.resources.length > 0);

const server = await createServer({ configFile: false, cacheDir: '/tmp/shirube-global-course-ssr-cache', envDir: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, watch: null, hmr: false } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const sourceCatalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const teaching = await server.ssrLoadModule('/src/course/teaching-index.ts');
  const payloadItemIds = new Set();
  const payloadItemsById = new Map();
  const payloads = await Promise.all(Object.entries(payloadIndex.payloads ?? {}).map(async ([lessonId, entry]) => {
    const payload = await read(path.join('src/course', entry.path.replace(/^\.\//, '')));
    if (payload.lessonId !== lessonId || payload.schema !== 1) throw new Error(`Invalid deferred payload ${lessonId}.`);
    for (const item of payload.items ?? []) { payloadItemIds.add(item.id); payloadItemsById.set(item.id, item); }
    return payload;
  }));
  const lessonById = new Map(catalog.lessons.map(lesson => [lesson.id, lesson]));
  const textById = new Map(textRuntime.passages.map(passage => [passage.id, passage]));
  assert.deepEqual(catalog.learningPathLessonIds, sourceCatalog.learningPathLessonIds, 'Generated catalog must publish the route derived from catalog.ts.');
  const routeOrderIssues = sourceCatalog.prerequisiteOrderIssues(catalog.learningPathLessonIds, catalog.lessons, catalog.objectives);
  assert.equal(routeOrderIssues.length, 0, `Published route has prerequisite provider/order violations: ${JSON.stringify(routeOrderIssues.slice(0, 8))}`);
  for (const lesson of catalog.lessons) for (const task of lesson.tasks) if (task.textRef) {
    const passage = textById.get(task.textRef);
    if (!passage || passage.lessonId !== lesson.id || passage.itemId !== task.itemId) throw new Error(`Text reference identity failure: ${lesson.id}/${task.id} → ${task.textRef}.`);
    if (task.kind === 'open-response' && passage.kind !== 'reading' || task.objectiveId.endsWith('.listening-comprehension') && passage.kind !== 'listening') throw new Error(`Text kind/task contract mismatch: ${task.id}.`);
  }
  const objectives = catalog.objectives;
  const objectiveById = new Map(objectives.map(objective => [objective.id, objective]));
  const routeRequirementLinks = catalog.learningPathLessonIds.reduce((count, lessonId) => count
    + (lessonById.get(lessonId)?.tasks.reduce((lessonCount, task) => lessonCount + (objectiveById.get(task.objectiveId)?.prerequisites.length ?? 0), 0) ?? 0), 0);
  const independentRecallLinks = catalog.learningPathLessonIds.reduce((count, lessonId) => count
    + (lessonById.get(lessonId)?.tasks.reduce((lessonCount, task) => lessonCount + (objectiveById.get(task.objectiveId)?.prerequisites.filter(edge => edge.relation === 'independent-recall').length ?? 0), 0) ?? 0), 0);
  const shardIndexes = new Map(levels.map(level => [level, new Set(JSON.parse(readFileSync(path.join(root, `src/course/level-shards/${level}.json`), 'utf8')).catalog.didacticUnits.map(entry => entry.index))]));
  const unitLevelByIndex = new Map();
  for (const [level, indexes] of shardIndexes) for (const index of indexes) unitLevelByIndex.set(index, level);
  const unitIndexById = new Map(catalog.didacticUnits.map((unit, index) => [unit.id, index]));
  const levelForUnit = id => unitLevelByIndex.get(unitIndexById.get(id)) ?? 'F';
  const levelForObjective = objective => levelForUnit(objective.unitId);
  const itemLevelById = new Map();
  for (const objective of objectives) if (!itemLevelById.has(objective.itemId)) itemLevelById.set(objective.itemId, levelForObjective(objective));
  const itemLevel = item => itemLevelById.get(item.id) ?? item.id.match(/(?:^|\.)(n[1-5])(?:\.|-)/iu)?.[1]?.toUpperCase() ?? 'F';

  const n5Ids = new Set(curriculum.filter(chapter => chapter.level === 'N5').flatMap(chapter => chapter.subtopics));
  const n5Parts = new Map();
  for (const unit of catalog.didacticUnits) for (const part of unit.parts) if (n5Ids.has(part.editorialId)) {
    const rows = n5Parts.get(part.editorialId) ?? [];
    rows.push({ unitId: unit.id, status: part.status, lessonIds: part.lessonIds });
    n5Parts.set(part.editorialId, rows);
  }
  for (const id of n5Ids) {
    const row = dispositionById.get(id);
    const parts = n5Parts.get(id) ?? [];
    const implementedUnits = parts.filter(part => part.status === 'implemented');
    if (!row.unitIds.length || !parts.some(part => row.unitIds.includes(part.unitId))) throw new Error(`${id}: subtema N5 sin enlace a unidad con parte.`);
    for (const part of implementedUnits) {
      const independentTasks = part.lessonIds.reduce((count, lessonId) => count + (lessonById.get(lessonId)?.tasks.filter(task => task.mode === 'independent').length ?? 0), 0);
      if (independentTasks < 2) throw new Error(`${id}: implemented part ${part.unitId} requires at least two independent tasks.`);
    }
    if (row.disposition !== 'implemented-in-demo' || !implementedUnits.some(part => row.unitIds.includes(part.unitId))) throw new Error(`${id}: parte N5 debe estar implemented y enlazada desde curriculum-disposition.`);
  }
  const objectiveCycle = new Set();
  const visiting = new Set();
  const visitObjective = id => {
    if (visiting.has(id)) throw new Error(`Objective prerequisite cycle at ${id}.`);
    if (objectiveCycle.has(id)) return;
    const objective = objectiveById.get(id);
    if (!objective) throw new Error(`Unknown objective ${id}.`);
    visiting.add(id);
    for (const edge of objective.prerequisites) {
      const prerequisite = objectiveById.get(edge.objectiveId);
      if (!prerequisite || prerequisite.modality !== edge.modality) throw new Error(`Invalid prerequisite reference or modality: ${id} → ${edge.objectiveId}.`);
      visitObjective(edge.objectiveId);
    }
    visiting.delete(id);
    objectiveCycle.add(id);
  };
  for (const objective of objectives) visitObjective(objective.id);

  const lessonPosition = new Map();
  let introducedTeachingLinksChecked = 0;
  for (const [lessonIndex, lessonId] of catalog.learningPathLessonIds.entries()) {
    if (lessonById.get(lessonId)?.review) continue;
    const plan = teaching.teachingIndexForLesson(lessonId);
    if (!plan) continue;
    for (const [stepIndex, step] of plan.steps.entries()) for (const objectiveId of step.introducedObjectiveIds) {
      if (!lessonPosition.has(objectiveId)) lessonPosition.set(objectiveId, [lessonIndex, stepIndex]);
    }
  }
  for (const lessonId of catalog.learningPathLessonIds) {
    if (lessonById.get(lessonId)?.review) continue;
    const plan = teaching.teachingIndexForLesson(lessonId);
    if (!plan) throw new Error(`Missing teaching order for ${lessonId}.`);
    let stepIndex = 0;
    for (const step of plan.steps) {
      for (const objectiveId of step.introducedObjectiveIds) {
        const objective = objectiveById.get(objectiveId);
        if (!objective) throw new Error(`Teaching step references unknown objective ${objectiveId}.`);
        const currentPosition = lessonPosition.get(objectiveId);
        for (const edge of objective.prerequisites) {
          if (edge.relation !== 'introduced') continue;
          introducedTeachingLinksChecked++;
          const prerequisitePosition = lessonPosition.get(edge.objectiveId);
          if (!prerequisitePosition) throw new Error(`No teaching introduction provider for ${edge.objectiveId}, required by ${objectiveId} in ${lessonId}.`);
          if (currentPosition &&
              (prerequisitePosition[0] > currentPosition[0] || prerequisitePosition[0] === currentPosition[0] && prerequisitePosition[1] > currentPosition[1])) {
            throw new Error(`Teaching order introduces ${objectiveId} before prerequisite ${edge.objectiveId}.`);
          }
        }
      }
      stepIndex++;
    }
  }
  const affectedRoutePairs = new Set(routeOrderIssues.map(issue => `${issue.lessonId}\0${issue.prerequisiteId}`)).size;
  console.log(`Precedencia de ruta publicada: ${routeRequirementLinks} vínculos (${independentRecallLinks} independent-recall; ${introducedTeachingLinksChecked} introduced en pasos), ${routeOrderIssues.length} violaciones / ${affectedRoutePairs} pares afectados.`);

  const unitLevelMap = new Map(catalog.didacticUnits.map(unit => [unit.id, levelForUnit(unit.id)]));
  const lessonLevelMap = new Map();
  for (const unit of catalog.didacticUnits) for (const lessonId of unit.lessons) lessonLevelMap.set(lessonId, unitLevelMap.get(unit.id));
  const metrics = new Map(levels.map(level => [level, { lessons: 0, units: 0, lemmas: new Set(), kanji: new Set(), kanjiDeferrals: new Set(), deferred: 0, candidateLemmas: 0, patterns: 0, texts: 0, audioAvailable: 0, audioPlanned: 0, openResponse: 0 }]));
  const total = { lessons: 0, units: 0, lemmas: new Set(), kanji: new Set(), kanjiDeferrals: new Set(), deferred: 0, candidateLemmas: 0, patterns: 0, texts: 0, audioAvailable: 0, audioPlanned: 0, openResponse: 0 };
  const addCount = (level, key, count = 1) => { if (metrics.has(level)) metrics.get(level)[key] += count; total[key] += count; };
  for (const payload of payloads) if (payload.review !== true) {
    const level = lessonLevelMap.get(payload.lessonId) ?? 'F';
    addCount(level, 'lessons');
    for (const task of payload.tasks ?? []) if (task.kind === 'open-response') addCount(level, 'openResponse');
  }
  for (const unit of catalog.didacticUnits) addCount(levelForUnit(unit.id), 'units');
  for (const item of catalog.items) if (item.payloadLoading === 'deferred') {
    if (!payloadItemIds.has(item.id)) throw new Error(`${item.id}: deferred catalog item has no generated lesson payload.`);
    addCount(itemLevel(item), 'deferred');
  }
  const lexiconLevelById = new Map();
  const kanjiByItemId = new Map();
  for (const file of await readdir(path.join(root, 'src/content/lexicon'))) if (file.endsWith('.json')) {
    const batch = await read(`src/content/lexicon/${file}`);
    for (const entry of batch.entries ?? []) {
      lexiconLevelById.set(entry.id, batch.level);
      kanjiByItemId.set(entry.id, (entry.kanji ?? []).map(kanji => kanji.char).filter(Boolean));
    }
  }
  const grammarById = new Map();
  for (const file of await readdir(path.join(root, 'src/content/grammar'))) if (file.endsWith('.json')) {
    const data = await read(`src/content/grammar/${file}`);
    for (const pattern of data.patterns ?? []) grammarById.set(pattern.id, data.level);
  }
  const patternIds = new Set();
  for (const item of payloadItemsById.values()) {
    if ((item.id.startsWith('word.') || lexiconLevelById.has(item.id)) && item.form && item.reading) {
      const level = lexiconLevelById.get(item.id) ?? itemLevelById.get(item.id) ?? 'F';
      const metric = metrics.get(level);
      if (metric) {
        metric.lemmas.add(JSON.stringify([item.form.normalize('NFC').trim(), item.reading.normalize('NFC').trim()]));
        for (const character of item.form) if (/\p{Script=Han}/u.test(character)) metric.kanji.add(character);
        for (const character of kanjiByItemId.get(item.id) ?? []) metric.kanji.add(character);
      }
    }
    if (item.id.startsWith('pattern.') || grammarById.has(item.id)) patternIds.add(item.id);
  }
  for (const id of patternIds) addCount(grammarById.get(id) ?? itemLevelById.get(id) ?? 'F', 'patterns');
  for (const entry of deferrals.deferrals) {
    assert(typeof entry.character === 'string' && [...entry.character].length === 1 && typeof entry.level === 'string' && levels.includes(entry.level), 'Kanji deferral requires one character and an F–N1 level.');
    metrics.get(entry.level).kanjiDeferrals.add(entry.character);
  }
  for (const [level, words] of Object.entries(pool.candidatesByBand)) {
    addCount(level, 'candidateLemmas', words.length);
  }
  for (const passage of textRuntime.passages) addCount(passage.level, 'texts');
  for (const media of mediaCatalog.resources) if (media.kind === 'audio') {
    const idLevel = media.id.match(/^audio\.(f|n[1-5])\./iu)?.[1]?.toUpperCase();
    const level = idLevel ?? (media.itemIds ?? []).map(id => itemLevelById.get(id) ?? id.match(/(?:^|\.)(n[1-5])(?:\.|-)/iu)?.[1]?.toUpperCase()).find(value => levels.includes(value)) ?? 'F';
    if (media.status === 'planned') {
      if (!(media.plannedReason ?? '').trim()) throw new Error(`${media.id}: planned audio requires a per-clip reason.`);
      addCount(level, 'audioPlanned');
    } else if (media.status === 'available') {
      if (!media.file || !existsSync(path.resolve(root, media.file))) throw new Error(`${media.id}: available audio file is missing.`);
      addCount(level, 'audioAvailable');
    }
    else throw new Error(`${media.id}: unsupported audio status ${media.status}.`);
  }
  for (const level of levels) {
    for (const value of metrics.get(level).lemmas) total.lemmas.add(value);
    for (const value of metrics.get(level).kanji) total.kanji.add(value);
    for (const value of metrics.get(level).kanjiDeferrals) total.kanjiDeferrals.add(value);
  }
  total.candidateLemmas = new Set(Object.values(pool.candidatesByBand).flat().map(row => `${row.word}\0${row.reading}`)).size;

  const negative = structuredClone(disposition);
  negative.rows[1] = structuredClone(negative.rows[0]);
  assert.throws(() => validateDisposition(negative, curriculum, unitIds), /Duplicate/u, 'negative fixture must reject duplicate curriculum IDs');
  const unknown = structuredClone(disposition);
  unknown.rows[0].prerequisiteIds = ['T.99.99'];
  assert.throws(() => validateDisposition(unknown, curriculum, unitIds), /Unknown curriculum prerequisite/u, 'negative fixture must reject missing prerequisites');
  const cyclic = structuredClone(disposition);
  cyclic.rows[0].prerequisiteIds = [cyclic.rows[1].id]; cyclic.rows[1].prerequisiteIds = [cyclic.rows[0].id];
  assert.throws(() => validateDisposition(cyclic, curriculum, unitIds), /cycle/u, 'negative fixture must reject prerequisite cycles');

  console.log(`Cobertura: ${fn1.length}/1.444 IDs F–N1 y ${transversal.length}/160 IDs T; sin duplicados.`);
  console.log(`Prerequisitos: ${objectives.length} objetivos validados, sin referencias rotas ni ciclos; ${catalog.lessons.filter(lesson => !lesson.review).length} planes con orden revisado.`);
  const n5ImplementedCount = [...n5Ids].filter(id => (n5Parts.get(id) ?? []).some(part => part.status === 'implemented' && dispositionById.get(id).unitIds.includes(part.unitId))).length;
  assert.equal(n5ImplementedCount, 156, 'G2 requires all 156 N5 editorial parts implemented and linked.');
  assert.equal(textRuntime.passages.filter(passage => passage.level === 'N5' && passage.kind === 'reading').length, 24, 'G2 requires 24 N5 reading passages in texts.');
  const n5ListeningTasks = catalog.lessons.filter(lesson => !lesson.review && lessonLevelMap.get(lesson.id) === 'N5').flatMap(lesson => lesson.tasks).filter(task => task.mode === 'independent' && task.audioRef && task.objectiveId.endsWith('.listening-comprehension')).length;
  assert(n5ListeningTasks >= 36, `G2 requires at least 36 independent N5 listening tasks; got ${n5ListeningTasks}.`);
  const n5Audio = mediaCatalog.resources.filter(media => media.kind === 'audio' && ((media.id.match(/^audio\.n5\./iu)) || (media.itemIds ?? []).some(id => itemLevelById.get(id) === 'N5')));
  assert(n5Audio.length > 0 && n5Audio.every(media => media.status === 'available' || (media.status === 'planned' && (media.plannedReason ?? '').trim())), 'N5 audio must be available or have a per-clip reason.');
  const cols = ['Nivel', 'Lecciones', 'Unidades', 'Lemas de catálogo', 'Kanji en palabras', 'Kanji diferidos', 'Payload diferido', 'Candidatos léxicos', 'Patrones', 'Textos', 'Audio available', 'Audio planned', 'Open-response'];
  const rows = [...levels.map(level => [level, ...format(metrics.get(level))]), ['Total', ...format(total)]];
  console.log([cols.join(' | '), cols.map(() => '---').join(' | '), ...rows.map(row => row.join(' | '))].join('\n'));
  console.log('Fixtures negativas: ID duplicado, prerrequisito ausente y ciclo rechazados.');
} finally { await server.close(); }

function format(row) { return [row.lessons, row.units, row.lemmas.size, row.kanji.size, row.kanjiDeferrals.size, row.deferred, row.candidateLemmas, row.patterns, row.texts, row.audioAvailable, row.audioPlanned, row.openResponse]; }
