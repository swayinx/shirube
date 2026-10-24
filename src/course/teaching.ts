import { supplementalTeachingPlans } from './supplemental-batches';
import { items, lessons, objectives, reviewLessonIds, type Item } from './catalog';
import { batchTeachingPlans } from './fundamentals-teaching';
import { kanaExtensionTeachingPlans } from './kana-extension-teaching';
import { yoonTeachingPlans } from './yoon-teaching';
import { n5NominalTeachingPlans } from './n5-nominal-teaching';
import { f07TeachingPlans } from './f07-teaching';
import { n5CommunicationTeachingPlans, n5CommunicationItemSources } from './n5-communication-teaching';
import { teachingPublicationIssuesFromIndex } from './teaching-index';
import contentBatchMetadata from './content-batches.generated.json';

export type TeachingExample = {
  id: string;
  itemId: string;
  context: string;
  note?: string;
  segments?: string[];
};
export type TeachingStep = {
  id: string;
  /** IDs of steps stored in older sessions; cursors migrate to this step. */
  legacyStepIds?: string[];
  /** Historical revisions and their objective coverage; unlike aliases these need new presentation. */
  previousRevisions?: Array<{ id: string; introducedObjectiveIds: string[] }>;
  kind: 'explanation'|'model'|'application'|'contrast';
  title: string;
  paragraphs: string[];
  itemIds: string[];
  introducedObjectiveIds: string[];
  examples?: TeachingExample[];
};
export type TeachingSourceRef = {
  id: string;
  title: string;
  url: string;
  publishedAt?: string;
  accessedAt: string;
  claims: string[];
};
export type TeachingReview = { status: 'draft'; note: string } | { status: 'approved'; reviewer: string; reviewedAt: string; scope: Array<'teaching'|'sources'>; note?: string };
export type TeachingPlan = { lessonId: string; steps: TeachingStep[]; previousIntroducedObjectiveIds?: string[]; sourceRefs: TeachingSourceRef[]; review: TeachingReview };
export type TeachingValidation = { valid: boolean; errors: string[]; checks: Array<{id:string;passed:boolean;detail:string}>; counts: {plans:number;steps:number;examples:number;objectives:number} };

const accessedAt = '2026-10-15';
const kanaSource: TeachingSourceRef = {
  id: 'source.jpf.irodori.starter-2022',
  title: 'The Japan Foundation, IRODORI Japanese Online Course: Starter (A1)',
  url: 'https://www.jpf.go.jp/e/project/japanese/teach/tsushin/news/202211.html',
  publishedAt: '2023-08',
  accessedAt,
  claims: [
    'La introducción presenta cinco vocales japonesas y organiza los sonidos básicos mediante consonante + vocal.',
    'IRODORI separa presentación/práctica de kana y muestra una tarea de escribir una palabra en hiragana con una imagen de casa; se usa como referencia de secuencia, no se copia su actividad.',
  ],
};
const moraSource: TeachingSourceRef = {
  id: 'source.jpf.sydney.mora-2016',
  title: 'The Japan Foundation, Sydney — Teachers’ notes on mora',
  url: 'https://classroomresources.sydney.jpf.go.jp/jpfmedia/Teacher%27s%20notes%20on%20mora.pdf',
  publishedAt: '2016',
  accessedAt,
  claims: ['La nota cuenta あい como dos haku/moras; este plan cita el límite para evitar presentar la secuencia como una sola unidad, pero no enseña ni evalúa el contraste mora/sílaba.'],
};

