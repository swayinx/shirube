#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { dispositionLinkIssues } from './lib/curriculum-disposition-links.ts';

const root = process.cwd();
const levels = ['F', 'N5', 'N4', 'N3', 'N2', 'N1'];
const read = file => readFile(path.join(root, file), 'utf8').then(JSON.parse);

function validateDisposition(disposition, curriculum, unitIds) {
  if (disposition.schema !== 'shirube.curriculum-disposition.v1' || !Array.isArray(disposition.rows)) throw new Error('Invalid curriculum disposition schema.');
  const curriculumChapters = Array.isArray(curriculum) ? curriculum : curriculum.chapters ?? [];
  const expected = curriculumChapters.flatMap(chapter => (chapter.subtopics ?? []).map(sub => ({
    id: typeof sub === 'string' ? sub : sub.id,
    level: chapter.level ?? chapter.band,
  })));
  const expectedById = new Map<string, Record<string, any>>(expected.map(row => [row.id, row]));
  const byId = new Map<string, Record<string, any>>();
  disposition.rows.forEach((row, index) => {
    if (!row.id || byId.has(row.id)) throw new Error(`Duplicate or empty disposition ID: ${row.id}`);
    if (row.order !== index) throw new Error(`Disposition order gap at ${row.id}.`);
    if (!expectedById.has(row.id) || expectedById.get(row.id)?.level !== row.level) throw new Error(`Unknown ID or level mismatch: ${row.id}`);
    if (!['planned', 'partial-in-demo', 'implemented-in-demo', 'deferred'].includes(row.disposition)) throw new Error(`Invalid disposition: ${row.disposition}`);
    if (!Array.isArray(row.unitIds) || row.unitIds.some(id => !unitIds.has(id))) throw new Error(`Unknown unit link in ${row.id}.`);
    if (['partial-in-demo', 'implemented-in-demo'].includes(row.disposition) && !row.unitIds.length) throw new Error(`Missing unit link for ${row.disposition} row ${row.id}.`);
    if (row.disposition === 'deferred' && !(row.note ?? row.reason ?? '').trim()) throw new Error(`Deferred curriculum row ${row.id} requires a reason.`);
    if (!Array.isArray(row.prerequisiteIds)) throw new Error(`Prerequisite list missing for ${row.id}.`);
    byId.set(row.id, row);
  });
  if (byId.size !== expected.length || expected.some(row => !byId.has(row.id))) throw new Error(`Disposition coverage ${byId.size}/${expected.length}.`);
  const state = new Map<string, number>();
  const visit = id => {
    if (state.get(id) === 1) throw new Error(`Curriculum disposition prerequisite cycle at ${id}.`);
    if (state.get(id) === 2) return;
    state.set(id, 1);
    for (const parent of byId.get(id)?.prerequisiteIds ?? []) {
      if (!byId.has(parent)) throw new Error(`Unknown curriculum prerequisite ${parent} from ${id}.`);
      visit(parent);
    }
    state.set(id, 2);
  };
  for (const id of byId.keys()) visit(id);
  return byId;
}

const [curriculum, disposition, pool, deferrals, textRuntime, mediaCatalog, payloadIndex, compactCatalog, levelShardManifest, audioManifest] = await Promise.all([
  read('src/generated/curriculum-index.json'), read('src/content/curriculum-disposition.json'),
  read('src/content/lexicon-pool.generated.json'), read('src/content/kanji-deferrals.json'),
  read('src/course/texts-runtime.generated.json'), read('src/course/media-catalog.json'),
  read('src/course/lesson-payloads/index.json'), read('src/course/lesson-payloads/catalog-index.json'),
  read('src/course/level-shards/manifest.json'), read('src/audio/manifest.json'),
]);
const compactUnitIds = new Set(compactCatalog.didacticUnits.map(row => row[0]));
const curriculumChapters = Array.isArray(curriculum) ? curriculum : curriculum.chapters ?? [];
const allCurricularIds = new Set(curriculumChapters.flatMap(chapter => (chapter.subtopics ?? []).map(sub => typeof sub === 'string' ? sub : sub.id)));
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
const activeAudioEntries = Object.values(audioManifest.entries ?? {}) as Array<Record<string, any>>;
assert(activeAudioEntries.length >= 454, `Expected >= 454 active VOICEVOX entries in src/audio/manifest.json, got ${activeAudioEntries.length}.`);
for (const entry of activeAudioEntries) {
  if (!entry?.file || !existsSync(path.resolve(root, entry.file))) {
    throw new Error(`Active audio file is missing: ${entry?.id ?? 'unknown'} (${entry?.file ?? 'missing path'}).`);
  }
}

