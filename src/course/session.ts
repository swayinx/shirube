import { validPendingLatin, type PendingLatinBuffer } from '../learning/input-conversion';
import { catalogVersion, inputModeForResponse, itemFor, lessonById, lessonIndexById, lessons, learningPathLessonIds, objectiveById, taskByLessonAndId, validateTaskContract, type Item, type Task } from './catalog-runtime';
import { teachingIndexForLesson as teachingForLesson } from './teaching-index';
import { isResponseOutcomeAllowed } from './response-contract';
import type { TeachingStep } from './teaching';
import type { TeachingIndexStep } from './teaching-index';
export { catalogVersion };
export type { PendingLatinBuffer };
export type Attempt = {id:string;at:string;lessonId:string;taskId:string;itemId:string;objectiveId?:string;kind:Task['kind'];mode:Task['mode'];answer:string;outcome:'correct'|'wrong'|'omitted'|'redirected'|'submitted-for-review';assisted:boolean;correction:boolean;round:number;diagnosis?:'near-form'|'target-mismatch';recognizedKind?:Task['kind'];evaluationVersion?:string;evidenceRevision?:number;opportunityId?:string};
export const evidenceRevisionOf = (source: { evidenceRevision?: number }) => source.evidenceRevision ?? 1;
export const evidenceRevisionMatches = (attempt: Pick<Attempt, 'evidenceRevision'>, task: Pick<Task, 'evidenceRevision'>) =>
  evidenceRevisionOf(attempt) === evidenceRevisionOf(task);
