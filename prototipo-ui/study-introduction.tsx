import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { itemFor, learningPathLessonIds, lessons, objectives, type Lesson } from '../src/course/catalog-runtime';
import type { Session } from '../src/course/session';
import { loadLessonPayload, type LessonPayload } from '../src/course/lesson-payload-contract';
import { teachingForLesson, type TeachingPlan } from '../src/course/teaching';
import type { MediaAccess } from '../src/course/media';
import { modalityLabels } from '../src/course/overview';
import { Card, Title } from './layout';
import TeachingAudio from './teaching-audio';

export default function StudyIntroduction({session,lesson,access,canPractice,onContinue,onPrevious}:{session:Session;lesson:Lesson;access:MediaAccess;canPractice:boolean;onContinue:(verifiedPlan?:TeachingPlan)=>void;onPrevious:()=>void}) {
  const [payload,setPayload]=useState<LessonPayload>(),[payloadError,setPayloadError]=useState(false);
  useEffect(()=>{let active=true;setPayload(undefined);setPayloadError(false);if(lesson.payloadLoading!=='deferred')return()=>{active=false;};loadLessonPayload(lesson.id).then(value=>{if(active)setPayload(value);}).catch(()=>{if(active)setPayloadError(true);});return()=>{active=false;};},[lesson.id,lesson.payloadLoading]);
  const plan=lesson.payloadLoading==='deferred'?payload?.teachingPlan:teachingForLesson(lesson.id);
  const index=plan?(session.introStepId?plan.steps.findIndex(step=>step.id===session.introStepId):0):-1;
  const step=plan?.steps[index];
  const itemForLesson=(id:string)=>payload?.items.find(item=>item.id===id)??itemFor(id);
  const primary=useRef<HTMLButtonElement>(null);
  useEffect(()=>{primary.current?.focus({preventScroll:true});window.scrollTo(0,0);},[step?.id]);
  if(lesson.payloadLoading==='deferred'&&!payload&&!payloadError)return <><Title label="ESTUDIO" title="Cargando explicación…"/><Card><p>Se está verificando el contenido de esta actividad.</p></Card></>;
  if(payloadError)return <><Title label="ESTUDIO" title="No se pudo verificar el contenido."/><Card><p>El payload de esta actividad no superó la comprobación de integridad. Tu progreso se conserva.</p></Card></>;
  if(lesson.payloadLoading==='deferred'&&payload&&!plan)return <><Title label="ESTUDIO" title="Falta la explicación verificada."/><Card><p>El payload no contiene el plan requerido. Tu progreso se conserva.</p></Card></>;
  if(!plan||!step)return <><Title label="ESTUDIO" title="Explicación pendiente."/><Card><p>Esta actividad necesita su explicación antes de empezar. Tu progreso se conserva.</p><a className="btn btn-outline-secondary" href="#curso">Ver el recorrido</a></Card></>;
  const last=index===plan.steps.length-1;
  const modalities=[...new Set(objectives.filter(objective=>lesson.introducedObjectiveIds.includes(objective.id)).map(objective=>objective.modality))];
  const shownObjectives=new Set(plan.steps.filter(candidate=>candidate.id===step.id||session.viewedTeachingStepIds?.includes(candidate.id)).flatMap(candidate=>candidate.introducedObjectiveIds));
  const meaningShown=(itemId:string)=>objectives.some(objective=>objective.itemId===itemId&&objective.dimension==='lexical-meaning-retrieval'&&shownObjectives.has(objective.id));
  const activityNote=payload?.lessonContent.note??lesson.note;
  return <>
    <Title label={lesson.reference} title={lesson.title}><a className="text-link" href="#inicio"><ArrowLeft size={16}/>Pausar</a></Title>
    <div className="study-layout compact-study"><Card className="beginner-lesson teaching-lesson">
      {session.teachingRevisionPending&&<p role="status">Actualizamos esta explicación. Revísala para seguir donde estabas.</p>}
      <div className="teaching-step-heading"><span className="badge bg-teal-lt">Aprende · {index+1}/{plan.steps.length}</span><span>Explicación y modelos</span></div>
      {plan.steps.length>1&&<progress aria-label="Pasos de la explicación" value={index+1} max={plan.steps.length}/>}
      <div key={step.id} data-teaching-step={step.id}>
        <h2>{step.title}</h2>{step.paragraphs.map((paragraph,index)=><p className="lead-copy" key={index}>{paragraph}</p>)}
        <div className={`teaching-forms ${step.itemIds.every(id=>!itemForLesson(id).meaning)?'kana-models':'word-models'}`}>{step.itemIds.map(id=>{const item=itemForLesson(id);return <article className="first-form" key={id}><span lang="ja">{item.form}</span><strong lang="ja-Latn">{item.reading}</strong>{item.meaning&&meaningShown(id)&&<h3>{item.meaning}</h3>}<TeachingAudio itemId={id} access={access} hideUnavailable/></article>;})}</div>
        {step.examples&&step.examples.length>0&&<div className="teaching-examples">{step.examples.map(example=>{const item=itemForLesson(example.itemId);return <article key={example.id}><h3><span lang="ja">{item.form}</span>{item.meaning&&meaningShown(item.id)&&<span> · {item.meaning}</span>}</h3><p>{example.context}</p>{example.segments&&<p className="teaching-segments" lang="ja">{example.segments.join(' + ')} → {item.form}</p>}{example.note&&<p className="small text-secondary">{example.note}</p>}</article>;})}</div>}
      </div>
      <div className="lesson-footer teaching-actions"><button type="button" className="btn btn-outline-secondary" disabled={index===0} onClick={onPrevious}><ArrowLeft size={16}/>Anterior</button><button ref={primary} data-primary-action type="button" className="btn btn-primary" onClick={()=>onContinue(plan)}>{last?(canPractice?'Empezar práctica':'Revisar requisitos'):'Continuar explicación'}<ArrowRight size={18}/></button></div>
      <p className="small text-secondary">Puedes continuar con Enter desde el botón. Pausar conserva este paso. Ver modelos no registra aciertos.</p>
      <details className="teaching-context"><summary>Nota, modalidades y fuentes</summary>
        {activityNote&&<p>{activityNote}</p>}
        <p>{modalities.map(modality=>modalityLabels[modality]).join(' · ')}. La lectura, el significado y la forma escrita se preguntan por separado. Audio de modelo, habla y escritura manual no se acreditan por responder estas preguntas.</p>
        <p className="small text-secondary">Un acierto inmediato no demuestra retención futura. Las pistas y correcciones se registran como apoyo.</p>
        <ul>{plan.sourceRefs.map(source=><li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul>
        <p className="small text-secondary">Material en borrador, pendiente de revisión humana.</p>
        <h3>Actividades del recorrido</h3>
        <ol className="teaching-sequence">{learningPathLessonIds.map(id=>lessons.find(candidate=>candidate.id===id)).filter((candidate):candidate is Lesson=>!!candidate).map(candidate=><li key={candidate.id}>{candidate.title}{candidate.id===lesson.id?' · Estás aquí':''}</li>)}</ol>
        <a className="text-link" href="#curso">Ver unidades y requisitos<ArrowRight size={16}/></a>
      </details>
    </Card></div>
  </>;
}