const kanaObjectiveIds = (ids: string[]) => ids.map(id => `obj.${id}.kana-decoding`);
const words = (ids: string[]) => ids.map(id => items.find(item => item.id === id)!).filter(Boolean);
const example = (item: Item, context: string, key: string, note?: string): TeachingExample => ({
  id: `example.${item.id}.${key}`,
  itemId: item.id,
  context,
  ...(note ? { note } : {}),
});
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const vowels = words(['kana.a','kana.i','kana.u','kana.e','kana.o']);
const vowelWords = words(['word.ie','word.ao','word.ai']);
const kRow = words(['kana.ka','kana.ki','kana.ku','kana.ke','kana.ko']);
const kWords = words(['word.kao','word.koe','word.ike']);
const lexicalContexts: Record<string, string> = {
  'word.ie': 'La ficha propone el sentido de una vivienda u hogar; no requiere una imagen para entender la tarea.',
  'word.ao': 'En esta ficha, el sentido candidato es azul como nombre de color; no se enseña el adjetivo あおい.',
  'word.ai': 'La entrada asocia esta forma con un sentimiento llamado amor; no se pregunta por su grafía en kanji.',
  'word.kao': 'La entrada presenta el sentido candidato de la parte del cuerpo que llamamos cara o rostro.',
  'word.koe': 'La ficha trabaja el lexema escrito con el sentido candidato voz; no pide reconocer ni escuchar un audio.',
  'word.ike': 'La ficha trabaja el sentido candidato estanque solo mediante texto; no requiere localizar un objeto en una imagen.',
};
const itemSource = (item: Item): TeachingSourceRef => {
  if (!item.source) throw new RangeError(`Missing lexical source for ${item.id}`);
  return {
    id: `source.dictionary.${item.id}`,
    title: `JapanDict: entrada de ${item.id}`,
    url: item.source,
    accessedAt,
    claims: [`Referencia para revisar lectura y sentidos candidatos de ${item.id}; no constituye aprobación lingüística ni licencia de contenido.`],
  };
};
const draftReview: TeachingReview = { status: 'draft', note: 'Borrador de enseñanza; pendiente revisión humana del contenido y las fuentes.' };
const validIsoInstant = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u.test(value) || !Number.isFinite(Date.parse(value))) return false;
  const date = value.slice(0, 10);
  return new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) === date;
};
const validReview = (value: unknown) => {
  if (!isRecord(value)) return false;
  if (value.status === 'draft') return typeof value.note === 'string' && !!value.note.trim();
  if (value.status !== 'approved') return false;
  const scopes = value.scope;
  return typeof value.reviewer === 'string' && !!value.reviewer.trim() && validIsoInstant(value.reviewedAt) && Array.isArray(scopes) && scopes.length === 2 &&
    ['teaching','sources'].every(scope => scopes.includes(scope)) &&
    scopes.every(scope => scope === 'teaching' || scope === 'sources');
};