type TeachingCursor = {introStepId?:string;viewedTeachingStepIds?:string[];teachingRevisionPending?:true;phase?:'intro'|'practice'|'complete'};
type ReviewCursor = {reviewTaskIds?:string[];activityId?:string;activeAttemptId?:string};
export type Presentation = { id:string;at:string;lessonId:string;objectiveIds:string[];source:'lesson-introduction';teachingStepIds?:string[] };
export type ActivityCheckpoint = TeachingCursor & ReviewCursor & {lessonId:string;phase:'intro'|'practice';taskIndex:number;answer:string;pendingLatin?:PendingLatinBuffer;helpUsed:boolean;correctionUsed:boolean;feedback:Attempt['outcome']|null;round:number};
export type Session = TeachingCursor & ReviewCursor & {version:1;started:boolean;lessonIndex:number;phase:'intro'|'practice'|'complete';taskIndex:number;answer:string;pendingLatin?:PendingLatinBuffer;helpUsed:boolean;correctionUsed:boolean;feedback:Attempt['outcome']|null;completed:string[];attempts:Attempt[];round:number;presentations?:Presentation[];pausedActivities?:ActivityCheckpoint[];syncAttemptOrder?:string[]};
type TeachingCursorPlan = { steps: Array<Pick<TeachingStep, 'id'|'introducedObjectiveIds'> | TeachingIndexStep> };
export type EvaluatedSessionAttempt = { attempt:Attempt;index:number;outcome:Attempt['outcome'] };
type AttemptVersion={length:number;parent?:AttemptVersion};
const attemptVersions=new WeakMap<readonly Attempt[],AttemptVersion>();
const immutableAttemptLists=new WeakSet<readonly Attempt[]>();
function registerAttemptRoot(attempts:readonly Attempt[]) { if(!attemptVersions.has(attempts))attemptVersions.set(attempts,{length:attempts.length}); }
function immutableAttemptList(attempts:readonly Attempt[]):boolean {
  return immutableAttemptLists.has(attempts);
}
function freezeAttempt(attempt:Attempt):Attempt {
  const freeze=(value:unknown):void=>{
    if(!value||typeof value!=='object'||Object.isFrozen(value))return;
    for(const child of Object.values(value))freeze(child);
    Object.freeze(value);
  };
  freeze(attempt);
  return attempt;
}
function freezeAttemptList(attempts:Attempt[]):Attempt[] {
  if(immutableAttemptList(attempts))return attempts;
  for(const attempt of attempts)freezeAttempt(attempt);
  Object.freeze(attempts);
  immutableAttemptLists.add(attempts);
  return attempts;
}
/** Capture caller-owned history once; internal append snapshots retain their identity and lineage. */
export function snapshotAttemptList(attempts:Attempt[]):Attempt[] {
  return immutableAttemptList(attempts)?attempts:freezeAttemptList(attempts.map(attempt=>freezeAttempt(structuredClone(attempt))));
}
function appendAttempt(previous:Attempt[],attempt:Attempt):Attempt[] {
  freezeAttemptList(previous);
  freezeAttempt(attempt);
  registerAttemptRoot(previous);
  const next=Object.freeze([...previous,attempt]) as Attempt[];
  immutableAttemptLists.add(next);
  attemptVersions.set(next,{length:next.length,parent:attemptVersions.get(previous)});
  return next;
}
/** Undefined means an external array needs a content comparison in profile storage. */
export function attemptListExtends(previous:readonly Attempt[],next:readonly Attempt[]):boolean|undefined {
  if(!immutableAttemptList(previous)||!immutableAttemptList(next))return undefined;
  if(previous===next)return true;
  if(next.length<previous.length)return false;
  const previousVersion=attemptVersions.get(previous),nextVersion=attemptVersions.get(next);
  if(!previousVersion||!nextVersion)return undefined;
  let version:AttemptVersion|undefined=nextVersion;
  while(version&&version.length>previousVersion.length)version=version.parent;
  return version===previousVersion?true:undefined;
}
/** Identidad canónica del objetivo solo si todo el evento coincide con la tarea que declara. */
export function objectiveIdForAttempt(attempt:Pick<Attempt,'lessonId'|'taskId'|'itemId'|'kind'|'mode'|'objectiveId'>):string|undefined {
  const task=taskByLessonAndId.get(attempt.lessonId)?.get(attempt.taskId);
  if(!task||task.itemId!==attempt.itemId||task.kind!==attempt.kind||task.mode!==attempt.mode||
    (attempt.objectiveId!==undefined&&attempt.objectiveId!==task.objectiveId))return undefined;
  return task.objectiveId;
}
/** Re-evaluate the current attempt list: callers may mutate a session and its array in place. */
export function evaluatedAttempts(session:Pick<Session,'attempts'>):EvaluatedSessionAttempt[] {
  const evaluated:EvaluatedSessionAttempt[]=[];
  for(const [index,attempt] of session.attempts.entries()) {
    if(objectiveIdForAttempt(attempt))evaluated.push({attempt,index,outcome:attempt.kind==='open-response'&&!isResponseOutcomeAllowed(attempt.kind,attempt.outcome)?'submitted-for-review':meaningTargetMismatch(attempt)?'redirected':attempt.outcome});
  }
  return evaluated;
}
export const freshSession = ():Session => { const session:Session={version:1,started:false,lessonIndex:0,phase:'intro',taskIndex:0,answer:'',helpUsed:false,correctionUsed:false,feedback:null,completed:[],attempts:[],round:0,presentations:[]}; registerAttemptRoot(session.attempts); return session; };
function tasksForLesson(lesson:typeof lessons[number],taskIds:unknown) {
  if(taskIds===undefined)return lesson.tasks;
  if(!lesson.review||!Array.isArray(taskIds)||!taskIds.length||new Set(taskIds).size!==taskIds.length||
      taskIds.some(id=>typeof id!=='string'||!taskByLessonAndId.get(lesson.id)?.has(id)))throw new TypeError('Cola de repaso inválida.');
  return taskIds.map(id=>taskByLessonAndId.get(lesson.id)!.get(id as string)!);
}
/** Proyecta únicamente la cola elegida; no cambia el banco ni los IDs de sus tareas. */
export function activeLesson(s:Pick<Session,'lessonIndex'|'reviewTaskIds'>) {
  const lesson=lessons[s.lessonIndex];
  if(!lesson)throw new RangeError('Actividad desconocida.');
  if(s.reviewTaskIds===undefined)return lesson;
  const tasks=tasksForLesson(lesson,s.reviewTaskIds);
  const itemIds=new Set(tasks.map(task=>task.itemId));
  return {...lesson,tasks,items:lesson.items.filter(item=>itemIds.has(item.id))};
}
/** El último evento global puede pertenecer a otra actividad pausada. */
export function activeAttempt(s:Session):Attempt|undefined {
  const lesson=activeLesson(s);
  if(s.activeAttemptId)return s.attempts.find(event=>event.id===s.activeAttemptId);
  let attempt:Attempt|undefined;
  for(let i=s.attempts.length-1;i>=0;i--) {
    const event=s.attempts[i];
    if(event.lessonId===lesson.id&&event.round===s.round&&(!s.activityId||event.opportunityId===s.activityId)){attempt=event;break;}
  }
  return attempt?.taskId===lesson.tasks[s.taskIndex].id?attempt:undefined;
}
function canonicalTeachingStepId(plan:TeachingCursorPlan|undefined,id:string) {
  return plan?.steps.find(step=>step.id===id||('legacyStepIds' in step&&step.legacyStepIds?.includes(id))||('previousRevisions' in step&&step.previousRevisions?.some(revision=>revision.id===id)))?.id??id;
}
export function migrateTeachingCursor<T extends TeachingCursor>(lessonId:string,cursor:T,verifiedPlan?:TeachingCursorPlan):T {
  const plan=verifiedPlan??teachingForLesson(lessonId);
  if(!plan)return cursor;
  const revisedFor = (id:string) => plan.steps.find(step=>'previousRevisions' in step&&step.previousRevisions?.some(revision=>revision.id===id));
  const revised = plan.steps.find(step => [cursor.introStepId, ...(cursor.viewedTeachingStepIds ?? [])].some(id => !!id && revisedFor(id) === step));
  const introStepId=revised?.id ?? (cursor.introStepId===undefined?undefined:canonicalTeachingStepId(plan,cursor.introStepId));
  const originalViewed=cursor.viewedTeachingStepIds;
  const viewed=originalViewed?.filter(id=>!revisedFor(id)).map(id=>canonicalTeachingStepId(plan,id));
  const viewedTeachingStepIds=originalViewed===undefined?undefined:new Set(originalViewed).size===originalViewed.length?[...new Set(viewed??[])]:viewed;
  const sameIntro=introStepId===cursor.introStepId;
  const sameViewed=viewedTeachingStepIds===undefined||viewedTeachingStepIds.length===cursor.viewedTeachingStepIds?.length&&viewedTeachingStepIds.every((id,index)=>id===cursor.viewedTeachingStepIds?.[index]);
  const hasTeachingCursor=cursor.introStepId!==undefined||cursor.viewedTeachingStepIds!==undefined;
  const firstPending=hasTeachingCursor?plan.steps.find(step=>!viewedTeachingStepIds?.includes(step.id)):undefined;
  const phase = revised && cursor.phase === 'practice' ? 'intro' : cursor.phase;
  const nextIntro = phase==='intro' && firstPending ? firstPending.id : introStepId;
  const teachingRevisionPending = revised ? true : cursor.teachingRevisionPending;
  return sameIntro&&sameViewed&&phase===cursor.phase&&nextIntro===introStepId&&teachingRevisionPending===cursor.teachingRevisionPending?cursor:{...cursor,introStepId:nextIntro,viewedTeachingStepIds,...(teachingRevisionPending?{teachingRevisionPending}:{}),...(phase?{phase}: {}),...(revised?{feedback:null,helpUsed:false,correctionUsed:false}: {})} as T;
}
/** Cambia de actividad sin borrar su borrador. Los intentos/eventos siguen siendo globales e inmutables. */
export function openLesson(s:Session,lessonId:string,options:{taskIndex?:number;reviewTaskIds?:string[]}={}):Session {
  const lessonIndex=lessonIndexById.get(lessonId);
  if(lessonIndex===undefined)throw new RangeError('Actividad desconocida.');
  const taskIndex=options.taskIndex??0;
  const selectedTasks=tasksForLesson(lessons[lessonIndex],options.reviewTaskIds);
  if(!Number.isSafeInteger(taskIndex)||!selectedTasks[taskIndex])throw new RangeError('Pregunta desconocida.');
  if(s.started&&lessonIndex===s.lessonIndex&&s.phase!=='complete')return s;
  const saved=s.pausedActivities??[];
  const savedTarget=saved.find(checkpoint=>checkpoint.lessonId===lessonId);
  const target=savedTarget&&migrateTeachingCursor(lessonId,savedTarget);
  let pausedActivities=saved.filter(checkpoint=>checkpoint.lessonId!==lessonId&&checkpoint.lessonId!==lessons[s.lessonIndex].id);
  if(s.started&&s.phase!=='complete') {
    const {phase,taskIndex,answer,pendingLatin,helpUsed,correctionUsed,feedback,round,introStepId,viewedTeachingStepIds,teachingRevisionPending,reviewTaskIds,activityId,activeAttemptId}=s;
    pausedActivities=[...pausedActivities,{lessonId:lessons[s.lessonIndex].id,phase,taskIndex,answer,...(pendingLatin?{pendingLatin}:{}),helpUsed,correctionUsed,feedback,round,...(introStepId?{introStepId}:{}),...(viewedTeachingStepIds?{viewedTeachingStepIds}:{}),...(teachingRevisionPending?{teachingRevisionPending}:{}),...(reviewTaskIds?{reviewTaskIds:[...reviewTaskIds]}:{}),...(activityId?{activityId}:{}),...(activeAttemptId?{activeAttemptId}:{})}];
  }
  const round=Math.max(s.round,...s.attempts.map(attempt=>attempt.round),...saved.map(checkpoint=>checkpoint.round))+1;
  const opened:Session=target
    ? {...s,started:true,lessonIndex,phase:target.phase,taskIndex:target.taskIndex,answer:target.answer,pendingLatin:target.pendingLatin,helpUsed:target.helpUsed,correctionUsed:target.correctionUsed,feedback:target.feedback,round:target.round,introStepId:target.introStepId,viewedTeachingStepIds:target.viewedTeachingStepIds,teachingRevisionPending:target.teachingRevisionPending,reviewTaskIds:target.reviewTaskIds,activityId:target.activityId,activeAttemptId:target.activeAttemptId,pausedActivities}
    : {...s,started:true,lessonIndex,phase:'intro',taskIndex,answer:'',pendingLatin:undefined,helpUsed:false,correctionUsed:false,feedback:null,teachingRevisionPending:undefined,round,introStepId:undefined,viewedTeachingStepIds:undefined,reviewTaskIds:options.reviewTaskIds?[...options.reviewTaskIds]:undefined,pausedActivities,activityId:crypto.randomUUID()};
  if (!target?.activeAttemptId)delete opened.activeAttemptId;
  if (!opened.activityId)delete opened.activityId;
  if (!opened.teachingRevisionPending) delete opened.teachingRevisionPending;
  return projectOpenResponseFeedback(opened);
}
/** Confirma el paso mostrado; navegar una explicación no es responder una tarea. */
export function advanceTeaching(s:Session,verifiedPlan?:TeachingCursorPlan):Session {
  if(s.phase!=='intro')return s;
  const plan=verifiedPlan??teachingForLesson(lessons[s.lessonIndex].id);
  if(!plan)return beginLessonPractice(s);
  const index=s.introStepId?plan.steps.findIndex(step=>step.id===s.introStepId):0;
  if(index<0)throw new RangeError('Paso de enseñanza desconocido.');
  const viewedTeachingStepIds=[...new Set([...(s.viewedTeachingStepIds??[]),plan.steps[index].id])];
  const nextIndex=plan.steps.findIndex(step=>!viewedTeachingStepIds.includes(step.id));
  const updated={...s,started:true,introStepId:plan.steps[nextIndex<0?index:nextIndex].id,viewedTeachingStepIds};
  return nextIndex<0?beginLessonPractice(updated,plan):updated;
}
/** Registra el instante real en que el alumno empieza la práctica tras la introducción. */
export function beginLessonPractice(s:Session,verifiedPlan?:TeachingCursorPlan):Session {
  if(s.phase!=='intro')return s;
  const lesson=lessons[s.lessonIndex];
  const plan=verifiedPlan??teachingForLesson(lesson.id);
  const teachingCursor=s.introStepId!==undefined||s.viewedTeachingStepIds!==undefined;
  const teachingStepIds=s.viewedTeachingStepIds??[];
  if(teachingCursor&&plan&&plan.steps.some(step=>!teachingStepIds.includes(step.id)))return s;
  // Sin cursor se conserva el contrato anterior de introducción completa en una pantalla.
  const objectiveIds=teachingCursor&&plan?[...new Set(plan.steps.filter(step=>teachingStepIds.includes(step.id)).flatMap(step=>step.introducedObjectiveIds))]:lesson.introducedObjectiveIds;
  const presentations=lesson.review?s.presentations??[]:[...(s.presentations??[]),{id:crypto.randomUUID(),at:new Date().toISOString(),lessonId:lesson.id,objectiveIds:[...objectiveIds],source:'lesson-introduction' as const,...(teachingCursor?{teachingStepIds}: {})}];
  const next={...s,started:true,phase:'practice' as const,presentations,activityId:s.activityId??crypto.randomUUID()};
  delete next.activeAttemptId;
  delete next.teachingRevisionPending;
  return next;
}
export const normalise = (answer:string,kind:Task['kind']) => kind==='writing'?answer.normalize('NFKC').trim():answer.normalize('NFKC').trim().toLocaleLowerCase('es').replace(/\s+/gu,' ');
export const expectedAnswer = (item:Item,kind:Task['kind'],task?:Task) => kind==='reading'?item.reading:kind==='meaning'?task?.acceptedAnswers?.[0]??item.meaning??'':kind==='short-answer'?task?.acceptedAnswers?.[0]??'':item.form;
export function matchesWrittenForm(item:Item,answer:string) {
  return [item.form,...(item.forms??[])].some(value=>normalise(answer,'writing')===normalise(value,'writing'));
}
export function matchedWrittenAlternative(item:Item,answer:string) {
  return item.forms?.find(value=>normalise(answer,'writing')===normalise(value,'writing'));
}
export function matchesReading(item:Item,answer:string) {
  return [item.reading,...(item.readings??[])].some(value=>normalise(answer,'reading')===normalise(value,'reading'));
}
export function matchesMeaning(item:Item,answer:string,task?:Pick<Task,'acceptedAnswers'>) {
  return (task?.acceptedAnswers??[item.meaning,...(item.meanings??[])]).some(value=>value!==undefined&&normalise(answer,'meaning')===normalise(value,'meaning'));
}
export function matchesDeclaredAnswer(task:Task,answer:string) {
  return task.kind==='short-answer' && (task.acceptedAnswers??[]).some(value=>normalise(answer,'meaning')===normalise(value,'meaning'));
}
/** Revisión derivada y explícita de un fallo del evaluador anterior; el registro original no se reescribe. */
function meaningTargetMismatch(attempt:Attempt):boolean {
  return attempt.kind==='reading'&&attempt.outcome==='wrong'&&matchesMeaning(itemFor(attempt.itemId),attempt.answer);
}
export function evaluateAttempt(attempt:Attempt) {
  const mismatch=meaningTargetMismatch(attempt);
  const outcome=attempt.kind==='open-response'&&!isResponseOutcomeAllowed(attempt.kind,attempt.outcome)?'submitted-for-review':attempt.outcome;
  return {...attempt,...(mismatch?{outcome:'redirected' as const,diagnosis:'target-mismatch' as const,recognizedKind:'meaning' as const}:{}),...(outcome!==attempt.outcome?{outcome}:{}),reclassified:mismatch};
}
function projectOpenResponseFeedback(session:Session):Session {
  if(session.feedback===null)return session;
  const attempt=activeAttempt(session);
  if(attempt?.kind!=='open-response')return session;
  const feedback=evaluateAttempt(attempt).outcome;
  return feedback===session.feedback?session:{...session,feedback};
}
export function recordAnswer(s:Session,omitted=false,itemOverride?:Item,taskOverride?:Task):Session {
  if(s.phase!=='practice'||s.feedback)return s;
  const lesson=activeLesson(s),q=taskOverride??lesson.tasks[s.taskIndex],item=itemOverride??itemFor(q.itemId);
  if (q.kind === 'open-response' && !omitted && !s.answer.trim()) return s;
  const expected=expectedAnswer(item,q.kind,q);
  const correct=q.kind==='open-response'?false:q.kind==='meaning'?matchesMeaning(item,s.answer,q):q.kind==='reading'?matchesReading(item,s.answer):q.kind==='short-answer'?matchesDeclaredAnswer(q,s.answer):matchesWrittenForm(item,s.answer);
  const mismatch=!omitted&&q.kind==='reading'&&!correct&&matchesMeaning(item,s.answer);
  const outcome=omitted?'omitted':q.kind==='open-response'?'submitted-for-review':correct?'correct':mismatch?'redirected':'wrong';
  if(!omitted&&!s.answer.trim())return s;
  const attempt:Attempt={id:crypto.randomUUID(),at:new Date().toISOString(),lessonId:lesson.id,taskId:q.id,itemId:q.itemId,objectiveId:q.objectiveId,kind:q.kind,mode:q.mode,answer:s.answer,outcome,assisted:q.mode==='guided'||s.helpUsed||s.correctionUsed,correction:s.correctionUsed,round:s.round,...(s.activityId?{opportunityId:s.activityId}:{}),...(q.kind==='open-response'?{}:{evaluationVersion:q.kind==='short-answer'?'declared-answer-v1':'typed-target-v2'}),...(q.evidenceRevision!==undefined?{evidenceRevision:q.evidenceRevision}:{}),...(mismatch?{diagnosis:'target-mismatch' as const,recognizedKind:'meaning' as const}:!omitted&&outcome==='wrong'&&isNearForm(s.answer,expected,q.kind)?{diagnosis:'near-form' as const}:{})};
  return {...s,feedback:outcome,activeAttemptId:attempt.id,attempts:appendAttempt(s.attempts,attempt)};
}
export function nextTask(s:Session):Session {
  if(!s.feedback)return s;
  const lesson=activeLesson(s);
  const base={...s,answer:'',pendingLatin:undefined,helpUsed:false,correctionUsed:false,feedback:null};
  delete base.activeAttemptId;
  if(s.taskIndex+1<lesson.tasks.length)return {...base,taskIndex:s.taskIndex+1};
  const fullBank=lesson.tasks.length===lessons[s.lessonIndex].tasks.length;
  return {...base,phase:'complete',completed:fullBank?[...new Set([...s.completed,lesson.id])]:s.completed};
}
export function nextLesson(s:Session):Session {
  if(s.phase!=='complete')return s;
  const activeId=lessons[s.lessonIndex]?.id;
  const pathIndex=activeId?learningPathLessonIds.indexOf(activeId):-1;
  const nextId=pathIndex>=0?learningPathLessonIds[pathIndex+1]:learningPathLessonIds.find(id=>!s.completed.includes(id));
  const nextIndex=nextId?lessonIndexById.get(nextId)??-1:s.lessonIndex;
  const next:Session={...s,lessonIndex:nextIndex>=0?nextIndex:s.lessonIndex,phase:'intro',taskIndex:0,answer:'',pendingLatin:undefined,helpUsed:false,correctionUsed:false,feedback:null,round:nextId?s.round:s.round+1,introStepId:undefined,viewedTeachingStepIds:undefined,reviewTaskIds:undefined};
  delete next.teachingRevisionPending;
  delete next.activeAttemptId;
  next.activityId=crypto.randomUUID();
  return next;
}
export const independent = (attempt:Attempt) => attempt.kind!=='open-response'&&attempt.mode!=='guided'&&!attempt.assisted&&!attempt.correction;

