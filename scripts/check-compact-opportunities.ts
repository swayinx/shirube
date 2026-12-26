#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artifactArg = process.argv.indexOf('--artifact');
const artifactPath = path.resolve(root, artifactArg < 0 ? 'src/course/content-batches.generated.json' : process.argv[artifactArg + 1] ?? '');
const readJson = async file => JSON.parse(await readFile(path.resolve(root, file), 'utf8'));
const normalize = value => String(value).normalize('NFKC').replace(/[\s　]+/gu, '').toLocaleLowerCase('es');

assert(artifactArg < 0 || process.argv[artifactArg + 1], '--artifact requiere una ruta.');
const artifact = await readJson(path.relative(root, artifactPath));
const previousArtifact = await readJson('src/course/content-batches.generated.json');
const lessons = new Map<string, Record<string, any>>(artifact.lessons.map(lesson => [lesson.id, lesson]));
let preservedLessons = 0;
for (const previous of previousArtifact.lessons) {
  const next = lessons.get(previous.id);
  assert(next, `la proyección elimina la lección previa ${previous.id}.`);
  assert.deepEqual(next.tasks.slice(0, previous.tasks.length).map(task => task.id), previous.tasks.map(task => task.id), `${previous.id}: las tareas previas no son prefijo.`);
  preservedLessons++;
}
const files = (await readdir(path.join(root, 'src/content/lexicon'))).filter(file => file.endsWith('.json')).sort();
const entries: Array<Record<string, any>> = [];
for (const file of files) {
  const source = await readJson(`src/content/lexicon/${file}`);
  for (const entry of source.entries ?? []) {
    if (entry.practiceDepth === 'compact' && entry.densityRole !== 'support' && !entry.reusesCanonicalItemId) entries.push(entry);
  }
}

let checked = 0;
for (const entry of entries) {
  const tasks = lessons.get(entry.lessonId)?.tasks ?? [];
  assert.equal(new Set(tasks.map(task => task.id)).size, tasks.length, `${entry.lessonId}: hay IDs de tarea duplicados.`);
  const byId = new Map<string, Record<string, any>>(tasks.map(task => [task.id, task]));
  const isolated = byId.get(`content.${entry.id}.meaning.isolated`);
  const gloss = byId.get(`content.${entry.id}.form.gloss`);
  const meaningContext = byId.get(`content.${entry.id}.meaning.context`);
  const formContext = byId.get(`content.${entry.id}.form.context`);
  assert(isolated && gloss && meaningContext && formContext, `${entry.id}: faltan oportunidades aisladas o contextuales.`);
  assert.equal(meaningContext.mode, 'independent', `${entry.id}: meaning.context no es independiente.`);
  assert.equal(formContext.mode, 'independent', `${entry.id}: form.context no es independiente.`);
  assert.equal(meaningContext.stimulus, entry.examples[0].ja, `${entry.id}: meaning.context no usa el ejemplo real.`);
  assert.notEqual(normalize(meaningContext.stimulus), normalize(isolated.stimulus), `${entry.id}: estímulo contextual de significado duplicado.`);
  assert.notEqual(normalize(formContext.stimulus), normalize(gloss.stimulus), `${entry.id}: estímulo contextual de forma duplicado.`);
  const retrievalTarget = entry.examples[0].retrievalTarget ?? entry.lemma;
  assert.equal(formContext.stimulus, entry.examples[0].ja.includes(retrievalTarget)
    ? entry.examples[0].ja.split(retrievalTarget).join('＿＿')
    : entry.examples[0].ja, `${entry.id}: la máscara contextual no coincide con el ejemplo/contrato compartido.`);
  if (entry.examples[0].ja.includes(entry.lemma)) assert(!formContext.stimulus.includes(entry.lemma), `${entry.id}: la forma objetivo se filtra en el contexto.`);
  if (entry.contextAcceptedMeaningsEs) assert.deepEqual(meaningContext.acceptedAnswers, entry.contextAcceptedMeaningsEs, `${entry.id}: se perdió la selección de significados contextuales.`);
  assert.equal(new Set([isolated, meaningContext, gloss, formContext].map(task => task.id)).size, 4, `${entry.id}: ID de tarea duplicado.`);
  for (const [objectiveId, pair] of [[isolated.objectiveId, [isolated, meaningContext]], [gloss.objectiveId, [gloss, formContext]]]) {
    assert(pair.every(task => task.objectiveId === objectiveId), `${entry.id}: cambió la dimensión del objetivo.`);
    assert.equal(new Set(pair.map(task => normalize(task.stimulus))).size, 2, `${entry.id}: una dimensión repite el mismo estímulo.`);
  }
  checked++;
}

process.stdout.write(`Compactas canónicas: ${checked}; oportunidades independientes: ${checked * 2} dimensiones × 2 estímulos; tareas contextuales verificadas: ${checked * 2}; lecciones legacy con prefijo intacto: ${preservedLessons}; filtraciones/duplicados/omisiones: 0.\n`);