/** Borradores didácticos reutilizables. Las formas/lecturas/sentidos siguen viniendo de Item. */
export const teachingPlans: TeachingPlan[] = [
  {
    lessonId: 'demo.vowels', review: draftReview, sourceRefs: [kanaSource],
    steps: [
      { id: 'vowels.correspondence', kind: 'explanation', title: 'Cada signo representa una vocal',
        paragraphs: ['En esta primera familia, cada hiragana se relaciona con una lectura escrita breve. Observa el signo y su lectura juntos; el romaji es una ayuda para empezar, no una indicación de que los sonidos sean idénticos a los de otra lengua.', 'Mira los cinco ejemplos y vuelve a cada pareja signo–lectura antes de practicar.'],
        itemIds: vowels.map(item => item.id), introducedObjectiveIds: kanaObjectiveIds(vowels.map(item => item.id)),
        examples: vowels.map(item => example(item, 'Empareja cada signo de la fila con su lectura escrita.', 'vowels-correspondence')) },
      { id: 'vowels.contrast', kind: 'contrast', title: 'No intercambies los signos',
        paragraphs: ['Los cinco signos no son variantes decorativas: cada uno tiene su propia lectura. En lectura, responde según el signo mostrado; no elijas una vocal por el lugar que ocupa en la fila.', 'Esta explicación cubre reconocimiento visual y lectura escrita. No enseña pronunciación, escucha ni trazos manuales.'],
        itemIds: vowels.map(item => item.id), introducedObjectiveIds: kanaObjectiveIds(vowels.map(item => item.id)),
        examples: [example(vowels[0], 'Compara el primer signo con el último.', 'vowels-contrast', 'Un cambio de signo cambia la lectura que debes escribir.')] },
    ],
  },
  {
    lessonId: 'demo.vowel-words', review: draftReview, sourceRefs: [kanaSource, moraSource, ...vowelWords.map(itemSource)],
    steps: [
      { id: 'vowel-words.reading', kind: 'model', title: 'Sigue los signos de cada palabra',
        paragraphs: ['Lee cada forma kana signo por signo usando las correspondencias que acabas de ver. Aquí las vocales aparecen seguidas en palabras; conserva la secuencia escrita y no la sustituyas por una sola vocal.', 'El ejemplo de あい en la nota de referencia tiene dos haku, pero esta lección no enseña ni comprueba el conteo de moras o la diferencia entre mora y sílaba.'],
        itemIds: vowelWords.map(item => item.id), introducedObjectiveIds: vowelWords.map(item => `obj.${item.id}.kana-decoding`),
        examples: [example(vowelWords[0], 'Lee la forma completa recorriendo sus dos signos.', 'reading-ie'), example(vowelWords[2], 'Conserva la secuencia de ambos signos al escribir su lectura.', 'reading-ai') ] },
      { id: 'vowel-words.production', kind: 'application', title: 'Forma la palabra en hiragana',
        paragraphs: ['Parte de la lectura y compón la forma kana completa. Escribir en hiragana con el teclado es producción de forma escrita; no es trazo manual ni una prueba de escucha.', 'Compara tu escritura signo por signo con el modelo cuando termines.'],
        itemIds: vowelWords.map(item => item.id), introducedObjectiveIds: vowelWords.map(item => `obj.${item.id}.written-form-production`),
        examples: [example(vowelWords[0], 'Escribe en hiragana la palabra cuya lectura acompaña el modelo.', 'production-ie'), example(vowelWords[1], 'Comprueba que la ficha conserva los signos del modelo.', 'production-ao')] },
      { id: 'vowel-words.meaning', kind: 'explanation', title: 'El significado es otra información',
        paragraphs: ['Aprende cada sentido junto con el contexto propuesto en su ficha. La lectura permite decir cómo se lee la forma; no basta por sí sola para recuperar qué significa.', 'En particular, あお se presenta como nombre del color en esta muestra. No lo conviertas automáticamente en あおい, forma adjetival que requeriría enseñanza propia. 愛 puede mostrarse como referencia del lexema あい, pero no se pide leer ni escribir ese kanji.'],
        itemIds: vowelWords.map(item => item.id), introducedObjectiveIds: vowelWords.map(item => `obj.${item.id}.lexical-meaning-retrieval`),
        examples: vowelWords.map(item => example(item, lexicalContexts[item.id], 'meaning-context', 'El sentido y el contexto de esta palabra son candidatos editoriales pendientes de revisión.')) },
      { id: 'vowel-words.contrast', kind: 'contrast', title: 'No confundas lectura y significado',
        paragraphs: ['Una lectura escrita correcta y un significado correcto son respuestas distintas. Si te preguntan el significado, responde el sentido de la ficha; si te piden leer la palabra, escribe su lectura. Un acierto en una dirección no registra por sí mismo la otra habilidad.'],
        itemIds: vowelWords.map(item => item.id), introducedObjectiveIds: [],
        examples: [example(vowelWords[2], 'Contrasta la lectura romanizada con el sentido español.', 'meaning-contrast', 'El sentido es información aparte de la lectura.') ] },
    ],
  },
  {
    lessonId: 'demo.k-row', review: draftReview, sourceRefs: [kanaSource],
    steps: [
      { id: 'k-row.pattern', legacyStepIds: ['k-row.contrast'], kind: 'explanation', title: 'La fila K: ka, ki, ku, ke, ko',
        paragraphs: ['En か・き・く・け・こ, el signo conserva k y la vocal final indica la lectura: ka, ki, ku, ke, ko. Cada combinación tiene su propio kana.', 'Alcance: solo esta fila; no incluye さ行 ni cubre F.03.2 completo. La respuesta escrita evalúa lectura visual, no pronunciación, escucha, escritura manual ni habilidad general con el teclado.'],
        itemIds: kRow.map(item => item.id), introducedObjectiveIds: kanaObjectiveIds(kRow.map(item => item.id)) },
    ],
  },
  {
    lessonId: 'demo.k-words', review: draftReview, sourceRefs: [kanaSource, ...kWords.map(itemSource)],
    steps: [
      { id: 'k-words.reading', legacyStepIds: ['k-words.production','k-words.meaning','k-words.contrast'], kind: 'model', title: 'Tres palabras con kana conocidos',
        paragraphs: ['Lee cada forma junto con su lectura y significado. Son datos distintos que puedes consultar a la vez; no hace falta saber leer el kanji que puede representar la palabra.', 'La escritura se practica en hiragana con teclado, no a mano. Los sentidos y contextos siguen en borrador, pendientes de revisión léxica.'],
        itemIds: kWords.map(item => item.id), introducedObjectiveIds: kWords.flatMap(item => [`obj.${item.id}.kana-decoding`,`obj.${item.id}.written-form-production`,`obj.${item.id}.lexical-meaning-retrieval`]) },
    ],
  },
];

