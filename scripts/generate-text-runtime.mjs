#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'src/content/texts');
const output = path.join(root, 'src/course/texts-runtime.generated.json');
const check = process.argv.includes('--check');
const levels = new Set(['F', 'N5', 'N4', 'N3', 'N2', 'N1']);
const texts = [];
const ids = new Set();
const taskIds = new Set();
const mediaCatalog = JSON.parse(await readFile(path.join(root, 'src/course/media-catalog.json'), 'utf8'));
const mediaById = new Map(mediaCatalog.resources.map(media => [media.id, media]));
const payloadIndex = JSON.parse(await readFile(path.join(root, 'src/course/lesson-payloads/index.json'), 'utf8'));
const lessonPosition = new Map(payloadIndex.catalogLessonIds.map((id, index) => [id, index]));
const characterFirstTaught = new Map();
for (const lessonId of payloadIndex.catalogLessonIds) {
  const payloadRef = payloadIndex.payloads[lessonId];
  if (!payloadRef) continue;
  const payloadPath = path.join(root, 'src/course', payloadRef.path.replace(/^\.\//u, ''));
  const payload = JSON.parse(await readFile(payloadPath, 'utf8'));
  for (const item of payload.items ?? []) {
    if (!item.id?.startsWith('word.') && !item.id?.startsWith('kanji.')) continue;
    for (const character of [...[item.form, ...(item.forms ?? [])].filter(Boolean).join('')]) {
      if (!/\p{Script=Han}/u.test(character) || characterFirstTaught.has(character)) continue;
      characterFirstTaught.set(character, lessonPosition.get(lessonId));
    }
  }
}

for (const name of (await readdir(sourceDir)).filter(value => value.endsWith('.json')).sort()) {
  const source = `src/content/texts/${name}`;
  const table = JSON.parse(await readFile(path.join(root, source), 'utf8'));
  assert.equal(table.schema, 1, `${source}: schema 1 requerido`);
  assert(levels.has(table.level), `${source}: nivel desconocido`);
  assert.equal(table.batchId, table.domainId, `${source}: batchId debe coincidir con domainId`);
  assert(Array.isArray(table.passages), `${source}: passages requerido`);
  for (const passage of table.passages) {
    assert.match(passage.id ?? '', /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/u, `${source}: id estable requerido`);
    assert(!ids.has(passage.id), `ID de texto duplicado: ${passage.id}`);
    ids.add(passage.id);
    assert(['reading', 'listening'].includes(passage.kind), `${passage.id}: kind inválido`);
    assert(passage.lessonId && passage.itemId && Array.isArray(passage.editorialIds) && passage.editorialIds.length, `${passage.id}: referencias curriculares incompletas`);
    assert(passage.genre?.trim() && ['validado', 'revisado', 'usado'].includes(passage.status) && passage.review?.status, `${passage.id}: genre, estado y revisión requeridos`);
    assert(passage.source?.author && passage.source?.reference && passage.source?.accessedAt && passage.license, `${passage.id}: procedencia/licencia requerida`);
    assert(Array.isArray(passage.tasks) && passage.tasks.length >= 2, `${passage.id}: requiere al menos dos tareas`);
    const targetPosition = lessonPosition.get(passage.lessonId);
    assert(Number.isInteger(targetPosition), `${passage.id}: lessonId ausente del orden curricular`);
    const authoredText = [passage.body, ...(passage.turns ?? []).map(turn => turn.transcript), ...passage.tasks.flatMap(task => [task.modelAnswer, ...(task.acceptedAnswers ?? [])])].filter(Boolean).join('\n');
    for (const character of new Set([...authoredText].filter(value => /\p{Script=Han}/u.test(value)))) {
      const firstTaught = characterFirstTaught.get(character);
      assert(Number.isInteger(firstTaught) && firstTaught <= targetPosition, `${passage.id}: kanji ${character} no aparece en una palabra enseñada antes o durante ${passage.lessonId}`);
    }
    const independent = passage.tasks.filter(task => task.mode === 'independent');
    assert(independent.length >= 2, `${passage.id}: requiere dos tareas independientes`);
    for (const task of passage.tasks) {
      assert(!taskIds.has(task.id), `ID de tarea de texto duplicado: ${task.id}`);
      taskIds.add(task.id);
      assert(task.mode === 'independent' && task.prompt?.trim(), `${task.id}: tarea independiente y consigna requeridas`);
      if (passage.kind === 'reading') {
        assert(passage.body?.trim(), `${passage.id}: lectura sin cuerpo`);
        assert(task.kind === 'open-response' && task.rubricRef?.trim() && task.modelAnswer?.trim(), `${task.id}: lectura abierta requiere rúbrica y respuesta modelo`);
        assert(Array.isArray(task.selfCheckCriteria) && task.selfCheckCriteria.length && task.acceptedAnswers === undefined, `${task.id}: checklist sin respuestas cerradas`);
      } else {
        assert(task.kind === 'short-answer' && Array.isArray(task.acceptedAnswers) && task.acceptedAnswers.length, `${task.id}: escucha requiere respuesta declarada`);
      }
    }
    if (passage.kind === 'listening') {
      assert(Array.isArray(passage.turns) && passage.turns.length >= 2, `${passage.id}: diálogo requiere dos turnos`);
      const voices = new Set();
      for (const turn of passage.turns) {
        assert(typeof turn.audioRef === 'string' && typeof turn.voiceId === 'string' && turn.voiceId.trim() && turn.speaker?.trim() && turn.transcript?.trim() && turn.audioText?.trim(), `${passage.id}: cada turno requiere speaker, audioRef, voz escalar, transcripción y texto de síntesis`);
        const media = mediaById.get(turn.audioRef);
        assert(media?.kind === 'audio' && ['available', 'planned'].includes(media.status) && media.itemIds.includes(passage.itemId), `${passage.id}: referencia de audio ausente o desasociada: ${turn.audioRef}`);
        assert(media.transcript === turn.audioText, `${passage.id}: texto TTS distinto del medio ${turn.audioRef}`);
        if (media.status === 'available') {
          assert(media.production?.voiceId === turn.voiceId, `${passage.id}: voiceId no coincide con la producción de ${turn.audioRef}`);
          assert(media.file.startsWith(`public/course-audio/${table.level.toLowerCase()}/${table.domainId}/`), `${passage.id}: audio fuera del directorio del nivel/dominio`);
          assert(media.source?.speaker && media.source?.creator && media.source?.licenseUrl && media.license?.id && media.license?.name && media.license?.redistribution, `${passage.id}: falta crédito/licencia 1:1 para ${turn.audioRef}`);
        } else assert(media.plannedReason?.trim(), `${turn.audioRef}: audio planned requiere un motivo por clip`);
        voices.add(turn.voiceId);
      }
      assert(voices.size >= 2, `${passage.id}: diálogo requiere al menos dos voces`);
    } else assert(!passage.turns, `${passage.id}: lectura no debe incluir turnos de audio`);
    texts.push({ ...passage, level: table.level, domainId: table.domainId });
  }
}

const runtimePassages = texts.map(({ body: _body, tasks: _tasks, source: _source, license: _license, turns, ...passage }) => ({
  ...passage,
  ...(turns ? { turns: turns.map(({ audioRef, voiceId }) => ({ audioRef, voiceId })) } : {}),
}));
const taskRefs = Object.fromEntries(texts.flatMap(passage => passage.tasks.map(task => [task.id, passage.id])));
const content = `${JSON.stringify({ schema: 'shirube.texts.v1', passages: runtimePassages, taskRefs }, null, 2)}\n`;
if (check) {
  let current = '';
  try { current = await readFile(output, 'utf8'); } catch { /* generated output missing */ }
  assert.equal(current, content, 'Texts runtime ausente u obsoleto; ejecuta node scripts/generate-text-runtime.mjs.');
} else {
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, content);
}
console.log(`Texts ${check ? 'check' : 'generated'}: ${texts.length} pasajes, ${taskIds.size} tareas, ${texts.flatMap(text => text.turns ?? []).length} turnos.`);
