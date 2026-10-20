import { editorialIds, sourceRefs, inventory, lessons as draftLessons, tasks as draftTasks, teaching as draftTeaching } from './n5-inflections-batch.json';
import { lessons as bridgeLessons, items as bridgeItems } from './n5-verb-bridge-batch.json';
import type { DidacticUnit, Item, Lesson, Objective, ObjectivePrerequisite, Task } from './catalog';

const review = { status: 'draft' as const, note: 'Forma, significado y fuente requieren revisión humana.' };
const slug = (id: string) => id.replace(/^verb\.n5inf\./u, '');
const romaji = (value: string) => {
  const map: Record<string, string> = { あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n',が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',っ:'',ー:'-' };
  return [...value].map(kana => map[kana] ?? kana).join('');
};
const forms = new Set(['masu', 'nai', 'ta']);

export function buildN5Inflections(canonicalItems: readonly Item[], canonicalObjectives: readonly Objective[]) {
  const unitId = 'ud.n5.verb-bridge';
  const lessonById = new Map(draftLessons.map(lesson => [lesson.id, lesson]));
  const itemId = (lessonId: string, inventoryId: string) => `form.${lessonId.replace('batch.n5.inflection.', '')}.${slug(inventoryId)}`;
  const items: Item[] = [];
  const objectives: Objective[] = [];
  const lessons: Lesson[] = [];
  for (const lesson of draftLessons) {
    const formKey = lesson.id.endsWith('.nai') ? 'nai' : lesson.id.endsWith('.ta') ? 'ta' : 'masu';
    for (const grouped of draftTasks.filter(task => lesson.taskIds.includes(task.id))) for (const answer of grouped.answerMap) {
      const inventoryEntry = inventory.find(entry => entry.id === answer.inventoryId)!;
      const id = itemId(lesson.id, inventoryEntry.id);
      if (items.some(item => item.id === id)) continue;
      const form = inventoryEntry.forms[formKey];
      items.push({ id, form, reading: romaji(form), meaning: inventoryEntry.meaning, ...(inventoryEntry.meanings ? { meanings: inventoryEntry.meanings } : {}), context: inventoryEntry.dictionary, source: sourceRefs.find(source => source.id === inventoryEntry.sourceRef)?.url, review });
      const prerequisites: ObjectivePrerequisite[] = [...new Set([...form])].map(kana => {
        const canonicalItem = canonicalItems.find(candidate => candidate.form === kana);
        const special = kana === 'っ' ? 'obj.pattern.f07.sokuon.kana-structure-retrieval' : kana === 'ん' ? 'obj.pattern.f07.nasal-context.kana-structure-retrieval' : undefined;
        const canonical = special ? canonicalObjectives.find(objective => objective.id === special && objective.modality === 'reading') : canonicalItem && canonicalObjectives.find(objective => objective.itemId === canonicalItem.id && objective.dimension === 'kana-decoding' && objective.modality === 'reading');
        if (!canonical) throw new RangeError(`Missing canonical reading prerequisite for ${kana} (${id})`);
        return { objectiveId: canonical.id, modality: 'reading', relation: 'independent-recall', reason: `La forma ${form} contiene ${kana}; requiere lectura independiente.` };
      });
      const priorEditorialId = lessonById.get(lesson.id)?.priorEditorialId;
      if (!priorEditorialId) throw new RangeError(`Missing prior editorial link for ${lesson.id}`);
      const priorLesson = bridgeLessons.find(candidate => candidate.reference.startsWith(`${priorEditorialId} ·`));
      if (!priorLesson) throw new RangeError(`Missing N5.07 lesson ${priorEditorialId} for ${lesson.id}`);
      const priorItemIds = new Set(priorLesson.items.filter(priorItemId => bridgeItems.find(item => item.id === priorItemId)?.context === inventoryEntry.dictionary));
      const priorTaskPrefix = lesson.priorTaskPrefix;
      const priorObjectiveIds = new Set(priorLesson.tasks.filter(task => task.id.startsWith(priorTaskPrefix) && priorItemIds.has(task.itemId)).map(task => task.objectiveId));
      for (const priorObjectiveId of priorObjectiveIds) prerequisites.push({ objectiveId: priorObjectiveId, modality: 'written-production', relation: 'independent-recall', reason: `${lesson.editorialId} reutiliza el lexema ${inventoryEntry.dictionary}; requiere su producción independiente previa en ${priorEditorialId}.` });
      objectives.push({ id: `obj.${id}.meaning`, itemId: id, unitId, modality: 'reading', dimension: 'lexical-meaning-retrieval', status: 'draft', prerequisites, review });
      objectives.push({ id: `obj.${id}.writing`, itemId: id, unitId, modality: 'written-production', dimension: 'written-form-production', status: 'draft', prerequisites, review });
    }
  }
  const teachingPlans = draftTeaching.map(plan => {
    const lesson = lessonById.get(plan.lessonId)!;
    const objectiveIds: string[] = [];
    const examples = plan.examples.map((example, index) => {
      const inventoryEntry = inventory.find(entry => entry.dictionary === example.split('→')[0])!;
      const conjugated = example.split('→')[1];
      const id = itemId(plan.lessonId, inventoryEntry.id);
      const expected = inventoryEntry.forms[lesson.id.endsWith('.nai') ? 'nai' : lesson.id.endsWith('.ta') ? 'ta' : 'masu'];
      if (expected !== conjugated) throw new TypeError(`${lesson.id}: teaching example does not match inventory form for ${inventoryEntry.id}`);
      const item = { id, form: conjugated, reading: romaji(conjugated), meaning: inventoryEntry.meaning, ...(inventoryEntry.meanings ? { meanings: inventoryEntry.meanings } : {}), context: inventoryEntry.dictionary, source: sourceRefs.find(source => source.id === inventoryEntry.sourceRef)?.url, review };
      if (!items.some(value => value.id === id)) items.push(item);
      const prerequisites: ObjectivePrerequisite[] = [...new Set([...conjugated])].map(kana => {
        const canonicalItem = canonicalItems.find(candidate => candidate.form === kana);
        const special = kana === 'っ' ? 'obj.pattern.f07.sokuon.kana-structure-retrieval' : kana === 'ん' ? 'obj.pattern.f07.nasal-context.kana-structure-retrieval' : undefined;
        const canonical = special ? canonicalObjectives.find(objective => objective.id === special && objective.modality === 'reading') : canonicalItem && canonicalObjectives.find(objective => objective.itemId === canonicalItem.id && objective.dimension === 'kana-decoding' && objective.modality === 'reading');
        if (!canonical) throw new RangeError(`Missing canonical reading prerequisite for ${kana} (${id})`);
        return { objectiveId: canonical.id, modality: 'reading', relation: 'independent-recall', reason: `La forma ${conjugated} contiene ${kana}; requiere lectura independiente.` };
      });
      for (const [skill, modality, dimension] of [['meaning','reading','lexical-meaning-retrieval'],['writing','written-production','written-form-production']] as const) {
        const objective = { id: `obj.${id}.${skill}`, itemId: id, unitId, modality, dimension, status: 'draft' as const, prerequisites, review };
        if (!objectives.some(value => value.id === objective.id)) objectives.push(objective);
        if (!objectiveIds.includes(objective.id)) objectiveIds.push(objective.id);
      }
      return { id: `example.${id}.${index}`, itemId: id, context: `${inventoryEntry.dictionary} → ${conjugated}` };
    });
    const formKey = lesson.id.endsWith('.nai') ? 'nai' : lesson.id.endsWith('.ta') ? 'ta' : 'masu';
    const answerMappings = draftTasks.filter(task => lesson.taskIds.includes(task.id))
      .flatMap(task => task.answerMap as Array<{ inventoryId: string; formKey: string }>);
    for (const answer of answerMappings) {
      const id = itemId(lesson.id, answer.inventoryId);
      for (const skill of ['meaning', 'writing']) {
        const objectiveId = `obj.${id}.${skill}`;
        if (!objectiveIds.includes(objectiveId)) objectiveIds.push(objectiveId);
      }
      if (!examples.some(example => example.itemId === id)) {
        const inventoryEntry = inventory.find(entry => entry.id === answer.inventoryId)!;
        examples.push({ id: `example.${id}.runtime`, itemId: id, context: `${inventoryEntry.dictionary} → ${inventoryEntry.forms[formKey]}` });
      }
    }
    return { lessonId: lesson.id, review, sourceRefs: [sourceRefs[0]], steps: [{ id: `${plan.id}.explanation`, kind: 'explanation' as const, title: lesson.title, paragraphs: [plan.rule], itemIds: [...new Set(examples.map(example => example.itemId))], introducedObjectiveIds: objectiveIds, examples }] };
  });
  for (const lesson of draftLessons) {
    const formKey = lesson.id.endsWith('.nai') ? 'nai' : lesson.id.endsWith('.ta') ? 'ta' : 'masu';
    if (!forms.has(formKey)) throw new TypeError(`Unsupported N5.08 form: ${formKey}`);
    const groups = draftTasks.filter(task => lesson.taskIds.includes(task.id));
    const lessonItemIds = new Set<string>();
    const introducedObjectiveIds: string[] = [];
    const tasks: Task[] = [];
    for (const grouped of groups) for (const answer of grouped.answerMap) {
      const inventoryEntry = inventory.find(entry => entry.id === answer.inventoryId)!;
      const id = itemId(lesson.id, inventoryEntry.id);
      const form = inventoryEntry.forms[formKey];
      if (!items.some(item => item.id === id)) throw new TypeError(`Missing N5.08 teaching item: ${id}`);
      lessonItemIds.add(id);
      const skill = grouped.kind === 'meaning' ? 'meaning' : 'writing';
      const objectiveId = `obj.${id}.${skill}`;
      if (!introducedObjectiveIds.includes(objectiveId)) introducedObjectiveIds.push(objectiveId);
      tasks.push({ id: `independent.${lesson.id}.${skill}.${slug(inventoryEntry.id)}`, itemId: id, kind: grouped.kind as Task['kind'], mode: 'independent', objectiveId, responseSpec: grouped.kind === 'meaning' ? { language: 'es', system: 'free-text', input: 'keyboard' } : { language: 'ja', system: 'hiragana', input: 'keyboard' }, prompt: grouped.prompt });
      if (tasks.at(-1)?.kind === 'meaning' && items.find(item => item.id === id)?.meaning !== inventoryEntry.meaning) throw new TypeError(`Meaning mismatch for ${id}`);
      if (form !== items.find(item => item.id === id)?.form) throw new TypeError(`Form mismatch for ${id}`);
    }
    const teaching = draftTeaching.find(plan => plan.lessonId === lesson.id)!;
    lessons.push({ id: lesson.id, reference: lesson.editorialId, title: lesson.title, description: lesson.editorialRemainder ?? `Reconocimiento y producción de formas en ${formKey}; alcance parcial del inventario declarado.`, note: lesson.requirements.keyboard, introducedObjectiveIds, coverTone: 'pattern', coverStatus: 'pending-selection', items: [...lessonItemIds].map(id => items.find(item => item.id === id)!), tasks });
    if (!teaching) throw new TypeError(`Missing teaching for ${lesson.id}`);
  }
  const unit: DidacticUnit = { id: unitId, title: 'N5 · Flexión verbal inicial', description: 'Reconocimiento escrito y producción por teclado de formas declaradas en un inventario cerrado.', coverTone: 'pattern', status: 'draft', editorialIds, parts: draftLessons.map(lesson => ({ id: `part.${lesson.editorialId.toLowerCase().replaceAll('.','-')}`, editorialId: lesson.editorialId, sourceHref: 'temario-02-n5-n4.md#N5-08', scope: lesson.editorialRemainder ?? lesson.title, status: 'partial', lessonIds: [lesson.id] })), lessons: lessons.map(lesson => lesson.id), objectiveIds: objectives.map(objective => objective.id), requirements: [
    { modality: 'reading', status: 'present-demo', basis: 'Recuperación escrita del significado del lexema desde la forma conjugada mostrada.' },
    { modality: 'listening', status: 'not-applicable', basis: 'No se incluye audio ni escucha.' },
    { modality: 'keyboard', status: 'not-applicable', basis: 'Teclado es el medio de entrada, no una destreza mecanográfica evaluada.' },
    { modality: 'handwriting', status: 'not-applicable', basis: 'No se evalúa trazo manual.' },
    { modality: 'written-production', status: 'present-demo', basis: 'Producción por teclado en hiragana de la forma objetivo singular de cada tarea.' },
    { modality: 'speaking', status: 'not-applicable', basis: 'No se incluye respuesta oral.' },
  ], cover: { status: 'pending-selection', unique: true, note: 'Portada propia pendiente; sin imagen de relleno.' }, review };
  return { items, objectives, lessons, units: [unit], teachingPlans, learningPathLessonIds: lessons.map(lesson => lesson.id) };
}