teachingPlans.push(...batchTeachingPlans);
teachingPlans.push(...kanaExtensionTeachingPlans);
teachingPlans.push(...yoonTeachingPlans);
teachingPlans.push(...n5NominalTeachingPlans);
teachingPlans.push(...f07TeachingPlans);
teachingPlans.push(...n5CommunicationTeachingPlans);
teachingPlans.push(...(contentBatchMetadata as unknown as { teachingPlans: TeachingPlan[] }).teachingPlans);
teachingPlans.push({lessonId:'curriculum.hiragana.k-recovery',review:{status:'draft',note:'Borrador; falta revisión lingüística y de fuente.'},sourceRefs:[kanaSource],steps:[{id:'curriculum.hiragana.k-recovery.intro',kind:'explanation',title:'か・き・く・け → ka, ki, ku, ke',paragraphs:['か, き, く, け se leen ka, ki, ku, ke. Obsérvalos y después recupera sus lecturas sin modelo. La tarea mide lectura visual por teclado, no escucha, pronunciación ni trazo.'],itemIds:['kana.ka','kana.ki','kana.ku','kana.ke'],introducedObjectiveIds:['obj.kana.ka.kana-decoding','obj.kana.ki.kana-decoding','obj.kana.ku.kana-decoding','obj.kana.ke.kana-decoding']}]});
teachingPlans.push({lessonId:'curriculum.hiragana.ko-recovery',review:{status:'draft',note:'Borrador; falta revisión lingüística y de fuente.'},sourceRefs:[kanaSource],steps:[{id:'curriculum.hiragana.ko-recovery.intro',kind:'explanation',title:'こ → ko',paragraphs:['こ se lee ko. Obsérvalo y después recupera ko sin modelo. La tarea mide lectura visual por teclado, no escucha, pronunciación ni trazo.'],itemIds:['kana.ko'],introducedObjectiveIds:['obj.kana.ko.kana-decoding'],examples:[{id:'example.kana.ko.identify.f032',itemId:'kana.ko',context:'Lee こ como ko.'}]}]});
teachingPlans.push(...supplementalTeachingPlans);
const planByLesson = new Map(teachingPlans.map(plan => [plan.lessonId, plan]));
export function teachingForLesson(lessonId: string): TeachingPlan | undefined {
  return planByLesson.get(lessonId);
}

type PlanValidation = { lessonId: string; errors: string[]; shapeValid: boolean; referencesValid: boolean; coverageValid: boolean; steps: number; examples: number; objectives: number };

