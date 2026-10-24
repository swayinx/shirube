import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { learningPathLessonIds, lessons, objectives, type Lesson } from '../src/course/catalog-runtime';
import type { Session } from '../src/course/session';
import { loadLessonPayload, requireLessonPayload, type LessonPayload } from '../src/course/lesson-payload-contract';
import type { TeachingPlan } from '../src/course/teaching';
import type { MediaAccess } from '../src/course/media';
import { modalityLabels } from '../src/course/overview';
import { Card, Title } from './layout';
import TeachingAudio from './teaching-audio';

type IntroductionProps = { session:Session;lesson:Lesson;access:MediaAccess;canPractice:boolean;onContinue:(verifiedPlan?:TeachingPlan)=>void;onPrevious:()=>void };

export function StudyIntroductionView({session,lesson,access,canPractice,onContinue,onPrevious,payload,plan}:{
  payload:LessonPayload;plan:TeachingPlan;
}&IntroductionProps) {
  const index=session.introStepId?plan.steps.findIndex(step=>step.id===session.introStepId):0;
  const step=plan.steps[index];
  const primary=useRef<HTMLButtonElement>(null);
  useEffect(()=>{primary.current?.focus({preventScroll:true});window.scrollTo(0,0);},[step?.id]);
  if(!step)return <><Title label="ESTUDIO" title="Explicación pendiente."/><Card><p>Esta actividad necesita su explicación antes de empezar. Tu progreso se conserva.</p><a className="btn btn-outline-secondary" href="#curso">Ver el recorrido</a></Card></>;
  const last=index===plan.steps.length-1;
  const modalities=[...new Set(objectives.filter(objective=>lesson.introducedObjectiveIds.includes(objective.id)).map(objective=>objective.modality))];
  const shownObjectives=new Set(plan.steps.filter(candidate=>candidate.id===step.id||session.viewedTeachingStepIds?.includes(candidate.id)).flatMap(candidate=>candidate.introducedObjectiveIds));
  const meaningShown=(itemId:string)=>objectives.some(objective=>objective.itemId===itemId&&objective.dimension==='lexical-meaning-retrieval'&&shownObjectives.has(objective.id));
  const itemForPayload=(id:string)=>payload.items.find(item=>item.id===id)!;
  const activityNote=payload.lessonContent.note;
  return <>
    <Title label={lesson.reference} title={lesson.title}><a className="text-link" href="#inicio"><ArrowLeft size={16}/>Pausar</a></Title>
    <div className="study-layout compact-study"><Card className="beginner-lesson teaching-lesson">
      {session.teachingRevisionPending&&<p role="status">Actualizamos esta explicación. Revísala para seguir donde estabas.</p>}
      <div className="teaching-step-heading"><span className="badge bg-teal-lt">Aprende · {index+1}/{plan.steps.length}</span><span>Explicación y modelos</span></div>
      {plan.steps.length>1&&<progress aria-label="Pasos de la explicación" value={index+1} max={plan.steps.length}/>}
      <div key={step.id} data-teaching-step={step.id}>
        <h2>{step.title}</h2>{step.paragraphs.map((paragraph,index)=><p className="lead-copy" key={index}>{paragraph}</p>)}
        <div className={`teaching-forms ${step.itemIds.every(id=>!itemForPayload(id).meaning)?'kana-models':'word-models'}`}>{step.itemIds.map(id=>{const item=itemForPayload(id);return <article className="first-form" key={id}><span lang="ja">{item.form}</span><strong lang="ja-Latn">{item.reading}</strong>{item.meaning&&meaningShown(id)&&<h3>{item.meaning}</h3>}<TeachingAudio itemId={id} access={access} hideUnavailable/></article>;})}</div>
        {step.examples&&step.examples.length>0&&<div className="teaching-examples">{step.examples.map(example=>{const item=itemForPayload(example.itemId);return <article key={example.id}><h3><span lang="ja">{item.form}</span>{item.meaning&&meaningShown(item.id)&&<span> · {item.meaning}</span>}</h3><p>{example.context}</p>{example.segments&&<p className="teaching-segments" lang="ja">{example.segments.join(' + ')} → {item.form}</p>}{example.note&&<p className="small text-secondary">{example.note}</p>}</article>;})}</div>}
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

export default function StudyIntroduction(props:IntroductionProps) {
  const [attempt,setAttempt]=useState(0);
  const [result,setResult]=useState<{lessonId:string;payload:LessonPayload}|{lessonId:string;error:'load'|'plan'|'item'}>();
  useEffect(()=>{
    let active=true;
    setResult(undefined);
    loadLessonPayload(props.lesson.id).then(value=>{
      const payload=requireLessonPayload(value,props.lesson.id);
      const plan=payload.teachingPlan;
      if(!plan){if(active)setResult({lessonId:props.lesson.id,error:'plan'});return;}
      const needed=plan.steps.flatMap(step=>[...step.itemIds,...(step.examples??[]).map(example=>example.itemId)]);
      if(needed.some(id=>!payload.items.some(item=>item.id===id))){if(active)setResult({lessonId:props.lesson.id,error:'item'});return;}
      if(active)setResult({lessonId:props.lesson.id,payload});
    }).catch(()=>{if(active)setResult({lessonId:props.lesson.id,error:'load'});});
    return()=>{active=false;};
  },[props.lesson.id,attempt]);
  const current=result?.lessonId===props.lesson.id?result:undefined;
  if(!current)return <><Title label="ESTUDIO" title="Cargando explicación…"/><Card><p>Se está verificando el contenido de esta actividad.</p></Card></>;
  if('error'in current){
    const copy=current.error==='plan'?'El payload verificado no contiene la explicación requerida.':current.error==='item'?'Falta un modelo en el payload verificado de esta actividad.':'No se pudo verificar el payload de esta actividad.';
    return <><Title label="ESTUDIO" title="No se puede iniciar esta actividad."/><Card><p>{copy} Tu progreso se conserva.</p><button className="btn btn-outline-secondary" type="button" onClick={()=>setAttempt(value=>value+1)}>Reintentar carga</button></Card></>;
  }
  return <StudyIntroductionView {...props} payload={current.payload} plan={current.payload.teachingPlan!}/>;
}
