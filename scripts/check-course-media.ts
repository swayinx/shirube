import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mimeByExtension = new Map([['.svg', 'image/svg+xml'], ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.webp', 'image/webp'], ['.mp3', 'audio/mpeg'], ['.ogg', 'audio/ogg'], ['.wav', 'audio/wav'], ['.m4a', 'audio/mp4']]);
const validReviewStates = new Set(['pending', 'checked', 'approved', 'rejected', 'not-required']);
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(value) || Number.isNaN(Date.parse(value))) return false;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

export async function validateCourseMedia(catalog, baseDir = root) {
  const errors: string[] = [];
  const pending: Array<Record<string, any>> = [];
  const present: Array<Record<string, any>> = [];
  const publishable: Array<Record<string, any>> = [];
  const duplicateHashes: Array<Record<string, any>> = [];
  if (catalog?.schema !== 'shirube.course-media.v1' || !Array.isArray(catalog.resources)) return { errors: ['schema o resources inválidos'], pending, present, publishable, duplicateHashes };
  const ids = new Set<string>();
  const hashOwners = new Map<string, string>();
  for (const [index, media] of catalog.resources.entries()) {
    const where = `resources[${index}] (${media?.id ?? 'sin id'})`;
    const mediaErrors: string[] = [];
    const fail = message => mediaErrors.push(`${where}: ${message}`);
    if (!media?.id || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(media.id)) fail('ID ausente o inestable');
    if (ids.has(media?.id)) fail('ID duplicado');
    ids.add(media?.id);
    if (!['image', 'audio'].includes(media?.kind)) fail('kind debe ser image o audio');
    if (!['available', 'planned'].includes(media?.status)) fail('status debe ser available o planned');
    if (!media?.source || (media.status === 'available' ? !media.source.url : !(media.source.url || media.source.proposal))) fail('falta procedencia verificable');
    if (!media?.reviews?.asset || !media?.reviews?.didactic) fail('faltan revisiones separadas de asset/didactic');
    if (media?.kind === 'audio') {
      if (!Array.isArray(media.itemIds) || !media.itemIds.length || media.itemIds.some(id => typeof id !== 'string' || !id.trim()) || new Set(media.itemIds).size !== media.itemIds.length) fail('audio requiere itemIds únicos y no vacíos');
      if (!Array.isArray(media.uses) || !media.uses.includes('teaching-audio')) fail('audio requiere declarar teaching-audio en uses');
      if (media.uses?.some(use => !['teaching-audio', 'listening-practice-unverified', 'listening-model'].includes(use))) fail('uses de audio contiene un propósito desconocido');
      if (media.status === 'available' && media.uses?.includes('listening-practice-unverified')) {
        if (media.production?.method !== 'synthesized') fail('listening-practice-unverified requiere audio sintetizado con producción declarada');
        if (media.reviews?.pronunciation?.status === 'approved' && !media.uses?.includes('listening-model')) fail('audio con pronunciación aprobada debe declarar listening-model');
      }
    }
    for (const [key, rawReview] of Object.entries(media?.reviews ?? {})) {
      const review = rawReview as Record<string, any> | undefined;
      if (!validReviewStates.has(review?.status)) fail(`estado de revisión ${key} inválido`);
      if (review && ['checked', 'approved'].includes(review.status) && (
        typeof review.reviewer !== 'string' || !review.reviewer.trim() ||
        typeof review.scope !== 'string' || !review.scope.trim() ||
        !validDate(review.reviewedAt)
      )) fail(`revisión ${key} aprobada sin revisor, fecha válida y alcance`);
      if (review?.status === 'not-required' && (typeof review.note !== 'string' || !review.note.trim())) fail(`revisión ${key} not-required requiere justificación`);
    }
    if (media?.kind === 'image' && (media.decorative === true ? media.alt !== '' : typeof media.alt !== 'string' || !media.alt.trim())) fail('alt debe estar vacío solo para arte decorativo; en otro caso debe describir la imagen');
    if (media?.coverFor !== undefined && (
      media.kind !== 'image' || !(media.decorative === true && media.alt === '' || media.uses?.includes('course-cover') && media.semantic && media.decorative === false && media.alt?.trim()) || !Array.isArray(media.coverFor) || !media.coverFor.length ||
      media.coverFor.some(id => typeof id !== 'string' || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(id)) ||
      new Set(media.coverFor).size !== media.coverFor.length
    )) fail('coverFor requiere IDs únicos y no vacíos en un medio image');
    if (Array.isArray(media?.coverFor) && media.coverFor.length && (typeof media.source?.workId !== 'string' || !media.source.workId.trim())) fail('una cubierta con coverFor requiere source.workId para identificar la obra');
    if (media?.kind === 'audio' && (!media.language || !media.transcript || !media.system || !media.objective?.id || !media.objective?.statement)) fail('audio requiere idioma, transcript, sistema y objetivo');
    if (media?.production !== undefined) {
      const production = media.production;
      if (media.kind !== 'audio' || production?.method !== 'synthesized' ||
          ![production.engine, production.engineVersion, production.voiceId, production.voiceVersion].every(value => typeof value === 'string' && value.trim()) ||
          (production.settings !== undefined && (!production.settings || typeof production.settings !== 'object' || Array.isArray(production.settings) ||
            Object.values(production.settings).some(value => !['string', 'number'].includes(typeof value) || (typeof value === 'number' && !Number.isFinite(value)))))) {
        fail('synthesis metadata requiere audio, motor/versión, voz/versión y settings escalares');
      }
    }

    if (media?.status === 'planned') {
      if (media.file || media.sha256 || media.mimeType) fail('planned no puede afirmar archivo, MIME o hash');
      if (media.kind === 'audio' && (typeof media.plannedReason !== 'string' || !media.plannedReason.trim())) fail('audio planned requiere un motivo específico por clip');
      pending.push(media.id);
      errors.push(...mediaErrors);
      continue;
    }
    if (!media.file || !media.sha256 || !/^[a-f0-9]{64}$/.test(media.sha256)) { fail('available requiere archivo y SHA-256 válido'); errors.push(...mediaErrors); continue; }
    const relative = media.file.replaceAll('\\', '/');
    if (path.isAbsolute(relative) || relative.split('/').includes('..')) { fail('ruta de archivo debe ser relativa y permanecer dentro del proyecto'); continue; }
    const expectedMime = mimeByExtension.get(path.extname(relative).toLowerCase());
    if (!expectedMime || expectedMime !== media.mimeType || (media.kind === 'image') !== expectedMime.startsWith('image/')) fail('extensión, MIME y kind no coinciden');
    let fileVerified = false;
    try {
      const bytes = await readFile(path.join(baseDir, relative));
      const actual = createHash('sha256').update(bytes).digest('hex');
      if (actual !== media.sha256) fail(`hash no coincide (actual ${actual})`);
      else fileVerified = expectedMime === media.mimeType && (media.kind === 'image') === Boolean(expectedMime?.startsWith('image/'));
    } catch { fail(`archivo no encontrado: ${relative}`); }
    if (!media.license?.id || !media.license?.name || !media.license?.redistribution) fail('available requiere licencia y alcance de redistribución');
    if (media.kind === 'audio' && (!media.source?.provider || !media.source?.workId || !media.source?.title || !media.source?.creator || !media.source?.speaker || !validDate(media.source?.recordedAt) || !media.source?.licenseUrl)) fail('audio available requiere título/obra, autoría/voz, fecha de grabación y URL de licencia verificables');
    if (hashOwners.has(media.sha256)) duplicateHashes.push({ sha256: media.sha256, ids: [hashOwners.get(media.sha256), media.id] });
    else hashOwners.set(media.sha256, media.id);
    if (fileVerified) present.push(media.id);
    const requiredReviews = media.kind === 'audio' ? ['asset', 'pronunciation', 'didactic'] : ['asset', media.decorative === true ? 'decorative' : 'didactic'];
    const approved = requiredReviews.every(key => media.reviews?.[key]?.status === 'approved');
    if (fileVerified && media.license?.id && media.license?.name && media.license?.redistribution && media.source?.url && approved && !mediaErrors.length) publishable.push(media.id);
    errors.push(...mediaErrors);
  }
  return { errors, pending, present, publishable, duplicateHashes };
}

export function validateCourseReferences(course, mediaCatalog, { partialItems = false } = {}) {
  const errors: string[] = [];
  if (!Array.isArray(course?.lessons)) return ['el módulo externo no exporta lessons[]'];
  const mediaIds = new Set(mediaCatalog?.resources?.map(media => media.id) ?? []);
  const itemIds = new Set(course?.items?.map(item => item.id) ?? []);
  const objectiveById = new Map<string, Record<string, any>>(course?.objectives?.map(objective => [objective.id, objective]) ?? []);
  if (!partialItems) for (const media of mediaCatalog?.resources ?? []) {
    for (const itemId of media.itemIds ?? []) if (!itemIds.has(itemId)) errors.push(`media:${media.id}->itemId:${itemId}`);
  }
  for (const lesson of course?.lessons ?? []) {
    if (lesson.coverMediaId && !mediaIds.has(lesson.coverMediaId)) errors.push(`lesson:${lesson.id}->coverMediaId:${lesson.coverMediaId}`);
    for (const task of lesson.tasks ?? []) {
      const refs = [...(Array.isArray(task.mediaIds) ? task.mediaIds : []), ...(typeof task.mediaId === 'string' ? [task.mediaId] : [])];
      for (const mediaId of refs) if (!mediaIds.has(mediaId)) errors.push(`task:${task.id}->mediaId:${mediaId}`);
      const objective = objectiveById.get(task.objectiveId);
      if (objective?.dimension === 'listening-comprehension' && typeof task.audioRef !== 'string' && typeof task.textRef !== 'string') errors.push(`task:${task.id}->audioRef or textRef: required for listening objective`);
      if (task.audioRef) {
        const media = mediaCatalog.resources.find(candidate => candidate.id === task.audioRef);
        if (!media) errors.push(`task:${task.id}->audioRef:${task.audioRef}`);
        else {
          if (media.kind !== 'audio') errors.push(`task:${task.id}->audioRef:${task.audioRef}: must reference audio`);
          if (!media.uses?.some(use => ['listening-practice-unverified', 'listening-model'].includes(use))) errors.push(`task:${task.id}->audioRef:${task.audioRef}: listening purpose is not declared`);
          if (!media.itemIds?.includes(task.itemId)) errors.push(`task:${task.id}->audioRef:${task.audioRef}: resource is not associated with item ${task.itemId}`);
          if (objective?.dimension !== 'listening-comprehension') errors.push(`task:${task.id}->audioRef:${task.audioRef}: task objective must be listening-comprehension`);
        }
      }
    }
  }
  return errors;
}

export function validateCourseUnitCovers(course, mediaCatalog) {
  const errors: string[] = [];
  const pending: Array<Record<string, any>> = [];
  const selected: Array<Record<string, any>> = [];
  if (!Array.isArray(course?.didacticUnits)) return { errors: ['el módulo externo no exporta didacticUnits[]'], pending, selected };
  const byId = new Map<string, Record<string, any>>(mediaCatalog?.resources?.map(media => [media.id, media]) ?? []);
  const seen: Record<string, Map<string, string>> = { mediaId: new Map(), file: new Map(), sha256: new Map(), workId: new Map() };
  const lessonsById = new Map<string, Record<string, any>>((course.lessons ?? []).map(lesson => [lesson.id, lesson]));
  const curricularLessonIds = new Set<string>(course.didacticUnits.flatMap(unit => unit.lessons ?? []));
  const assignmentsByTarget = new Map<string, string>();
  const mappedOwners: Record<string, Map<string, { mediaId: string; targetId: string }>> = { mediaId: new Map(), file: new Map(), sha256: new Map(), workId: new Map() };
  for (const media of mediaCatalog?.resources ?? []) {
    for (const targetId of media.coverFor ?? []) {
      const previous = assignmentsByTarget.get(targetId);
      if (previous) errors.push(`coverFor:${targetId}: asignado a ${previous} y ${media.id}`);
      else assignmentsByTarget.set(targetId, media.id);
      for (const [key, value] of [['mediaId', media.id], ['file', media.file], ['sha256', media.sha256], ['workId', media.source?.workId]]) {
        if (!value) continue;
        const prior = mappedOwners[key].get(value);
        if (prior && prior.targetId !== targetId) errors.push(`coverFor:${targetId}: ${key} ya asignado a ${prior.targetId}; las cubiertas curriculares requieren obras distintas`);
        else if (!prior) mappedOwners[key].set(value, { mediaId: media.id, targetId });
      }
    }
  }
  const validateAssignment = (label, mediaId, ownerId) => {
    const media = byId.get(mediaId);
    if (!media) { errors.push(`${label}->${mediaId}: medio desconocido`); return; }
    if (media.kind !== 'image') errors.push(`${label}->${mediaId}: la cubierta debe ser image`);
    if (media.status !== 'available' || !media.file || !media.sha256) errors.push(`${label}->${mediaId}: el archivo debe estar disponible con hash`);
    if (!(media.decorative === true || media.uses?.includes('course-cover') && media.semantic && media.alt?.trim())) errors.push(`${label}->${mediaId}: la cubierta seleccionada necesita un propósito y alternativa válidos`);
    if (typeof media.source?.workId !== 'string' || !media.source.workId.trim()) errors.push(`${label}->${mediaId}: falta identidad de obra workId`);
    selected.push({ label, mediaId, file: media.file, sha256: media.sha256, workId: media.source?.workId });
    for (const [key, value] of [['mediaId', mediaId], ['file', media.file], ['sha256', media.sha256], ['workId', media.source?.workId]]) {
      if (!value) continue;
      const prior = seen[key].get(value);
      if (prior) errors.push(`${label}: ${key} ya asignado a ${prior}; unidades y subunidades curriculares requieren obras distintas`);
      else seen[key].set(value, ownerId);
    }
  };
  for (const unit of course.didacticUnits) {
    const label = `unit:${unit.id}:cover`;
    const cover = unit.cover;
    const mappedId = assignmentsByTarget.get(unit.id);
    if (mappedId && typeof cover?.mediaId === 'string' && cover.mediaId !== mappedId) errors.push(`${label}: coverFor resuelve ${mappedId}, pero la unidad selecciona ${cover.mediaId}`);
    if (!mappedId && typeof cover?.mediaId === 'string') errors.push(`${label}: mediaId no tiene correspondencia coverFor en el manifiesto`);
    if (!cover || cover.status === 'pending-selection' || !cover.mediaId) {
      pending.push({ targetId: unit.id, reason: 'falta una asignación propia de portada' });
      continue;
    }
    if (cover?.status !== 'selected-preview') errors.push(`${label}: estado debe ser selected-preview`);
    if (cover?.unique !== true) errors.push(`${label}: unique debe ser true`);
    if (typeof cover?.note !== 'string' || !cover.note.trim()) errors.push(`${label}: falta nota de alcance/revisión`);
    if (typeof cover?.mediaId !== 'string') { errors.push(`${label}: falta mediaId`); continue; }
    validateAssignment(label, cover.mediaId, `unit:${unit.id}`);
  }
  for (const lessonId of curricularLessonIds) {
    const lesson = lessonsById.get(lessonId);
    if (!lesson) { errors.push(`lesson:${lessonId}: unidad referencia lección curricular inexistente`); continue; }
    if (lesson.review === true) { errors.push(`lesson:${lessonId}: un repaso no debe aparecer como subunidad curricular`); continue; }
    const label = `lesson:${lesson.id}:cover`;
    const mappedId = assignmentsByTarget.get(lesson.id);
    if (mappedId && lesson.coverMediaId && lesson.coverMediaId !== mappedId) errors.push(`${label}: coverFor resuelve ${mappedId}, pero la lección selecciona ${lesson.coverMediaId}`);
    if (!mappedId && lesson.coverMediaId) errors.push(`${label}: coverMediaId no tiene correspondencia coverFor en el manifiesto`);
    if (typeof lesson.coverMediaId !== 'string' || !lesson.coverMediaId) {
      pending.push({ targetId: lesson.id, lessonId: lesson.id, reason: 'falta una asignación propia de portada' });
      continue;
    }
    const media = byId.get(lesson.coverMediaId);
    if (media?.status === 'planned') {
      pending.push({ targetId: lesson.id, lessonId: lesson.id, mediaId: media.id, reason: 'el medio está planeado y aún no tiene archivo verificable' });
      continue;
    }
    validateAssignment(label, lesson.coverMediaId, `lesson:${lesson.id}`);
  }
  const knownTargets = new Set([...course.didacticUnits.map(unit => unit.id), ...curricularLessonIds]);
  for (const [targetId, mediaId] of assignmentsByTarget) {
    if (!knownTargets.has(targetId)) pending.push({ targetId, mediaId, reason: 'el destino aún no aparece en el catálogo cargado' });
  }
  return { errors, pending, selected };
}

export function runItemReferenceSmoke(course, mediaCatalog) {
  assert.deepEqual(validateCourseReferences(course, mediaCatalog), [], 'manifest item references must resolve in course.items');
  const testMedia = structuredClone(mediaCatalog);
  const audio = testMedia.resources.find(resource => resource.kind === 'audio');
  assert.ok(audio?.itemIds?.length, 'fixture requires manifest-owned audio itemIds');
  audio.itemIds[0] = 'item.unknown';
  assert.ok(validateCourseReferences(course, testMedia).some(error => error.includes('item.unknown')),
    'unresolved media item references must fail');
  const listeningMedia = structuredClone(mediaCatalog);
  const listeningAudio = listeningMedia.resources.find(resource => resource.kind === 'audio');
  listeningAudio.uses = [...new Set([...(listeningAudio.uses ?? []), 'listening-practice-unverified'])];
  const listeningObjective = { id: 'obj.fixture.listen', itemId: listeningAudio.itemIds[0], dimension: 'listening-comprehension' };
  const listeningCourse = { items: course.items, objectives: [listeningObjective], lessons: [{ id: 'lesson.fixture.listen', tasks: [{ id: 'task.fixture.listen', itemId: listeningObjective.itemId, objectiveId: listeningObjective.id, audioRef: listeningAudio.id }] }] };
  assert.deepEqual(validateCourseReferences(listeningCourse, listeningMedia), [], 'listening tasks must resolve a declared audio purpose');
  listeningCourse.lessons[0].tasks[0].audioRef = 'audio.fixture.missing';
  assert.ok(validateCourseReferences(listeningCourse, listeningMedia).some(error => error.includes('audio.fixture.missing')), 'unknown listening audio must fail');
}

export function runUnitCoverSmokeFixtures(course, mediaCatalog) {
  assert.ok(course?.didacticUnits?.length >= 2, 'fixture requires at least two didactic units');
  const mutate = fn => {
    const testCourse = { ...course, didacticUnits: course.didacticUnits.map(unit => ({ ...unit, cover: { ...unit.cover } })), lessons: course.lessons.map(lesson => ({ ...lesson })) };
    const testMedia = structuredClone(mediaCatalog);
    fn(testCourse, testMedia);
    assert.ok(validateCourseUnitCovers(testCourse, testMedia).errors.length > 0);
  };
  mutate(testCourse => { testCourse.didacticUnits[1].cover.mediaId = testCourse.didacticUnits[0].cover.mediaId; });
  mutate((testCourse, testMedia) => {
    const first = testMedia.resources.find(media => media.id === testCourse.didacticUnits[0].cover.mediaId);
    const second = testMedia.resources.find(media => media.id === testCourse.didacticUnits[1].cover.mediaId);
    second.coverFor = [...first.coverFor];
  });
  mutate(testCourse => { testCourse.didacticUnits[0].cover.mediaId = 'cover.reference.unknown'; });
  mutate((testCourse, testMedia) => {
    const resource = testMedia.resources.find(media => media.id === testCourse.didacticUnits[0].cover.mediaId);
    resource.kind = 'audio';
  });
  mutate((testCourse, testMedia) => {
    const second = testMedia.resources.find(media => media.id === testCourse.didacticUnits[1].cover.mediaId);
    const first = testMedia.resources.find(media => media.id === testCourse.didacticUnits[0].cover.mediaId);
    second.source.workId = first.source.workId;
  });
  mutate((testCourse, testMedia) => {
    const second = testMedia.resources.find(media => media.id === testCourse.didacticUnits[1].cover.mediaId);
    const first = testMedia.resources.find(media => media.id === testCourse.didacticUnits[0].cover.mediaId);
    second.file = first.file;
  });
  mutate((testCourse, testMedia) => {
    const second = testMedia.resources.find(media => media.id === testCourse.didacticUnits[1].cover.mediaId);
    const first = testMedia.resources.find(media => media.id === testCourse.didacticUnits[0].cover.mediaId);
    second.sha256 = first.sha256;
  });
  mutate((testCourse, testMedia) => {
    const resource = testMedia.resources.find(media => media.id === testCourse.didacticUnits[0].cover.mediaId);
    resource.status = 'planned'; resource.file = undefined; resource.sha256 = undefined;
  });
  mutate(testCourse => {
    const lesson = testCourse.lessons.find(candidate => testCourse.didacticUnits.some(unit => unit.lessons.includes(candidate.id)) && !candidate.review);
    lesson.coverMediaId = testCourse.didacticUnits[0].cover.mediaId;
  });
  mutate((testCourse, testMedia) => {
    const lesson = testCourse.lessons.find(candidate => testCourse.didacticUnits.some(unit => unit.lessons.includes(candidate.id)) && !candidate.review);
    const selectedId = testCourse.didacticUnits[0].cover.mediaId;
    const selected = testMedia.resources.find(media => media.id === selectedId);
    const recolorClone = structuredClone(selected);
    recolorClone.id = `${selected.id}.clone`;
    recolorClone.file = 'fixture/recolored.svg';
    recolorClone.sha256 = 'c'.repeat(64);
    recolorClone.source.workId = selected.source.workId;
    testMedia.resources.push(recolorClone);
    lesson.coverMediaId = recolorClone.id;
  });
  const pendingCourse = { ...course, didacticUnits: course.didacticUnits.map(unit => ({ ...unit, cover: { ...unit.cover } })), lessons: course.lessons.map(lesson => ({ ...lesson })) };
  const curricularLesson = pendingCourse.lessons.find(lesson => pendingCourse.didacticUnits.some(unit => unit.lessons.includes(lesson.id)) && !lesson.review);
  curricularLesson.coverMediaId = undefined;
  const pendingCoverage = validateCourseUnitCovers(pendingCourse, mediaCatalog);
  assert.ok(!pendingCoverage.errors.some(error => error.startsWith(`lesson:${curricularLesson.id}:cover`)), 'missing child art is not converted to an assignment error');
  assert.ok(pendingCoverage.pending.some(item => item.lessonId === curricularLesson.id), 'missing child art is separately reported as pending');
  const pendingUnitCourse = { ...course, didacticUnits: course.didacticUnits.map(unit => ({ ...unit, cover: { ...unit.cover } })), lessons: course.lessons.map(lesson => ({ ...lesson })) };
  const pendingUnit = pendingUnitCourse.didacticUnits[0];
  pendingUnit.cover = { status: 'pending-selection' };
  const pendingUnitCoverage = validateCourseUnitCovers(pendingUnitCourse, mediaCatalog);
  assert.ok(!pendingUnitCoverage.errors.some(error => error.startsWith(`unit:${pendingUnit.id}:cover`)), 'missing parent art is not an assignment error');
  assert.ok(pendingUnitCoverage.pending.some(item => item.targetId === pendingUnit.id), 'missing parent art is separately reported as pending');
}

async function loadExternalModules(coursePath) {
  const vite = await createServer({ root, configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try {
    const media = await vite.ssrLoadModule('/src/course/media.ts');
    const loadedCourse = await vite.ssrLoadModule(coursePath);
    const course = Array.isArray(loadedCourse.didacticUnits) && Array.isArray(loadedCourse.lessons)
      ? loadedCourse
      : {
          didacticUnits: loadedCourse.batchUnits,
          lessons: loadedCourse.batchLessons,
          items: loadedCourse.batchItems,
        };
    return { media, course };
  } finally { await vite.close(); }
}

export async function runRuntimeSmoke(media, sourceCatalog, course) {
  const coverPlan = JSON.parse(await readFile(path.join(root, 'src/course/cover-plan.json'), 'utf8'));
  const selectedPlanIds = coverPlan.covers.filter(cover => cover.status === 'selected').map(cover => cover.id).sort();
  const covers = structuredClone(sourceCatalog.resources.filter(resource => resource.id.startsWith('cover.reference.') && !resource.semantic));
  assert.ok(covers.length, 'fixtures need historical reference covers');
  assert.ok(covers.every(cover=>!cover.coverFor?.length),'Las referencias históricas no reciben destinos curriculares.');
  assert.ok(covers.every(cover=>!media.mediaResources.some(resource=>resource.id===cover.id)),'La entrada no incluye referencias históricas sin uso.');
  const runtimeLength=media.mediaResources.length;
  // Probar las compuertas de los recursos archivados mediante clones temporales.
  media.mediaResources.push(...covers);
  try {
  for (const cover of covers) {
    assert.equal(media.mediaUsable(cover.id, { purpose: 'decorative-cover', access: 'preview' }).usable, true, `${cover.id} must preview decoratively`);
    assert.equal(media.mediaUsable(cover.id, { purpose: 'didactic', access: 'preview' }).usable, false, `${cover.id} must not be didactic`);
    assert.equal(media.mediaUsable(cover.id, { purpose: 'decorative-cover', access: 'published' }).usable, false, `${cover.id} must not be published`);
  }
  const firstCover = covers[0];
  const originalReviewStatus = firstCover.reviews.decorative.status;
  try {
    firstCover.reviews.decorative.status = 'not-required';
    assert.equal(media.mediaUsable(firstCover.id, { purpose: 'decorative-cover', access: 'published' }).usable, false, 'not-required is not an approval');
  } finally { firstCover.reviews.decorative.status = originalReviewStatus; }
    assert.equal(media.mediaUsable(covers[0].id,{purpose:'course-cover',access:'preview'}).usable,false,'La decoración aleatoria no se usa como portada curricular.');
  } finally {media.mediaResources.splice(runtimeLength);}
  const thematic = media.mediaResources.filter(resource=>resource.semantic);
  assert.deepEqual(thematic.map(resource => resource.semantic.planId).sort(), selectedPlanIds,
    'runtime thematic covers must match the selected cover plan');
  for(const cover of thematic) {
    assert.equal(media.mediaUsable(cover.id,{purpose:'course-cover',access:'preview'}).usable,true);
    assert.equal(media.mediaUsable(cover.id,{purpose:'course-cover',access:'published'}).usable,false);
    assert.equal(media.mediaUsable(cover.id,{purpose:'didactic',access:'preview'}).usable,false,'La portada no acredita enseñanza o evidencia revisada.');
  }
  assert.throws(()=>media.mediaFor(covers[0].id),RangeError,'Los clones de prueba no permanecen en runtime.');
  const declaredAudios = sourceCatalog.resources.filter(resource => resource.kind === 'audio');
  assert.ok(declaredAudios.length >= 16, 'source catalog preserves the sixteen initial audio models; new planned/generated assets may be appended');
  const audios = media.mediaResources.filter(resource => resource.kind === 'audio');
  const activeItemIds = new Set((course?.items ?? []).map(item => item.id));
  const expectedRuntimeAudioIds = declaredAudios.filter(audio => audio.status === 'available' ||
    audio.status === 'planned' && audio.itemIds?.some(itemId => activeItemIds.has(itemId))).map(audio => audio.id);
  assert.deepEqual(audios.map(audio => audio.id), expectedRuntimeAudioIds,
    'runtime must retain every available audio model and planned clips associated with active items');
  for (const audio of audios.filter(value => value.status === 'planned')) {
    assert.ok(audio.plannedReason?.trim(), `${audio.id} planned runtime audio requires its per-clip reason`);
  }
  assert.ok(audios.every(audio => !Object.hasOwn(audio, 'sha256') && !audio.intendedUse && !audio.source.proposal && Object.values(audio.reviews).every(review => !review || !Object.hasOwn(review, 'note'))),
    'runtime audio projection omits hashes and notes retained by media-catalog.json');
  const voiceCatalog = JSON.parse(await readFile(path.join(root, 'src/course/audio-voice-catalog.json'), 'utf8'));
  const voice = voiceCatalog.voices[0];
  const compactAudio = media.decodeCompactVoicevoxAudio([
    'voicevox', 'audio.fixture.compact', 'にほんご', ['word.n5.nihongo'], 0, 0, 0,
    'public/course-audio/n5/d01/audio.fixture.compact.ogg',
  ], {
    voicevoxVoices: [[voice.id, voice.creator, voice.credit, voice.license]],
    voicevoxProductions: [['0.0.0', `speaker:${voice.speakerId}:${voice.styleName}`]],
    voicevoxDates: ['2026-10-20'],
    resources: [],
  });
  const compactAudioLength = media.mediaResources.length;
  media.mediaResources.push(compactAudio);
  try {
    assert.equal(compactAudio.source.speaker, voice.credit, 'compact audio retains the D5 voice credit');
    assert.equal(compactAudio.license?.id, voice.license.id, 'compact audio retains the voice license');
    assert.equal(compactAudio.reviews.pronunciation?.status, 'pending', 'compact audio cannot approve pronunciation');
    assert.equal(media.mediaUsable(compactAudio.id, { purpose: 'listening-practice-unverified', access: 'preview' }).usable, true,
      'compact VOICEVOX metadata satisfies the checked technical/didactic preview contract');
    assert.equal(media.mediaUsable(compactAudio.id, { purpose: 'listening-model', access: 'preview' }).usable, false,
      'compact VOICEVOX metadata keeps listening-model blocked while pronunciation is pending');
  } finally { media.mediaResources.splice(compactAudioLength); }
  const plannedAudios = declaredAudios.filter(audio => audio.status === 'planned');
  const runtimeAudioIds = new Set(media.mediaResources.filter(audio => audio.kind === 'audio').map(audio => audio.id));
  const plannedAudiosOmittedFromRuntime = plannedAudios.filter(audio => !runtimeAudioIds.has(audio.id));
  const audioRuntimeLength = media.mediaResources.length;
  media.mediaResources.push(...plannedAudiosOmittedFromRuntime.map(audio => structuredClone(audio)));
  try {
  for (const audio of audios) {
    const assetChecked = ['checked', 'approved'].includes(audio.reviews.asset?.status);
    const assetApproved = audio.reviews.asset?.status === 'approved';
    const didacticApproved = audio.reviews.didactic?.status === 'approved';
    const pronunciationApproved = audio.reviews.pronunciation?.status === 'approved';
    assert.equal(media.mediaUsable(audio.id, { purpose: 'listening-model', access: 'preview' }).usable,
      Boolean(audio.uses?.includes('listening-model') && assetChecked && didacticApproved && pronunciationApproved),
      `${audio.id} listening-model preview gate follows its reviews`);
    assert.equal(media.mediaUsable(audio.id, { purpose: 'teaching-audio', access: 'published' }).usable,
      Boolean(audio.uses?.includes('teaching-audio') && assetApproved),
      `${audio.id} teaching publication gate follows asset approval`);
  }
  for (const audio of plannedAudios) assert.equal(media.mediaUsable(audio.id, { purpose: 'teaching-audio', access: 'preview' }).usable, false, `${audio.id} planned must not play`);
  const vowelIds = ['kana.a', 'kana.i', 'kana.u', 'kana.e', 'kana.o'];
  for (const itemId of vowelIds) {
    const candidates = media.teachingAudioForItem(itemId);
    const expectedId = `audio.modelo.kana.${itemId.slice('kana.'.length)}`;
    const candidate = candidates.find(audio => audio.id === expectedId);
    assert.ok(candidate, `${itemId} retains its original manifest-owned teaching audio`);
    assert.equal(candidate.status, 'available', `${itemId} vowel audio is locally available`);
    assert.equal(media.mediaUsable(candidate.id, { purpose: 'teaching-audio', access: 'preview' }).usable, true,
      `${itemId} audio may be an opt-in teaching example without pronunciation approval`);
    assert.equal(media.mediaUsable(candidate.id, { purpose: 'listening-model', access: 'preview' }).usable, false,
      `${itemId} teaching example is not an evaluation model`);
  }
  assert.deepEqual(media.teachingAudioForItem('item.unknown'), []);
  // Fixture sintética: fuente de audio disponible sin licencia no debe pasar el contrato.
  const audioFixture = audios.find(audio => audio.status === 'available');
  assert.ok(audioFixture, 'fixture needs at least one available audio file');
  const originalAudio = structuredClone(audioFixture);
  try {
    audioFixture.reviews.pronunciation = { status: 'pending', note: 'sin revisión lingüística en fixture' };
    audioFixture.reviews.didactic = { status: 'pending', note: 'sin revisión didáctica en fixture' };
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'teaching-audio', access: 'preview' }).usable, true);
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'listening-model', access: 'preview' }).usable, false);
    const attribution = audioFixture.source.creator;
    audioFixture.source.creator = '';
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'teaching-audio', access: 'preview' }).usable, false,
      'el preview necesita atribución completa');
    audioFixture.source.creator = attribution;
    const assetStatus = audioFixture.reviews.asset.status;
    audioFixture.reviews.asset.status = 'pending';
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'teaching-audio', access: 'preview' }).usable, false,
      'el preview necesita verificación técnica del archivo/metadatos');
    audioFixture.reviews.asset.status = assetStatus;
    audioFixture.uses = [...new Set([...audioFixture.uses, 'listening-practice-unverified'])];
    audioFixture.production = { method: 'synthesized', engine: 'fixture-engine', engineVersion: '1', voiceId: 'fixture-voice', voiceVersion: '1' };
    audioFixture.reviews.didactic = { status: 'checked', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Comprobación de objetivo de escucha.' };
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'listening-practice-unverified', access: 'preview' }).usable, true,
      'el audio sintetizado con asset/didactic comprobados se permite en preview mientras pronunciation está pendiente');
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'listening-practice-unverified', access: 'published' }).usable, false,
      'la escucha sin pronunciación aprobada se bloquea fuera de preview');
    assert.equal(media.listeningPracticeUsable(audioFixture.id, 'preview').usable, true,
      'la compuerta compartida permite la práctica TTS no verificada solo en preview');
    assert.equal(media.listeningPracticeUsable(audioFixture.id, 'published').usable, false,
      'la compuerta compartida bloquea la práctica TTS no verificada en published');
    audioFixture.reviews.didactic = { status: 'pending', note: 'sin revisión didáctica' };
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'listening-practice-unverified', access: 'preview' }).usable, false,
      'la práctica no se permite sin revisión didáctica identificada');
    audioFixture.uses = ['teaching-audio', 'listening-model'];
    audioFixture.reviews.asset = { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Hash, archivo y metadatos.' };
    audioFixture.reviews.didactic = { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Adecuación didáctica.' };
    audioFixture.reviews.pronunciation = { status: 'pending', note: 'pronunciación todavía no revisada' };
    assert.equal(media.mediaUsable(audioFixture.id, { purpose: 'listening-model', access: 'preview' }).usable, false,
      'listening-model espera aprobación de pronunciación');
    assert.equal(media.listeningPracticeUsable(audioFixture.id, 'preview').usable, false,
      'la compuerta de tarea respeta la aprobación pendiente de listening-model');
    audioFixture.reviews.pronunciation = { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Pronunciación de la transcripción.' };
    assert.equal(media.listeningPracticeUsable(audioFixture.id, 'preview').usable, true,
      'un modelo con pronunciación aprobada queda disponible para escucha');
    assert.equal(media.listeningPracticeUsable(audioFixture.id, 'published').usable, true,
      'un modelo con asset, pronunciación y didáctica aprobados puede publicarse');
  } finally {
    Object.keys(audioFixture).forEach(key => delete audioFixture[key]);
    Object.assign(audioFixture, originalAudio);
  }
  } finally { media.mediaResources.splice(audioRuntimeLength); }
  assert.throws(() => media.mediaFor('media.unknown'), RangeError);
}

