import { existsSync } from 'node:fs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { audioModelCategories, buildAudioModelInventory } from './lib/audio-model-inventory.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const levels = ['F', 'N5', 'N4', 'N3', 'N2', 'N1'];
const readJson = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const clean = value => typeof value === 'string' ? value.normalize('NFC').trim() : '';
const audioTypes = ['lemmas', 'examples', 'texts'];

function audioRefsByLevel() {
  return new Map<string, Map<string, Set<string>>>(levels.map(level => [level, new Map<string, Set<string>>(audioTypes.map(type => [type, new Set<string>()]))]));
}

function addAudioRef(refsByLevel, level, type, value) {
  if (typeof value === 'string' && value.trim()) refsByLevel.get(level)?.get(type)?.add(value.trim());
}

function collectAudioRefs(refsByLevel, level, type, value) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { for (const entry of value) collectAudioRefs(refsByLevel, level, type, entry); return; }
  for (const [key, child] of Object.entries(value)) {
    if (key === 'audioRef') addAudioRef(refsByLevel, level, type, child);
    else collectAudioRefs(refsByLevel, level, type, child);
  }
}

async function jsonFiles(directory) {
  try {
    return (await readdir(path.join(root, directory), { withFileTypes: true }))
      .filter(entry => entry.isFile() && entry.name.endsWith('.json'))
      .map(entry => path.join(directory, entry.name)).sort();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function metricKey(form, reading) {
  const parts = [form, reading].map(clean);
  return parts.every(Boolean) ? JSON.stringify(parts) : undefined;
}

async function initialGzipBytes() {
  let manifest;
  try { manifest = await readJson('dist/ui/.vite/manifest.json'); }
  catch (error) { if (error.code === 'ENOENT') return undefined; throw error; }
  const files = new Set<string>();
  const visit = key => {
    const entry = manifest[key];
    if (!entry || files.has(entry.file)) return;
    files.add(entry.file);
    for (const css of entry.css ?? []) files.add(css);
    for (const imported of entry.imports ?? []) visit(imported);
  };
  for (const [key, rawEntry] of Object.entries(manifest)) if ((rawEntry as Record<string, any>)?.isEntry) visit(key);
  let total = 0;
  for (const file of files) total += gzipSync(await readFile(path.join(root, 'dist/ui', file))).byteLength;
  return total;
}

async function main() {
  const [catalog, payloadIndex, mediaCatalog, kanjiInventory, coverPlan, textRuntime, curriculum, disposition, deferrals, levelShardManifest] = await Promise.all([
    readJson('src/course/lesson-payloads/catalog-index.json'),
    readJson('src/course/lesson-payloads/index.json'),
    readJson('src/course/media-catalog.json'),
    readJson('docs/material/kanji/inventario.json'),
    readJson('src/course/cover-plan.json'),
    readJson('src/course/texts-runtime.generated.json'),
    readJson('src/generated/curriculum-index.json'),
    readJson('src/content/curriculum-disposition.json'),
    readJson('src/content/kanji-deferrals.json'),
    readJson('src/course/level-shards/manifest.json'),
  ]);
  if (catalog.schema !== 9 || !Array.isArray(catalog.items) || !Array.isArray(catalog.objectives) || !Array.isArray(catalog.didacticUnits)) {
    throw new Error('El índice compacto del curso cambió de contrato; actualiza scripts/metrics.ts.');
  }

  const unitLevelByIndex = new Map<number, string>();
  for (const level of levels) {
    const files = levelShardManifest.shardFilesByLevel?.[level] ?? [`${level}.json`];
    for (const file of files) {
      const shard = await readJson(`src/course/level-shards/${file}`);
      for (const unit of shard.catalog.didacticUnits) unitLevelByIndex.set(unit.index, level);
    }
  }
  const n5UnitIndices = new Set(catalog.didacticUnits.flatMap((unit, index) =>
    unitLevelByIndex.get(index) === 'N5' ? [index] : []));
  const n5ItemIds = new Set(catalog.objectives
    .filter(objective => n5UnitIndices.has(objective[2]))
    .map(objective => catalog.items[objective[1]]?.[0]).filter(Boolean));
  const audioRefs = audioRefsByLevel();
  const lexiconTables: Array<Record<string, any>> = [];
  const grammarTables: Array<Record<string, any>> = [];
  const textTables: Array<Record<string, any>> = [];
  const lexiconLevelById = new Map<string, string>();
  const supportEntryIds = new Set<string>();
  const kanjiByItemId = new Map<string, any>();
  for (const file of await jsonFiles('src/content/lexicon')) {
    const batch = await readJson(file);
    lexiconTables.push({ ...batch, sourcePath: file });
    for (const entry of batch.entries ?? []) {
      lexiconLevelById.set(entry.id, batch.level);
      if (entry.densityRole === 'support') supportEntryIds.add(entry.id);
      kanjiByItemId.set(entry.id, (entry.kanji ?? []).map(kanji => kanji.char).filter(Boolean));
      addAudioRef(audioRefs, batch.level, 'lemmas', entry.audioRef);
      collectAudioRefs(audioRefs, batch.level, 'examples', entry.examples ?? []);
    }
  }
  const grammarById = new Map<string, Record<string, any>>();
  for (const file of await jsonFiles('src/content/grammar')) {
    const batch = await readJson(file);
    grammarTables.push({ ...batch, sourcePath: file });
    for (const pattern of batch.patterns ?? []) {
      grammarById.set(pattern.id, { level: batch.level, review: pattern.review });
      collectAudioRefs(audioRefs, batch.level, 'examples', pattern);
    }
  }
  const itemLevelById = new Map<string, string>();
  for (const objective of catalog.objectives) {
    const itemId = catalog.items[objective[1]]?.[0];
    const level = unitLevelByIndex.get(objective[2]);
    if (itemId && level && !itemLevelById.has(itemId)) itemLevelById.set(itemId, level);
  }

  const payloadEntries = Object.entries(payloadIndex.payloads ?? {});
  const payloads = await Promise.all(payloadEntries.map(async ([lessonId, rawEntry]) => {
    const entry = rawEntry as { path: string };
    const payload = await readJson(path.join('src/course', entry.path.replace(/^\.\//, '')));
    if (payload.lessonId !== lessonId || payload.schema !== 1) throw new Error(`Payload desalineado: ${lessonId}`);
    return payload;
  }));
  const lessonIds = new Set(payloadIndex.lessonIds ?? []);
  if (lessonIds.size !== payloads.length) throw new Error('El índice de payloads contiene lecciones duplicadas o ausentes.');

  const lexicalItems = new Map<string, Record<string, any>>();
  const patterns = new Map<string, Record<string, any>>();
  for (const payload of payloads) {
    for (const item of payload.items ?? []) {
      if (item.contentRole === 'phonetic-stimulus') continue;
      if (item.id?.startsWith('word.') || lexiconLevelById.has(item.id)) {
        if (supportEntryIds.has(item.id)) continue;
        const key = metricKey(item.form, item.reading);
        if (!key) continue;
        const metric = lexicalItems.get(key) ?? { n5: false, reviewed: false, itemIds: new Set(), kanji: new Set() };
        metric.n5 ||= n5ItemIds.has(item.id) || lexiconLevelById.get(item.id) === 'N5';
        metric.reviewed ||= item.review?.status === 'approved';
        metric.itemIds.add(item.id);
        for (const character of `${item.form ?? ''}`) if (/\p{Script=Han}/u.test(character)) metric.kanji.add(character);
        for (const character of kanjiByItemId.get(item.id) ?? []) metric.kanji.add(character);
        lexicalItems.set(key, metric);
      }
      if (item.id?.startsWith('pattern.') || grammarById.has(item.id)) {
        const meta = grammarById.get(item.id);
        if (meta?.reusesPatternId) continue;
        const metric = patterns.get(item.id) ?? { n5: false, reviewed: false };
        metric.n5 ||= n5ItemIds.has(item.id) || meta?.level === 'N5';
        metric.reviewed ||= item.review?.status === 'approved' || meta?.review?.status === 'approved';
        patterns.set(item.id, metric);
      }
    }
  }
  for (const [id, meta] of grammarById) {
    if (!patterns.has(id)) continue; // A table row is taught only after it reaches a lesson payload.
    const metric = patterns.get(id);
    if (metric) {
      metric.n5 ||= meta.level === 'N5';
      metric.reviewed ||= meta.review?.status === 'approved';
    }
  }

  const n5Kanji = new Set(kanjiInventory.characters?.N5?.map(candidate => candidate.character) ?? []);
  if (!n5Kanji.size) throw new Error('El inventario candidato N5 no contiene caracteres.');
  const kanjiDeferralsByLevel = new Map(levels.map(level => [level, new Set()]));
  for (const entry of deferrals.deferrals ?? []) if (kanjiDeferralsByLevel.has(entry.level)) kanjiDeferralsByLevel.get(entry.level)?.add(entry.character);
  const mediaForItem = new Map<string, boolean>();
  const mediaById = new Map<string, Record<string, any>>((mediaCatalog.resources ?? []).filter(media => media.kind === 'audio').map(media => [media.id, media]));
  const audioFileExists = media => !!media.file && existsSync(path.resolve(root, media.file));
  for (const file of await jsonFiles('src/content/texts')) {
    const table = await readJson(file);
    textTables.push({ ...table, sourcePath: file });
  }
  const tableItemIds=new Set([...lexiconTables.flatMap(table=>table.entries.map(entry=>entry.id)),...grammarTables.flatMap(table=>table.patterns.map(pattern=>pattern.id))]);
  const teachingModelsById = new Map<string, Record<string, any>>();
  for(const payload of payloads) for(const step of payload.teachingPlan?.steps??[]) for(const id of step.itemIds) {
    if(tableItemIds.has(id)||teachingModelsById.has(id))continue;
    const item=payload.items.find(item=>item.id===id);
    if(!item)throw new Error(`${payload.lessonId}: falta el modelo ${id}.`);
    const modelMedia=(mediaCatalog.resources??[]).filter(media=>media.kind==='audio'&&media.itemIds?.includes(id)&&media.uses?.includes('teaching-audio'));
    const exact=modelMedia.filter(media=>[item.form,item.reading].map(clean).includes(clean(media.transcript)));
    const selected=exact.find(media=>media.status==='available'&&audioFileExists(media))??exact[0];
    teachingModelsById.set(id,{id,category:item.contentRole !== 'phonetic-stimulus' && id.startsWith('word.')?'lemmas':'foundations',level:itemLevelById.get(id)??'F',source:`src/course/${payloadIndex.payloads[payload.lessonId].path.replace(/^\.\//,'')}`,form:item.form,reading:item.reading,audioRef:selected?.id});
  }
  const audioModelInventory = buildAudioModelInventory({
    lexiconTables, grammarTables, textTables, teachingModels:[...teachingModelsById.values()], mediaResources: mediaCatalog.resources ?? [],
    existingFiles: new Set((mediaCatalog.resources ?? []).filter(media => media.kind === 'audio' && media.status === 'available' && audioFileExists(media)).map(media => media.file)),
  });
  const audioByLevel = new Map(levels.map(level => [level, { available: 0, planned: 0, plannedWithReason: 0, missing: 0 }]));
  const audioCoverage = new Map<string, Record<string, any>>();
  for (const media of mediaCatalog.resources ?? []) {
    if (media.kind === 'audio') {
      const idLevel = media.id.match(/^audio\.(f|n[1-5])\./iu)?.[1]?.toUpperCase();
      const itemLevel = (media.itemIds ?? []).map(id => lexiconLevelById.get(id) ?? itemLevelById.get(id) ?? id.match(/(?:^|\.)(n[1-5])(?:\.|-)/iu)?.[1]?.toUpperCase()).find(value => levels.includes(value));
      const level = idLevel ?? itemLevel ?? 'F';
      const counts = audioByLevel.get(level);
      if (counts) {
        if (media.status === 'available' && audioFileExists(media)) counts.available++;
        else if (media.status === 'planned') { counts.planned++; if (typeof media.plannedReason === 'string' && media.plannedReason.trim()) counts.plannedWithReason++; else counts.missing++; }
        else counts.missing++;
      }
    }
    if (media.kind !== 'audio' || media.status !== 'available' || !audioFileExists(media) || !media.sha256 || !media.uses?.includes('teaching-audio')) continue;
    for (const itemId of media.itemIds ?? []) mediaForItem.set(itemId, true);
  }
  const withAudio = [...lexicalItems.values()].filter(item => [...item.itemIds].some(id => mediaForItem.has(id))).length;
  const allKanji = new Set([...lexicalItems.values()].flatMap(item => [...item.kanji]));
  const taughtN5Kanji = new Set([...lexicalItems.values()].filter(item => item.n5).flatMap(item => [...item.kanji]).filter(character => n5Kanji.has(character)));
  const reviewedSubjects = [...lexicalItems.values(), ...patterns.values()];
  const reviewed = reviewedSubjects.filter(subject => subject.reviewed).length;
  const curricularLessons = payloads.filter(payload => payload.review !== true).length;
  const reviewLessons = payloads.length - curricularLessons;
  const independentTasks = payloads.flatMap(payload => payload.review === true ? [] : payload.tasks ?? []).filter(task => task.mode === 'independent').length;
  const uniqueLemmasByLevel = new Map(levels.map(level => [level, new Set()]));
  for (const [key, metric] of lexicalItems) for (const itemId of metric.itemIds) {
    const level = lexiconLevelById.get(itemId) ?? itemLevelById.get(itemId) ?? itemId.match(/(?:^|\.)(n[1-5])(?:\.|-)/iu)?.[1]?.toUpperCase() ?? 'F';
    uniqueLemmasByLevel.get(level)?.add(key);
  }
  const patternsByLevel = new Map(levels.map(level => [level, 0]));
  for (const id of patterns.keys()) {
    const level = grammarById.get(id)?.level ?? itemLevelById.get(id) ?? 'F';
    if (patternsByLevel.has(level)) patternsByLevel.set(level, (patternsByLevel.get(level) ?? 0) + 1);
  }
  const passagesByLevel = new Map(levels.map(level => [level, { reading: 0, listening: 0 }]));
  for (const passage of textRuntime.passages ?? []) {
    const counts = passagesByLevel.get(passage.level);
    if (counts && Object.hasOwn(counts, passage.kind)) counts[passage.kind]++;
    collectAudioRefs(audioRefs, passage.level, 'texts', passage);
  }
  const listeningTasksByLevel = new Map(levels.map(level => [level, 0]));
  const lessonLevelById = new Map<string, string>();
  const unitIndexById = new Map<string, number>(catalog.didacticUnits.map((unit, index) => [unit[0], index]));
  for (const [unitIndex, unit] of catalog.didacticUnits.entries()) for (const lessonIndex of unit[5] ?? []) {
    const lessonId = catalog.lessons[lessonIndex]?.[0];
    if (lessonId) lessonLevelById.set(lessonId, unitLevelByIndex.get(unitIndex) ?? 'F');
  }
  for (const lesson of catalog.lessons) {
    const lessonId = lesson[0];
    const unitId = lessonId?.startsWith('review.unit.') ? lessonId.slice('review.unit.'.length) : undefined;
    const unitIndex = unitId ? unitIndexById.get(unitId) : undefined;
    if (lessonId && unitIndex !== undefined) lessonLevelById.set(lessonId, unitLevelByIndex.get(unitIndex) ?? 'F');
    else if (lessonId && !lessonLevelById.has(lessonId)) lessonLevelById.set(lessonId, 'F');
  }
  for (const level of levels) for (const type of audioTypes) {
    const refs = audioRefs.get(level)?.get(type) ?? new Set<string>();
    const counts = { available: 0, plannedWithReason: 0, missing: 0, total: refs.size };
    for (const ref of refs) {
      const media = mediaById.get(ref);
      if (media?.status === 'available' && audioFileExists(media)) counts.available++;
      else if (media?.status === 'planned' && typeof media.plannedReason === 'string' && media.plannedReason.trim()) counts.plannedWithReason++;
      else counts.missing++;
    }
    audioCoverage.set(`${level}:${type}`, counts);
  }
  const unitsByLevel = new Map(levels.map(level => [level, 0]));
  for (const [index] of catalog.didacticUnits.entries()) {
    const level = unitLevelByIndex.get(index) ?? 'F';
    unitsByLevel.set(level, (unitsByLevel.get(level) ?? 0) + 1);
  }
  const lessonsByLevel = new Map(levels.map(level => [level, { curricular: 0, review: 0, independentTasks: 0, openResponse: 0 }]));
  for (const payload of payloads) {
    const counts = lessonsByLevel.get(lessonLevelById.get(payload.lessonId) ?? 'F');
    if (!counts) continue;
    if (payload.review === true) counts.review++;
    else {
      counts.curricular++;
      for (const task of payload.tasks ?? []) {
        if (task.mode === 'independent') counts.independentTasks++;
        if (task.kind === 'open-response') counts.openResponse++;
      }
    }
  }
  const dispositionById = new Map<string, Record<string, any>>((disposition.rows ?? []).map(row => [row.id, row]));
  const dispositionNames = ['planned', 'partial-in-demo', 'implemented-in-demo', 'deferred'];
  const dispositionBySource = new Map<string, Map<string, number>>();
  const curriculumChapters = Array.isArray(curriculum) ? curriculum : curriculum.chapters ?? [];
  for (const chapter of curriculumChapters) {
    const source = chapter.source ?? 'desconocido';
    const counts = dispositionBySource.get(source) ?? new Map<string, number>(dispositionNames.map(name => [name, 0]));
    for (const subtopic of chapter.subtopics ?? []) {
      const id = typeof subtopic === 'string' ? subtopic : subtopic.id;
      const row = dispositionById.get(id);
      if (row && counts.has(row.disposition)) counts.set(row.disposition, (counts.get(row.disposition) ?? 0) + 1);
    }
    dispositionBySource.set(source, counts);
  }
  for (const payload of payloads) for (const task of payload.review === true ? [] : payload.tasks ?? []) {
    if (task.mode === 'independent' && task.audioRef && task.objectiveId?.endsWith('.listening-comprehension')) {
      const level = lessonLevelById.get(payload.lessonId) ?? 'F';
      listeningTasksByLevel.set(level, (listeningTasksByLevel.get(level) ?? 0) + 1);
    }
  }
  const initialBytes = await initialGzipBytes();
  const pct = (numerator, denominator) => denominator ? `${(100 * numerator / denominator).toFixed(1)}% (${numerator}/${denominator})` : 'n/a (0/0)';
  const assignedCovers = coverPlan.covers.filter(cover => cover.status === 'selected').length;
  const date = new Intl.DateTimeFormat('sv-SE').format(new Date());
  const dispositionTotals = new Map<string, number>(dispositionNames.map(name => [name, 0]));
  const dispositionRows = [...dispositionBySource.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([source, counts]) => {
    for (const [name, count] of counts) dispositionTotals.set(name, (dispositionTotals.get(name) ?? 0) + count);
    return [`IDs editoriales por disposición · ${source}`, dispositionNames.map(name => `${name} ${counts.get(name) ?? 0}`).join(' · ')];
  });
  dispositionRows.push(['IDs editoriales por disposición · Total', dispositionNames.map(name => `${name} ${dispositionTotals.get(name) ?? 0}`).join(' · ')]);
  const audioTypeLabel = { foundations: 'otros modelos heredados', lemmas: 'lemas', examples: 'ejemplos', texts: 'texts' };
  const audioCoverageRows = audioTypes.map(type => [
    `Refs de audio ${audioTypeLabel[type]} por nivel (disponible / planned con motivo / total)`,
    levels.map(level => {
      const count = audioCoverage.get(`${level}:${type}`) ?? { available: 0, plannedWithReason: 0, missing: 0, total: 0 };
      const missing = count.missing ? `; sin recurso o motivo ${count.missing}` : '';
      return `${level} ${count.available}/${count.plannedWithReason}/${count.total} · ${pct(count.available + count.plannedWithReason, count.total)} contabilizado${missing}`;
    }).join(' · '),
  ]);
  const inventoryRows = audioModelCategories.map(category => [
    `Modelos de audio esperados ${audioTypeLabel[category]} por nivel (expected / available / planned / missing-reference / missing-asset)`,
    levels.map(level => {
      const count = audioModelInventory.summary[category][level];
      return `${level} ${count.expected}/${count.available}/${count.planned}/${count.missingReference}/${count.missingAsset}${count.exempt ? ` · exentos ${count.exempt}` : ''}`;
    }).join(' · '),
  ]);
  const rows = [
    ['Fecha', date],
    ['Lemas únicos enseñados', lexicalItems.size],
    ['Lemas únicos N5', [...lexicalItems.values()].filter(item => item.n5).length],
    ['Lemas únicos por nivel', levels.map(level => `${level} ${uniqueLemmasByLevel.get(level)?.size ?? 0}`).join(' · ')],
    ['Unidades didácticas por nivel', levels.map(level => `${level} ${unitsByLevel.get(level) ?? 0}`).join(' · ')],
    ['Lecciones curriculares / repaso por nivel', levels.map(level => { const count = lessonsByLevel.get(level) ?? { curricular: 0, review: 0, independentTasks: 0, openResponse: 0 }; return `${level} ${count.curricular}/${count.review}`; }).join(' · ')],
    ['Tareas independientes por nivel', levels.map(level => `${level} ${lessonsByLevel.get(level)?.independentTasks ?? 0}`).join(' · ')],
    ['Respuestas abiertas por nivel', levels.map(level => `${level} ${lessonsByLevel.get(level)?.openResponse ?? 0}`).join(' · ')],
    ['Kanji únicos en lemas', allKanji.size],
    ['Kanji únicos N5 / inventario candidato', `${taughtN5Kanji.size}/${n5Kanji.size}`],
    ['Kanji diferidos por nivel', levels.map(level => `${level} ${kanjiDeferralsByLevel.get(level)?.size ?? 0}`).join(' · ')],
    ['Patrones gramaticales', patterns.size],
    ['Patrones gramaticales N5', [...patterns.values()].filter(pattern => pattern.n5).length],
    ['Patrones gramaticales por nivel', levels.map(level => `${level} ${patternsByLevel.get(level) ?? 0}`).join(' · ')],
    ['Pasajes en texts (lectura / escucha)', levels.map(level => { const p = passagesByLevel.get(level) ?? { reading: 0, listening: 0 }; return `${level} ${p.reading}/${p.listening}`; }).join(' · ')],
    ['Tareas independientes de escucha N5', listeningTasksByLevel.get('N5')],
    ['Lecciones curriculares', curricularLessons],
    ['Lecciones de repaso', reviewLessons],
    ['Tareas independientes', independentTasks],
    ['Lemas con audio de enseñanza disponible', pct(withAudio, lexicalItems.size)],
    ['Recursos de audio por nivel (disponibles / planned con motivo / faltantes)', levels.map(level => { const count = audioByLevel.get(level) ?? { available: 0, plannedWithReason: 0, missing: 0 }; return `${level} ${count.available}/${count.plannedWithReason}/${count.missing}`; }).join(' · ')],
    ...audioCoverageRows,
    ...inventoryRows,
    ['Portadas asignadas / total', `${assignedCovers}/${coverPlan.covers.length} (${coverPlan.covers.length ? (100 * assignedCovers / coverPlan.covers.length).toFixed(1) : 'n/a'}%)`],
    ['Léxico/gramática revisados por persona', pct(reviewed, reviewedSubjects.length)],
    ['Entrada inicial gzip', initialBytes === undefined ? 'no medida (falta dist/ui/.vite/manifest.json)' : `${initialBytes} bytes`],
    ...dispositionRows,
  ];
  console.log(['| Métrica | Valor |', '|---|---:|', ...rows.map(([name, value]) => `| ${name} | ${value} |`)].join('\n'));
  const outputFlag = process.argv.indexOf('--audio-inventory-output');
  if (outputFlag !== -1) {
    const outputPath = process.argv[outputFlag + 1];
    if (!outputPath || outputPath.startsWith('--')) throw new Error('--audio-inventory-output requiere una ruta.');
    const resolved = path.resolve(root, outputPath);
    await writeFile(resolved, `${JSON.stringify(audioModelInventory, null, 2)}\n`);
    console.log(`Inventario de modelos de audio: ${path.relative(root, resolved)}`);
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
