import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const planPath = path.join(root, 'src/course/cover-plan.json');
const knownKinds = new Set(['unit-overview', 'kana-detail', 'lexical-scene', 'pattern-scene', 'phonetic-scene']);
const sorted = values => [...values].sort();
const same = (left, right) => JSON.stringify(sorted(left)) === JSON.stringify(sorted(right));
const isIdList = value => Array.isArray(value) && value.every(id => typeof id === 'string' && id.trim()) && new Set(value).size === value.length;

/** Comprueba relaciones declaradas entre contenido, destino curricular y obra; no juzga su valor semántico. */
export function validateSemanticCovers(course, plan, resources) {
  const errors = [];
  const fail = (where, message) => errors.push(`${where}: ${message}`);
  if (plan?.schema !== 'shirube.cover-plan.v1' || !Array.isArray(plan.covers)) {
    return ['plan: schema o covers inválidos'];
  }
  if (!Array.isArray(course?.didacticUnits) || !Array.isArray(course?.lessons) || !Array.isArray(course?.items)) {
    return ['course: se requieren didacticUnits[], lessons[] e items[]'];
  }
  if (!Array.isArray(resources)) return ['resources: se requiere un array'];

  const lessonsById = new Map(course.lessons.map(lesson => [lesson.id, lesson]));
  const itemsById = new Map(course.items.map(item => [item.id, item]));
  const unitByLesson = new Map();
  const expected = new Map();
  for (const unit of course.didacticUnits) {
    if (expected.has(unit.id)) fail(`unit:${unit.id}`, 'ID duplicado');
    expected.set(unit.id, { kind: 'unit', unit });
    for (const lessonId of unit.lessons ?? []) {
      const lesson = lessonsById.get(lessonId);
      if (!lesson) { fail(`unit:${unit.id}`, `lección referida inexistente: ${lessonId}`); continue; }
      if (lesson.review === true) { fail(`unit:${unit.id}`, `un repaso no puede ser subunidad: ${lessonId}`); continue; }
      const owners = unitByLesson.get(lessonId) ?? [];
      owners.push(unit);
      unitByLesson.set(lessonId, owners);
      expected.set(lessonId, { kind: 'lesson', lesson, unit });
    }
  }
  for (const [lessonId, owners] of unitByLesson) if (owners.length !== 1) fail(`lesson:${lessonId}`, `debe pertenecer a una sola unidad; está en ${owners.length}`);
  if (plan.covers.length !== expected.size) fail('plan', `se requieren ${expected.size} destinos curriculares del catálogo; hay ${plan.covers.length}`);

  const coversByTarget = new Map();
  const ids = new Set();
  for (const [index, cover] of plan.covers.entries()) {
    const where = `covers[${index}]${cover?.targetId ? ` (${cover.targetId})` : ''}`;
    if (!cover || typeof cover !== 'object' || Array.isArray(cover)) { fail(where, 'registro inválido'); continue; }
    if (typeof cover.id !== 'string' || !cover.id.trim()) fail(where, 'id de plan ausente');
    else if (ids.has(cover.id)) fail(where, `id de plan duplicado: ${cover.id}`);
    else ids.add(cover.id);
    if (typeof cover.targetId !== 'string' || !expected.has(cover.targetId)) fail(where, 'targetId no pertenece a una unidad o lección curricular no-review');
    if (typeof cover.note !== 'string' || !cover.note.trim()) fail(where, 'note editorial requerido');
    const prior = coversByTarget.get(cover.targetId) ?? [];
    prior.push(cover);
    coversByTarget.set(cover.targetId, prior);
    if (cover.status === 'pending') {
      if (cover.kind !== undefined || cover.kanaItemIds !== undefined || cover.patternItemIds !== undefined || cover.formItemIds !== undefined || cover.wordItemIds !== undefined || cover.phoneticItemIds !== undefined || cover.focusItemId !== undefined || cover.phoneticFocus !== undefined) {
        fail(where, 'una portada pendiente no declara arte ni selección de contenido');
      }
      continue;
    }
    if (cover.status !== undefined && cover.status !== 'selected') fail(where, 'status debe ser selected o pending');
    if (!knownKinds.has(cover.kind)) fail(where, 'kind desconocido');
    if (!isIdList(cover.kanaItemIds) || !isIdList(cover.wordItemIds) || (cover.patternItemIds !== undefined && !isIdList(cover.patternItemIds)) || (cover.formItemIds !== undefined && !isIdList(cover.formItemIds)) || (cover.phoneticItemIds !== undefined && !isIdList(cover.phoneticItemIds))) fail(where, 'las listas de contenido deben contener IDs únicos');
    if (cover.focusItemId !== undefined && (typeof cover.focusItemId !== 'string' || !cover.focusItemId.trim())) fail(where, 'focusItemId debe ser un ID no vacío');
    if (cover.phoneticFocus !== undefined && (!cover.phoneticFocus || typeof cover.phoneticFocus !== 'object' || typeof cover.phoneticFocus.itemId !== 'string' || !cover.phoneticFocus.itemId.trim() || typeof cover.phoneticFocus.form !== 'string' || !cover.phoneticFocus.form.trim())) fail(where, 'phoneticFocus requiere itemId y form no vacíos');

    const target = expected.get(cover.targetId);
    if (!target) continue;
    const isUnit = target.kind === 'unit';
    if (cover.status === 'selected') {
      const assignedId = isUnit ? target.unit.cover?.mediaId : target.lesson.coverMediaId;
      if (assignedId !== `cover.reference.${cover.id}`) fail(where, `la portada seleccionada debe estar asignada al destino ${cover.targetId}`);
    }
    if (cover.kind === 'unit-overview' && !isUnit) fail(where, 'unit-overview solo corresponde a unidad');
    if (cover.kind !== 'unit-overview' && cover.kind !== 'phonetic-scene' && isUnit) fail(where, 'una unidad requiere unit-overview o phonetic-scene');
    if (cover.kind === 'kana-detail' && !cover.focusItemId) fail(where, 'kana-detail requiere focusItemId');
    if (cover.kind !== 'kana-detail' && cover.focusItemId) fail(where, 'focusItemId solo se usa en kana-detail');

    const lessonIds = isUnit ? target.unit.lessons ?? [] : [target.lesson.id];
    const relevantItems = new Set(lessonIds.flatMap(lessonId => lessonsById.get(lessonId)?.items?.map(item => item.id) ?? []));
    // Una unidad de vocabulario puede panoramizar kana como componentes reales de sus palabras,
    // aunque no tenga una lección de fila propia (p. ej. la unidad de vocales seguidas).
    const overviewItems = new Set(relevantItems);
    if (isUnit) for (const itemId of relevantItems) {
      for (const componentId of itemsById.get(itemId)?.componentIds ?? []) overviewItems.add(componentId);
    }
    const allowedItems = isUnit && cover.kind === 'unit-overview' ? overviewItems : relevantItems;
    const kanaIds = Array.isArray(cover.kanaItemIds) ? cover.kanaItemIds : [];
    const patternIds = Array.isArray(cover.patternItemIds) ? cover.patternItemIds : [];
    const formIds = Array.isArray(cover.formItemIds) ? cover.formItemIds : [];
    const wordIds = Array.isArray(cover.wordItemIds) ? cover.wordItemIds : [];
    const phoneticIds = Array.isArray(cover.phoneticItemIds) ? cover.phoneticItemIds : [];
    const allIds = [...kanaIds, ...patternIds, ...formIds, ...wordIds, ...phoneticIds];
    if (new Set(allIds).size !== allIds.length) fail(where, 'un mismo ítem no puede repetirse entre listas de contenido');
    if (!allIds.length) fail(where, 'la cubierta debe vincularse a contenido real');
    for (const itemId of kanaIds) {
      if (!itemsById.has(itemId)) fail(where, `kana inexistente: ${itemId}`);
      else if (!itemId.startsWith('kana.')) fail(where, `${itemId} no es ID de kana`);
      if (!allowedItems.has(itemId)) fail(where, `${itemId} no pertenece al destino ni a sus componentes curriculares`);
    }
    for (const itemId of wordIds) {
      if (!itemsById.has(itemId)) fail(where, `palabra inexistente: ${itemId}`);
      else if (!itemId.startsWith('word.')) fail(where, `${itemId} no es ID léxico`);
      if (!relevantItems.has(itemId)) fail(where, `${itemId} no pertenece al destino ni a su unidad`);
    }
    for (const itemId of patternIds) {
      if (!itemsById.has(itemId)) fail(where, `patrón inexistente: ${itemId}`);
      else if (!itemId.startsWith('pattern.') && !itemId.startsWith('pat.')) fail(where, `${itemId} no es ID de patrón`);
      if (!relevantItems.has(itemId)) fail(where, `${itemId} no pertenece al destino ni a su unidad`);
    }
    for (const itemId of formIds) {
      if (!itemsById.has(itemId)) fail(where, `forma inexistente: ${itemId}`);
      else if (!itemId.startsWith('form.')) fail(where, `${itemId} no es ID de forma gramatical`);
      if (!allowedItems.has(itemId)) fail(where, `${itemId} no pertenece al destino ni a su unidad`);
    }
    for (const itemId of phoneticIds) {
      const item = itemsById.get(itemId);
      if (!item) fail(where, `estímulo fonético inexistente: ${itemId}`);
      else if (item.contentRole !== 'phonetic-stimulus') fail(where, `${itemId} no declara contentRole phonetic-stimulus`);
      if (!allowedItems.has(itemId)) fail(where, `${itemId} no pertenece al destino ni a sus componentes curriculares`);
    }
    if (cover.phoneticFocus !== undefined) {
      const { itemId, form } = cover.phoneticFocus ?? {};
      const item = itemsById.get(itemId);
      if (cover.kind !== 'phonetic-scene' || !phoneticIds.includes(itemId)) fail(where, 'phoneticFocus debe apuntar a un estímulo de la misma cubierta');
      else if (item?.contentRole !== 'phonetic-stimulus' || !item.form?.includes(form)) fail(where, 'phoneticFocus debe ser un tramo literal de la forma del estímulo');
    }
    if (cover.kind === 'unit-overview') {
      const editorialIds = target.unit.editorialIds ?? target.unit.parts?.map(part => part.editorialId) ?? [];
      const kanaRow = editorialIds.length > 0 && editorialIds.every(id => /^F\.0[1-6](?:\.|$)/.test(id));
      if (kanaRow) {
        if (!kanaIds.length || wordIds.length || patternIds.length) fail(where, 'una fila F.01–F.06 enfoca sus kana, sin referentes léxicos ni patrones');
      } else {
        const structuralIds = patternIds.length + formIds.length;
        if (wordIds.length) {
          if (wordIds.length < 2 || wordIds.length > 4) fail(where, 'un panorama no-kana con léxico requiere 2–4 referentes reales');
          const kanjiWords = wordIds.some(id => /\p{Script=Han}/u.test(itemsById.get(id)?.form ?? ''));
          if (!kanaIds.length && !patternIds.length && !formIds.length && !kanjiWords) fail(where, 'un panorama no-kana necesita trazos kana/patrón o referentes léxicos con kanji');
        } else if (kanaIds.length || structuralIds < 2 || structuralIds > 5) {
          fail(where, 'un panorama estructural sin léxico requiere 2–5 patrones/formas reales');
        }
        if (kanaIds.length + structuralIds > 5) fail(where, 'un panorama mixto admite hasta 5 glifos de kana/patrón/forma');
      }
    } else if (cover.kind === 'kana-detail') {
      if (kanaIds.length < 1 || kanaIds.length > 5 || wordIds.length || patternIds.length) fail(where, 'kana-detail enfoca entre 1 y 5 kana de la lección');
      if (cover.focusItemId && (!kanaIds.includes(cover.focusItemId) || !relevantItems.has(cover.focusItemId))) fail(where, 'focusItemId debe ser kana elegido y pertenecer a la lección');
    } else if (cover.kind === 'lexical-scene') {
      if (wordIds.length < 1 || wordIds.length > 3 || kanaIds.length > 4 || patternIds.length > 3) fail(where, 'lexical-scene requiere 1–3 palabras y admite glifos kana/patrón de la misma lección');
    } else if (cover.kind === 'pattern-scene') {
      if (patternIds.length + formIds.length < 1 || patternIds.length + formIds.length > 3 || wordIds.length > 3 || kanaIds.length > 4) fail(where, 'pattern-scene requiere 1–3 patrones/formas y admite hasta 3 referentes y 4 kana de la misma lección');
    } else if (cover.kind === 'phonetic-scene') {
      if (phoneticIds.length < 1 || phoneticIds.length > 12 || kanaIds.length || patternIds.length || formIds.length || wordIds.length) fail(where, 'phonetic-scene requiere 1–12 estímulos fonéticos escritos y no admite listas léxicas/paralelas');
    }
    if (cover.kind !== 'phonetic-scene' && (phoneticIds.length || cover.phoneticFocus !== undefined)) fail(where, 'phoneticItemIds y phoneticFocus solo se usan en phonetic-scene');
    if (formIds.length && !['unit-overview', 'pattern-scene'].includes(cover.kind)) fail(where, 'formItemIds solo se usan en panoramas estructurales o escenas de patrón');
  }

  const expectedTargets = new Set(expected.keys());
  for (const targetId of expectedTargets) {
    const entries = coversByTarget.get(targetId) ?? [];
    if (entries.length !== 1) fail(`target:${targetId}`, `requiere exactamente una cubierta semántica; recibió ${entries.length}`);
  }
  for (const targetId of coversByTarget.keys()) if (!expectedTargets.has(targetId)) fail(`target:${targetId}`, 'no es destino curricular');

  const resourcesByPlan = new Map();
  for (const resource of resources) {
    const semantic = resource?.semantic;
    if (semantic === undefined) {
      if ((resource?.coverFor ?? []).some(targetId => expectedTargets.has(targetId))) fail(`media:${resource.id ?? 'sin-id'}`, 'cubierta curricular sin metadatos semantic');
      continue;
    }
    const planId = semantic?.planId;
    const matches = resourcesByPlan.get(planId) ?? [];
    matches.push(resource);
    resourcesByPlan.set(planId, matches);
    const cover = plan.covers.find(candidate => candidate?.id === planId);
    if (!cover) { fail(`media:${resource.id ?? 'sin-id'}`, `semantic.planId sin plan: ${String(planId)}`); continue; }
    const where = `media:${resource.id ?? 'sin-id'}`;
    const linkedItems = [...(cover.kanaItemIds ?? []), ...(cover.patternItemIds ?? []), ...(cover.formItemIds ?? []), ...(cover.wordItemIds ?? []), ...(cover.phoneticItemIds ?? [])];
    if (resource.kind !== 'image') fail(where, 'una cubierta semántica debe ser image');
    if (semantic.relation !== cover.kind) fail(where, 'semantic.relation no coincide con kind del plan');
    if (!same(semantic.itemIds ?? [], linkedItems)) fail(where, 'semantic.itemIds no coincide con los IDs de contenido del plan');
    if (semantic.note !== cover.note) fail(where, 'semantic.note no coincide con la nota del plan');
    if (JSON.stringify(resource.coverFor ?? []) !== JSON.stringify([cover.targetId])) fail(where, 'coverFor debe apuntar solo al targetId del plan');
    const sourceText = [resource.source?.provider, resource.source?.workId, resource.source?.url].filter(Boolean).join(' ').toLowerCase();
    if (sourceText.includes('opendoodles') || sourceText.includes('open doodles')) fail(where, 'Open Doodles no acredita relación semántica para esta cubierta');
  }
  for (const cover of plan.covers) {
    if (cover.status === 'pending') {
      const attached = resources.filter(resource => (resource?.coverFor ?? []).includes(cover.targetId) || resource?.semantic?.planId === cover.id);
      if (attached.length) fail(`cover:${cover.id}`, 'una portada pendiente no puede tener recursos asignados');
      continue;
    }
    const matches = resourcesByPlan.get(cover.id) ?? [];
    if (matches.length !== 1) fail(`cover:${cover.id}`, `requiere exactamente un recurso manifestado; recibió ${matches.length}`);
    const targetResources = resources.filter(resource => (resource?.coverFor ?? []).includes(cover.targetId));
    if (targetResources.length !== 1) fail(`target:${cover.targetId}`, `coverFor requiere exactamente un recurso propio; recibió ${targetResources.length}`);
    else if (targetResources[0].semantic?.planId !== cover.id) fail(`target:${cover.targetId}`, 'el recurso coverFor no enlaza el plan semántico esperado');
  }

  const distinct = new Map();
  for (const resource of resources.filter(entry => entry?.semantic?.planId)) {
    for (const [field, value] of [['id', resource.id], ['file', resource.file], ['sha256', resource.sha256], ['workId', resource.source?.workId]]) {
      if (!value) continue;
      const previous = distinct.get(`${field}:${value}`);
      if (previous && previous !== resource.semantic.planId) fail(`media:${resource.id}`, `${field} reutilizado por ${previous}; cada cubierta requiere obra/archivo propio`);
      else distinct.set(`${field}:${value}`, resource.semantic.planId);
    }
  }
  return errors;
}