export const invalidSmokeFixtures = [
  { name: 'hash alterado', mutate: media => ({ ...media, sha256: '0'.repeat(64) }) },
  { name: 'archivo ausente en available', mutate: media => ({ ...media, file: 'no-existe.svg' }) },
  { name: 'MIME incompatible', mutate: media => ({ ...media, mimeType: 'image/png' }) },
  { name: 'procedencia ausente en available', mutate: media => ({ ...media, source: {} }) },
  { name: 'solo propuesta como procedencia de available', mutate: media => ({ ...media, source: { proposal: 'docs/pendiente.md' } }) },
  { name: 'licencia ausente en available', mutate: media => ({ ...media, license: null }) },
  { name: 'audio available sin licencia verificable', mutate: media => ({ ...media, license: null }) , audio: true},
  { name: 'audio available sin metadatos de voz', mutate: media => ({ ...media, source: { url: 'https://fixture.invalid/source' } }), audio: true},
  { name: 'revisión aprobada sin revisor no vacío', mutate: media => ({ ...media, reviews: { ...media.reviews, asset: { status: 'approved', reviewer: ' ', reviewedAt: '2026-10-15', scope: 'asset hash' } } }) },
  { name: 'revisión aprobada con fecha inválida', mutate: media => ({ ...media, reviews: { ...media.reviews, asset: { status: 'approved', reviewer: 'Revisor', reviewedAt: '2026-02-31', scope: 'asset hash' } } }) },
  { name: 'síntesis sin versión de voz', mutate: media => ({ ...media, production: { method: 'synthesized', engine: 'synth', engineVersion: '1', voiceId: 'voice' } }) },
  { name: 'ID duplicado', duplicate: true },
];

