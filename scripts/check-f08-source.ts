import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const readJson = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const batch = readJson('../src/course/f08-batch.json');
const references = readJson('../src/content/audio-references/f08.json');
const voiceCatalog = readJson('../src/course/audio-voice-catalog.json');
const media = readJson('../src/course/media-catalog.json').resources;
const editorial = readFileSync(new URL('../temario-01-fundamentos.md', import.meta.url), 'utf8');
const adapterSource = readFileSync(new URL('../src/course/course-batch-adapter.ts', import.meta.url), 'utf8');
const errors: string[] = [];
const fail = message => errors.push(message);
const unique = (values, label) => {
  if (new Set(values).size !== values.length) fail(`${label}: hay IDs o estímulos duplicados.`);
};
const containsStandaloneLatin = (text, answer) => {
  const escaped = answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z])${escaped}(?![a-z])`, 'iu').test(text);
};

const expectedEditorialIds = Array.from({ length: 7 }, (_, index) => `F.08.${index + 1}`);
const expected = new Map<string, Record<string, any>>(batch.editorialTargets.map(target => [target.editorialId, target]));
const itemById = new Map<string, Record<string, any>>(batch.items.map(item => [item.id, item]));
const objectiveById = new Map<string, Record<string, any>>(batch.objectives.map(objective => [objective.id, objective]));
const lessonById = new Map<string, Record<string, any>>(batch.lessons.map(lesson => [lesson.id, lesson]));
const unitById = new Map<string, Record<string, any>>(batch.units.map(unit => [unit.id, unit]));
const audioById = new Map<string, Record<string, any>>(references.entries.map(entry => [entry.audioRef, entry]));
const allTasks = batch.lessons.flatMap(lesson => lesson.tasks);
const audioSource = references.sources?.find(source => source.id === 'source.f08.original-transcriptions');

if (batch.schema !== 1 || batch.status !== 'draft') fail('El lote debe conservar schema 1 y status draft.');
if (JSON.stringify(batch.editorialTargets.map(row => row.editorialId)) !== JSON.stringify(expectedEditorialIds)) fail('Deben declararse, en orden, los siete IDs F.08.1–F.08.7.');
if (batch.editorialTargets.some(row => row.status !== 'selected')) fail('Los siete IDs deben tener fuente receptiva, no quedar como planned sin contenido.');
if (JSON.stringify(batch.learningPathLessonIds) !== JSON.stringify(batch.lessons.map(lesson => lesson.id))) fail('La ruta debe incluir las siete lecciones, una por ID editorial y en orden.');
if (batch.objectives.length !== 7 || batch.lessons.length !== 7 || batch.units.length !== 7) fail('Debe existir exactamente un objetivo, lección y unidad por ID editorial.');
unique(batch.editorialTargets.map(row => row.editorialId), 'Descriptores');
unique(batch.items.map(item => item.id), 'Ítems');
unique(batch.objectives.map(objective => objective.id), 'Objetivos');
unique(batch.lessons.map(lesson => lesson.id), 'Lecciones');
unique(batch.units.map(unit => unit.id), 'Unidades');
unique(references.entries.map(entry => entry.audioRef), 'Referencias de audio F.08');
unique(allTasks.map(task => task.id), 'Tareas');
unique(allTasks.map(task => task.audioRef), 'AudioRef de tareas');

if (references.schema !== 'shirube.audio-reference-table.v1' || references.level !== 'F' || references.domainId !== 'f08-listening-reception') fail('La tabla de audio no coincide con el contrato de referencias F.08.');
if (!references.voicePlan || references.voicePlan.engineId !== voiceCatalog.engine.id || references.voicePlan.catalog !== 'src/course/audio-voice-catalog.json') fail('La voz debe declararse como plan y apuntar a la configuración existente.');
if (!audioSource?.license?.id || audioSource.license.id !== 'SHIRUBE-F08-ORIGINAL-TRANSCRIPTS') fail('Falta procedencia/licencia propia en la tabla de audio.');
if (references.entries.length !== allTasks.length || allTasks.some(task => !audioById.has(task.audioRef))) fail('Cada referencia de audio debe estar usada por una tarea y cada tarea debe tener referencia propia.');
if (!batch.sourceRefs.some(source => source.url === 'temario-01-fundamentos.md#F-08')) fail('Falta la referencia editorial interna F.08.');
if (!batch.sourceRefs.some(source => source.url === 'src/content/audio-references/f08.json' && source.license)) fail('Falta fuente/licencia propia para los guiones nuevos.');
if (!editorial.includes('## F.08 — Sonidos, articulación y contrastes iniciales')) fail('No se localizó el encabezado editorial F.08.');
if (!/F\.08\.1\*\* Inventario consonántico japonés y combinaciones consonante-vocal/u.test(editorial)) fail('El descriptor original de combinaciones consonante-vocal cambió inesperadamente.');

for (const entry of references.entries) {
  const item = itemById.get(entry.itemId);
  const voiceIndex = createHash('sha256').update(entry.audioRef).digest()[0] % voiceCatalog.voices.length;
  const plannedVoice = voiceCatalog.voices[voiceIndex];
  if (!item || item.form !== entry.transcript) fail(`Transcripción sin ítem canónico del lote: ${entry.audioRef}`);
  if (entry.sourceRefId !== audioSource?.id || entry.license?.id !== audioSource?.license?.id || !entry.sourceNote) fail(`Fuente/licencia propia incompleta: ${entry.audioRef}`);
  if (entry.review?.status !== 'draft') fail(`La revisión de la asignación curricular sigue pendiente: ${entry.audioRef}`);
  if (entry.file || entry.path || entry.sha256 || entry.status === 'available') fail(`Una referencia planned no puede afirmar archivo disponible: ${entry.audioRef}`);
  if (entry.plannedVoiceId !== plannedVoice?.id || entry.voiceCredit !== plannedVoice?.credit) fail(`La voz prevista no coincide con el selector y catálogo configurados: ${entry.audioRef}`);
}

const refsFor = editorialId => {
  const target = expected.get(editorialId);
  const objectiveId = target?.objectiveId;
  return allTasks.filter(task => task.objectiveId === objectiveId).map(task => audioById.get(task.audioRef)).filter(Boolean);
};

for (const targetId of expectedEditorialIds) {
  const target = expected.get(targetId);
  if (!target) { fail(`${targetId}: target ausente`); continue; }
  const objective = objectiveById.get(target?.objectiveId);
  const lesson = lessonById.get(target?.lessonId);
  const unit = unitById.get(target?.unitId);
  const matches = allTasks.filter(task => task.objectiveId === objective?.id);
  const refs = matches.map(task => audioById.get(task.audioRef));
  const plan = batch.teachingPlans.find(candidate => candidate.lessonId === lesson?.id);

  if (!target?.receptionScope || !target.scopeLimit) fail(`${targetId}: alcance y límite de cobertura deben ser explícitos.`);
  if (!objective || objective.editorialId !== targetId || objective.unitId !== target.unitId || objective.modality !== 'listening' || objective.dimension !== 'listening-comprehension' || objective.status !== 'draft') fail(`${targetId}: objetivo receptivo inválido o sin vínculo editorial.`);
  if (!lesson || lesson.reference !== targetId || lesson.unitId !== target.unitId || lesson.status !== 'draft' || lesson.payloadLoading !== 'deferred') fail(`${targetId}: falta lección draft diferida.`);
  if (!unit || unit.status !== 'draft' || unit.editorialIds?.length !== 1 || unit.editorialIds[0] !== targetId) fail(`${targetId}: falta unidad draft enlazada.`);
  const expectedPartStatus = ['F.08.4', 'F.08.5'].includes(targetId) ? 'partial' : 'implemented';
  if (!unit?.parts?.some(part => part.editorialId === targetId && part.sourceHref === 'temario-01-fundamentos.md#F-08' && part.status === expectedPartStatus && part.lessonIds.includes(lesson?.id))) fail(`${targetId}: parte/unidad no enlaza sección, lección y estado de cobertura esperados.`);
  if (expectedPartStatus === 'partial' && !target.partialReason) fail(`${targetId}: el estado parcial requiere causa humana concreta.`);
  if (expectedPartStatus === 'implemented' && target.partialReason) fail(`${targetId}: el estado parcial solo se reserva para operación que requiere grabación humana.`);
  if (!Array.isArray(objective?.prerequisites) || objective.prerequisites.length) fail(`${targetId}: los prerrequisitos no pueden inventar gates no declarados.`);
  if (matches.length < 2) fail(`${targetId}: requiere al menos dos oportunidades independientes.`);
  if (refs.some(ref => !ref)) fail(`${targetId}: tarea sin referencia en el archivo de audio propio.`);
  if (new Set(matches.map(task => task.audioRef)).size !== matches.length) fail(`${targetId}: reutiliza audioRef en oportunidades independientes.`);
  if (new Set(refs.filter(Boolean).map(ref => ref.transcript)).size !== refs.length) fail(`${targetId}: las oportunidades deben variar el estímulo, no repetir una transcripción espejo.`);
  if (!lesson?.items?.includes(objective?.itemId)) fail(`${targetId}: la lección no incluye el ítem del objetivo.`);
  if (lesson && !lesson.items.every(id => itemById.has(id))) fail(`${targetId}: la lección referencia ítems ausentes.`);
  if (!plan || plan.review?.status !== 'draft' || !plan.steps?.length) fail(`${targetId}: falta un modelo previo draft.`);
  const clipsAvailable = refsFor(targetId).every(ref => media.some(asset => asset.id === ref.audioRef && asset.status === 'available'));
  if (unit?.requirements?.find(row => row.modality === 'listening')?.status !== (clipsAvailable ? 'present-demo' : 'proposed')) fail(`${targetId}: disponibilidad de escucha no concuerda con el catálogo de medios.`);
  if (unit?.requirements?.find(row => row.modality === 'speaking')?.status !== 'not-applicable') fail(`${targetId}: habla no puede ser gate del objetivo receptivo.`);
  if (target?.guidedPractice?.mode !== 'guided' || target.guidedPractice.modality !== 'speaking' || target.guidedPractice.status !== 'proposed' || target.guidedPractice.requiredForN5 !== false || target.guidedPractice.scored !== false) fail(`${targetId}: habla/articulación debe seguir como práctica guiada opcional sin puntuación ni gate N5.`);

  for (let index = 0; index < matches.length; index++) {
    const task = matches[index];
    const ref = refs[index];
    const examples = plan?.steps.flatMap(step => step.examples ?? []) ?? [];
    if (task.mode !== 'independent' || task.kind !== 'short-answer' || task.itemId !== objective?.itemId || task.payloadLoading !== undefined) fail(`Tarea no es respuesta breve independiente compatible: ${task.id}`);
    if (JSON.stringify(task.responseSpec) !== JSON.stringify({ language: 'ja', system: 'romaji', input: 'keyboard' })) fail(`Respuesta debe ser texto libre por teclado: ${task.id}`);
    if (!task.prompt?.trim() || task.stimulus || task.modelAnswer || task.selfCheckCriteria || task.options || task.choices) fail(`La recuperación filtra modelo o se convierte en opción múltiple: ${task.id}`);
    if (!ref || task.acceptedAnswers?.length !== ref.acceptedAnswers?.length || JSON.stringify(task.acceptedAnswers) !== JSON.stringify(ref.acceptedAnswers) || !task.acceptedAnswers.includes(ref.writtenAnswer)) fail(`Respuesta/ref inconsistente: ${task.id}`);
    if ([ref?.transcript].some(answer => answer && task.prompt.includes(answer)) || [ref?.writtenAnswer, ...(ref?.acceptedAnswers ?? [])].some(answer => answer && containsStandaloneLatin(task.prompt, answer))) fail(`La recuperación filtra transcripción o solución: ${task.id}`);
    if (ref && lesson && !lesson.items?.includes(ref.itemId)) fail(`El ítem auditivo ${ref.itemId} no está enlazado a ${lesson.id}.`);
    if (ref && !examples.some(example => example.audioRef === ref.audioRef && example.transcript === ref.transcript && example.answer === ref.writtenAnswer && example.context?.includes(ref.audioRef))) fail(`El modelo previo no enseña la transcripción/respuesta de ${task.id}.`);
  }
}

const transcripts = editorialId => new Set(refsFor(editorialId).map(ref => ref.transcript));
const containsKana = (set, chars) => [...chars].every(char => [...set].some(form => form.includes(char)));

// Regression for P1: いえ and あお are vowel-only and cannot satisfy F.08.1.
const cvTranscripts = refsFor('F.08.1').map(ref => ref.transcript);
const consonantKana = new Set('かきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ');
const hasConsonantVowelSamples = forms => forms.length >= 2 && forms.every(form => [...form].some(char => consonantKana.has(char)));
if (hasConsonantVowelSamples(['いえ', 'あお'])) fail('Regresión del guard: いえ/あお no deben pasar F.08.1 sin consonantes.');
if (!hasConsonantVowelSamples(cvTranscripts)) fail('F.08.1 debe tener al menos dos estímulos con combinaciones consonante-vocal; vocales solas como いえ/あお no sirven.');
if (cvTranscripts.some(form => ['いえ', 'あお'].includes(form))) fail('F.08.1 volvió a usar el par de estímulos vocales que causó P1.');

if (!containsKana(transcripts('F.08.2'), 'しちつふじ')) fail('F.08.2 debe cubrir し・ち・つ・ふ・じ con estímulos propios.');
if (!refsFor('F.08.2').some(ref => ref.transcript.includes('し') && !/[ゃゅょ]/u.test(ref.transcript))) fail('F.08.2 necesita し en kana grande; しゃしん por sí sola no acredita este objetivo.');
if (transcripts('F.08.2').has('しゃしん')) fail('しゃしん no puede ser el único apoyo de し en F.08.2; し y el yōon deben tener estímulos diferenciados.');
if (!['か','が','さ','ざ','た','だ','は','ば','ぱ'].every(form => transcripts('F.08.3').has(form))) fail('F.08.3 debe conservar los pares sordos/sonoros seleccionados.');
if (!containsKana(transcripts('F.08.4'), 'らりる') || !/grabacion(?:es)? humanas?/i.test(expected.get('F.08.4')?.partialReason ?? '') || !/TTS.*no garantiza/i.test(expected.get('F.08.4')?.partialReason ?? '')) fail('F.08.4 requiere muestras de ら行 y motivo concreto de grabación humana pendiente.');
if (!containsKana(transcripts('F.08.5'), 'ふしちつ') || !/humanas?/i.test(expected.get('F.08.5')?.partialReason ?? '') || !/TTS.*no garantiza/i.test(expected.get('F.08.5')?.partialReason ?? '')) fail('F.08.5 requiere ふ/し/ち/つ y límite explícito para variantes acústicas.');
if (!['きゃ','きや','しゃ','しや'].every(form => transcripts('F.08.6').has(form))) fail('F.08.6 debe contrastar yōon con secuencias de kana grandes.');
if (!['す','つ','じ','ず'].every(form => transcripts('F.08.7').has(form))) fail('F.08.7 debe incluir dos pares sonoros próximos.');

for (const lesson of batch.lessons) {
  if (lesson.coverMediaId || lesson.coverStatus === 'selected-preview') fail(`Portada no pendiente: ${lesson.id}`);
}
for (const unit of batch.units) {
  if (unit.coverMediaId || unit.cover?.status === 'selected-preview') fail(`Portada no pendiente: ${unit.id}`);
  if (media.some(asset => asset.kind === 'image' && asset.coverFor?.includes(unit.id))) fail(`Hay una portada asignada a ${unit.id}; debe quedar pendiente.`);
}

// Exercise the shared TypeScript adapter in isolation when Vite is already installed.
// Never load the global catalog or install dependencies as part of this focal check.
let adapterMode = 'SSR no disponible';
for (const fragment of ['batch.lessons.map', 'lesson.items.map', 'itemById.get(id)', 'tasks: lesson.tasks as Task[]', 'batch.units.map', 'batch.learningPathLessonIds']) {
  if (!adapterSource.includes(fragment)) fail(`Cambió el contrato esperado de course-batch-adapter: ${fragment}`);
}
try {
  const { createServer } = await import('vite');
  const server = await createServer({ configFile: false, cacheDir: '/tmp/shirube-c07-f08-vite-cache', logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
  try {
    const { adaptCourseBatch } = await server.ssrLoadModule('/src/course/course-batch-adapter.ts');
    const adapterResult = adaptCourseBatch({
      items: batch.items,
      objectives: batch.objectives,
      lessons: batch.lessons,
      units: batch.units,
      learningPathLessonIds: batch.learningPathLessonIds,
    }, [], 'F.08 source guard');
    if (adapterResult.lessons.length !== 7 || adapterResult.units.length !== 7) fail('El adaptador no proyectó las siete unidades/lecciones.');
    if (adapterResult.lessons.some(lesson => lesson.items.some(item => !item?.id) || lesson.tasks.length < 2)) fail('La proyección perdió ítems o tareas de recuperación.');
    if (adapterResult.units.some(unit => unit.cover?.status !== 'pending-selection' || unit.objectiveIds.length !== 1)) fail('La proyección alteró objetivos o convirtió portadas pendientes.');
    if (JSON.stringify(adapterResult.learningPathLessonIds) !== JSON.stringify(batch.learningPathLessonIds)) fail('El adaptador alteró la ruta de aprendizaje F.08.');
    adapterMode = 'course-batch-adapter via isolated Vite SSR; global catalog untouched';
  } finally {
    await server.close();
  }
} catch (error) {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && /Cannot find package ['"]vite['"]/.test(error.message)) {
    adapterMode = 'SSR skipped: vite not installed; adapter source contract checked';
  } else {
    fail(`Adaptación TypeScript por Vite SSR falló: ${error.message}`);
  }
}

if (errors.length) {
  console.error(`F.08 source guard: ${errors.length} error(es)`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({
    status: 'OK',
    source: fileURLToPath(new URL('../src/course/f08-batch.json', import.meta.url)),
    editorialIds: batch.editorialTargets.length,
    selectedObjectives: batch.objectives.length,
    independentWrittenListeningOpportunities: allTasks.length,
    opportunitiesByEditorialId: Object.fromEntries(expectedEditorialIds.map(id => [id, allTasks.filter(task => task.objectiveId === expected.get(id)?.objectiveId).length])),
    distinctPlannedAudioRefs: references.entries.length,
    registeredInMediaCatalog: references.entries.filter(entry => media.some(asset => asset.id === entry.audioRef)).length,
    availableAudioAssets: references.entries.filter(entry => media.some(asset => asset.id === entry.audioRef && asset.status === 'available')).length,
    plannedVoiceDistribution: Object.fromEntries(voiceCatalog.voices.map(voice => [voice.id, references.entries.filter(entry => entry.plannedVoiceId === voice.id).length])),
    humanRecordingStillRequired: ['F.08.4', 'F.08.5'],
    compatibility: adapterMode,
    review: 'draft; audio availability from media catalog; pronunciation pending; covers pending',
  }, null, 2));
}
