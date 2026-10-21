import {useState} from 'react';
import {ArrowRight,RotateCcw} from 'lucide-react';
import {didacticUnits,lessons} from '../src/course/catalog-runtime';
import {reviewOverview,type ReviewGroup} from '../src/course/reviews';
import type {Session} from '../src/course/session';
import type {CourseAccess} from '../src/course/eligibility';
import {Card,Title} from './layout';

type Props={session:Session;access:CourseAccess['access'];onStart:(group:ReviewGroup)=>void;onResume:(lessonId:string)=>void;onContinueCourse:()=>void};
export default function ReviewHub({session,access,onStart,onResume,onContinueCourse}:Props){
  const [unitId,setUnitId]=useState('');
  const overview=reviewOverview(session,{access,now:new Date(),...(unitId?{unitId}:{})});
  const due=unitId?overview.due[0]:overview.mixedDue;
  const available=unitId?overview.available[0]:overview.mixedAvailable;
  const active=lessons[session.lessonIndex];
  const paused=session.started&&session.phase!=='complete'&&active.review?active.id:session.pausedActivities?.find(checkpoint=>lessons.find(lesson=>lesson.id===checkpoint.lessonId)?.review)?.lessonId;
  const count=(groups:ReviewGroup[])=>groups.reduce((n,group)=>n+group.taskIds.length,0);
  const empty=!due&&!available;
  return <>
    <Title label="REPASOS" title="Recupera lo que viste."/>
    <Card className="review-overview review-hub">
      <label className="review-unit-select">Qué quieres repasar<select className="form-select" value={unitId} onChange={e=>setUnitId(e.target.value)}><option value="">Mezclar unidades</option>{didacticUnits.map(unit=><option key={unit.id} value={unit.id}>{unit.title}</option>)}</select></label>
      <dl className="review-overview-counts"><div><dt>Fallos u omisiones por recuperar</dt><dd>{count(overview.due)}</dd></div><div><dt>Disponibles para practicar</dt><dd>{count(overview.available)}</dd></div></dl>
      {paused&&<button data-primary-action className="btn btn-primary" onClick={()=>onResume(paused)}>Retomar repaso pausado<ArrowRight size={16}/></button>}
      {empty?<><h2>Aún no hay preguntas disponibles.</h2><p>Primero presenta sus contenidos y recupera sus bases. Puedes continuar tu recorrido.</p><button data-primary-action className="btn btn-primary" onClick={onContinueCourse}>Continuar recorrido<ArrowRight size={16}/></button></>:<>
        <div className="review-overview-actions">{due&&<button data-primary-action={!paused||undefined} className="btn btn-primary" onClick={()=>onStart(due)}><RotateCcw size={16}/>Recuperar pendientes ({due.taskIds.length})</button>}{available&&<button data-primary-action={!paused&&!due||undefined} className={`btn ${due?'btn-outline-secondary':'btn-primary'}`} onClick={()=>onStart(available)}>Practicar disponibles ({available.taskIds.length})<ArrowRight size={16}/></button>}</div>
        <p className="review-overview-note">Preguntas ya presentadas, según sus requisitos. Las pistas y correcciones quedan como apoyo.</p>
      </>}
      <p className="review-overview-note">Los pendientes vienen de tus respuestas. Esta cola aún no programa repasos espaciados ni estima cuánto recordarás.</p>
      <a className="text-link" href="#historial">Ver mis intentos<ArrowRight size={14}/></a>
    </Card>
  </>;
}