export async function runSmokeFixtures(catalog) {
  const sample = catalog.resources.find(media => media.kind === 'image' && media.status === 'available');
  assert.ok(sample, 'fixture base needs available image');
  for (const fixture of invalidSmokeFixtures) {
    const audioSample = catalog.resources.find(media => media.kind === 'audio' && media.status === 'available');
    const base = fixture.audio ? audioSample : sample;
    assert.ok(base, `${fixture.name} needs a base resource`);
    const resources = fixture.duplicate ? [...catalog.resources, structuredClone(sample)] : catalog.resources.map(media => media.id === base.id && fixture.mutate ? fixture.mutate(structuredClone(media)) : media);
    const result = await validateCourseMedia({ ...catalog, resources });
    assert.ok(result.errors.length > 0, `fixture debe fallar: ${fixture.name}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const catalog = JSON.parse(await readFile(path.join(root, 'src/course/media-catalog.json'), 'utf8'));
  const result = await validateCourseMedia(catalog);
  await runSmokeFixtures(catalog);
  const requestedCoursePath = process.argv.includes('--catalog') ? process.argv[process.argv.indexOf('--catalog') + 1] : 'src/course/catalog.ts';
  if (!requestedCoursePath || requestedCoursePath.startsWith('-')) throw new Error('--catalog requiere una ruta de módulo dentro del proyecto');
  const absoluteCoursePath = path.resolve(root, requestedCoursePath);
  const courseRelativePath = path.relative(root, absoluteCoursePath);
  if (courseRelativePath.startsWith('..') || path.isAbsolute(courseRelativePath)) throw new Error('el catálogo externo debe estar dentro del proyecto');
  const modules = await loadExternalModules(`/${courseRelativePath.replaceAll('\\', '/')}`);
  await runRuntimeSmoke(modules.media,catalog,modules.course);
  runUnitCoverSmokeFixtures(modules.course, catalog);
  const partialItems = courseRelativePath !== 'src/course/catalog.ts';
  if (!partialItems) runItemReferenceSmoke(modules.course, catalog);
  const referenceErrors = validateCourseReferences(modules.course, catalog, { partialItems });
  const coverCoverage = validateCourseUnitCovers(modules.course, catalog);
  if (result.errors.length) {
    console.error(result.errors.map(error => `ERROR ${error}`).join('\n'));
    process.exitCode = 1;
  } else if (referenceErrors.length || coverCoverage.errors.length) {
    console.error([...referenceErrors.map(error => `ERROR referencia: ${error}`), ...coverCoverage.errors.map(error => `ERROR cubierta: ${error}`)].join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Medios: ${catalog.resources.length}; archivos presentes con hash válido: ${result.present.length}; aptos para publicar: ${result.publishable.length}; propuestas pendientes: ${result.pending.length}.`);
    if (result.pending.length) console.log(`Pendientes: ${result.pending.join(', ')}`);
    if (result.duplicateHashes.length) console.warn(`Hashes compartidos (revisar intención): ${result.duplicateHashes.map(value => value.ids.join(' ↔ ')).join(', ')}`);
    console.log(`Referencias y cubiertas de ${courseRelativePath}: ${coverCoverage.selected.length} asignaciones propias verificadas entre unidades/subunidades; ${coverCoverage.pending.length} destinos con cubierta pendiente o aún no incluidos en el catálogo cargado.`);
    for (const pending of coverCoverage.pending) console.log(`Cubierta pendiente ${pending.targetId}${pending.mediaId ? ` (${pending.mediaId})` : ''}: ${pending.reason}.`);
  }
}