function validatePlan(value: unknown): PlanValidation {
  const errors: string[] = [];
  let shapeValid = true, referencesValid = true, coverageValid = true;
  let stepCount = 0, exampleCount = 0, objectiveCount = 0;
  if (!isRecord(value)) return { lessonId: '', errors: ['Registro de plan no válido.'], shapeValid: false, referencesValid, coverageValid, steps: 0, examples: 0, objectives: 0 };
  const lessonId = typeof value.lessonId === 'string' ? value.lessonId : '';
  const failShape = (message: string) => { errors.push(`${lessonId || '(sin lección)'}: ${message}`); shapeValid = false; };
  const failReferences = (message: string) => { errors.push(`${lessonId || '(sin lección)'}: ${message}`); referencesValid = false; };
  const failCoverage = (message: string) => { errors.push(`${lessonId || '(sin lección)'}: ${message}`); coverageValid = false; };
  const lesson = lessons.find(candidate => candidate.id === lessonId);
  if (!lesson || lesson.review || reviewLessonIds.includes(lessonId as typeof reviewLessonIds[number])) {
    failShape('la actividad no existe o es un repaso.');
    return { lessonId, errors, shapeValid, referencesValid, coverageValid, steps: 0, examples: 0, objectives: 0 };
  }
  if (!validReview(value.review)) failShape('la revisión didáctica no tiene un contrato válido.');
  if (value.previousIntroducedObjectiveIds !== undefined && (!Array.isArray(value.previousIntroducedObjectiveIds) || new Set(value.previousIntroducedObjectiveIds).size !== value.previousIntroducedObjectiveIds.length || value.previousIntroducedObjectiveIds.some(id => typeof id !== 'string' || !objectives.some(objective => objective.id === id)))) failShape('la cobertura histórica de introducción es inválida.');
  const refs = Array.isArray(value.sourceRefs) ? value.sourceRefs : [];
  const rawSteps = Array.isArray(value.steps) ? value.steps : [];
  if (!refs.length || !rawSteps.length) failShape('faltan pasos o referencias.');
  const sourceUrls = new Set<string>();
  for (const rawRef of refs) {
    if (!isRecord(rawRef)) { failReferences('hay una referencia sin registro válido.'); continue; }
    const id = typeof rawRef.id === 'string' ? rawRef.id : '';
    const title = typeof rawRef.title === 'string' ? rawRef.title : '';
    const url = typeof rawRef.url === 'string' ? rawRef.url : '';
    const accessedAtValue = rawRef.accessedAt;
    const claims = Array.isArray(rawRef.claims) ? rawRef.claims : [];
      const validSourceUrl = /^https:\/\//u.test(url) || /^[\w./-]+(?:#[\w.-]+)?$/u.test(url);
      const valid = !!id.trim() && !!title.trim() && validSourceUrl && typeof accessedAtValue === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/u.test(accessedAtValue) && Number.isFinite(Date.parse(accessedAtValue)) &&
      (rawRef.publishedAt === undefined || typeof rawRef.publishedAt === 'string' && /^\d{4}(-\d{2}(-\d{2})?)?$/u.test(rawRef.publishedAt)) &&
      claims.length > 0 && claims.every(claim => typeof claim === 'string' && !!claim.trim());
    if (!valid) failReferences(`referencia inválida: ${id || '(sin ID)'}.`);
    else sourceUrls.add(url);
  }
  const stepIds = new Set<string>(), legacyStepIds = new Set<string>(), revisionStepIds = new Set<string>(), exampleIds = new Set<string>(), taughtPairs = new Set<string>();
  for (const rawStep of rawSteps) {
    stepCount++;
    if (!isRecord(rawStep)) { failShape('hay un paso sin registro válido.'); continue; }
    const stepId = typeof rawStep.id === 'string' ? rawStep.id : '';
    const rawLegacyStepIds = rawStep.legacyStepIds === undefined ? [] : Array.isArray(rawStep.legacyStepIds) ? rawStep.legacyStepIds : null;
    const rawPreviousRevisions = rawStep.previousRevisions === undefined ? [] : Array.isArray(rawStep.previousRevisions) ? rawStep.previousRevisions : null;
    const legacyIdsValid = rawLegacyStepIds !== null && rawLegacyStepIds.every(id => typeof id === 'string' && !!id.trim()) &&
      new Set(rawLegacyStepIds).size === rawLegacyStepIds.length && rawLegacyStepIds.every(id => typeof id === 'string' && !stepIds.has(id) && !legacyStepIds.has(id) && !revisionStepIds.has(id) && id !== stepId);
    const itemIds = Array.isArray(rawStep.itemIds) ? rawStep.itemIds.filter((id): id is string => typeof id === 'string') : [];
    const objectiveIds = Array.isArray(rawStep.introducedObjectiveIds) ? rawStep.introducedObjectiveIds.filter((id): id is string => typeof id === 'string') : [];
    const paragraphs = Array.isArray(rawStep.paragraphs) ? rawStep.paragraphs : [];
    const revisionIdsValid = rawPreviousRevisions !== null && rawPreviousRevisions.every(value => isRecord(value) && typeof value.id === 'string' && !!value.id.trim() && !stepIds.has(value.id) && !legacyStepIds.has(value.id) && !rawLegacyStepIds?.includes(value.id) && !revisionStepIds.has(value.id) && value.id !== stepId && Array.isArray(value.introducedObjectiveIds) && value.introducedObjectiveIds.every(id => typeof id === 'string' && !!id.trim() && objectives.some(objective => objective.id === id))) && new Set(rawPreviousRevisions.map(value => isRecord(value) ? value.id : '')).size === rawPreviousRevisions.length;
    if (!stepId || stepIds.has(stepId) || legacyStepIds.has(stepId) || revisionStepIds.has(stepId) || !legacyIdsValid || !revisionIdsValid || !['explanation','model','application','contrast'].includes(String(rawStep.kind)) ||
        typeof rawStep.title !== 'string' || !rawStep.title.trim() || !paragraphs.length || !paragraphs.every(paragraph => typeof paragraph === 'string' && !!paragraph.trim()) ||
        !Array.isArray(rawStep.itemIds) || !Array.isArray(rawStep.introducedObjectiveIds)) failShape(`paso inválido o duplicado: ${stepId || '(sin ID)'}.`);
    if (stepId) stepIds.add(stepId);
    if (rawLegacyStepIds) for (const id of rawLegacyStepIds) if (typeof id === 'string') legacyStepIds.add(id);
    if (rawPreviousRevisions) for (const revision of rawPreviousRevisions) if (isRecord(revision) && typeof revision.id === 'string') revisionStepIds.add(revision.id);
    if (!itemIds.length || itemIds.some(id => !items.some(item => item.id === id) || !lesson.items.some(item => item.id === id))) failReferences(`paso con ítems ausentes o ajenos: ${stepId || '(sin ID)'}.`);
    for (const objectiveId of objectiveIds) {
      objectiveCount++;
      const objective = objectives.find(candidate => candidate.id === objectiveId);
      if (!objective || !lesson.introducedObjectiveIds.includes(objectiveId) || !itemIds.includes(objective.itemId)) failCoverage(`objetivo introducido sin ítem enseñado: ${objectiveId}.`);
      taughtPairs.add(objectiveId);
    }
    const rawExamples = rawStep.examples === undefined ? [] : Array.isArray(rawStep.examples) ? rawStep.examples : null;
    if (rawExamples === null) { failReferences(`ejemplos inválidos en ${stepId || '(sin ID)'}.`); continue; }
    for (const rawExample of rawExamples) {
      exampleCount++;
      if (!isRecord(rawExample)) { failReferences(`ejemplo sin registro válido en ${stepId}.`); continue; }
      const exampleId = typeof rawExample.id === 'string' ? rawExample.id : '';
      const itemId = typeof rawExample.itemId === 'string' ? rawExample.itemId : '';
      const segments = rawExample.segments === undefined ? [] : Array.isArray(rawExample.segments) ? rawExample.segments : null;
      if (!exampleId || exampleIds.has(exampleId) || !itemIds.includes(itemId) || !items.some(item => item.id === itemId) || typeof rawExample.context !== 'string' || !rawExample.context.trim() ||
          segments === null || segments?.some(segment => typeof segment !== 'string' || !segment.trim())) failReferences(`ejemplo inválido o duplicado: ${exampleId || '(sin ID)'}.`);
      if (exampleId) exampleIds.add(exampleId);
    }
  }
  if ([...stepIds].some(id => revisionStepIds.has(id)) || [...legacyStepIds].some(id => revisionStepIds.has(id))) failShape('hay IDs históricos ambiguos entre pasos, alias y revisiones.');
  for (const objectiveId of lesson.introducedObjectiveIds) if (!taughtPairs.has(objectiveId)) failCoverage(`objetivo declarado sin cobertura didáctica: ${objectiveId}.`);
  const meaningItemIds = new Set(lesson.introducedObjectiveIds.flatMap(id => objectives.find(objective => objective.id === id)?.dimension === 'lexical-meaning-retrieval' ? [objectives.find(objective => objective.id === id)!.itemId] : []));
  for (const itemId of meaningItemIds) {
    const item = items.find(candidate => candidate.id === itemId);
    const itemSourceUrl = item?.source ?? n5CommunicationItemSources[itemId];
    if (lesson.payloadLoading !== 'deferred' && (!itemSourceUrl || !sourceUrls.has(itemSourceUrl))) failReferences(`falta la fuente léxica asociada en catálogo para ${itemId}.`);
  }
  return { lessonId, errors, shapeValid, referencesValid, coverageValid, steps: stepCount, examples: exampleCount, objectives: objectiveCount };
}

