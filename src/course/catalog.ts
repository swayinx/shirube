// Catálogo aditivo: los seis índices originales permanecen estables para los guardados.
import { buildUnitReviews } from './review-catalog';
import { batchItems, batchObjectives, batchLessons, batchUnits, batchLearningPathLessonIds } from './fundamentals-batch';
import { kanaExtensionItems, kanaExtensionObjectives, kanaExtensionLessons, kanaExtensionUnits, kanaExtensionLearningPathLessonIds } from './kana-extension';
import { buildYoonBatch } from './yoon-batch';
import { buildN5NominalBatch } from './n5-nominal-batch';
import { buildF07Batch } from './f07-batch';
import { buildSupplementalBatches } from './supplemental-batches';
import { buildN5CommunicationBatch } from './n5-communication-batch';
import n5Content from './n5-content.runtime.json';
import f12Metadata from './f12-catalog-metadata.json';
import n4Metadata from './n4-catalog-metadata.json';
import n5SmallMetadata from './n5-small-catalog-metadata.json';
import contentBatchMetadata from './content-batches.generated.json';
import catalogOrderSource from './catalog-order.json';
import { orderCatalogRecords } from './catalog-order';
import { openResponseSupported, shortAnswerResponseSupported } from './response-contract';
import editorialIndex from '../generated/curriculum-index.json';
export type Modality = 'reading' | 'listening' | 'keyboard' | 'handwriting' | 'written-production' | 'speaking';
export type ResponseSpec = { language: string; system: string; input: 'keyboard' | 'handwriting' | 'speech' };
export type ObjectiveDimension = 'kana-decoding' | 'lexical-meaning-retrieval' | 'written-form-production' | 'kana-structure-retrieval' | 'written-structure-retrieval' | 'listening-comprehension' | 'inferential-comprehension' | 'register-production';
export type ObjectivePrerequisite = { objectiveId: string; modality: Modality; relation: 'introduced' | 'independent-recall'; reason: string };
export type EditorialReviewScope = 'objective'|'prerequisites'|'form'|'reading'|'meaning'|'structure'|'source';
export type EditorialReview = { status: 'draft'; note: string } | { status: 'approved'; reviewer: string; reviewedAt: string; scope: EditorialReviewScope[]; note?: string };
export type Objective = { id: string; itemId: string; unitId: string; modality: Modality; dimension: ObjectiveDimension; status: 'draft' | 'published'; prerequisites: ObjectivePrerequisite[]; supportEditorialIds?: string[]; review: EditorialReview };
export type Item = { contentRole?: 'phonetic-stimulus'; id: string; form: string; forms?: string[]; reading: string; readings?:string[]; meaning?: string; meanings?: string[]; context?: string; source?: string; componentIds?: string[]; review: EditorialReview; payloadLoading?: 'deferred' };
export type Task = { id: string; itemId: string; kind: 'reading' | 'writing' | 'meaning' | 'short-answer' | 'open-response'; mode: 'guided' | 'independent' | 'review'; objectiveId: string; responseSpec: ResponseSpec; prompt?: string; stimulus?: string; acceptedAnswers?: string[]; rubricRef?: string; modelAnswer?: string; selfCheckCriteria?: string[]; textRef?: string; audioRef?: string; evidenceRevision?: number; payloadLoading?: 'deferred' };
export type Lesson = { id: string; reference: string; title: string; description: string; intro?: string; note: string; art?: string; coverMediaId?: string; coverStatus?:'selected-preview'|'pending-selection'; payloadLoading?: 'deferred'; introducedObjectiveIds: string[]; requiredIntroducedObjectiveIds?: string[]; selectionFrequency?: {source:'JMdict priority tags';lemmaCount:number;sampleSize:number;commonCount:number;newsRankMedian?:number}; coverTone: 'foundation'|'vocabulary'|'review'|'pattern'|'application'|'mixed'; items: Item[]; tasks: Task[]; review?: boolean; reviewForUnitId?:string; reviewBank?:boolean };
type ContentBatchArtifact = {
  schema: 1;
  items: Item[];
  objectives: Objective[];
  lessons: Lesson[];
  units: DidacticUnit[];
  teachingPlans: unknown[];
  learningPathLessonIds: string[];
  coverAssignments?: Array<{ targetId: string; mediaId: string; note: string }>;
};
const contentBatch = contentBatchMetadata as unknown as ContentBatchArtifact;
const kanaSource = 'temario-01-fundamentos.md#F-03';
const draftReview = { status: 'draft' as const, note: 'Revisión lingüística y de fuente pendiente.' };
export const vowels: Item[] = [ ['あ','a'],['い','i'],['う','u'],['え','e'],['お','o'] ].map(([form, reading]) => ({ id:`kana.${reading}`,form,reading,source:kanaSource,review:draftReview }));
export const kRow: Item[] = [ ['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko'] ].map(([form, reading]) => ({ id:`kana.${reading}`,form,reading,source:kanaSource,review:draftReview }));
export const vowelWords: Item[] = [
  {id:'word.ie',form:'いえ',reading:'ie',meaning:'casa',meanings:['casa','vivienda'],context:'Una vivienda en un plano.',source:'https://www.japandict.com/家',componentIds:['kana.i','kana.e'],review:draftReview},
  {id:'word.ao',form:'あお',reading:'ao',meaning:'azul',context:'El nombre del color en una lista.',source:'https://www.japandict.com/青',componentIds:['kana.a','kana.o'],review:draftReview},
  {id:'word.ai',form:'あい',reading:'ai',meaning:'amor',context:'El nombre de un sentimiento.',source:'https://www.japandict.com/愛',componentIds:['kana.a','kana.i'],review:draftReview},
];
export const kWords: Item[] = [
  {id:'word.kao',form:'かお',reading:'kao',meaning:'cara',meanings:['cara','rostro'],context:'La cara de una persona.',source:'https://www.japandict.com/顔',componentIds:['kana.ka','kana.o'],review:draftReview},
  {id:'word.koe',form:'こえ',reading:'koe',meaning:'voz',context:'La voz de una persona.',source:'https://www.japandict.com/声',componentIds:['kana.ko','kana.e'],review:draftReview},
  {id:'word.ike',form:'いけ',reading:'ike',meaning:'estanque',context:'Un estanque en un jardín.',source:'https://www.japandict.com/池',componentIds:['kana.i','kana.ke'],review:draftReview},
];
const previousItems: Item[] = [...vowels,...kRow,...vowelWords,...kWords,...batchItems,...kanaExtensionItems];
const yoonBatch = buildYoonBatch(previousItems);
const n5NominalBatch = buildN5NominalBatch();
const f07Batch = buildF07Batch([...previousItems,...yoonBatch.items,...n5NominalBatch.items]);
const n5CommunicationBatch = buildN5CommunicationBatch([...previousItems,...yoonBatch.items,...n5NominalBatch.items,...f07Batch.items]);
type F12Metadata = { items: Array<{ id: string; review: EditorialReview }>; objectives: Array<Omit<Objective, 'prerequisites'> & { prerequisites: string[] }>; lessons: Array<Omit<Lesson, 'items'|'tasks'|'intro'> & { itemIds: string[]; tasks: Task[] }>; units: Array<Omit<DidacticUnit, 'cover'> & { cover?: DidacticUnit['cover'] }>; learningPathLessonIds: string[] };
const f12Index = f12Metadata as unknown as F12Metadata;
const f12Items: Item[] = f12Index.items.map(item => ({ id: item.id, form: '', reading: '', review: item.review, payloadLoading: 'deferred' }));
const f12Objectives: Objective[] = f12Index.objectives.map(objective => ({ ...objective, prerequisites: objective.prerequisites.map(objectiveId => ({ objectiveId, modality: 'reading', relation: 'independent-recall', reason: 'Requisito de kana declarado en el lote F.12.' })) }));
const f12Lessons: Lesson[] = f12Index.lessons.map(lesson => ({ ...lesson, coverStatus: 'pending-selection', items: lesson.itemIds.map(id => f12Items.find(item => item.id === id)!), tasks: lesson.tasks.map(task => ({ ...task, payloadLoading: 'deferred' })) }));
const f12Units: DidacticUnit[] = f12Index.units.map(unit => ({ ...unit, cover: unit.cover ?? { status: 'pending-selection', unique: true, note: 'Portada pendiente; no se reutiliza una imagen ajena.' } }));
const f12Batch = { items: f12Items, objectives: f12Objectives, lessons: f12Lessons, units: f12Units, learningPathLessonIds: f12Index.learningPathLessonIds };
type N4Metadata = { items: Array<{ id: string; review: EditorialReview }>; objectives: Array<Omit<Objective, 'supportEditorialIds'> & { supportEditorialIds?: string[] }>; lessons: Array<Omit<Lesson, 'items'|'tasks'|'intro'> & { itemIds: string[]; tasks: Task[] }>; units: Array<Omit<DidacticUnit, 'cover'> & { cover?: DidacticUnit['cover'] }>; learningPathLessonIds: string[] };
const n4Index = n4Metadata as unknown as N4Metadata;
const n4Items: Item[] = n4Index.items.map(item => ({ id: item.id, form: '', reading: '', review: item.review, payloadLoading: 'deferred' }));
const n4Objectives: Objective[] = n4Index.objectives.map(objective => ({ ...objective }));
const n4Lessons: Lesson[] = n4Index.lessons.map(lesson => ({ ...lesson, coverStatus: 'pending-selection', items: lesson.itemIds.map(id => n4Items.find(item => item.id === id)!), tasks: lesson.tasks.map(task => ({ ...task, payloadLoading: 'deferred' })) }));
const n4Units: DidacticUnit[] = n4Index.units.map(unit => ({ ...unit, cover: unit.cover ?? { status: 'pending-selection', unique: true, note: 'Portada pendiente; no se reutiliza una imagen ajena.' } }));
const n4Batch = { items: n4Items, objectives: n4Objectives, lessons: n4Lessons, units: n4Units, learningPathLessonIds: n4Index.learningPathLessonIds };
type N5SmallMetadata = { items: Array<{ id: string; review: EditorialReview }>; objectives: Objective[]; lessons: Array<Omit<Lesson, 'items'|'tasks'|'intro'> & { itemIds: string[]; tasks: Task[] }>; units: DidacticUnit[]; learningPathLessonIds: string[] };
const n5SmallIndex = n5SmallMetadata as N5SmallMetadata;
const n5SmallItems: Item[] = n5SmallIndex.items.map(item => ({ id: item.id, form: '', reading: '', review: item.review, payloadLoading: 'deferred' }));
const n5SmallObjectives: Objective[] = n5SmallIndex.objectives;
const n5SmallLessons: Lesson[] = n5SmallIndex.lessons.map(lesson => ({ ...lesson, coverStatus: 'pending-selection', items: lesson.itemIds.map(id => n5SmallItems.find(item => item.id === id)!), tasks: lesson.tasks.map(task => ({ ...task, payloadLoading: 'deferred' })) }));
const n5SmallUnits: DidacticUnit[] = n5SmallIndex.units.map(unit => ({ ...unit, cover: { status: 'pending-selection', unique: true, note: 'Portada propia pendiente de selección; derechos y revisión humana pendientes, sin relleno.' } }));
const baseItems: Item[] = [...previousItems,...yoonBatch.items,...n5NominalBatch.items,...f07Batch.items,...n5CommunicationBatch.items,...f12Batch.items,...n4Batch.items,...n5SmallItems,...contentBatch.items];
const supplementalBatch = buildSupplementalBatches(baseItems);
baseItems.push(...supplementalBatch.items);
let itemRegistry: Item[] = baseItems;
export function itemFor(id: string): Item {
  const item = itemRegistry.find(candidate => candidate.id === id);
  if (!item) throw new RangeError(`Unknown course item: ${id}`);
  return item;
}