export function runSemanticCoverFixtures(course, plan, resources) {
  assert.deepEqual(validateSemanticCovers(course, plan, resources), [], 'el plan semántico real debe validar');
  const mutatePlan = fn => {
    const copy = structuredClone(plan);
    fn(copy);
    assert.ok(validateSemanticCovers(course, copy, resources).length, 'fixture de plan inválido debe fallar');
  };
  const mutateResources = fn => {
    const copy = structuredClone(resources);
    fn(copy);
    assert.ok(validateSemanticCovers(course, plan, copy).length, 'fixture de manifest inválido debe fallar');
  };
  const mutateCourse = fn => {
    const copy = {
      ...course,
      didacticUnits: course.didacticUnits.map(unit => ({ ...unit, cover: { ...unit.cover } })),
      lessons: course.lessons.map(lesson => ({ ...lesson })),
    };
    fn(copy);
    assert.ok(validateSemanticCovers(copy, plan, resources).length, 'fixture de asignación curricular ausente debe fallar');
  };
  mutatePlan(copy => { copy.covers[0].targetId = 'lesson.review'; });
  mutatePlan(copy => { copy.covers[0].kanaItemIds[0] = 'kana.unknown'; });
  mutatePlan(copy => { copy.covers.push(structuredClone(copy.covers[0])); });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); cover.semantic.itemIds = ['item.unknown']; });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); cover.semantic.planId = 'plan.unknown'; });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); delete cover.semantic; });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); cover.source = { ...cover.source, provider: 'Open Doodles' }; });
  mutateCourse(copy => {
    const cover = plan.covers.find(candidate => candidate.status === 'selected' && candidate.kind !== 'unit-overview');
    copy.lessons.find(lesson => lesson.id === cover.targetId).coverMediaId = undefined;
  });
  mutateCourse(copy => {
    const cover = plan.covers.find(candidate => candidate.status === 'selected' && candidate.kind === 'unit-overview');
    copy.didacticUnits.find(unit => unit.id === cover.targetId).cover.mediaId = undefined;
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const plan = JSON.parse(await readFile(planPath, 'utf8'));
  const mediaCatalog = JSON.parse(await readFile(path.join(root, 'src/course/media-catalog.json'), 'utf8'));
  const vite = await createServer({ root, configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  let course;
  try { course = await vite.ssrLoadModule('/src/course/catalog.ts'); }
  finally { await vite.close(); }
  const errors = validateSemanticCovers(course, plan, mediaCatalog.resources);
  if (errors.length) {
    console.error(errors.map(error => `ERROR ${error}`).join('\n'));
    process.exitCode = 1;
  } else {
    runSemanticCoverFixtures(course, plan, mediaCatalog.resources);
    const pending = plan.covers.filter(cover => cover.status === 'pending').length;
    console.log(`Portadas: ${plan.covers.length - pending} asignadas y ${pending} pendientes (${course.didacticUnits.length} unidades; repasos excluidos). Relación estructural comprobada, no aprobación humana.`);
  }
}
