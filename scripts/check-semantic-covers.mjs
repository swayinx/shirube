import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const planPath = path.join(root, 'src/course/cover-plan.json');
const knownKinds = new Set(['unit-overview', 'kana-detail', 'lexical-scene']);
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
      if (cover.kind !== undefined || cover.kanaItemIds !== undefined || cover.wordItemIds !== undefined || cover.focusItemId !== undefined) {
        fail(where, 'una portada pendiente no declara arte ni selección de contenido');
      }
      continue;
    }
    if (cover.status !== undefined && cover.status !== 'selected') fail(where, 'status debe ser selected o pending');
    if (!knownKinds.has(cover.kind)) fail(where, 'kind desconocido');
    if (!isIdList(cover.kanaItemIds) || !isIdList(cover.wordItemIds)) fail(where, 'kanaItemIds y wordItemIds deben ser listas de IDs únicas');
    if (cover.focusItemId !== undefined && (typeof cover.focusItemId !== 'string' || !cover.focusItemId.trim())) fail(where, 'focusItemId debe ser un ID no vacío');

    const target = expected.get(cover.targetId);
    if (!target) continue;
    const isUnit = target.kind === 'unit';
    if (cover.kind === 'unit-overview' && !isUnit) fail(where, 'unit-overview solo corresponde a unidad');
    if (cover.kind !== 'unit-overview' && isUnit) fail(where, 'una unidad requiere unit-overview');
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
    const relevantKana = [...allowedItems].filter(id => id.startsWith('kana.'));
    const relevantWords = [...relevantItems].filter(id => id.startsWith('word.'));
    const kanaIds = Array.isArray(cover.kanaItemIds) ? cover.kanaItemIds : [];
    const wordIds = Array.isArray(cover.wordItemIds) ? cover.wordItemIds : [];
    const allIds = [...kanaIds, ...wordIds];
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
    if (cover.kind === 'unit-overview') {
      if (relevantKana.length && !kanaIds.length) fail(where, 'el panorama debe incluir kana reales de la unidad');
      if (wordIds.length) fail(where, 'los referentes léxicos se reservan para aplicaciones; la portada de unidad enfoca sus kana');
    } else if (cover.kind === 'kana-detail') {
      if (kanaIds.length !== 1 || wordIds.length) fail(where, 'kana-detail debe enfocar exactamente un kana real');
      if (cover.focusItemId && (!kanaIds.includes(cover.focusItemId) || !relevantItems.has(cover.focusItemId))) fail(where, 'focusItemId debe ser kana elegido y pertenecer a la lección');
    } else if (cover.kind === 'lexical-scene') {
      if (!wordIds.length || kanaIds.length) fail(where, 'lexical-scene admite solo palabras reales');
    }
    if (cover.kind === 'kana-detail' && relevantWords.length) fail(where, 'la lección kana-detail contiene palabras fuera de su alcance');
    if (cover.kind === 'lexical-scene' && relevantKana.length) fail(where, 'la lección lexical-scene contiene kana fuera de su alcance');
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
    const linkedItems = [...(cover.kanaItemIds ?? []), ...(cover.wordItemIds ?? [])];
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
  mutatePlan(copy => { copy.covers[0].targetId = 'lesson.review'; });
  mutatePlan(copy => { copy.covers[0].kanaItemIds[0] = 'kana.unknown'; });
  mutatePlan(copy => { copy.covers.push(structuredClone(copy.covers[0])); });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); cover.semantic.itemIds = ['item.unknown']; });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); cover.semantic.planId = 'plan.unknown'; });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); delete cover.semantic; });
  mutateResources(copy => { const cover = copy.find(resource => resource.semantic?.planId); cover.source = { ...cover.source, provider: 'Open Doodles' }; });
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