/** Source-only check used while generating compact indexes before shards exist. */
export function teachingSourcePublicationIssues(plan: TeachingPlan): string[] {
  const lessonId = plan.lessonId;
  const lesson = lessons.find(candidate => candidate.id === lessonId);
  if (!lesson) return ['La actividad no existe en el catálogo.'];
  if (lesson.review || reviewLessonIds.includes(lessonId as typeof reviewLessonIds[number])) return [];
  const checked = validatePlan(plan);
  const issues = [...checked.errors];
  const review = plan.review as unknown;
  if (!isRecord(review) || review.status !== 'approved') issues.push('El plan de enseñanza aún no tiene revisión aprobada.');
  else if (!validReview(review)) issues.push('La revisión didáctica aprobada necesita revisor, fecha ISO real y los alcances teaching y sources.');
  return [...new Set(issues)];
}

/** Las rutas de repaso recuperan contenido ya presentado; nunca añaden una enseñanza nueva. */
export function teachingPublicationIssues(lessonId: string): string[] {
  const lesson = lessons.find(candidate => candidate.id === lessonId);
  if (!lesson) return ['La actividad no existe en el catálogo.'];
  if (lesson.review || reviewLessonIds.includes(lessonId as typeof reviewLessonIds[number])) return [];
  if (lesson.payloadLoading === 'deferred') return teachingPublicationIssuesFromIndex(lessonId);
  const plan = teachingForLesson(lessonId);
  return plan ? teachingSourcePublicationIssues(plan) : ['Falta un plan de enseñanza para esta actividad.'];
}

