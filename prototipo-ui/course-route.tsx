import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, CircleHelp, RotateCcw } from 'lucide-react';
import { lessons, loadCourseDescriptions, loadUnitNotes, type UnitRuntimeNotes } from '../src/course/catalog-runtime';
import type { CourseRoute, RouteLesson } from '../src/course/route';
import type { Session } from '../src/course/session';
import { prerequisiteDetails } from '../src/course/overview';
import { Card, Title } from './layout';
import UnitCards from './unit-cards';
import { courseArt, courseArtAlt } from './course-art';
import { mediaUsable } from '../src/course/media';
import UnitEvidence from './unit-evidence';

const EditorialMap=lazy(()=>import('./editorial-map'));
const progressLabel={active:'Actividad actual',paused:'Pausada · puedes retomarla',completed:'Recorrido realizado','not-started':'Sin empezar'};
const partLabel={implemented:'Contenido inicial implementado',partial:'Cobertura parcial',planned:'Pendiente de desarrollar'};

export default function CourseRouteView({session,route,selectedLessonId,onSelectLesson,onOpenLesson}:{session:Session;route:CourseRoute;selectedLessonId:string;onSelectLesson:(id:string)=>void;onOpenLesson:(id:string)=>void}) {
  const selectedUnit=route.units.find(entry=>entry.unit.lessons.includes(selectedLessonId));
  const selected=selectedUnit?.lessons.find(lesson=>lesson.id===selectedLessonId)??route.reviews.find(lesson=>lesson.id===selectedLessonId)??route.units[0].lessons[0];
  const continued=route.units.flatMap(entry=>entry.lessons).find(lesson=>lesson.progress==='active'||lesson.progress==='paused')
    ?? route.units.flatMap(entry=>entry.lessons).find(lesson=>lesson.access.eligible)
    ?? selected;
  const continueAvailable=continued.access.eligible||continued.progress==='active'||continued.progress==='paused';
  const detail=useRef<HTMLHeadingElement>(null);
  const [editorial,setEditorial]=useState<{topicId:string;requestId:number}|null>(null);
  const [showEditorial,setShowEditorial]=useState(false);
  const [descriptions,setDescriptions]=useState<{units:Record<string,string>;lessons:Record<string,string>}>();
  const [unitNotes,setUnitNotes]=useState<{unitId:string;status:'loading'|'ready'|'error';notes?:UnitRuntimeNotes}>();
  const previous=useRef(selectedLessonId);
  useEffect(()=>{let active=true;void loadCourseDescriptions().then(value=>{if(active)setDescriptions(value);}).catch(()=>{if(active)setDescriptions({units:{},lessons:{}});});return()=>{active=false;};},[]);
  useEffect(()=>{
    const unitId=selectedUnit?.unit.id;
    if(!unitId){setUnitNotes(undefined);return;}
    let active=true;
    setUnitNotes({unitId,status:'loading'});
    void loadUnitNotes(unitId).then(notes=>{if(active)setUnitNotes({unitId,status:'ready',notes});}).catch(()=>{if(active)setUnitNotes({unitId,status:'error'});});
    return()=>{active=false;};
  },[selectedUnit?.unit.id]);
  useEffect(()=>{if(previous.current!==selectedLessonId){previous.current=selectedLessonId;detail.current?.focus();}},[selectedLessonId]);
  const selectEditorial=(id:string)=>{setEditorial(previous=>({topicId:id,requestId:(previous?.requestId??0)+1}));setShowEditorial(true);};
  const select=(id:string)=>{onSelectLesson(id);requestAnimationFrame(()=>detail.current?.focus());};
  const currentUnitNotes=unitNotes&&unitNotes.unitId===selectedUnit?.unit.id?unitNotes:undefined;
  const lessonDescription=(id:string)=>descriptions?.lessons[id]??(descriptions?'Descripción no disponible.':'Cargando descripción…');
  const unitDescription=(id:string)=>descriptions?.units[id]??(descriptions?'Descripción no disponible.':'Cargando descripción…');
  function activity(entry:RouteLesson) {
    const descriptionId=`lesson-description-${entry.id}`;
    return <button type="button" className={`route-lesson ${entry.id===selected.id?'selected-lesson':''}`} data-lesson-id={entry.id} aria-describedby={descriptionId} aria-pressed={entry.id===selected.id} onClick={()=>select(entry.id)} key={entry.id}>{selectedUnit?.unit.lessons.includes(entry.id)&&entry.coverMediaId&&mediaUsable(entry.coverMediaId,{purpose:'course-cover',access:route.access}).usable&&<img className="subunit-art" src={courseArt(entry.coverMediaId)} alt={courseArtAlt(entry.coverMediaId)} width="110" height="84"/>}<span><strong>{entry.title}</strong><small id={descriptionId} aria-busy={!descriptions}>{lessonDescription(entry.id)}</small><small>{progressLabel[entry.progress]} · {entry.access.eligible?(route.access==='preview'?'Disponible en vista previa':'Disponible'):'Espera requisitos o revisión'}</small></span><ArrowRight size={17}/></button>;
  }
  return <>
    <Title label="TU CURSO" title="Tu recorrido."/>
    <p className="beginner-course-lead">{route.units.length} unidades en desarrollo. Explora sus contenidos y retoma cada actividad desde donde la dejaste.</p>
    <button type="button" className="btn btn-primary course-continue" disabled={!continueAvailable} onClick={()=>onOpenLesson(continued.id)}>{continued.progress==='active'||continued.progress==='paused'?'Continuar actividad':'Continuar recorrido'}<ArrowRight size={16}/></button>
    <div className="catalog-layout route-catalog"><div>
      <UnitCards route={route} descriptions={descriptions?.units} selectedLessonId={selectedLessonId} onSelectLesson={select}/>
      <p className="demo-note"><CircleHelp size={16}/>Las unidades agrupan objetivos; recorrer sus tramos no acredita dominio ni completa todos los apartados del temario.</p>
      <Card title="Repasos entre unidades" className="route-reviews"><p>Recuperan contenidos ya presentados. Son actividades transversales.</p><div className="route-lesson-list">{route.reviews.map(activity)}</div></Card>
    </div><div className="route-detail-stack">
      <Card className="chapter-detail route-detail"><span className="eyebrow">{selectedUnit?'UNIDAD DIDÁCTICA':'REPASO DE SESIÓN'} · {selected.editorialStatus==='draft'?'BORRADOR':'REVISADO'}</span><h2 ref={detail} tabIndex={-1}>{selectedUnit?.unit.title??selected.title}</h2>
        <p aria-busy={!descriptions}>{selectedUnit?unitDescription(selectedUnit.unit.id):lessonDescription(selected.id)}</p>
        {selectedUnit&&<><h3>Actividades de esta unidad</h3><div className="route-lesson-list">{selectedUnit.lessons.map(activity)}</div></>}
        <section className="route-selected-activity" aria-label="Actividad seleccionada"><h3>{selected.title}</h3><p aria-busy={!descriptions}>{lessonDescription(selected.id)}</p>{lessons.find(lesson=>lesson.id===selected.id)?.intro&&<p>{lessons.find(lesson=>lesson.id===selected.id)?.intro}</p>}<p className="small text-secondary">{progressLabel[selected.progress]} · {route.access==='preview'?'Material en revisión, disponible para explorar.':'Acceso según revisión y requisitos.'}</p>
          {(selected.access.eligible||route.access==='preview'&&['active','paused'].includes(selected.progress))?<button data-primary-action className="btn btn-primary" onClick={()=>onOpenLesson(selected.id)}>{selected.progress==='active'||selected.progress==='paused'?'Retomar actividad':selected.progress==='completed'?'Volver a practicar':'Ver explicación'}<ArrowRight size={16}/></button>:<p role="status">{selected.access.reasons.join(' ')}</p>}
          {selected.access.missingPrerequisites.length>0&&<div className="course-prerequisites"><h3>Antes de esta actividad</h3><ul>{prerequisiteDetails(selected.access.missingPrerequisites).map(requirement=><li key={requirement.objectiveId}><span>{requirement.label}: <span lang="ja">{requirement.form}</span></span>{requirement.lessonId&&<button type="button" className="btn btn-link" onClick={()=>onSelectLesson(requirement.lessonId!)}>Revisar esta base</button>}</li>)}</ul><p className="small text-secondary">Se pide evidencia de estas bases por habilidad. No tienes que terminar un capítulo entero.</p></div>}
        </section>
        {selectedUnit&&<details className="route-parts"><summary>Subtemas y alcance de esta unidad</summary>{!currentUnitNotes||currentUnitNotes.status==='loading'?<p role="status">Cargando alcance…</p>:currentUnitNotes.status==='error'?<p role="alert">No se pudo cargar el alcance de la unidad.</p>:<ul>{selectedUnit.unit.parts.map(part=><li key={part.id}><button type="button" className="text-link" onClick={()=>selectEditorial(part.editorialId)}>Referencia {part.editorialId}<ArrowRight size={14}/></button><strong>{partLabel[part.status]}</strong><p>{currentUnitNotes.notes?.partScopes[part.id]??'Alcance no disponible.'}</p></li>)}</ul>}</details>}
      </Card>
      {selectedUnit&&<Card><UnitEvidence unitId={selectedUnit.unit.id} session={session}/></Card>}
      {!selectedUnit&&<Card title="Evidencia del repaso"><p>Sus respuestas se suman a los objetivos de sus unidades de origen. Pistas y correcciones siguen registradas como apoyo.</p><a className="text-link" href="#historial">Ver los intentos<RotateCcw size={15}/></a></Card>}
    </div></div>
    <Card title="El temario completo" className="route-editorial-map"><p>Consulta Fundamentos, N5–N1 y temas transversales. Cada capítulo es una referencia editorial; las unidades y actividades listas se muestran por separado.</p><button type="button" className="btn btn-outline-secondary" aria-expanded={showEditorial} onClick={()=>setShowEditorial(!showEditorial)}>{showEditorial?'Cerrar temario de referencia':'Explorar el temario'}<ArrowRight size={16}/></button>{showEditorial&&<Suspense fallback={<p role="status">Cargando temario…</p>}><EditorialMap key={editorial?.requestId??0} initialTopicId={editorial?.topicId??null} route={route} onSelectLesson={onSelectLesson}/></Suspense>}</Card>
  </>;
}