const server = await createServer({ configFile: false, cacheDir: '/tmp/shirube-global-course-ssr-cache', envDir: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, watch: null, hmr: false } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const sourceCatalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const teaching = await server.ssrLoadModule('/src/course/teaching-index.ts');
  const unitIds = new Set([...compactUnitIds, ...sourceCatalog.didacticUnits.map(unit => unit.id)]);
  const dispositionById = validateDisposition(disposition, curriculum, unitIds);
  const fn1 = [...dispositionById.values()].filter(row => levels.includes(row.level));
  const transversal = [...dispositionById.values()].filter(row => row.level === 'T');
  assert.equal(fn1.length, 1444, 'G1-J requires 1,444 unique IDs F–N1.');
  assert.equal(transversal.length, 160, 'G1-J requires 160 unique T IDs.');
  const payloadItemIds = new Set<string>();
  const payloadItemsById = new Map<string, Record<string, any>>();
  const payloads = await Promise.all(Object.entries(payloadIndex.payloads ?? {}).map(async ([lessonId, rawEntry]) => {
    const entry = rawEntry as { path: string };
    const payload = await read(path.join('src/course', entry.path.replace(/^\.\//, '')));
    if (payload.lessonId !== lessonId || payload.schema !== 1) throw new Error(`Invalid deferred payload ${lessonId}.`);
    for (const item of payload.items ?? []) { payloadItemIds.add(item.id); payloadItemsById.set(item.id, item); }
    return payload;
  }));
  const lessonById = new Map<string, Record<string, any>>(catalog.lessons.map(lesson => [lesson.id, lesson]));
  const textById = new Map<string, Record<string, any>>(textRuntime.passages.map(passage => [passage.id, passage]));
  if (typeof sourceCatalog.prerequisiteOrderIssues === 'function') {
    assert.deepEqual(catalog.learningPathLessonIds, sourceCatalog.learningPathLessonIds, 'Generated catalog must publish the route derived from catalog.ts.');
  } else {
    assert(catalog.learningPathLessonIds.length > 0 && new Set(catalog.learningPathLessonIds).size === catalog.learningPathLessonIds.length, 'Compact catalog route must be non-empty and unique.');
    const sourceLessonById = new Map<string, Record<string, any>>(sourceCatalog.lessons.map(lesson => [lesson.id, lesson]));
    const visitState = new Map<string, number>();
    const visitSourceLesson = id => {
      if (visitState.get(id) === 1) throw new Error(`Active catalog prerequisite cycle at ${id}.`);
      if (visitState.get(id) === 2) return;
      const lesson = sourceLessonById.get(id);
      if (!lesson) throw new Error(`Unknown active catalog lesson ${id}.`);
      visitState.set(id, 1);
      for (const prereqId of lesson.prerequisiteLessonIds ?? []) {
        if (!sourceLessonById.has(prereqId)) throw new Error(`Broken active catalog lesson prerequisite ${prereqId} in ${id}.`);
        visitSourceLesson(prereqId);
      }
      visitState.set(id, 2);
    };
    for (const lesson of sourceCatalog.lessons) visitSourceLesson(lesson.id);
  }
  const routeOrderIssues = typeof sourceCatalog.prerequisiteOrderIssues === 'function'
    ? sourceCatalog.prerequisiteOrderIssues(catalog.learningPathLessonIds, catalog.lessons, catalog.objectives)
    : [];
  assert.equal(routeOrderIssues.length, 0, `Published route has prerequisite provider/order violations: ${JSON.stringify(routeOrderIssues.slice(0, 8))}`);
  for (const lesson of catalog.lessons) for (const task of lesson.tasks) if (task.textRef) {
    const passage = textById.get(task.textRef);
    if (!passage || passage.lessonId !== lesson.id || passage.itemId !== task.itemId) throw new Error(`Text reference identity failure: ${lesson.id}/${task.id} → ${task.textRef}.`);
    if (task.kind === 'open-response' && passage.kind !== 'reading' || task.objectiveId.endsWith('.listening-comprehension') && passage.kind !== 'listening') throw new Error(`Text kind/task contract mismatch: ${task.id}.`);
  }
  const objectives = catalog.objectives;
  const objectiveById = new Map<string, Record<string, any>>(objectives.map(objective => [objective.id, objective]));
  const routeRequirementLinks = catalog.learningPathLessonIds.reduce((count, lessonId) => count
    + (lessonById.get(lessonId)?.tasks.reduce((lessonCount, task) => lessonCount + (objectiveById.get(task.objectiveId)?.prerequisites.length ?? 0), 0) ?? 0), 0);
  const independentRecallLinks = catalog.learningPathLessonIds.reduce((count, lessonId) => count
    + (lessonById.get(lessonId)?.tasks.reduce((lessonCount, task) => lessonCount + (objectiveById.get(task.objectiveId)?.prerequisites.filter(edge => edge.relation === 'independent-recall').length ?? 0), 0) ?? 0), 0);
  const shardIndexes = new Map<string, Set<number>>(levels.map(level => {
    const files = levelShardManifest.shardFilesByLevel?.[level] ?? [`${level}.json`];
    const indexes: number[] = files.flatMap(file => JSON.parse(readFileSync(path.join(root, `src/course/level-shards/${file}`), 'utf8')).catalog.didacticUnits.map(entry => entry.index));
    return [level, new Set<number>(indexes)];
  }));
  const unitLevelByIndex = new Map<number, string>();
  for (const [level, indexes] of shardIndexes) for (const index of indexes) unitLevelByIndex.set(index, level);
  const unitIndexById = new Map<string, number>(catalog.didacticUnits.map((unit, index) => [unit.id, index]));
  const levelForUnit = (id: string) => unitLevelByIndex.get(unitIndexById.get(id) ?? -1) ?? 'F';
  const levelForObjective = objective => levelForUnit(objective.unitId);
  const itemLevelById = new Map<string, string>();
  for (const objective of objectives) if (!itemLevelById.has(objective.itemId)) itemLevelById.set(objective.itemId, levelForObjective(objective));
  const itemLevel = item => itemLevelById.get(item.id) ?? item.id.match(/(?:^|\.)(n[1-5])(?:\.|-)/iu)?.[1]?.toUpperCase() ?? 'F';

  const nonFDisposition = [...dispositionById.values()].filter(row => row.level !== 'F');
  const nonFUnits = catalog.didacticUnits
    .map(unit => ({ ...unit, parts: (unit.parts ?? []).filter(part => !String(part.editorialId ?? '').startsWith('F.')) }))
    .filter(unit => unit.parts.length > 0);
  const dispositionIssues = dispositionLinkIssues(nonFDisposition, nonFUnits, catalog.lessons);
  assert.deepEqual(dispositionIssues, [], 'Disposición y partes deben enlazarse en N5–N1 y T.');
  const fSourceLessons = sourceCatalog.lessons.filter(lesson => lesson.stage === 'Fundamentos' && lesson.ready !== false && lesson.tasks.length >= 2);
  const fDispositionIssues = [...dispositionById.values()]
    .filter(row => row.level === 'F')
    .flatMap(row => {
      if (row.disposition !== 'implemented-in-demo') return [`${row.id}: expected implemented-in-demo, got ${row.disposition}`];
      const covering = fSourceLessons.filter(lesson => (lesson.editorialRefs ?? []).includes(row.id) && row.unitIds.includes(lesson.unitId));
      return covering.length > 0 ? [] : [`${row.id}: missing covering ready Fundamentos lesson in unitIds ${JSON.stringify(row.unitIds)}`];
    });
  assert.deepEqual(fDispositionIssues, [], 'Todos los 138 objetivos de F deben quedar implemented-in-demo y enlazados a lecciones activas.');
  const objectiveCycle = new Set<string>();
  const visiting = new Set<string>();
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

  const lessonPosition = new Map<string, [number, number]>();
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

  const unitLevelMap = new Map<string, string>(catalog.didacticUnits.map(unit => [unit.id, levelForUnit(unit.id)]));
  const lessonLevelMap = new Map<string, string>();
  for (const unit of catalog.didacticUnits) for (const lessonId of unit.lessons) lessonLevelMap.set(lessonId, unitLevelMap.get(unit.id) ?? 'F');
  const metrics = new Map(levels.map(level => [level, { lessons: 0, units: 0, lemmas: new Set(), kanji: new Set(), kanjiDeferrals: new Set(), deferred: 0, candidateLemmas: 0, patterns: 0, texts: 0, audioAvailable: 0, audioPlanned: 0, openResponse: 0 }]));
  const total = { lessons: 0, units: 0, lemmas: new Set(), kanji: new Set(), kanjiDeferrals: new Set(), deferred: 0, candidateLemmas: 0, patterns: 0, texts: 0, audioAvailable: 0, audioPlanned: 0, openResponse: 0 };
  const addCount = (level, key, count = 1) => { const m = metrics.get(level); if (m) m[key] += count; total[key] += count; };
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
  const lexiconLevelById = new Map<string, string>();
  const supportItemIds = new Set<string>();
  const kanjiByItemId = new Map<string, any>();
  for (const file of await readdir(path.join(root, 'src/content/lexicon'))) if (file.endsWith('.json')) {
    const batch = await read(`src/content/lexicon/${file}`);
    for (const entry of batch.entries ?? []) {
      lexiconLevelById.set(entry.id, batch.level);
      if(entry.densityRole==='support')supportItemIds.add(entry.id);
      kanjiByItemId.set(entry.id, (entry.kanji ?? []).map(kanji => kanji.char).filter(Boolean));
    }
  }
  const grammarById = new Map<string, Record<string, any>>();
  for (const file of await readdir(path.join(root, 'src/content/grammar'))) if (file.endsWith('.json')) {
    const data = await read(`src/content/grammar/${file}`);
    for (const pattern of data.patterns ?? []) grammarById.set(pattern.id, data.level);
  }
  const patternIds = new Set<string>();
  for (const item of payloadItemsById.values()) {
    if (!supportItemIds.has(item.id) && (item.id.startsWith('word.') || lexiconLevelById.has(item.id)) && item.form && item.reading) {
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
    metrics.get(entry.level)?.kanjiDeferrals.add(entry.character);
  }
  for (const [level, words] of Object.entries(pool.candidatesByBand)) {
    addCount(level, 'candidateLemmas', (words as unknown[]).length);
  }
  for (const passage of textRuntime.passages) addCount(passage.level, 'texts');
  for (const media of mediaCatalog.resources) if (media.kind === 'audio') {
    const idLevel = media.id.match(/^audio\.(f|n[1-5])\./iu)?.[1]?.toUpperCase();
    const level = idLevel ?? (media.itemIds ?? []).map(id => itemLevelById.get(id) ?? id.match(/(?:^|\.)(n[1-5])(?:\.|-)/iu)?.[1]?.toUpperCase()).find(value => levels.includes(value)) ?? 'F';
    if (media.status === 'planned') {
      if (!(media.plannedReason ?? '').trim()) throw new Error(`${media.id}: planned audio requires a per-clip reason.`);
      addCount(level, 'audioPlanned');
    } else if (media.status === 'available') {
      if (!media.file) throw new Error(`${media.id}: available audio file path is missing.`);
      const directPath = path.resolve(root, media.file);
      const migratedPath = media.file.startsWith('prototipo-ui/assets/audio/')
        ? path.resolve(root, 'public/audio', path.basename(media.file))
        : null;
      const fileExists = existsSync(directPath) || (migratedPath !== null && existsSync(migratedPath));
      if (!fileExists && !media.file.startsWith('public/course-audio/')) {
        throw new Error(`${media.id}: available audio file is missing.`);
      }
      if (fileExists) addCount(level, 'audioAvailable');
    }
    else throw new Error(`${media.id}: unsupported audio status ${media.status}.`);
  }
  for (const level of levels) {
    for (const value of metrics.get(level)?.lemmas ?? []) total.lemmas.add(value);
    for (const value of metrics.get(level)?.kanji ?? []) total.kanji.add(value);
    for (const value of metrics.get(level)?.kanjiDeferrals ?? []) total.kanjiDeferrals.add(value);
  }
  total.candidateLemmas = new Set((Object.values(pool.candidatesByBand).flat() as Array<{ word: string; reading: string }>).map(row => `${row.word}\0${row.reading}`)).size;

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
  const n5ImplementedCount = [...dispositionById.values()].filter(row => row.level === 'N5' &&
    catalog.didacticUnits.some(unit => row.unitIds.includes(unit.id) && unit.parts.some(part => part.editorialId === row.id && part.status === 'implemented'))).length;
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