function isNearForm(answer:string,expected:string,kind:Task['kind']) {
  // Solo diagnostica una respuesta escrita en kana de al menos dos signos; romaji y kana aislado no admiten esta inferencia.
  if(kind!=='writing')return false;
  const actual=normalise(answer,kind),target=normalise(expected,kind),a=[...actual],b=[...target];
  if(!/^[\u3041-\u3096\u30a1-\u30faー]+$/u.test(actual)||!/^[\u3041-\u3096\u30a1-\u30faー]+$/u.test(target))return false;
  if(actual===target||Math.min(a.length,b.length)<2||Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,edits=0;
  while(i<a.length&&j<b.length){
    if(a[i]===b[j]){i++;j++;continue;}
    if(++edits>1)return false;
    if(a.length>b.length)i++;else if(a.length<b.length)j++;else{i++;j++;}
  }
  return edits+(i<a.length||j<b.length?1:0)===1;
}

const outcomes = ['correct', 'wrong', 'omitted', 'redirected', 'submitted-for-review'] as const;
const phases = ['intro', 'practice', 'complete'] as const;
const taskKinds = ['reading', 'writing', 'meaning', 'short-answer', 'open-response'] as const;
const taskModes = ['guided', 'independent', 'review'] as const;
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isTask = (lessonId: unknown, taskId: unknown, itemId: unknown, kind: unknown, mode: unknown) =>
  typeof lessonId === 'string' && typeof taskId === 'string' && typeof itemId === 'string' &&
  taskKinds.includes(kind as Task['kind']) && taskModes.includes(mode as Task['mode']) &&
  (() => { const task=taskByLessonAndId.get(lessonId)?.get(taskId); return task?.itemId===itemId&&task.kind===kind&&task.mode===mode; })();

/** Valida un valor externo sin normalizarlo ni reescribir eventos anteriores. Lanza TypeError si el contrato v1 no es válido. */
export function decodeSession(value: unknown): Session {
  if (!record(value)) throw new TypeError('Invalid demo state');
  const initialLesson=Number.isInteger(value.lessonIndex)?lessons[value.lessonIndex as number]:undefined;
  const s=initialLesson?migrateTeachingCursor(initialLesson.id,value as unknown as Session):value;
  const lesson = Number.isInteger(s.lessonIndex) ? lessons[s.lessonIndex as number] : undefined;
  const activeTask = lesson && Number.isInteger(s.taskIndex) ? tasksForLesson(lesson,s.reviewTaskIds)[s.taskIndex as number] : undefined;
  if (s.version !== 1 || typeof s.started !== 'boolean' || !lesson ||
      !phases.includes(s.phase as Session['phase']) || !activeTask || typeof s.answer !== 'string' ||
      typeof s.helpUsed !== 'boolean' || typeof s.correctionUsed !== 'boolean' ||
      !(s.feedback === null || outcomes.includes(s.feedback as Attempt['outcome'])) ||
      !Number.isInteger(s.round) || (s.round as number) < 0 ||
      !Array.isArray(s.completed) || !s.completed.every(id => typeof id === 'string' && lessonById.has(id)) || (s.teachingRevisionPending!==undefined&&s.teachingRevisionPending!==true) ||
      new Set(s.completed).size !== s.completed.length || !Array.isArray(s.attempts)) {
    throw new TypeError('Invalid demo state');
  }

  if ([s.activityId,s.activeAttemptId].some(id=>id!==undefined&&(typeof id!=='string'||!id))) throw new TypeError('Invalid activity identity');
  let pendingMode: 'latin' | 'hiragana' | 'katakana';
  try {
    validateTaskContract(activeTask);
    pendingMode = inputModeForResponse(activeTask.responseSpec);
  } catch { throw new TypeError('Invalid demo task contract'); }

  if (s.pendingLatin !== undefined) {
    const pending = s.pendingLatin;
    if (pendingMode === 'latin' || !record(pending) || !Number.isInteger(pending.start) ||
        (pending.start as number) < 0 || typeof pending.text !== 'string' || pending.text.length === 0 ||
        s.answer.slice(pending.start as number, (pending.start as number) + pending.text.length) !== pending.text ||
        !validPendingLatin(pending.text, pendingMode)) throw new TypeError('Invalid demo state');
  }
  const teachingPlan=teachingForLesson(lesson.id);
  if(s.introStepId!==undefined&&(!teachingPlan||typeof s.introStepId!=='string'||!teachingPlan.steps.some(step=>step.id===s.introStepId)))throw new TypeError('Invalid teaching cursor');
  if(s.viewedTeachingStepIds!==undefined&&(!teachingPlan||!Array.isArray(s.viewedTeachingStepIds)||new Set(s.viewedTeachingStepIds).size!==s.viewedTeachingStepIds.length||
    !s.viewedTeachingStepIds.every(id=>typeof id==='string'&&teachingPlan.steps.some(step=>step.id===id))))throw new TypeError('Invalid teaching steps');

  const eventIds = new Set<string>();
  for (const event of s.attempts) {
    if (!record(event) || typeof event.id !== 'string' || event.id.length === 0 || eventIds.has(event.id) ||
        typeof event.at !== 'string' || !Number.isFinite(Date.parse(event.at)) ||
        !isTask(event.lessonId, event.taskId, event.itemId, event.kind, event.mode) ||
        !outcomes.includes(event.outcome as Attempt['outcome']) || typeof event.answer !== 'string' ||
        (event.outcome === 'submitted-for-review' && event.answer.trim().length === 0) ||
        typeof event.assisted !== 'boolean' || typeof event.correction !== 'boolean' ||
        !Number.isInteger(event.round) || (event.round as number) < 0 ||
        (event.opportunityId !== undefined && (typeof event.opportunityId !== 'string' || !event.opportunityId)) ||
        (event.diagnosis !== undefined && event.diagnosis !== 'near-form' && event.diagnosis !== 'target-mismatch') ||
        (event.recognizedKind !== undefined && !taskKinds.includes(event.recognizedKind as Task['kind'])) ||
        (event.evaluationVersion !== undefined && typeof event.evaluationVersion !== 'string') ||
        (event.evidenceRevision !== undefined && (!Number.isSafeInteger(event.evidenceRevision) || (event.evidenceRevision as number) < 1)) ||
        (event.objectiveId !== undefined && typeof event.objectiveId !== 'string') ||
        (event.objectiveId !== undefined && objectiveIdForAttempt(event as Attempt) !== event.objectiveId)) {
      throw new TypeError('Invalid demo state');
    }
    eventIds.add(event.id);
  }
  if (s.activeAttemptId !== undefined && !eventIds.has(s.activeAttemptId as string)) throw new TypeError('Unknown active attempt');
  if (s.syncAttemptOrder !== undefined && (!Array.isArray(s.syncAttemptOrder) || new Set(s.syncAttemptOrder).size !== s.syncAttemptOrder.length || !s.syncAttemptOrder.every(id=>typeof id==='string'&&eventIds.has(id)))) throw new TypeError('Invalid synchronized attempt order');
  if (s.presentations !== undefined) {
    if (!Array.isArray(s.presentations)) throw new TypeError('Invalid demo state');
    const presentationIds = new Set<string>();
    for (const presentation of s.presentations) {
      if (!record(presentation) || typeof presentation.id !== 'string' || presentation.id.length === 0 || presentationIds.has(presentation.id) ||
          typeof presentation.at !== 'string' || !Number.isFinite(Date.parse(presentation.at)) ||
          typeof presentation.lessonId !== 'string' || !lessonById.has(presentation.lessonId) || lessonById.get(presentation.lessonId)!.review ||
          presentation.source !== 'lesson-introduction' || !Array.isArray(presentation.objectiveIds) || presentation.objectiveIds.length === 0 ||
          !presentation.objectiveIds.every(id => typeof id === 'string' && objectiveById.has(id)) ||
          new Set(presentation.objectiveIds).size !== presentation.objectiveIds.length) throw new TypeError('Invalid demo state');
      const presentedLesson = lessonById.get(presentation.lessonId)!;
      const historicalPlan=teachingForLesson(presentedLesson.id);
      const knownCoverage=new Set([...presentedLesson.introducedObjectiveIds,...(historicalPlan?.previousIntroducedObjectiveIds??[]),...(historicalPlan?.steps.flatMap(step=>(step.previousRevisions??[]).flatMap(revision=>revision.introducedObjectiveIds))??[])]);
      if (presentation.teachingStepIds === undefined && !presentation.objectiveIds.every(id => knownCoverage.has(id))) throw new TypeError('Invalid demo state');
      if(presentation.teachingStepIds!==undefined) {
        const plan=teachingForLesson(presentedLesson.id);
        if(!plan||!Array.isArray(presentation.teachingStepIds)||presentation.teachingStepIds.length===0||new Set(presentation.teachingStepIds).size!==presentation.teachingStepIds.length||
          !presentation.teachingStepIds.every(id=>typeof id==='string'&&plan.steps.some(step=>step.id===id||step.legacyStepIds?.includes(id)||step.previousRevisions?.some(revision=>revision.id===id))))throw new TypeError('Invalid teaching presentation');
        const historicalCoverage=new Map<string,string[]>();
        for(const step of plan.steps) for(const revision of step.previousRevisions??[]) historicalCoverage.set(revision.id,revision.introducedObjectiveIds);
        const covered=new Set(presentation.teachingStepIds.flatMap(id=>historicalCoverage.get(id)??plan.steps.find(step=>step.id===canonicalTeachingStepId(plan,id))?.introducedObjectiveIds??[]));
        const expected=[...covered];
        if(presentation.objectiveIds.length!==expected.length||!presentation.objectiveIds.every(id=>expected.includes(id)))throw new TypeError('Invalid teaching coverage');
      }
      presentationIds.add(presentation.id);
    }
  }
  if (s.feedback !== null) {
    // Otra actividad puede haber registrado intentos después de este resultado pausado.
    const latest = activeAttempt(value as Session);
    const projectedOutcome=record(latest)?evaluateAttempt(latest as Attempt).outcome:undefined;
    if ((s.phase !== 'practice' && !(s.phase === 'intro' && s.teachingRevisionPending === true)) || !record(latest) || latest.lessonId !== lesson.id ||
        latest.taskId !== activeTask.id || latest.itemId !== activeTask.itemId ||
        latest.kind !== activeTask.kind || latest.mode !== activeTask.mode || (latest.outcome !== s.feedback && projectedOutcome !== s.feedback)) {
      throw new TypeError('Invalid demo state');
    }
  }
  if(s.pausedActivities!==undefined) {
    if(!Array.isArray(s.pausedActivities))throw new TypeError('Invalid paused activities');
    const pausedIds=new Set<string>();
    for(const checkpoint of s.pausedActivities) {
      if(!record(checkpoint)||typeof checkpoint.lessonId!=='string'||pausedIds.has(checkpoint.lessonId)||checkpoint.lessonId===lesson.id||
          !['intro','practice'].includes(checkpoint.phase as string))throw new TypeError('Invalid paused activity');
      const lessonIndex=lessonIndexById.get(checkpoint.lessonId);
      if(lessonIndex===undefined)throw new TypeError('Invalid paused activity');
      decodeSession({...s,lessonIndex,phase:checkpoint.phase,taskIndex:checkpoint.taskIndex,answer:checkpoint.answer,pendingLatin:checkpoint.pendingLatin,
        helpUsed:checkpoint.helpUsed,correctionUsed:checkpoint.correctionUsed,feedback:checkpoint.feedback,round:checkpoint.round,introStepId:checkpoint.introStepId,viewedTeachingStepIds:checkpoint.viewedTeachingStepIds,teachingRevisionPending:checkpoint.teachingRevisionPending,reviewTaskIds:checkpoint.reviewTaskIds,activityId:checkpoint.activityId,activeAttemptId:checkpoint.activeAttemptId,pausedActivities:undefined});
      pausedIds.add(checkpoint.lessonId);
    }
  }
  const session=projectOpenResponseFeedback(s as Session);
  registerAttemptRoot(session.attempts);
  return session;
}

export const storageKey = 'shirube.ui.beginner.v1';