const draftObjectiveReview = { status: 'draft' as const, note: 'Objetivo y prerequisitos propuestos; evidencia y contenido requieren revisión.' };
const objectiveId = (itemId: string, dimension: ObjectiveDimension) => `obj.${itemId}.${dimension}`;
const vowelUnit = 'ud.fund.hiragana.vocales';
const wordUnit = 'ud.fund.mora-y-vocales-seguidas';
const kUnit = 'ud.fund.hiragana.k-y-aplicacion';
const koUnit = 'ud.fund.hiragana.k-ko-recovery';
const kRecoveryUnit = 'ud.fund.hiragana.k-recovery';
const readObjective = (itemId: string) => objectiveId(itemId, 'kana-decoding');
const productionObjective = (itemId: string) => objectiveId(itemId, 'written-form-production');
const meaningObjective = (itemId: string) => objectiveId(itemId, 'lexical-meaning-retrieval');
const requires = (id: string, modality: Modality, reason: string): ObjectivePrerequisite => ({ objectiveId: id, modality, relation: 'independent-recall', reason });
const kanaObjectives: Objective[] = [
  ...vowels.map(item => ({ id: readObjective(item.id), itemId: item.id, unitId: vowelUnit, modality: 'reading' as const, dimension: 'kana-decoding' as const, status: 'draft' as const, prerequisites: [], review: draftObjectiveReview })),
  ...kRow.map(item => ({ id: readObjective(item.id), itemId: item.id, unitId: kUnit, modality: 'reading' as const, dimension: 'kana-decoding' as const, status: 'draft' as const, prerequisites: [requires(readObjective(`kana.${item.reading.slice(-1)}`), 'reading', 'La fila K combina la consonante K con la vocal correspondiente.')], review: draftObjectiveReview })),
];
const lexicalObjectives: Objective[] = [...vowelWords, ...kWords].flatMap(item => {
  const unitId = vowelWords.includes(item) ? wordUnit : kUnit;
  const componentPrerequisites = (item.componentIds ?? []).map(componentId => {
    const part = itemFor(componentId);
    return requires(readObjective(part.id), 'reading', `La palabra ${item.id} contiene ${part.form}.`);
  });
  return [
    { id: readObjective(item.id), itemId: item.id, unitId, modality: 'reading' as const, dimension: 'kana-decoding' as const, status: 'draft' as const, prerequisites: componentPrerequisites, review: draftObjectiveReview },
    { id: productionObjective(item.id), itemId: item.id, unitId, modality: 'written-production' as const, dimension: 'written-form-production' as const, status: 'draft' as const, prerequisites: componentPrerequisites, review: draftObjectiveReview },
    { id: meaningObjective(item.id), itemId: item.id, unitId, modality: 'reading' as const, dimension: 'lexical-meaning-retrieval' as const, status: 'draft' as const, prerequisites: componentPrerequisites, review: draftObjectiveReview },
  ];
});
const baseObjectives: Objective[] = [...kanaObjectives, ...lexicalObjectives, ...batchObjectives, ...kanaExtensionObjectives, ...yoonBatch.objectives, ...n5NominalBatch.objectives, ...f07Batch.objectives, ...n5CommunicationBatch.objectives, ...f12Batch.objectives,...n4Batch.objectives,...n5SmallObjectives,...contentBatch.objectives, ...supplementalBatch.objectives];
const n5UsagePackage = n5Content.units[0] as DidacticUnit;
const catalogOrder = catalogOrderSource as { itemIds: string[]; objectiveIds: string[]; lessonIds: string[] };
export const items: Item[] = orderCatalogRecords([...baseItems, ...n5Content.items] as Item[], catalogOrder.itemIds, 'item');
itemRegistry = items;
export const objectives: Objective[] = orderCatalogRecords([...baseObjectives, ...n5Content.objectives] as Objective[], catalogOrder.objectiveIds, 'objective');
const objectiveById = new Map(objectives.map(objective => [objective.id, objective]));
const task = (itemId:string,kind:Task['kind']='reading',mode:Task['mode']='independent',suffix=''):Task => {
  const objectiveRef = kind === 'writing' ? productionObjective(itemId) : kind === 'meaning' ? meaningObjective(itemId) : readObjective(itemId);
  const responseSpec: ResponseSpec = kind === 'reading'
    ? { language: 'ja', system: 'romaji', input: 'keyboard' }
    : kind === 'meaning'
      ? { language: 'es', system: 'free-text', input: 'keyboard' }
      : { language: 'ja', system: 'hiragana', input: 'keyboard' };
  return { id:`${mode}.${kind}.${itemId}${suffix}`,itemId,kind,mode,objectiveId:objectiveRef,responseSpec };
};
export function inputModeForResponse(spec: ResponseSpec): 'latin' | 'hiragana' | 'katakana' {
  if (spec.input !== 'keyboard') throw new Error(`Unsupported response input: ${spec.input}`);
  if (spec.system === 'romaji' || spec.system === 'free-text') return 'latin';
  if (spec.system === 'hiragana' || spec.system === 'katakana') return spec.system;
  throw new Error(`Unsupported keyboard response system: ${spec.system}`);
}
export function objectiveForTask(taskValue: Task): Objective {
  const objective = objectiveById.get(taskValue.objectiveId);
  if (!objective) throw new RangeError(`Unknown objective for task: ${taskValue.objectiveId}`);
  return objective;
}
export function validateTaskContract(taskValue: Task): void {
  if (taskValue.evidenceRevision !== undefined && (!Number.isSafeInteger(taskValue.evidenceRevision) || taskValue.evidenceRevision < 1)) throw new TypeError(`Invalid evidence revision: ${taskValue.id}`);
  if (taskValue.payloadLoading === 'deferred') return;
  inputModeForResponse(taskValue.responseSpec);
  if (taskValue.kind === 'short-answer' && (!taskValue.prompt?.trim() || !Array.isArray(taskValue.acceptedAnswers) || !taskValue.acceptedAnswers.length || taskValue.acceptedAnswers.some(answer => typeof answer !== 'string' || !answer.trim()))) throw new TypeError(`Short answer requires a prompt and declared answers: ${taskValue.id}`);
  if (taskValue.kind === 'open-response' && (!taskValue.prompt?.trim() || !taskValue.stimulus?.trim() || !taskValue.rubricRef?.trim() || !taskValue.modelAnswer?.trim() || !Array.isArray(taskValue.selfCheckCriteria) || !taskValue.selfCheckCriteria.length || taskValue.acceptedAnswers !== undefined || !openResponseSupported(taskValue.responseSpec))) throw new TypeError(`Open response requires a prompt, stimulus, rubric, model answer, self-check criteria, and supported keyboard free text: ${taskValue.id}`);
  const objective = objectiveForTask(taskValue);
  if (taskValue.audioRef && objective.dimension !== 'listening-comprehension') throw new TypeError(`Audio references require a listening objective: ${taskValue.id}`);
  const compatible = objective.itemId === taskValue.itemId && (
    taskValue.kind === 'reading'
      ? objective.dimension === 'kana-decoding' && objective.modality === 'reading' && taskValue.responseSpec.language === 'ja' && taskValue.responseSpec.system === 'romaji'
      : taskValue.kind === 'writing'
        ? objective.dimension === 'written-form-production' && objective.modality === 'written-production' && taskValue.responseSpec.language === 'ja' && ['hiragana', 'katakana'].includes(taskValue.responseSpec.system)
        : taskValue.kind === 'meaning'
          ? objective.dimension === 'lexical-meaning-retrieval' && objective.modality === 'reading' && taskValue.responseSpec.language === 'es' && taskValue.responseSpec.system === 'free-text'
          : taskValue.kind === 'short-answer'
            ? objective.dimension === 'listening-comprehension' && objective.modality === 'listening'
              ? shortAnswerResponseSupported(taskValue.responseSpec) && (!!taskValue.audioRef?.trim() || !!taskValue.textRef?.trim()) && !!taskValue.prompt?.trim() && Array.isArray(taskValue.acceptedAnswers) && taskValue.acceptedAnswers.length > 0
              : (objective.dimension === 'kana-structure-retrieval' && objective.modality === 'reading' || objective.dimension === 'written-structure-retrieval' && objective.modality === 'written-production') && shortAnswerResponseSupported(taskValue.responseSpec, objective.dimension === 'written-structure-retrieval') && !!taskValue.prompt && Array.isArray(taskValue.acceptedAnswers) && taskValue.acceptedAnswers.length > 0
            : taskValue.kind === 'open-response' && (objective.dimension === 'listening-comprehension' && objective.modality === 'listening' && (!!taskValue.audioRef?.trim() || !!taskValue.textRef?.trim()) || taskValue.responseSpec.language === 'ja' && (objective.dimension === 'inferential-comprehension' && objective.modality === 'reading' || objective.dimension === 'register-production' && objective.modality === 'written-production')));
  if (!compatible) throw new TypeError(`Task response/objective mismatch: ${taskValue.id}`);
}
export const lessons: Lesson[] = [
  {id:'demo.vowels',reference:'F.03.1',title:'Las cinco vocales',description:'あ・い・う・え・お y su lectura.',intro:'Estos son tus primeros cinco signos de hiragana. Cada uno tiene una lectura básica: a, i, u, e, o.',note:'Primero practicarás con la lectura a la vista. Después reconocerás los signos en otro orden. Aquí respondes con letras latinas; aún no necesitas un teclado japonés.',art:'thematic.demo.vowels',coverMediaId:'cover.reference.thematic.demo.vowels',introducedObjectiveIds:['obj.kana.a.kana-decoding','obj.kana.i.kana-decoding','obj.kana.u.kana-decoding','obj.kana.e.kana-decoding','obj.kana.o.kana-decoding'],coverTone:'foundation',items:vowels,tasks:[task('kana.a','reading','guided'),task('kana.u','reading','guided'),...[2,0,4,1,3].map(i=>task(vowels[i].id))]},
  {id:'demo.vowel-words',reference:'F.03.1 · aplicación',title:'Tus primeras palabras',description:'Combina vocales: いえ・あお・あい.',intro:'Con las vocales que acabas de practicar ya puedes formar palabras. Aprende también qué significa cada una.',note:'Lee cada signo seguido del siguiente: い + え → ie. あお es el nombre «azul»; no es la forma adjetival あおい. En la práctica escribirás la palabra completa en hiragana y recuperarás su significado en español por separado.',art:'thematic.demo.vowel-words',coverMediaId:'cover.reference.thematic.demo.vowel-words',introducedObjectiveIds:['obj.word.ie.kana-decoding','obj.word.ie.written-form-production','obj.word.ie.lexical-meaning-retrieval','obj.word.ao.kana-decoding','obj.word.ao.written-form-production','obj.word.ao.lexical-meaning-retrieval','obj.word.ai.kana-decoding','obj.word.ai.written-form-production','obj.word.ai.lexical-meaning-retrieval'],coverTone:'vocabulary',items:vowelWords,tasks:[task('word.ie','writing','guided'),...vowelWords.map(item=>task(item.id,'writing')),...vowelWords.map(item=>task(item.id,'meaning'))]},
  {id:'demo.review-vowels',reference:'Repaso de sesión',title:'Vuelve a encontrarlas',description:'Vocales y palabras, en otro orden.',intro:'Vuelve a recuperar algunas formas y palabras que ya viste. La respuesta se oculta hasta que la escribas o pidas una pista.',note:'Este es un repaso dentro del recorrido inicial. No simula que hayan pasado días ni inventa vencimientos.',introducedObjectiveIds:[],coverTone:'review',items:[vowels[3],vowels[0],vowels[2],...vowelWords.slice(0,2)],review:true,tasks:[task('kana.e','reading','review'),task('word.ie','writing','review'),task('kana.a','reading','review'),task('word.ao','writing','review'),task('kana.u','reading','review')]},
  {id:'demo.k-row',reference:'F.03.2 · か行',title:'La fila K',description:'か・き・く・け・こ: ka, ki, ku, ke, ko.',intro:'La fila K combina k con las cinco vocales: ka, ki, ku, ke, ko. Cada combinación tiene su propio signo.',note:'Fíjate en la forma completa, no solo en el orden de la fila. La lectura escrita se practica por separado de la pronunciación y del trazo a mano.',art:'thematic.demo.k-row',coverMediaId:'cover.reference.thematic.demo.k-row',introducedObjectiveIds:['obj.kana.ka.kana-decoding','obj.kana.ki.kana-decoding','obj.kana.ku.kana-decoding','obj.kana.ke.kana-decoding','obj.kana.ko.kana-decoding'],coverTone:'pattern',items:kRow,tasks:[task('kana.ka','reading','guided'),task('kana.ke','reading','guided'),...[1,4,0,3,2].map(i=>task(kRow[i].id))]},
  {id:'demo.k-words',reference:'F.03.1 + F.03.2 · aplicación',title:'Más palabras con K',description:'Usa lo aprendido en かお・こえ・いけ.',intro:'Ahora combina los signos de la fila K con las vocales que ya conoces. Son tres palabras nuevas, cada una con su significado.',note:'No necesitas terminar todo el hiragana para usar estas palabras. Practicarás su forma en hiragana y su significado por separado; no se pide memorizar kanji.',art:'thematic.demo.k-words',coverMediaId:'cover.reference.thematic.demo.k-words',introducedObjectiveIds:['obj.word.kao.kana-decoding','obj.word.kao.written-form-production','obj.word.kao.lexical-meaning-retrieval','obj.word.koe.kana-decoding','obj.word.koe.written-form-production','obj.word.koe.lexical-meaning-retrieval','obj.word.ike.kana-decoding','obj.word.ike.written-form-production','obj.word.ike.lexical-meaning-retrieval'],coverTone:'application',items:kWords,tasks:[task('word.kao','writing','guided'),...kWords.map(item=>task(item.id,'writing')),...kWords.map(item=>task(item.id,'meaning'))]},
  {id:'demo.review-mixed',reference:'Repaso de sesión',title:'Un repaso combinado',description:'Mezcla vocales, fila K y palabras.',intro:'Alterna signos y palabras. Unas veces leerás hiragana y otras escribirás desde el significado.',note:'Puedes pausar, pedir ayuda o indicar que no lo recuerdas. Ninguna actividad se califica por velocidad. Terminar este recorrido no equivale a dominar el hiragana.',introducedObjectiveIds:[],coverTone:'mixed',items:[vowels[4],kRow[1],kRow[3],vowelWords[1],kWords[0],kWords[2],vowelWords[2],kWords[1]],review:true,tasks:[task('kana.ki','reading','review'),task('word.ao','writing','review'),task('kana.o','reading','review'),task('word.kao','writing','review'),task('kana.ke','reading','review'),task('word.ike','writing','review'),task('word.ai','reading','review'),task('word.koe','writing','review')]},
  ...batchLessons,
];

