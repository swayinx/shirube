import {didacticUnits,lessons,objectives,type Modality,type ObjectiveDimension} from './catalog-runtime';
import {evidenceForObjectives} from './evidence';
import {learningFacts} from './eligibility';
import {evaluateAttempt,evidenceRevisionMatches,evidenceRevisionOf,independent,objectiveIdForAttempt,type Session} from './session';
import {modalityLabels} from './labels';

export type LearningFilter={unitId?:string;partId?:string;modality?:Modality;objectiveId?:string};
export type AttemptSupport='none'|'guided'|'helped'|'corrected';
const tasksByIdentity=new Map(lessons.flatMap(lesson=>lesson.tasks.map(task=>[`${lesson.id}\u0000${task.id}`,{lesson,task}] as const)));
const objectiveById=new Map(objectives.map(objective=>[objective.id,objective]));

/** El subtema usa su enlace explícito a lecciones, sin deducir objetivos desde texto o imágenes. */
export function learningScope(filter:LearningFilter={}){
  const unit=filter.unitId?didacticUnits.find(unit=>unit.id===filter.unitId):undefined;
  if(filter.unitId&&!unit)throw new RangeError('Unidad desconocida.');
  const part=filter.partId?unit?.parts.find(part=>part.id===filter.partId):undefined;
  if(filter.partId&&!part)throw new RangeError('El subtema no pertenece a la unidad elegida.');
  if(filter.modality&&!Object.hasOwn(modalityLabels,filter.modality))throw new RangeError('Modalidad desconocida.');
  const partObjectives=part?new Set(part.lessonIds.flatMap(id=>{
    const lesson=lessons.find(lesson=>lesson.id===id);
    if(!lesson)throw new RangeError('Lección del subtema desconocida.');
    return [...lesson.introducedObjectiveIds,...lesson.tasks.map(task=>task.objectiveId)];
  })):undefined;
  const scopeObjectives=objectives.filter(objective=>(!unit||unit.objectiveIds.includes(objective.id)||unit.supportObjectiveIds?.includes(objective.id))&&(!partObjectives||partObjectives.has(objective.id))&&(!filter.modality||objective.modality===filter.modality));
  if(filter.objectiveId&&!scopeObjectives.some(objective=>objective.id===filter.objectiveId))throw new RangeError('El objetivo no pertenece a la selección.');
  return{unit,part,scopeObjectives,objectives:filter.objectiveId?scopeObjectives.filter(objective=>objective.id===filter.objectiveId):scopeObjectives};
}

/** Solo proyección: no registra aprendizaje ni ordena eventos por un reloj local. */
export function learningReport(session:Session,filter:LearningFilter={}){
  const scope=learningScope(filter);
  const selected=new Set(scope.objectives.map(objective=>objective.id));
  const first=new Set<string>();
  const records=session.attempts.flatMap((attempt,index)=>{
    const entry=tasksByIdentity.get(`${attempt.lessonId}\u0000${attempt.taskId}`);
    const objectiveId=objectiveIdForAttempt(attempt);
    const objective=objectiveId?objectiveById.get(objectiveId):undefined;
    if(!entry||entry.task.itemId!==attempt.itemId||!objective||!selected.has(objective.id))return[];
    const evidenceCurrent=evidenceRevisionMatches(attempt,entry.task);
    const key=`${attempt.lessonId}\u0000${attempt.taskId}\u0000${evidenceRevisionOf(attempt)}\u0000${attempt.round}`;
    const firstForTaskRound=!first.has(key);first.add(key);
    const evaluated=evaluateAttempt(attempt);
    const support:AttemptSupport=attempt.correction?'corrected':attempt.mode==='guided'?'guided':attempt.assisted?'helped':'none';
    return[{attempt,evaluated,index,objective,lesson:entry.lesson,unit:didacticUnits.find(unit=>unit.id===objective.unitId)!,support,firstForTaskRound,evidenceCurrent,
      includedInRate:entry.task.kind!=='open-response'&&evidenceCurrent&&firstForTaskRound&&independent(evaluated)&&evaluated.outcome!=='redirected'&&evaluated.outcome!=='submitted-for-review'&&evaluated.diagnosis!=='target-mismatch'}];
  });
  const rows=evidenceForObjectives([...selected],session);
  const facts=learningFacts(session);
  const introduced=new Set(facts.introduced.filter(fact=>selected.has(fact.objectiveId)).map(fact=>fact.objectiveId));
  const objectiveRows=rows.flatMap(row=>row.objectives);
  const outcomes={correct:0,wrong:0,omitted:0,redirected:0};
  const support={none:0,guided:0,helped:0,corrected:0};
  let submittedForReview=0;
  for(const record of records){if(record.evaluated.outcome==='submitted-for-review'){submittedForReview++;continue;}outcomes[record.evaluated.outcome]++;support[record.support]++;}
  const presentations=(session.presentations??[]).flatMap(presentation=>{
    const objectiveIds=presentation.objectiveIds.filter(id=>selected.has(id));
    return objectiveIds.length?[{...presentation,objectiveIds,lesson:lessons.find(lesson=>lesson.id===presentation.lessonId)!}]:[];
  });
  const modalitiesInScope=new Set(scope.objectives.map(objective=>objective.modality));
  return{...scope,rows,records,presentations,coverage:{totalObjectives:selected.size,introducedObjectives:introduced.size,coveredObjectives:objectiveRows.filter(row=>row.total>0).length,correctObjectives:objectiveRows.filter(row=>row.correct>0).length},
    counts:{attempts:records.length,outcomes,submittedForReview,support,retries:records.filter(record=>!record.firstForTaskRound).length,reviewAttempts:records.filter(record=>record.attempt.mode==='review'&&record.evaluated.outcome!=='submitted-for-review').length},
    notEvaluated:(Object.keys(modalityLabels) as Modality[]).filter(modality=>!modalitiesInScope.has(modality)&&(!filter.modality||filter.modality===modality)),
  };
}

export type LearningRecord=ReturnType<typeof learningReport>['records'][number];
export type LearningReport=ReturnType<typeof learningReport>;
export type LearningDimension=ObjectiveDimension;
