import { Check } from 'lucide-react';
import type { CourseRoute } from '../src/course/route';
import { courseArt, courseArtAlt } from './course-art';
import { mediaUsable } from '../src/course/media';

export default function UnitCards({route,descriptions,selectedLessonId,onSelectLesson}:{route:CourseRoute;descriptions?:Record<string,string>;selectedLessonId?:string;onSelectLesson:(id:string)=>void}) {
  return <div className="unit-grid beginner-units real-units" aria-label="Unidades didácticas">{route.units.map(({unit,progress,access,editorialStatus},index)=>{
    const selected=unit.lessons.includes(selectedLessonId??'');
    const target=progress.activeLessonId??progress.pausedLessonIds[0]??unit.lessons.find(id=>!progress.completedLessonIds.includes(id))??unit.lessons[0];
    const state=progress.state==='completed'?'Tramos recorridos':progress.state==='in-progress'?'En curso':access.state==='available'?'Puedes empezar':'Requisitos pendientes';
    const coverId=unit.cover.mediaId;
    const coverAvailable=coverId&&mediaUsable(coverId,{purpose:'course-cover',access:route.access}).usable;
    return <a href="#curso" className={`card unit-card ${selected?'selected-unit':''}`} key={unit.id} data-cover={unit.coverTone} onClick={()=>onSelectLesson(target)} aria-label={`Ver unidad ${index+1}: ${unit.title}`} aria-current={selected?'true':undefined}>
      <div className="unit-picture">{coverAvailable?<img className="unit-art" src={courseArt(coverId!)} alt={courseArtAlt(coverId!)} width="320" height="220"/>:<span className="visually-hidden">Portada pendiente; sin imagen asignada</span>}<span className="unit-code">{String(index+1).padStart(2,'0')} · UNIDAD</span></div>
      <div className="unit-caption"><h2>{unit.title}</h2><p aria-busy={!descriptions}>{descriptions?.[unit.id]??(descriptions?'Descripción no disponible.':'Cargando descripción…')}</p><span className={`beginner-status ${progress.state==='completed'?'done':progress.state==='in-progress'?'active':''}`}>{progress.state==='completed'?<Check size={13}/>:progress.state==='in-progress'?<span className="status-dot"/>:null}{state}</span><small className="unit-editorial-state">{editorialStatus==='draft'?'Borrador':'Revisado'} · {progress.completedLessonIds.length}/{unit.lessons.length} tramos recorridos</small></div>
    </a>;
  })}</div>;
}