const kRecoveryLesson: Lesson = {id:'curriculum.hiragana.k-recovery',reference:'F.03.2',title:'か・き・く・け: signos y lectura',description:'Lee か, き, く, け como ka, ki, ku, ke.',intro:'Observa か, き, く, け y sus lecturas; después recupera cada lectura sin modelo.',note:'Lectura visual de か・き・く・け por teclado; no cubre la fila K completa ni F.03.2.',introducedObjectiveIds:['obj.kana.ka.kana-decoding','obj.kana.ki.kana-decoding','obj.kana.ku.kana-decoding','obj.kana.ke.kana-decoding'],coverTone:'pattern',coverStatus:'pending-selection',items:[kRow[0],kRow[1],kRow[2],kRow[3]],tasks:[task('kana.ka','reading','guided','.f032-k-recovery'),task('kana.ka','reading','independent','.f032-k-recovery'),task('kana.ki','reading','guided','.f032-k-recovery'),task('kana.ki','reading','independent','.f032-k-recovery'),task('kana.ku','reading','guided','.f032-k-recovery'),task('kana.ku','reading','independent','.f032-k-recovery'),task('kana.ke','reading','guided','.f032-k-recovery'),task('kana.ke','reading','independent','.f032-k-recovery')]};
const koRecoveryLesson: Lesson = {id:'curriculum.hiragana.ko-recovery',reference:'F.03.2',title:'こ: signo y lectura',description:'Lee こ como ko.',intro:'Observa こ y ko; después recupera la lectura sin modelo.',note:'Lectura visual de こ por teclado; no cubre か行 ni F.03.2.',introducedObjectiveIds:['obj.kana.ko.kana-decoding'],coverTone:'pattern',coverStatus:'pending-selection',items:[kRow[4]],tasks:[task('kana.ko','reading','guided','.f032-ko'),task('kana.ko','reading','independent','.f032-ko')]};

// Familia compatible: ampliación aditiva, sin reinterpretar eventos ya guardados.
export const catalogVersion = 'shirube-course-demo-v2';

