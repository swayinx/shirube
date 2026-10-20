import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { itemFor, learningPathLessonIds, lessons, objectives, type Lesson } from '../src/course/catalog-runtime';
import type { Session } from '../src/course/session';
import { loadLessonPayload, type LessonPayload } from '../src/course/lesson-payload-contract';
import { teachingForLesson, type TeachingPlan } from '../src/course/teaching';
import type { MediaAccess } from '../src/course/media';
import { modalityLabels } from '../src/course/overview';
import { Card, Title } from './layout';
import TeachingAudio from './teaching-audio';
import { courseArt, courseArtAlt } from './course-art';
import { mediaUsable } from '../src/course/media';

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
  const coverUsable=!!lesson.coverMediaId&&mediaUsable(lesson.coverMediaId,{purpose:'course-cover',access}).usable;
  return <>
    <Title label={lesson.reference} title={lesson.title}><a className="text-link" href="#inicio"><ArrowLeft size={16}/>Pausar</a></Title>
    <div className="study-layout"><Card className="beginner-lesson teaching-lesson">
      <div className="teaching-step-heading"><span className="badge bg-teal-lt">Aprende · {index+1}/{plan.steps.length}</span><span>Explicación y modelos</span></div>
      <progress aria-label="Pasos de la explicación" value={index+1} max={plan.steps.length}/>
      <div key={step.id} data-teaching-step={step.id}>
        <h2>{step.title}</h2>{step.paragraphs.map((paragraph,index)=><p className="lead-copy" key={index}>{paragraph}</p>)}
        <div className={`teaching-forms ${step.itemIds.every(id=>!itemForLesson(id).meaning)?'kana-models':'word-models'}`}>{step.itemIds.map(id=>{const item=itemForLesson(id);return <article className="first-form" key={id}><span lang="ja">{item.form}</span><strong lang="ja-Latn">{item.reading}</strong>{item.meaning&&meaningShown(id)&&<h3>{item.meaning}</h3>}<TeachingAudio itemId={id} access={access}/></article>;})}</div>
        {step.examples&&step.examples.length>0&&<div className="teaching-examples">{step.examples.map(example=>{const item=itemForLesson(example.itemId);return <article key={example.id}><h3><span lang="ja">{item.form}</span>{item.meaning&&meaningShown(item.id)&&<span> · {item.meaning}</span>}</h3><p>{example.context}</p>{example.segments&&<p className="teaching-segments" lang="ja">{example.segments.join(' + ')} → {item.form}</p>}{example.note&&<p className="small text-secondary">{example.note}</p>}</article>;})}</div>}
      </div>
      <div className="lesson-footer teaching-actions"><button type="button" className="btn btn-outline-secondary" disabled={index===0} onClick={onPrevious}><ArrowLeft size={16}/>Anterior</button><button ref={primary} data-primary-action type="button" className="btn btn-primary" onClick={()=>onContinue(plan)}>{last?(canPractice?'Empezar práctica':'Revisar requisitos'):'Continuar explicación'}<ArrowRight size={18}/></button></div>
      <p className="small text-secondary">Puedes continuar con Enter desde el botón. Pausar conserva este paso. Ver modelos no registra aciertos.</p>
    </Card><div className="context-stack">
      <Card title="Esta actividad">{coverUsable&&<img className="teaching-activity-art" src={courseArt(lesson.coverMediaId!)} alt={courseArtAlt(lesson.coverMediaId!)} width="320" height="220"/>}<h3>{lesson.title}</h3><p>{coverUsable?'Imagen relacionada con el contenido de esta actividad.':'Portada pendiente; no hay una imagen asignada.'}</p></Card><Card title="Qué practicarás"><p>{modalities.map(modality=>modalityLabels[modality]).join(' · ')}</p><p>La lectura, el significado y la forma escrita se preguntan según la consigna de cada actividad.</p><div className="beginner-teaching-note"><BookOpen size={19}/><p>{payload?.lessonContent.note??''}</p></div><p className="small text-secondary">Audio de modelo, habla y escritura manual no se acreditan por responder estas preguntas.</p></Card>
      <Card title="De la explicación a la respuesta"><ol className="teaching-sequence"><li>Observa modelos y ejemplos.</li><li>Practica alguna respuesta con apoyo.</li><li>Responde con las ayudas ocultas.</li><li>Recupera de nuevo en los repasos.</li></ol><p className="small text-secondary">Un acierto inmediato no demuestra retención futura. Las pistas y correcciones se registran aparte.</p><details><summary>Fuentes de esta explicación</summary><ul>{plan.sourceRefs.map(source=><li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul><p>Material en borrador, pendiente de revisión humana.</p></details></Card>
      <Card title="Actividades del recorrido"><ol className="teaching-sequence">{learningPathLessonIds.map(id=>lessons.find(candidate=>candidate.id===id)).filter((candidate):candidate is Lesson=>!!candidate).map(candidate=><li key={candidate.id}>{candidate.title}{candidate.id===lesson.id?' · Estás aquí':''}</li>)}</ol><a className="text-link" href="#curso">Ver unidades y requisitos<ArrowRight size={16}/></a></Card>
    </div></div>
  </>;
}
