import { useEffect, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { CourseRoute } from '../src/course/route';
import { loadedCourseLevels } from '../src/course/course-shards';
import { courseArt, courseArtAlt } from './course-art';
import { mediaUsable } from '../src/course/media';

export default function UnitCards({route,descriptions,selectedLessonId,onSelectLesson}:{route:CourseRoute;descriptions?:Record<string,string>;selectedLessonId?:string;onSelectLesson:(id:string)=>void}) {
  const selectedUnit=route.units.find(entry=>entry.unit.lessons.includes(selectedLessonId??''));
  const [openLevel,setOpenLevel]=useState(selectedUnit?.level??route.units[0]?.level??loadedCourseLevels[0]);
  useEffect(()=>{if(selectedUnit)setOpenLevel(selectedUnit.level);},[selectedUnit?.level]);
  const groups=loadedCourseLevels.map(level=>({level,units:route.units.filter(entry=>entry.level===level)})).filter(group=>group.units.length);
  return <div className="course-levels" aria-label="Unidades didácticas por nivel">{groups.map(({level,units})=><section className="course-level" key={level}>
    <h2><button type="button" className="course-level-toggle" aria-expanded={openLevel===level} aria-controls={`course-level-${level}`} onClick={()=>setOpenLevel(openLevel===level?'':level)}>{level}<span>{units.length} unidades</span><ChevronDown size={18} aria-hidden="true"/></button></h2>
    <div id={`course-level-${level}`} className="unit-grid beginner-units real-units" hidden={openLevel!==level}>{openLevel===level&&units.map(({unit,progress,access,editorialStatus},index)=>{
    const selected=unit.lessons.includes(selectedLessonId??'');
    const target=progress.activeLessonId??progress.pausedLessonIds[0]??unit.lessons.find(id=>!progress.completedLessonIds.includes(id))??unit.lessons[0];
    const state=progress.state==='completed'?'Tramos recorridos':progress.state==='in-progress'?'En curso':access.state==='available'?'Puedes empezar':'Requisitos pendientes';
    const coverId=unit.cover.mediaId;
    const coverAvailable=coverId&&mediaUsable(coverId,{purpose:'course-cover',access:route.access}).usable;
    return <a href="#curso" className={`card unit-card ${selected?'selected-unit':''}`} key={unit.id} data-cover={unit.coverTone} onClick={()=>onSelectLesson(target)} aria-label={`Ver unidad ${index+1}: ${unit.title}`} aria-current={selected?'true':undefined}>
      <div className="unit-picture">{coverAvailable?<img className="unit-art" src={courseArt(coverId!)} alt={courseArtAlt(coverId!)} width="320" height="220"/>:<span className="visually-hidden">Portada pendiente; sin imagen asignada</span>}<span className="unit-code">{String(index+1).padStart(2,'0')} · UNIDAD</span></div>
      <div className="unit-caption"><h3>{unit.title}</h3><p aria-busy={!descriptions}>{descriptions?.[unit.id]??(descriptions?'Descripción no disponible.':'Cargando descripción…')}</p><span className={`beginner-status ${progress.state==='completed'?'done':progress.state==='in-progress'?'active':''}`}>{progress.state==='completed'?<Check size={13}/>:progress.state==='in-progress'?<span className="status-dot"/>:null}{state}</span><small className="unit-editorial-state">{editorialStatus==='draft'?'Borrador':'Revisado'} · {progress.completedLessonIds.length}/{unit.lessons.length} tramos recorridos</small></div>
    </a>;
    })}</div>
  </section>)}</div>;
}