const reviewScopes: EditorialReviewScope[] = ['objective','prerequisites','form','reading','meaning','source'];
export function isValidEditorialReview(value: unknown): value is EditorialReview {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const review = value as Record<string, unknown>;
  if (review.status === 'draft') return typeof review.note === 'string' && !!review.note.trim();
  if (review.status !== 'approved' || typeof review.reviewer !== 'string' || !review.reviewer.trim() || typeof review.reviewedAt !== 'string' ||
      !Number.isFinite(Date.parse(review.reviewedAt)) || new Date(review.reviewedAt).toISOString() !== review.reviewedAt || !Array.isArray(review.scope) ||
      review.scope.length === 0 || !review.scope.every(scope => typeof scope === 'string' && reviewScopes.includes(scope as EditorialReviewScope))) return false;
  return new Set(review.scope).size === review.scope.length;
}
const approvedFor = (review: unknown, required: EditorialReviewScope[]) => isValidEditorialReview(review) && review.status === 'approved' && required.every(scope => review.scope.includes(scope));
export function objectivePublicationIssues(objective: Objective): string[] {
  const item = items.find(candidate => candidate.id === objective.itemId);
  if (!item) return ['missing-content'];
  const contentScope: EditorialReviewScope = objective.dimension === 'kana-decoding' || objective.dimension === 'inferential-comprehension' ? 'reading'
    : objective.dimension === 'written-form-production' ? 'form' : objective.dimension === 'kana-structure-retrieval' || objective.dimension === 'written-structure-retrieval' ? 'structure' : 'meaning';
  return [
    objective.status !== 'published' ? 'objective-unpublished' : '',
    !approvedFor(objective.review, ['objective','prerequisites']) ? 'objective-review-incomplete' : '',
    !approvedFor(item.review, [contentScope,'source']) ? 'content-review-incomplete' : '',
  ].filter(Boolean);
}

export type ReviewStatus = 'draft';
export type ModalityRequirement = { modality: Modality; status: 'present-demo' | 'proposed' | 'not-applicable'; basis: string };
export type DidacticPart = { id: string; editorialId: string; sourceHref: string; scope: string; status: 'implemented'|'partial'|'planned'; lessonIds: string[] };
export type UnitCover = { status: 'selected-preview'|'pending-selection'; unique: true; mediaId?: string; note: string };
export type DidacticUnit = { id: string; title: string; description: string; coverTone: 'foundation'|'vocabulary'|'pattern'|'application'|'mixed'; status: 'draft'; editorialIds: string[]; parts: DidacticPart[]; lessons: string[]; objectiveIds: string[]; supportObjectiveIds?: string[]; payloadLoading?: 'deferred'; requirements: ModalityRequirement[]; cover: UnitCover; review: { status: ReviewStatus; note: string } };
const draftUnitReview = { status: 'draft' as const, note: 'Partición propuesta; objetivos, contenido y medios requieren revisión.' };
const objectiveIdsForUnit = (unitId: string) => objectives.filter(objective => objective.unitId === unitId).map(objective => objective.id);
export const didacticUnits: DidacticUnit[] = [
  { id: 'ud.fund.hiragana.vocales', title: 'Vocales de hiragana', description: 'Presenta あ・い・う・え・お y practica su relación visual con la lectura romanizada.', coverTone: 'foundation', status: 'draft', editorialIds: ['F.03.1', 'F.02.1', 'F.02.2'], parts: [
    { id: 'part.f03.1.vocales', editorialId: 'F.03.1', sourceHref: 'temario-01-fundamentos.md#F-03', scope: 'Solo las cinco correspondencias あ・い・う・え・お con su lectura escrita.', status: 'implemented', lessonIds: ['demo.vowels'] },
    { id: 'part.f02.1.vocales', editorialId: 'F.02.1', sourceHref: 'temario-01-fundamentos.md#F-02', scope: 'Calidad estable y monoptongos: no hay contenido fonético o evaluación independiente en esta muestra.', status: 'planned', lessonIds: [] },
    { id: 'part.f02.2.articulacion', editorialId: 'F.02.2', sourceHref: 'temario-01-fundamentos.md#F-02', scope: 'Articulación de vocales: no se enseña ni evalúa en estas lecciones.', status: 'planned', lessonIds: [] },
  ], lessons: ['demo.vowels'], objectiveIds: objectiveIdsForUnit(vowelUnit), cover: { status: 'selected-preview', unique: true, mediaId: 'cover.reference.thematic.ud.fund.hiragana.vocales', note: 'Asignación de vista previa; pendiente revisión humana, no implica aprobación.' }, review: draftUnitReview, requirements: [
    { modality: 'reading', status: 'present-demo', basis: 'El tramo de demostración pregunta kana → lectura; cinco correspondencias, sin dictamen humano.' },
    { modality: 'listening', status: 'proposed', basis: 'Audio → kana solo cuando haya audio revisado; no existe aquí.' },
    { modality: 'keyboard', status: 'proposed', basis: 'Entrada de kana por teclado queda en el objetivo del plan; la lección actual no la evalúa.' },
    { modality: 'handwriting', status: 'not-applicable', basis: 'El plan no la exige para este lote; no se mide trazo.' },
    { modality: 'written-production', status: 'not-applicable', basis: 'El primer tramo no pide producir kana; el objetivo de entrada escrita se incorpora en las unidades léxicas.' },
    { modality: 'speaking', status: 'not-applicable', basis: 'No hay evaluador oral; no se infiere pronunciación desde lectura escrita.' },
  ] },
  { id: 'ud.fund.mora-y-vocales-seguidas', title: 'Palabras con vocales', description: 'Combina vocales en いえ・あお・あい y aprende el significado de cada palabra.', coverTone: 'vocabulary', status: 'draft', editorialIds: ['F.02.3', 'F.02.4'], parts: [
    { id: 'part.f02.3.vocales-seguidas', editorialId: 'F.02.3', sourceHref: 'temario-01-fundamentos.md#F-02', scope: 'Aplicación parcial a las formas candidatas いえ・あお・あい; no se enseña ni pregunta el contraste mora/sílaba.', status: 'partial', lessonIds: ['demo.vowel-words'] },
    { id: 'part.f02.4.combinaciones-vocalicas', editorialId: 'F.02.4', sourceHref: 'temario-01-fundamentos.md#F-02', scope: 'Combinaciones de vocales en tres palabras candidatas; no cubre el apartado completo ni yōon.', status: 'partial', lessonIds: ['demo.vowel-words'] },
  ], lessons: ['demo.vowel-words'], objectiveIds: objectiveIdsForUnit(wordUnit), cover: { status: 'selected-preview', unique: true, mediaId: 'cover.reference.thematic.ud.fund.mora-y-vocales-seguidas', note: 'Asignación de vista previa; pendiente revisión humana, no implica aprobación.' }, review: draftUnitReview, requirements: [
    { modality: 'reading', status: 'present-demo', basis: 'La tarea actual recupera significado desde la forma escrita; lectura en romaji y escucha no se evalúan en esta lección.' },
    { modality: 'listening', status: 'proposed', basis: 'Separar escucha si se incorpora audio revisado; no existe aquí.' },
    { modality: 'keyboard', status: 'proposed', basis: 'El teclado es el medio de respuesta, pero no hay objetivo que mida competencia de entrada por teclado.' },
    { modality: 'handwriting', status: 'not-applicable', basis: 'No se solicita escritura manual en este lote.' },
    { modality: 'written-production', status: 'present-demo', basis: 'Las tareas de forma piden producir palabras candidatas en hiragana; su contenido sigue en borrador.' },
    { modality: 'speaking', status: 'not-applicable', basis: 'No existe evaluación oral; no inferirla de lectura.' },
  ] },
  { id: 'ud.fund.hiragana.k-y-aplicacion', title: 'Fila K y aplicación', description: 'Reconoce か・き・く・け・こ y aplícalos a palabras como かお.', coverTone: 'pattern', status: 'draft', editorialIds: ['F.03.2', 'F.02.4'], parts: [
    { id: 'part.f03.2.k-row', editorialId: 'F.03.2', sourceHref: 'temario-01-fundamentos.md#F-03', scope: 'Solo か行: か・き・く・け・こ. No declara cubiertas las cinco kana de さ行.', status: 'partial', lessonIds: ['demo.k-row'] },
    { id: 'part.f02.4.k-application', editorialId: 'F.02.4', sourceHref: 'temario-01-fundamentos.md#F-02', scope: 'Aplicación parcial de kana K y vocales a かお・こえ・いけ; sin declaración del apartado completo ni yōon.', status: 'partial', lessonIds: ['demo.k-words'] },
  ], lessons: ['demo.k-row', 'demo.k-words'], objectiveIds: objectiveIdsForUnit(kUnit), cover: { status: 'selected-preview', unique: true, mediaId: 'cover.reference.thematic.ud.fund.hiragana.k-y-aplicacion', note: 'Asignación de vista previa; pendiente revisión humana, no implica aprobación.' }, review: draftUnitReview, requirements: [
    { modality: 'reading', status: 'present-demo', basis: 'Tramo de demostración kana → lectura para la parte K; cobertura de la fila S no declarada.' },
    { modality: 'listening', status: 'proposed', basis: 'Separar escucha si se incorpora audio revisado; no existe aquí.' },
    { modality: 'keyboard', status: 'proposed', basis: 'El teclado es el medio de respuesta, pero no hay objetivo que mida competencia de entrada por teclado.' },
    { modality: 'handwriting', status: 'proposed', basis: 'Separar como objetivo si se habilita; no se evalúa en estas lecciones.' },
    { modality: 'written-production', status: 'present-demo', basis: 'La aplicación tiene tareas de producción de kana para palabras candidatas; no mide escritura manual.' },
    { modality: 'speaking', status: 'not-applicable', basis: 'No hay evaluador oral; no se infiere producción hablada.' },
  ] },
];

const originalUnitReviewCount = didacticUnits.length + batchUnits.length;