export function validateTeaching(inputPlans: unknown[] = teachingPlans): TeachingValidation {
  const errors: string[] = [];
  const check = (id: string, detail: string, ok: boolean) => { if (!ok) errors.push(`${id}: ${detail}`); return { id, passed: ok, detail }; };
  const planIds = new Set<string>(), stepIds = new Set<string>(), exampleIds = new Set<string>();
  let shapeValid = true, referencesValid = true, coverageValid = true;
  let stepCount = 0, exampleCount = 0, objectiveCount = 0;
  for (const value of inputPlans) {
    const result = validatePlan(value);
    errors.push(...result.errors);
    shapeValid &&= result.shapeValid; referencesValid &&= result.referencesValid; coverageValid &&= result.coverageValid;
    stepCount += result.steps; exampleCount += result.examples; objectiveCount += result.objectives;
    if (!result.lessonId || planIds.has(result.lessonId)) { errors.push(`Plan duplicado o sin lessonId: ${result.lessonId || '(vacío)'}.`); shapeValid = false; }
    if (result.lessonId) planIds.add(result.lessonId);
    if (!isRecord(value)) continue;
    for (const step of Array.isArray(value.steps) ? value.steps : []) {
      if (!isRecord(step)) continue;
      if (typeof step.id === 'string') {
        if (stepIds.has(step.id)) { errors.push(`ID de paso duplicado: ${step.id}.`); shapeValid = false; }
        stepIds.add(step.id);
      }
      for (const exampleValue of Array.isArray(step.examples) ? step.examples : []) if (isRecord(exampleValue) && typeof exampleValue.id === 'string') {
        if (exampleIds.has(exampleValue.id)) { errors.push(`ID de ejemplo duplicado: ${exampleValue.id}.`); referencesValid = false; }
        exampleIds.add(exampleValue.id);
      }
    }
  }
  for (const lesson of lessons) if (!lesson.review && lesson.payloadLoading !== 'deferred' && !planIds.has(lesson.id)) { errors.push(`Falta plan de enseñanza: ${lesson.id}.`); coverageValid = false; }
  for (const id of planIds) if (!lessons.some(lesson => lesson.id === id)) { errors.push(`Plan referencia lección inexistente: ${id}.`); referencesValid = false; }
  const reviewsSeparate = reviewLessonIds.every(id => !planIds.has(id));
  const checks = [
    check('teaching-plan-shape', 'IDs únicos, pasos con contenido y revisión válida.', shapeValid),
    check('teaching-references', 'Fuentes URL válidas, ítems y ejemplos del catálogo.', referencesValid),
    check('teaching-objective-coverage', 'Cada objetivo introducido está cubierto por un paso e ítem real.', coverageValid),
    check('reviews-have-no-teaching', 'Los repasos permanecen fuera de los planes de enseñanza.', reviewsSeparate),
  ];
  return { valid: errors.length === 0, errors, checks, counts: { plans: inputPlans.length, steps: stepCount, examples: exampleCount, objectives: objectiveCount } };
}
