import { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import index from '../src/generated/curriculum-index.json';
import { didacticUnits } from '../src/course/catalog-runtime';
import {levelLabel as bandLabel,unitReviewLabels} from '../src/course/labels';
import type {CourseRoute} from '../src/course/route';

type Chapter={id:string;title:string;body:string;source:string;subtopics:string[]};
const chapters=import.meta.glob<{default:Chapter}>('../src/generated/chapters/*.json');
const bands=[...new Set(index.map(chapter=>chapter.level))];
const relatedUnits=(id:string)=>didacticUnits.filter(unit=>unit.parts.some(part=>part.editorialId===id||part.editorialId.startsWith(`${id}.`)));

export default function EditorialMap({initialTopicId,initialBand,route,onSelectLesson}:{initialTopicId:string|null;initialBand?:string;route?:CourseRoute;onSelectLesson:(id:string)=>void}) {
  const [band,setBand]=useState(bands.includes(initialBand??'')?initialBand!:bands[0]);
  const [search,setSearch]=useState('');
  const [chapter,setChapter]=useState<Chapter|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const request=useRef(0);
  const title=useRef<HTMLHeadingElement>(null);
  const matches=index.filter(chapter=>chapter.level===band&&`${chapter.id} ${chapter.title}`.toLocaleLowerCase('es').includes(search.trim().toLocaleLowerCase('es')));
  async function open(id:string) {
    const token=++request.current;setLoading(true);setError('');setChapter(null);
    try {
      const key=Object.keys(chapters).find(key=>key.endsWith(`/${id}.json`));
      if(!key)throw new Error('Referencia no encontrada.');
      const loaded=await chapters[key]();
      if(request.current===token)setChapter(loaded.default);
    } catch {if(request.current===token)setError('No se pudo cargar la referencia. Puedes volver a abrirla; tu aprendizaje se conserva.');}
    finally {if(request.current===token)setLoading(false);}
  }
  useEffect(()=>{if(initialTopicId){const id=initialTopicId.split('.').slice(0,2).join('.');setBand(id.split('.')[0]);void open(id);}},[initialTopicId]);
  useEffect(()=>{if(chapter)title.current?.focus();},[chapter]);
  useEffect(()=>()=>{request.current++;},[]);
  const related=chapter?relatedUnits(chapter.id):[];
  const levelUnits=route?.units.filter(entry=>entry.unit.editorialIds.some(id=>id.split('.')[0]===band))??[];
  const ready=levelUnits.flatMap(entry=>entry.lessons).filter(lesson=>lesson.access.eligible).length;
  const reviewed=levelUnits.flatMap(entry=>entry.lessons).filter(lesson=>lesson.editorialStatus==='published').length;
  return <section className="editorial-map" aria-label="Temario de referencia">
    <p className="small text-secondary">{index.length} capítulos · {index.reduce((sum,chapter)=>sum+chapter.subtopicCount,0)} subtemas catalogados. Las bandas JLPT son organización editorial, no una lista oficial de requisitos.</p>
    <div className="editorial-controls"><label>Nivel o tema<select className="form-select" value={band} onChange={event=>{request.current++;setBand(event.target.value);setChapter(null);setSearch('');setLoading(false);setError('');}}>{bands.map(band=><option value={band} key={band}>{bandLabel(band)}</option>)}</select></label><label>Buscar capítulo<input className="form-control" type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Título o referencia"/></label></div>
    <p className="evidence-note" data-level-status>{levelUnits.length} unidades vinculadas · {reviewed} actividades revisadas · {ready} disponibles{route?.access==='preview'?' en vista previa':''}. Estos conteos no completan el nivel.</p>
    <p role="status">{loading?'Cargando referencia…':`${matches.length} capítulos en ${bandLabel(band)}`}</p>
    {error&&<p role="alert">{error}</p>}
    {chapter?<article className="editorial-chapter"><button className="btn btn-link" onClick={()=>{request.current++;setChapter(null);setError('');}}>Volver a capítulos de {bandLabel(band)}</button><h3 ref={title} tabIndex={-1}>{chapter.id} · {chapter.title}</h3><p>Referencia editorial. Consultarla no registra una presentación ni un intento.</p><div className="editorial-body"><Markdown remarkPlugins={[remarkGfm]} components={{a:({children})=><span>{children}</span>,table:({children})=><div className="editorial-table"><table>{children}</table></div>}}>{chapter.body}</Markdown></div>{related.length>0&&<section><h4>Unidades relacionadas en desarrollo</h4>{related.map(unit=>{const entry=route?.units.find(entry=>entry.unit.id===unit.id);return <div className="editorial-unit-status" key={unit.id}><button className="btn btn-outline-secondary" onClick={()=>onSelectLesson(unit.lessons[0])}>{unit.title}</button><p className="small text-secondary">{unitReviewLabels[unit.review.status]} · {unit.parts.filter(part=>part.status==='implemented').length} partes implementadas · {unit.parts.filter(part=>part.status==='partial').length} parciales · {entry?.access.state==='available'?(route?.access==='preview'?'Hay actividades disponibles en vista previa':'Hay actividades disponibles'):'Espera requisitos o revisión'}.</p></div>;})}<p className="small text-secondary">Cada unidad declara qué parte enseña; la asociación no cubre todo el capítulo.</p></section>}</article>:<div className="editorial-chapter-list">{matches.map(chapter=><button type="button" className="route-lesson" key={chapter.id} onClick={()=>void open(chapter.id)} disabled={loading}><span><strong>{chapter.id} · {chapter.title}</strong><small>{chapter.subtopicCount} subtemas · {relatedUnits(chapter.id).length?'Catalogado · consulta las unidades vinculadas':'Solo catalogado'}</small></span></button>)}{matches.length===0&&<p>No hay coincidencias. <button className="btn btn-link" onClick={()=>setSearch('')}>Limpiar búsqueda</button></p>}</div>}
  </section>;
}