didacticUnits.push(...batchUnits);
didacticUnits.push(...kanaExtensionUnits);
didacticUnits.push(...yoonBatch.units);
didacticUnits.push(...n5NominalBatch.units);
didacticUnits.push(...f07Batch.units);
didacticUnits.push(...n5CommunicationBatch.units);
didacticUnits.push(n5UsagePackage);
didacticUnits.push(...f12Batch.units);
didacticUnits.push({ id:kRecoveryUnit,title:'Hiragana: か・き・く・け',description:'Lee y recupera las bases か・き・く・け.',coverTone:'pattern',status:'draft',editorialIds:['F.03.2'],parts:[{id:'part.f03.2.k-recovery',editorialId:'F.03.2',sourceHref:'temario-01-fundamentos.md#F-03',scope:'Presentación y recuperación escrita de las bases か・き・く・け; no cubre la fila K ni F.03.2.',status:'partial',lessonIds:['curriculum.hiragana.k-recovery']}],lessons:['curriculum.hiragana.k-recovery'],objectiveIds:[],supportObjectiveIds:['obj.kana.ka.kana-decoding','obj.kana.ki.kana-decoding','obj.kana.ku.kana-decoding','obj.kana.ke.kana-decoding'],cover:{status:'pending-selection',unique:true,note:'Portada propia pendiente; sin relleno ni reutilización.'},review:draftUnitReview,requirements:[
  {modality:'reading',status:'present-demo',basis:'Lectura visual de か・き・く・け por teclado.'},
  {modality:'listening',status:'proposed',basis:'Sin audio ni escucha.'},
  {modality:'keyboard',status:'proposed',basis:'Medio de respuesta; no se evalúa habilidad.'},
  {modality:'handwriting',status:'not-applicable',basis:'Sin evaluación de trazo.'},
  {modality:'written-production',status:'not-applicable',basis:'No se pide producir el signo.'},
  {modality:'speaking',status:'not-applicable',basis:'Sin respuesta oral ni pronunciación.'},
]});
didacticUnits.push({ id:koUnit,title:'Hiragana: こ',description:'Lee y recupera こ/ko.',coverTone:'pattern',status:'draft',editorialIds:['F.03.2'],parts:[{id:'part.f03.2.k-ko-recovery',editorialId:'F.03.2',sourceHref:'temario-01-fundamentos.md#F-03',scope:'Solo presentación y recuperación escrita de こ/ko; no cubre la fila K ni F.03.2.',status:'partial',lessonIds:['curriculum.hiragana.ko-recovery']}],lessons:['curriculum.hiragana.ko-recovery'],objectiveIds:[],supportObjectiveIds:['obj.kana.ko.kana-decoding'],cover:{status:'pending-selection',unique:true,note:'Portada propia pendiente; sin relleno ni reutilización.'},review:draftUnitReview,requirements:[
  {modality:'reading',status:'present-demo',basis:'Lectura visual de こ por teclado.'},
  {modality:'listening',status:'proposed',basis:'Sin audio ni escucha.'},
  {modality:'keyboard',status:'proposed',basis:'Medio de respuesta; no se evalúa habilidad.'},
  {modality:'handwriting',status:'not-applicable',basis:'Sin evaluación de trazo.'},
  {modality:'written-production',status:'not-applicable',basis:'No se pide producir el signo.'},
  {modality:'speaking',status:'not-applicable',basis:'Sin respuesta oral ni pronunciación.'},
]});
didacticUnits.push(...n4Batch.units);
didacticUnits.push(...n5SmallUnits);
didacticUnits.push(...contentBatch.units, ...supplementalBatch.units);

for (const [lessonId, unitId, editorialId] of [
  ['batch.n5.communication.identity','ud.n5.nominal.identity','N5.01.1'],
  ['batch.n5.communication.nominal','ud.n5.nominal.polarity','N5.01.2'],
] as const) {
  const unit = didacticUnits.find(candidate => candidate.id === unitId);
  const part = unit?.parts.find(candidate => candidate.editorialId === editorialId);
  if (!unit || !part) throw new RangeError(`Missing existing N5 unit/part for ${lessonId}`);
  unit.lessons.push(lessonId);
  part.lessonIds.push(lessonId);
  unit.objectiveIds.push(...n5CommunicationBatch.objectives.filter(objective => objective.unitId === unitId).map(objective => objective.id));
}

/** Los tramos de repaso no alteran los índices ya persistidos; la extensión se anexa después del prefijo legacy. */
const originalCurricularLessons = [...lessons];
const extensionCurricularLessons = kanaExtensionLessons;
const n5RuntimeLessons = n5Content.lessons as unknown as Lesson[];
lessons.push(...extensionCurricularLessons, ...yoonBatch.lessons, ...n5NominalBatch.lessons, ...f07Batch.lessons, ...n5CommunicationBatch.lessons, ...n5RuntimeLessons, ...f12Batch.lessons, ...n4Batch.lessons, ...contentBatch.lessons, ...supplementalBatch.lessons);
const generatedReviewLessons = buildUnitReviews(
  didacticUnits,
  lessons,
  objectives.filter(objective => !n5SmallUnits.some(unit => unit.id === objective.unitId)),
  items,
);
const priorUnitReviewEnd = originalUnitReviewCount + kanaExtensionUnits.length;
const yoonReviewEnd = priorUnitReviewEnd + yoonBatch.units.length;
const n5ReviewEnd = yoonReviewEnd + n5NominalBatch.units.length;
const f07ReviewEnd = n5ReviewEnd + f07Batch.units.length;
const n5CommunicationReviewEnd = f07ReviewEnd + n5CommunicationBatch.units.length;
const n5PackageReviewEnd = n5CommunicationReviewEnd + n5Content.units.length;
lessons.splice(0, lessons.length,
  ...originalCurricularLessons,
  ...generatedReviewLessons.slice(0, originalUnitReviewCount),
  generatedReviewLessons[generatedReviewLessons.length - 1],
  ...extensionCurricularLessons,
  ...generatedReviewLessons.slice(originalUnitReviewCount, priorUnitReviewEnd),
  ...yoonBatch.lessons,
  ...generatedReviewLessons.slice(priorUnitReviewEnd, yoonReviewEnd),
  ...n5NominalBatch.lessons,
  ...generatedReviewLessons.slice(yoonReviewEnd, n5ReviewEnd),
  ...f07Batch.lessons,
  ...generatedReviewLessons.slice(n5ReviewEnd, f07ReviewEnd),
  ...n5CommunicationBatch.lessons,
  ...generatedReviewLessons.slice(f07ReviewEnd, n5CommunicationReviewEnd),
  ...n5RuntimeLessons,
  ...generatedReviewLessons.slice(n5CommunicationReviewEnd, n5PackageReviewEnd),
  ...f12Batch.lessons,
  ...generatedReviewLessons.slice(n5PackageReviewEnd, n5PackageReviewEnd + 5),
);
lessons.push(koRecoveryLesson);
lessons.push(kRecoveryLesson);
lessons.push(...n4Batch.lessons);
const n4ReviewLesson = generatedReviewLessons.find(lesson => lesson.id === 'review.unit.ud.n4.short-forms.verbs');
if (n4ReviewLesson) lessons.push(n4ReviewLesson);
const counterLessonIds = new Set(n5SmallLessons.filter(lesson => lesson.id.startsWith('lesson.n5counter.')).map(lesson => lesson.id));
const journeyLessonIds = new Set(n5SmallLessons.filter(lesson => lesson.id.startsWith('lesson.n5journey.')).map(lesson => lesson.id));
const counterUnits = n5SmallUnits.filter(unit => unit.id === 'ud.n5.counters');
const priorSmallLessons = n5SmallLessons.filter(lesson => !counterLessonIds.has(lesson.id) && !journeyLessonIds.has(lesson.id));
const priorSmallUnits = n5SmallUnits.filter(unit => unit.id !== 'ud.n5.counters' && unit.id !== 'ud.n5.journeys-action-place');
lessons.push(...priorSmallLessons);
lessons.push(...buildUnitReviews(priorSmallUnits, priorSmallLessons, objectives, items).filter(lesson => priorSmallUnits.some(unit => lesson.id === `review.unit.${unit.id}`)));
lessons.push(...n5SmallLessons.filter(lesson => counterLessonIds.has(lesson.id)));
lessons.push(...buildUnitReviews(counterUnits, n5SmallLessons.filter(lesson => counterLessonIds.has(lesson.id)), objectives, items).filter(lesson => lesson.id === 'review.unit.ud.n5.counters'));
const journeyUnits = n5SmallUnits.filter(unit => unit.id === 'ud.n5.journeys-action-place');
const journeyLessons = n5SmallLessons.filter(lesson => journeyLessonIds.has(lesson.id));
lessons.push(...journeyLessons);
lessons.push(...buildUnitReviews(journeyUnits, journeyLessons, objectives, items).filter(lesson => lesson.id === 'review.unit.ud.n5.journeys-action-place'));
const contentBatchLessonById = new Map([...contentBatch.lessons, ...supplementalBatch.lessons].map(lesson => [lesson.id, lesson]));
for (const unit of [...contentBatch.units, ...supplementalBatch.units]) {
  lessons.push(...unit.lessons.flatMap(lessonId => {
    const lesson = contentBatchLessonById.get(lessonId);
    return lesson ? [lesson] : [];
  }));
  const review = generatedReviewLessons.find(lesson => lesson.reviewForUnitId === unit.id);
  if (review) lessons.push(review);
}
// Append supported unit tasks to the mixed bank without moving historical global cursors.
const mixedBank=lessons.find(lesson=>lesson.reviewBank);
if(!mixedBank)throw new Error('Missing global review bank.');
const mixedObjectives=new Set(mixedBank.tasks.map(task=>task.objectiveId));
const unitReviewTasks=new Map(lessons.filter(lesson=>lesson.reviewForUnitId).flatMap(lesson=>lesson.tasks.map(task=>[task.objectiveId,task] as const)));
for(const objective of objectives) {
  const source=unitReviewTasks.get(objective.id);
  if(!source||mixedObjectives.has(objective.id))continue;
  mixedBank.tasks.push({...source,id:`review.all.${objective.id}`});
  mixedObjectives.add(objective.id);
  if(!mixedBank.items.some(item=>item.id===source.itemId))mixedBank.items.push(itemFor(source.itemId));
}

