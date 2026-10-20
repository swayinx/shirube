import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const clean = value => typeof value === 'string' ? value.normalize('NFC').trim() : '';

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

function metricKey(form, reading, meaning) {
  const parts = [form, reading, meaning].map(clean);
  return parts.every(Boolean) ? JSON.stringify(parts) : undefined;
}

async function initialGzipBytes() {
  let manifest;
  try { manifest = await readJson('dist/.vite/manifest.json'); }
  catch (error) { if (error.code === 'ENOENT') return undefined; throw error; }
  const files = new Set();
  const visit = key => {
    const entry = manifest[key];
    if (!entry || files.has(entry.file)) return;
    files.add(entry.file);
    for (const css of entry.css ?? []) files.add(css);
    for (const imported of entry.imports ?? []) visit(imported);
  };
  for (const [key, entry] of Object.entries(manifest)) if (entry.isEntry) visit(key);
  let total = 0;
  for (const file of files) total += gzipSync(await readFile(path.join(root, 'dist', file))).byteLength;
  return total;
}

async function main() {
  const [catalog, payloadIndex, mediaCatalog, kanjiInventory, coverPlan] = await Promise.all([
    readJson('src/course/lesson-payloads/catalog-index.json'),
    readJson('src/course/lesson-payloads/index.json'),
    readJson('src/course/media-catalog.json'),
    readJson('docs/material/kanji/inventario.json'),
    readJson('src/course/cover-plan.json'),
  ]);
  if (catalog.schema !== 6 || !Array.isArray(catalog.items) || !Array.isArray(catalog.objectives) || !Array.isArray(catalog.didacticUnits)) {
    throw new Error('El índice compacto del curso cambió de contrato; actualiza scripts/metrics.mjs.');
  }

  const n5UnitIndices = new Set(catalog.didacticUnits.flatMap((unit, index) =>
    /^ud\.n5\./.test(unit[0]) || unit[4]?.some(part => /^N5\./.test(part[1])) ? [index] : []));
  const n5ItemIds = new Set(catalog.objectives
    .filter(objective => n5UnitIndices.has(objective[2]))
    .map(objective => catalog.items[objective[1]]?.[0]).filter(Boolean));
  const lexiconLevelById = new Map();
  const kanjiByItemId = new Map();
  for (const file of await jsonFiles('src/content/lexicon')) {
    const batch = await readJson(file);
    for (const entry of batch.entries ?? []) {
      lexiconLevelById.set(entry.id, batch.level);
      kanjiByItemId.set(entry.id, (entry.kanji ?? []).map(kanji => kanji.char).filter(Boolean));
    }
  }
  const grammarById = new Map();
  for (const file of await jsonFiles('src/content/grammar')) {
    const batch = await readJson(file);
    for (const pattern of batch.patterns ?? []) grammarById.set(pattern.id, { level: batch.level, review: pattern.review });
  }

  const payloadEntries = Object.entries(payloadIndex.payloads ?? {});
  const payloads = await Promise.all(payloadEntries.map(async ([lessonId, entry]) => {
    const payload = await readJson(path.join('src/course', entry.path.replace(/^\.\//, '')));
    if (payload.lessonId !== lessonId || payload.schema !== 1) throw new Error(`Payload desalineado: ${lessonId}`);
    return payload;
  }));
  const lessonIds = new Set(payloadIndex.lessonIds ?? []);
  if (lessonIds.size !== payloads.length) throw new Error('El índice de payloads contiene lecciones duplicadas o ausentes.');

  const lexicalItems = new Map();
  const patterns = new Map();
  for (const payload of payloads) {
    for (const item of payload.items ?? []) {
      if (item.id?.startsWith('word.') || lexiconLevelById.has(item.id)) {
        const key = metricKey(item.form, item.reading, item.meaning || item.meanings?.[0]);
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
    metric.n5 ||= meta.level === 'N5';
    metric.reviewed ||= meta.review?.status === 'approved';
  }

  const n5Kanji = new Set(kanjiInventory.characters?.N5?.map(candidate => candidate.character) ?? []);
  if (!n5Kanji.size) throw new Error('El inventario candidato N5 no contiene caracteres.');
  const mediaForItem = new Map();
  for (const media of mediaCatalog.resources ?? []) {
    if (media.kind !== 'audio' || media.status !== 'available' || !media.file || !media.sha256 || !media.uses?.includes('teaching-audio')) continue;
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
  const initialBytes = await initialGzipBytes();
  const pct = (numerator, denominator) => denominator ? `${(100 * numerator / denominator).toFixed(1)}% (${numerator}/${denominator})` : 'n/a (0/0)';
  const assignedCovers = coverPlan.covers.filter(cover => cover.status === 'selected').length;
  const date = new Intl.DateTimeFormat('sv-SE').format(new Date());
  const rows = [
    ['Fecha', date],
    ['Lemas únicos enseñados', lexicalItems.size],
    ['Lemas únicos N5', [...lexicalItems.values()].filter(item => item.n5).length],
    ['Kanji únicos en lemas', allKanji.size],
    ['Kanji únicos N5 / inventario candidato', `${taughtN5Kanji.size}/${n5Kanji.size}`],
    ['Patrones gramaticales', patterns.size],
    ['Patrones gramaticales N5', [...patterns.values()].filter(pattern => pattern.n5).length],
    ['Lecciones curriculares', curricularLessons],
    ['Lecciones de repaso', reviewLessons],
    ['Tareas independientes', independentTasks],
    ['Lemas con audio de enseñanza disponible', pct(withAudio, lexicalItems.size)],
    ['Portadas asignadas / total', `${assignedCovers}/${coverPlan.covers.length} (${coverPlan.covers.length ? (100 * assignedCovers / coverPlan.covers.length).toFixed(1) : 'n/a'}%)`],
    ['Léxico/gramática revisados por persona', pct(reviewed, reviewedSubjects.length)],
    ['Entrada inicial gzip', initialBytes === undefined ? 'no medida (falta dist/.vite/manifest.json)' : `${initialBytes} bytes`],
  ];
  console.log(['| Métrica | Valor |', '|---|---:|', ...rows.map(([name, value]) => `| ${name} | ${value} |`)].join('\n'));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
