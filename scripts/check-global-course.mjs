#!/usr/bin/env node
import assert from 'node:assert/strict';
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

const [curriculum, disposition, pool, deferrals, textRuntime, mediaCatalog] = await Promise.all([
  read('src/generated/curriculum-index.json'), read('src/content/curriculum-disposition.json'),
  read('src/content/lexicon-pool.generated.json'), read('src/content/kanji-deferrals.json'),
  read('src/course/texts-runtime.generated.json'), read('src/course/media-catalog.json'),
]);
const unitIds = new Set(JSON.parse(await readFile(path.join(root, 'src/course/lesson-payloads/catalog-index.json'), 'utf8')).didacticUnits.map(row => row[0]));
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
assert.equal(textRuntime.schema, 'shirube.texts.v1');
assert(mediaCatalog.resources.length > 0);

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const teaching = await server.ssrLoadModule('/src/course/teaching-index.ts');
  const lessonById = new Map(catalog.lessons.map(lesson => [lesson.id, lesson]));
  const textById = new Map(textRuntime.passages.map(passage => [passage.id, passage]));
  for (const lesson of catalog.lessons) for (const task of lesson.tasks) if (task.textRef) {
    const passage = textById.get(task.textRef);
    if (!passage || passage.lessonId !== lesson.id || passage.itemId !== task.itemId) throw new Error(`Text reference identity failure: ${lesson.id}/${task.id} → ${task.textRef}.`);
    if (task.kind === 'open-response' && passage.kind !== 'reading' || task.objectiveId.endsWith('.listening-comprehension') && passage.kind !== 'listening') throw new Error(`Text kind/task contract mismatch: ${task.id}.`);
  }
  const objectives = catalog.objectives;
  const objectiveById = new Map(objectives.map(objective => [objective.id, objective]));
  const shardIndexes = new Map(levels.map(level => [level, new Set(JSON.parse(readFileSync(path.join(root, `src/course/level-shards/${level}.json`), 'utf8')).catalog.didacticUnits.map(entry => entry.index))]));
  const unitLevelByIndex = new Map();
  for (const [level, indexes] of shardIndexes) for (const index of indexes) unitLevelByIndex.set(index, level);
  const unitIndexById = new Map(catalog.didacticUnits.map((unit, index) => [unit.id, index]));
  const levelForUnit = id => unitLevelByIndex.get(unitIndexById.get(id)) ?? 'F';
  const levelForObjective = objective => levelForUnit(objective.unitId);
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
          const prerequisitePosition = lessonPosition.get(edge.objectiveId);
          if (prerequisitePosition && currentPosition &&
              (prerequisitePosition[0] > currentPosition[0] || prerequisitePosition[0] === currentPosition[0] && prerequisitePosition[1] > currentPosition[1])) {
            throw new Error(`Teaching order introduces ${objectiveId} before prerequisite ${edge.objectiveId}.`);
          }
        }
      }
      stepIndex++;
    }
  }

  const unitLevelMap = new Map(catalog.didacticUnits.map(unit => [unit.id, levelForUnit(unit.id)]));
  const lessonLevelMap = new Map();
  for (const unit of catalog.didacticUnits) for (const lessonId of unit.lessons) lessonLevelMap.set(lessonId, unitLevelMap.get(unit.id));
  const metrics = new Map(levels.map(level => [level, { lessons: 0, units: 0, lemmas: new Set(), kanji: new Set(), kanjiDeferrals: new Set(), deferred: 0, candidateLemmas: 0, patterns: 0, texts: 0, audio: 0, openResponse: 0 }]));
  const total = { lessons: 0, units: 0, lemmas: new Set(), kanji: new Set(), kanjiDeferrals: new Set(), deferred: 0, candidateLemmas: 0, patterns: 0, texts: 0, audio: 0, openResponse: 0 };
  const addCount = (level, key, count = 1) => { if (metrics.has(level)) metrics.get(level)[key] += count; total[key] += count; };
  for (const lesson of catalog.lessons) if (!lesson.review) { const level = lessonLevelMap.get(lesson.id) ?? 'F'; addCount(level, 'lessons'); for (const task of lesson.tasks) if (task.kind === 'open-response') addCount(level, 'openResponse'); }
  for (const unit of catalog.didacticUnits) addCount(levelForUnit(unit.id), 'units');
  const itemLevel = item => {
    const objective = objectives.find(value => value.itemId === item.id);
    return objective ? levelForObjective(objective) : item.id.match(/(?:^|\.)(n[1-5])(?:\.|-)/iu)?.[1]?.toUpperCase() ?? 'F';
  };
  for (const item of catalog.items) {
    if (item.payloadLoading === 'deferred') addCount(itemLevel(item), 'deferred');
    if (item.id.startsWith('word.') && item.form && item.reading) {
      const level = itemLevel(item), metric = metrics.get(level);
      if (metric) {
        metric.lemmas.add(`${item.form}\0${item.reading}`);
        for (const character of item.form) if (/\p{Script=Han}/u.test(character)) metric.kanji.add(character);
      }
    }
  }
  for (const entry of deferrals.deferrals) {
    assert(typeof entry.character === 'string' && [...entry.character].length === 1 && typeof entry.level === 'string' && levels.includes(entry.level), 'Kanji deferral requires one character and an F–N1 level.');
    metrics.get(entry.level).kanjiDeferrals.add(entry.character);
  }
  for (const [level, words] of Object.entries(pool.candidatesByBand)) {
    addCount(level, 'candidateLemmas', words.length);
  }
  for (const file of await readdir(path.join(root, 'src/content/grammar'))) if (file.endsWith('.json')) { const data = await read(`src/content/grammar/${file}`); addCount(data.level, 'patterns', data.patterns.length); }
  for (const passage of textRuntime.passages) addCount(passage.level, 'texts');
  for (const media of mediaCatalog.resources) if (media.kind === 'audio') {
    const level = media.file?.match(/course-audio\/(f|n[1-5])\//iu)?.[1]?.toUpperCase() ?? 'N5';
    addCount(level, 'audio');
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
  const cols = ['Nivel', 'Lecciones', 'Unidades', 'Lemas de catálogo', 'Kanji en palabras', 'Kanji diferidos', 'Payload diferido', 'Candidatos léxicos', 'Patrones', 'Textos', 'Audio', 'Open-response'];
  const rows = [...levels.map(level => [level, ...format(metrics.get(level))]), ['Total', ...format(total)]];
  console.log([cols.join(' | '), cols.map(() => '---').join(' | '), ...rows.map(row => row.join(' | '))].join('\n'));
  console.log('Fixtures negativas: ID duplicado, prerrequisito ausente y ciclo rechazados.');
} finally { await server.close(); }

function format(row) { return [row.lessons, row.units, row.lemmas.size, row.kanji.size, row.kanjiDeferrals.size, row.deferred, row.candidateLemmas, row.patterns, row.texts, row.audio, row.openResponse]; }