const n5CurricularLessons = new Map(lessons.filter(lesson => !lesson.review).map(lesson => [lesson.id, lesson]));
for (const unit of didacticUnits) for (const part of unit.parts) if (/^N5\./u.test(part.editorialId)) {
  const independentTasks = part.lessonIds.reduce((count, lessonId) => count
    + (n5CurricularLessons.get(lessonId)?.tasks.filter(task => task.mode === 'independent').length ?? 0), 0);
  if (part.lessonIds.length && independentTasks >= 2) {
    part.status = 'implemented';
  }
}
const coverAssignmentByTarget = new Map((contentBatch.coverAssignments ?? []).map(cover => [cover.targetId, cover]));
for (const unit of didacticUnits) {
  const cover = coverAssignmentByTarget.get(unit.id);
  if (cover) unit.cover = { status: 'selected-preview', unique: true, mediaId: cover.mediaId, note: cover.note };
}
for (const lesson of lessons) {
  const cover = coverAssignmentByTarget.get(lesson.id);
  if (cover) {
    lesson.coverStatus = 'selected-preview';
    lesson.coverMediaId = cover.mediaId;
  }
}
/** Orden curricular append-only para nextLearningStep; no cambia los índices posicionales de lessons[]. */
const routeCandidates = [
  ...n5NominalBatch.learningPathLessonIds, 'demo.vowels', 'demo.vowel-words', 'demo.review-vowels', 'demo.k-row', 'demo.k-words', 'demo.review-mixed',
  ...batchLearningPathLessonIds, ...kanaExtensionLearningPathLessonIds, ...yoonBatch.learningPathLessonIds,
  ...n5CommunicationBatch.learningPathLessonIds, ...f07Batch.learningPathLessonIds,
  'curriculum.hiragana.ko-recovery', 'curriculum.hiragana.k-recovery', ...n5Content.learningPathLessonIds,
  ...f12Batch.learningPathLessonIds, ...n4Batch.learningPathLessonIds, ...n5SmallIndex.learningPathLessonIds, ...contentBatch.learningPathLessonIds, ...supplementalBatch.learningPathLessonIds,
];
export type LearningPathOrderIssue = {
  kind: 'duplicate-lesson'|'unknown-lesson'|'unknown-objective'|'unknown-prerequisite'|'modality-mismatch'|'missing-provider'|'provider-not-before';
  lessonId: string;
  taskId?: string;
  objectiveId?: string;
  prerequisiteId?: string;
  modality?: Modality;
  relation?: ObjectivePrerequisite['relation'];
  providerLessonIds?: string[];
};
const isCurricularProvider = (lesson: Lesson) => !lesson.review && !lesson.reviewBank && !lesson.reviewForUnitId;
function prerequisiteProviderIds(
  edge: ObjectivePrerequisite,
  routeIds: readonly string[],
  lessonById: ReadonlyMap<string, Lesson>,
  objectiveById: ReadonlyMap<string, Objective>,
): string[] {
  if (objectiveById.get(edge.objectiveId)?.modality !== edge.modality) return [];
  return routeIds.filter(id => {
    const lesson = lessonById.get(id);
    if (!lesson || !isCurricularProvider(lesson)) return false;
    return edge.relation === 'introduced'
      ? lesson.introducedObjectiveIds.includes(edge.objectiveId)
      : lesson.tasks.some(task => task.objectiveId === edge.objectiveId && task.mode === 'independent' && task.kind !== 'open-response');
  });
}

/** Comprueba que cada arista tenga un proveedor real y que aparezca antes en la ruta publicada. */
export function prerequisiteOrderIssues(
  routeIds: readonly string[],
  lessonRows: readonly Lesson[],
  objectiveRows: readonly Objective[],
): LearningPathOrderIssue[] {
  const lessonById = new Map(lessonRows.map(lesson => [lesson.id, lesson]));
  const objectiveById = new Map(objectiveRows.map(objective => [objective.id, objective]));
  const position = new Map(routeIds.map((id, index) => [id, index]));
  const issues: LearningPathOrderIssue[] = [];
  const seen = new Set<string>();
  for (const id of routeIds) {
    if (seen.has(id)) issues.push({ kind: 'duplicate-lesson', lessonId: id });
    seen.add(id);
    const lesson = lessonById.get(id);
    if (!lesson) {
      issues.push({ kind: 'unknown-lesson', lessonId: id });
      continue;
    }
    for (const prerequisiteId of lesson.requiredIntroducedObjectiveIds ?? []) {
      const prerequisite=objectiveById.get(prerequisiteId);
      const context={lessonId:id,prerequisiteId,relation:'introduced' as const};
      if(!prerequisite){issues.push({kind:'unknown-prerequisite',...context});continue;}
      const providers=prerequisiteProviderIds({objectiveId:prerequisiteId,modality:prerequisite.modality,relation:'introduced',reason:'Modelo de otra lección.'},routeIds,lessonById,objectiveById).filter(providerId=>providerId!==id);
      if(!providers.length)issues.push({kind:'missing-provider',...context,modality:prerequisite.modality,providerLessonIds:[]});
      else if(!providers.some(providerId=>(position.get(providerId)??Infinity)<(position.get(id)??-1)))issues.push({kind:'provider-not-before',...context,modality:prerequisite.modality,providerLessonIds:providers});
    }
    for (const task of lesson.tasks) {
      const objective = objectiveById.get(task.objectiveId);
      if (!objective) {
        issues.push({ kind: 'unknown-objective', lessonId: id, taskId: task.id, objectiveId: task.objectiveId });
        continue;
      }
      for (const edge of objective.prerequisites) {
        const prerequisite = objectiveById.get(edge.objectiveId);
        const context = { lessonId: id, taskId: task.id, objectiveId: objective.id, prerequisiteId: edge.objectiveId, modality: edge.modality, relation: edge.relation };
        if (!prerequisite) {
          issues.push({ kind: 'unknown-prerequisite', ...context });
          continue;
        }
        if (prerequisite.modality !== edge.modality) {
          issues.push({ kind: 'modality-mismatch', ...context });
          continue;
        }
        const providers = prerequisiteProviderIds(edge, routeIds, lessonById, objectiveById);
        if (!providers.length) {
          issues.push({ kind: 'missing-provider', ...context, providerLessonIds: [] });
          continue;
        }
        const hasEarlierProvider = providers.some(providerId => (position.get(providerId) ?? Infinity) < (position.get(id) ?? -1));
        const introducedHere = edge.relation === 'introduced' && providers.includes(id);
        if (!hasEarlierProvider && !introducedHere) issues.push({ kind: 'provider-not-before', ...context, providerLessonIds: providers });
      }
    }
  }
  return issues;
}

/** Orden topológico estable; nunca oculta ciclos ni requisitos sin proveedor curricular válido. */
export function prerequisiteOrderedPath(ids: readonly string[], lessonRows: readonly Lesson[], objectiveRows: readonly Objective[]): string[] {
  const rank = new Map(ids.map((id, index) => [id, index]));
  if (rank.size !== ids.length) throw new Error('Curricular route contains duplicate lesson IDs.');
  const lessonById = new Map(lessonRows.map(lesson => [lesson.id, lesson]));
  const objectiveById = new Map(objectiveRows.map(objective => [objective.id, objective]));
  const requirements = new Map<string, Array<{ relation: ObjectivePrerequisite['relation']; providerLessonIds: string[] }>>();
  for (const id of ids) requirements.set(id, []);
  for (const id of ids) {
    const lesson = lessonById.get(id);
    if (!lesson) throw new Error(`Curricular route references unknown lesson ${id}.`);
    for(const prerequisiteId of lesson.requiredIntroducedObjectiveIds??[]) {
      const objective=objectiveById.get(prerequisiteId);
      if(!objective)throw new Error(`${id}: unknown prerequisite objective ${prerequisiteId}.`);
      const providers=prerequisiteProviderIds({objectiveId:prerequisiteId,modality:objective.modality,relation:'introduced',reason:'Modelo de otra lección.'},ids,lessonById,objectiveById).filter(providerId=>providerId!==id);
      if(!providers.length)throw new Error(`${id}: no curricular introduced provider for ${prerequisiteId} (${objective.modality}).`);
      requirements.get(id)!.push({relation:'introduced',providerLessonIds:providers});
    }
    for (const task of lesson.tasks) {
      const objective = objectiveById.get(task.objectiveId);
      if (!objective) throw new Error(`${id}/${task.id}: unknown objective ${task.objectiveId}.`);
      for (const edge of objective.prerequisites) {
        const prerequisite = objectiveById.get(edge.objectiveId);
        if (!prerequisite) throw new Error(`${id}/${task.id}: unknown prerequisite objective ${edge.objectiveId}.`);
        if (prerequisite.modality !== edge.modality) throw new Error(`${id}/${task.id}: prerequisite modality mismatch for ${edge.objectiveId} (${edge.modality}).`);
        const providers = prerequisiteProviderIds(edge, ids, lessonById, objectiveById);
        const providerLessonIds = edge.relation === 'introduced' ? providers : providers.filter(providerId => providerId !== id);
        if (!providerLessonIds.length) throw new Error(`${id}/${task.id}: no curricular ${edge.relation} provider for ${edge.objectiveId} (${edge.modality}).`);
        requirements.get(id)!.push({ relation: edge.relation, providerLessonIds });
      }
    }
  }
  const pending = new Set(ids), ordered: string[] = [], included = new Set<string>();
  while (pending.size) {
    const id = ids.find(candidate => pending.has(candidate) && requirements.get(candidate)!.every(({ relation, providerLessonIds }) => providerLessonIds.some(providerId =>
      included.has(providerId) || (relation === 'introduced' && providerId === candidate))));
    if (!id) throw new Error(`Curricular prerequisite cycle among lessons: ${ids.filter(candidate => pending.has(candidate)).join(', ')}.`);
    ordered.push(id); included.add(id); pending.delete(id);
  }
  return ordered;
}
export const learningPathLessonIds: readonly string[] = prerequisiteOrderedPath(routeCandidates, lessons, objectives);
lessons.splice(0, lessons.length, ...orderCatalogRecords(lessons, catalogOrder.lessonIds, 'lesson'));
export const reviewLessonIds: readonly string[] = lessons.filter(lesson=>lesson.review).map(lesson=>lesson.id);

export type CatalogValidationCheck = { id: string; passed: boolean; detail: string };
export type PrerequisiteValidation = { objectiveId: string; prerequisiteId: string; modality: Modality; relation: ObjectivePrerequisite['relation']; passed: boolean; detail: string };
export type CatalogValidationReport = {
  valid: boolean;
  counts: { items: number; tasks: number; objectives: number; lessons: number; units: number; parts: number };
  duplicateIds: string[];
  taskIdCollisions: Array<{ taskId: string; lessons: string[] }>;
  missingReferences: string[];
  prerequisiteCycles: string[][];
  prerequisites: PrerequisiteValidation[];
  editorialSupportLinks: Array<{objectiveId:string;editorialId:string;passed:boolean}>;
  requirements: Array<{ unitId: string; modality: Modality; status?: ModalityRequirement['status']; passed: boolean; detail: string }>;
  checks: CatalogValidationCheck[];
};

/** Valida IDs, referencias, ciclos y declaración explícita de las seis modalidades. */
export function validateCatalog(): CatalogValidationReport {
  const tasks = lessons.flatMap(lesson => lesson.tasks);
  const parts = didacticUnits.flatMap(unit => unit.parts);
  const ids = [...items.map(item => item.id), ...objectives.map(objective => objective.id), ...lessons.map(lesson => lesson.id), ...didacticUnits.map(unit => unit.id), ...parts.map(part => part.id)];
  const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  const taskLessons = new Map<string, Set<string>>();
  const taskIdentities = new Set<string>();
  const duplicateTaskIdentities: string[] = [];
  for (const lesson of lessons) for (const taskValue of lesson.tasks) {
    const identity = `${lesson.id}/${taskValue.id}`;
    if (taskIdentities.has(identity)) duplicateTaskIdentities.push(identity);
    taskIdentities.add(identity);
    const owners = taskLessons.get(taskValue.id) ?? new Set<string>();
    owners.add(lesson.id);
    taskLessons.set(taskValue.id, owners);
  }
  const taskIdCollisions = [...taskLessons].filter(([, owners]) => owners.size > 1).map(([taskId, owners]) => ({ taskId, lessons: [...owners] }));
  const knownItems = new Set(items.map(item => item.id));
  const knownObjectives = new Map(objectives.map(objective => [objective.id, objective]));
  const knownLessons = new Set(lessons.map(lesson => lesson.id));
  const knownUnits = new Set(didacticUnits.map(unit => unit.id));
  const missingReferences: string[] = [];
  const badPrerequisiteModalities: string[] = [];
  const prerequisites: PrerequisiteValidation[] = [];
  const editorialSupportLinks: CatalogValidationReport['editorialSupportLinks'] = [];
  const coverOwners = new Map<string, string[]>();
  for (const unit of didacticUnits) {
    const mediaId = unit.cover?.mediaId;
    if (typeof mediaId === 'string') coverOwners.set(mediaId, [...(coverOwners.get(mediaId) ?? []), unit.id]);
    if (!unit.description.trim() || !['foundation','vocabulary','pattern','application','mixed'].includes(unit.coverTone)) missingReferences.push(`unit:${unit.id}->description-or-tone`);
    if (!['selected-preview','pending-selection'].includes(unit.cover?.status) || unit.cover?.unique !== true || !unit.cover.note?.trim() ||
        (unit.cover.status==='selected-preview'?!mediaId?.trim():mediaId!==undefined)) missingReferences.push(`unit:${unit.id}->cover-assignment`);
    const partEditorialIds = unit.parts.map(part => part.editorialId);
    if (new Set(partEditorialIds).size !== partEditorialIds.length || new Set(unit.editorialIds).size !== unit.editorialIds.length ||
        [...new Set([...partEditorialIds, ...unit.editorialIds])].some(id => !partEditorialIds.includes(id) || !unit.editorialIds.includes(id))) {
      missingReferences.push(`unit:${unit.id}->editorial-parts-mismatch`);
    }
    for (const part of unit.parts) {
      const match = typeof part.editorialId === 'string' ? /^(F|T|N[1-5])\.(\d{2})\.\d+$/u.exec(part.editorialId) : null;
      const chapter = match ? editorialIndex.find(entry => entry.id === `${match[1]}.${match[2]}`) : undefined;
      const expectedHref = chapter ? `${chapter.source}#${chapter.id.replace('.', '-')}` : '';
      const validEditorialId = !!chapter && chapter.subtopics.includes(part.editorialId);
      if (!part.id.trim() || !part.scope.trim() || !['implemented','partial','planned'].includes(part.status) || !validEditorialId || part.sourceHref !== expectedHref || !Array.isArray(part.lessonIds) || new Set(part.lessonIds).size !== part.lessonIds.length) {
        missingReferences.push(`unit:${unit.id}->invalid-part:${part.id}`);
      }
      for (const lessonId of part.lessonIds) {
        if (!knownLessons.has(lessonId)) missingReferences.push(`unit:${unit.id}->part:${part.id}->lesson:${lessonId}`);
        else if (!unit.lessons.includes(lessonId)) missingReferences.push(`unit:${unit.id}->part:${part.id}->lesson-outside-unit:${lessonId}`);
      }
    }
  }
  const duplicateCoverMediaIds = [...coverOwners].filter(([, owners]) => owners.length > 1).map(([mediaId]) => mediaId);
  for (const mediaId of duplicateCoverMediaIds) missingReferences.push(`duplicate-unit-cover:${mediaId}`);
  for (const lesson of lessons) {
    if (!lesson.review && lesson.coverStatus !== 'pending-selection' && lesson.coverMediaId !== `cover.reference.thematic.${lesson.id}` && lesson.coverMediaId !== `cover.reference.${lesson.art}`) missingReferences.push(`lesson:${lesson.id}->coverMediaId:${lesson.coverMediaId}`);
    if (!Array.isArray(lesson.introducedObjectiveIds) || lesson.introducedObjectiveIds.some(id => typeof id !== 'string') || new Set(lesson.introducedObjectiveIds).size !== lesson.introducedObjectiveIds.length) {
      missingReferences.push(`lesson:${lesson.id}->introduced-objectives:invalid-or-duplicate`);
    }
    for (const objectiveId of Array.isArray(lesson.introducedObjectiveIds) ? lesson.introducedObjectiveIds : []) {
      const objective = knownObjectives.get(objectiveId);
      if (!objective) missingReferences.push(`lesson:${lesson.id}->introduced-objective:${objectiveId}`);
      else {
        if (!lesson.items.some(item => item.id === objective.itemId)) missingReferences.push(`lesson:${lesson.id}->introduced-item:${objective.itemId}`);
        const ownerUnit = didacticUnits.find(unit => unit.lessons.includes(lesson.id));
        if (ownerUnit && objective.unitId !== ownerUnit.id && !ownerUnit.supportObjectiveIds?.includes(objectiveId)) missingReferences.push(`lesson:${lesson.id}->introduced-unit:${objectiveId}:${objective.unitId}`);
        if (!ownerUnit) missingReferences.push(`lesson:${lesson.id}->introduced-objective-without-unit:${objectiveId}`);
      }
    }
    const external=lesson.requiredIntroducedObjectiveIds;
    if(external!==undefined&&(!Array.isArray(external)||external.some(id=>typeof id!=='string'||!knownObjectives.has(id)||lesson.introducedObjectiveIds.includes(id))||new Set(external).size!==external.length))missingReferences.push(`lesson:${lesson.id}->required-introductions:invalid-or-duplicate`);
    const introducedIds = Array.isArray(lesson.introducedObjectiveIds) ? lesson.introducedObjectiveIds : [];
    if (lesson.review && introducedIds.length) missingReferences.push(`lesson:${lesson.id}->review-introduces-objectives`);
    if (!lesson.review && introducedIds.length === 0) missingReferences.push(`lesson:${lesson.id}->no-introduced-objectives`);
  }

  for (const item of items) for (const componentId of item.componentIds ?? []) {
    if (!knownItems.has(componentId)) missingReferences.push(`item:${item.id}->component:${componentId}`);
  }
  for (const item of items.filter(candidate => candidate.componentIds?.length)) {
    const componentForm = (item.componentIds ?? []).map(componentId => items.find(candidate => candidate.id === componentId)?.form ?? '').join('');
    if (componentForm !== item.form) missingReferences.push(`item:${item.id}->component-form:${componentForm}`);
  }
  for (const item of items) {
    if (!isValidEditorialReview(item.review)) missingReferences.push(`item:${item.id}->invalid-review-record`);
    if(item.readings!==undefined&&(!Array.isArray(item.readings)||new Set(item.readings).size!==item.readings.length||item.readings.some(reading=>typeof reading!=='string'||!reading.trim())))missingReferences.push(`item:${item.id}->invalid-reading-variants`);
    if(item.forms!==undefined&&(!Array.isArray(item.forms)||!item.forms.length||new Set(item.forms).size!==item.forms.length||item.forms.some(form=>typeof form!=='string'||!form.trim())))missingReferences.push(`item:${item.id}->invalid-form-variants`);
  }
  for (const objective of objectives) {
    if (objective.status !== 'draft' && objective.status !== 'published') missingReferences.push(`objective:${objective.id}->status:${String(objective.status)}`);
    if (!isValidEditorialReview(objective.review)) missingReferences.push(`objective:${objective.id}->invalid-review-record`);
    if (objective.status === 'published') {
      const publicationIssues = objectivePublicationIssues(objective);
      if (publicationIssues.length) missingReferences.push(`objective:${objective.id}->published-without-approved-review:${publicationIssues.join(',')}`);
    }
    if (!knownItems.has(objective.itemId)) missingReferences.push(`objective:${objective.id}->item:${objective.itemId}`);
    if (!knownUnits.has(objective.unitId)) missingReferences.push(`objective:${objective.id}->unit:${objective.unitId}`);
    const supportIds = objective.supportEditorialIds ?? [];
    if (new Set(supportIds).size !== supportIds.length) missingReferences.push(`objective:${objective.id}->duplicate-editorial-support`);
    for (const editorialId of supportIds) {
      const match = /^(F|T|N[1-5])\.(\d{2})\.(\d+)$/u.exec(editorialId);
      const chapter = match ? editorialIndex.find(entry => entry.id === `${match[1]}.${match[2]}`) : undefined;
      const valid = !!chapter && chapter.subtopics.includes(editorialId);
      editorialSupportLinks.push({objectiveId:objective.id,editorialId,passed:valid});
      if (!valid) missingReferences.push(`objective:${objective.id}->invalid-editorial-support:${editorialId}`);
    }
    const seenPrerequisites = new Set<string>();
    for (const prerequisite of objective.prerequisites) {
      const referenced = knownObjectives.get(prerequisite.objectiveId);
      const identity = `${prerequisite.objectiveId}:${prerequisite.modality}:${prerequisite.relation}`;
      const validRelation = prerequisite.relation === 'introduced' || prerequisite.relation === 'independent-recall';
      const passed = !!referenced && referenced.modality === prerequisite.modality && prerequisite.objectiveId !== objective.id && validRelation && !seenPrerequisites.has(identity) && !!prerequisite.reason.trim();
      prerequisites.push({ objectiveId: objective.id, prerequisiteId: prerequisite.objectiveId, modality: prerequisite.modality, relation: prerequisite.relation, passed, detail: !referenced ? 'referencia inexistente' : referenced.modality !== prerequisite.modality ? 'modalidad no coincide' : prerequisite.objectiveId === objective.id ? 'autorrequisito' : !validRelation ? 'criterio no reconocido' : seenPrerequisites.has(identity) ? 'arista duplicada' : !prerequisite.reason.trim() ? 'falta motivo' : 'referencia, modalidad y criterio válidos' });
      if (seenPrerequisites.has(identity)) missingReferences.push(`objective:${objective.id}->duplicate-prerequisite:${identity}`);
      seenPrerequisites.add(identity);
      if (!referenced) missingReferences.push(`objective:${objective.id}->prerequisite:${prerequisite.objectiveId}`);
      else if (referenced.modality !== prerequisite.modality) badPrerequisiteModalities.push(`${objective.id}->${prerequisite.objectiveId}: declared ${prerequisite.modality}, objective is ${referenced.modality}`);
      if (!prerequisite.reason.trim()) missingReferences.push(`objective:${objective.id}->reason:${prerequisite.objectiveId}`);
      if (prerequisite.objectiveId === objective.id) missingReferences.push(`objective:${objective.id}->self-prerequisite`);
      if (!validRelation) missingReferences.push(`objective:${objective.id}->criterion:${String(prerequisite.relation)}`);
    }
  }
  for (const lesson of lessons) for (const taskValue of lesson.tasks) {
    if (!knownItems.has(taskValue.itemId)) missingReferences.push(`task:${taskValue.id}->item:${taskValue.itemId}`);
    const objective = knownObjectives.get(taskValue.objectiveId);
    if (!objective) missingReferences.push(`task:${taskValue.id}->objective:${taskValue.objectiveId}`);
    else if (objective.itemId !== taskValue.itemId) missingReferences.push(`task:${taskValue.id}->objective-item:${objective.itemId}`);
    if (!taskValue.responseSpec.language.trim() || !taskValue.responseSpec.system.trim() || !['keyboard', 'handwriting', 'speech'].includes(taskValue.responseSpec.input)) {
      missingReferences.push(`task:${taskValue.id}->responseSpec:${taskValue.responseSpec.language}/${taskValue.responseSpec.system}/${taskValue.responseSpec.input}`);
    }
    try { validateTaskContract(taskValue); }
    catch (cause) { missingReferences.push(`task:${taskValue.id}->contract:${cause instanceof Error ? cause.message : String(cause)}`); }
  }
  for (const unit of didacticUnits) {
    for (const lessonId of unit.lessons) if (!knownLessons.has(lessonId)) missingReferences.push(`unit:${unit.id}->lesson:${lessonId}`);
    for (const objectiveIdValue of unit.objectiveIds) {
      const objective = knownObjectives.get(objectiveIdValue);
      if (!objective) missingReferences.push(`unit:${unit.id}->objective:${objectiveIdValue}`);
      else if (objective.unitId !== unit.id) missingReferences.push(`unit:${unit.id}->objective-unit:${objectiveIdValue}`);
    }
    for (const objectiveIdValue of unit.supportObjectiveIds ?? []) {
      const objective = knownObjectives.get(objectiveIdValue);
      if (!objective) missingReferences.push(`unit:${unit.id}->support-objective:${objectiveIdValue}`);
      else if (!unit.lessons.some(lessonId => lessons.find(lesson => lesson.id === lessonId)?.introducedObjectiveIds.includes(objectiveIdValue))) missingReferences.push(`unit:${unit.id}->unsupported-objective:${objectiveIdValue}`);
    }
  }

  const prerequisiteCycles: string[][] = [];
  const visiting: string[] = [];
  const visited = new Set<string>();
  const visit = (id: string) => {
    const cycleAt = visiting.indexOf(id);
    if (cycleAt >= 0) { prerequisiteCycles.push([...visiting.slice(cycleAt), id]); return; }
    if (visited.has(id)) return;
    visiting.push(id);
    for (const prereq of knownObjectives.get(id)?.prerequisites ?? []) if (knownObjectives.has(prereq.objectiveId)) visit(prereq.objectiveId);
    visiting.pop();
    visited.add(id);
  };
  for (const objective of objectives) visit(objective.id);

  const requiredModalities: Modality[] = ['reading', 'listening', 'keyboard', 'handwriting', 'written-production', 'speaking'];
  const requirements = didacticUnits.flatMap(unit => requiredModalities.map(modality => {
    const matches = unit.requirements.filter(requirement => requirement.modality === modality);
    const passed = matches.length === 1 && !!matches[0].basis.trim();
    return { unitId: unit.id, modality, status: matches[0]?.status, passed, detail: matches.length === 0 ? 'falta declaración' : matches.length > 1 ? 'declaración duplicada' : matches[0].basis };
  }));
  const checks: CatalogValidationCheck[] = [
    { id: 'unique-ids', passed: duplicateIds.length === 0, detail: duplicateIds.length ? duplicateIds.join(', ') : `${ids.length} IDs únicos en ítems, objetivos, lecciones, unidades y partes.` },
    { id: 'lesson-scoped-task-ids', passed: duplicateTaskIdentities.length === 0, detail: duplicateTaskIdentities.length ? duplicateTaskIdentities.join(', ') : taskIdCollisions.length ? `Identidades tarea/lección únicas; colisiones históricas preservadas: ${taskIdCollisions.map(collision => `${collision.taskId} (${collision.lessons.join(', ')})`).join('; ')}.` : 'IDs de tarea únicos.' },
    { id: 'catalog-references', passed: missingReferences.length === 0, detail: missingReferences.length ? missingReferences.join('; ') : 'Referencias de componentes, objetivos, ítems, lecciones, unidades y partes resueltas.' },
    { id: 'unit-route-data', passed: !missingReferences.some(reference => reference.startsWith('unit:') || reference.startsWith('duplicate-unit-cover:')) && !duplicateIds.some(id => parts.some(part => part.id === id)), detail: `${parts.length} partes editoriales explícitas; cubiertas seleccionadas en preview y únicas.` },
    { id: 'editorial-support-links', passed: editorialSupportLinks.every(link => link.passed), detail: `${editorialSupportLinks.length} relaciones de apoyo enlazadas a subtemas válidos; no se cuentan como partes primarias.` },
    { id: 'prerequisite-modalities', passed: badPrerequisiteModalities.length === 0, detail: badPrerequisiteModalities.length ? badPrerequisiteModalities.join('; ') : 'Modalidad declarada coincide con el objetivo requerido.' },
    { id: 'prerequisite-criteria', passed: prerequisites.every(prerequisite => prerequisite.passed), detail: `${prerequisites.filter(prerequisite => prerequisite.passed).length}/${prerequisites.length} aristas con referencia, modalidad, criterio y motivo válidos; sin autorreferencias.` },
    { id: 'prerequisite-cycles', passed: prerequisiteCycles.length === 0, detail: prerequisiteCycles.length ? prerequisiteCycles.map(cycle => cycle.join(' → ')).join('; ') : `${objectives.length} objetivos revisados; sin ciclos.` },
    { id: 'unit-modality-requirements', passed: requirements.every(requirement => requirement.passed), detail: `${requirements.filter(requirement => requirement.passed).length}/${requirements.length} declaraciones únicas con razón.` },
  ];
  return {
    valid: checks.every(check => check.passed),
    counts: { items: items.length, tasks: tasks.length, objectives: objectives.length, lessons: lessons.length, units: didacticUnits.length, parts: parts.length },
    duplicateIds, taskIdCollisions, missingReferences, prerequisiteCycles, prerequisites, editorialSupportLinks, requirements, checks,
  };
}
