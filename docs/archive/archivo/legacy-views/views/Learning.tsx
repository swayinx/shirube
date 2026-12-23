import { useEffect, useRef, useState } from 'react';
import { questionFor } from '../learning/content';
import type { Attempt } from '../learning/engine';
import { AttemptConditions, describeObjective, modalityLabel, outcomeLabel, RecordedDate } from './learning-display';

export default function Learning({events,onContinue}:{events:Attempt[];onContinue:()=>void}) {
  const title=useRef<HTMLHeadingElement>(null),filterControl=useRef<HTMLSelectElement>(null);
  const [filter,setFilter]=useState('all'),[modality,setModality]=useState('all');
  useEffect(()=>{title.current?.focus();},[]);
  const filtered=[...events].reverse().filter(e=>(modality==='all'||e.modality===modality)&&(filter==='all'||(filter==='pending'?e.outcome==='pending':e.assisted)));
  const groups=new Map<string,Attempt[]>();
  for(const e of filtered)groups.set(e.objective,[...(groups.get(e.objective)??[]),e]);
  const pending=events.filter(e=>e.outcome==='pending').length;
  return <section className="learning-page">
    <p className="eyebrow">TU CUADERNO DE PRÁCTICA</p><h1 ref={title} tabIndex={-1}>Mi aprendizaje</h1>
    <p className="learning-intro">Qué respondiste, en qué modalidad y con qué apoyo. Estos intentos describen tu práctica; no certifican dominio ni equivalen a completar un nivel.</p>
    <div className="learning-counts"><span><strong>{events.length}</strong> {events.length===1?'intento registrado':'intentos registrados'}</span><span><strong>{new Set(events.map(e=>e.objective)).size}</strong> {new Set(events.map(e=>e.objective)).size===1?'objetivo con intentos':'objetivos con intentos'}</span><span><strong>{pending}</strong> {pending===1?'respuesta pendiente':'respuestas pendientes'}</span></div>
    {pending>0&&<p className="pending-note">Hay respuestas sin dictamen humano. Se conservan tal como las enviaste y no cuentan como aciertos ni fallos de memoria. Este piloto todavía no permite resolver esa revisión.</p>}
    {!events.length?<div className="learning-empty"><h2>Tu cuaderno aún no tiene intentos</h2><p>Explorar el temario o escribir sin enviar no crea evidencia. Puedes continuar tu bloque y responder cuando estés listo.</p><button className="primary" onClick={onContinue}>Continuar mi bloque</button></div>:<>
      <div className="learning-filters"><label>Mostrar intentos<select ref={filterControl} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos los intentos</option><option value="pending">Respuestas pendientes</option><option value="assisted">Con apoyo</option></select></label><label>Modalidad<select value={modality} onChange={e=>setModality(e.target.value)}><option value="all">Todas las modalidades</option>{Object.entries(modalityLabel).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
      <p className="learning-note" role="status">{filtered.length} {filtered.length===1?'intento':'intentos'} en {groups.size} {groups.size===1?'objetivo':'objetivos'} en esta selección. El intento más reciente de cada objetivo aparece primero. Fechas en la zona horaria de este dispositivo.</p>
      {!filtered.length&&<div className="learning-empty"><h2>No hay intentos con estos filtros</h2><button className="text-button" onClick={()=>{setFilter('all');setModality('all');filterControl.current?.focus();}}>Restablecer filtros</button></div>}
      <div className="evidence-list">{[...groups].map(([objective,attempts])=>{const last=attempts[0],info=describeObjective(last.questionId);return <article className="evidence-card" key={objective} data-objective={objective}>
        <p className="learning-meta">{modalityLabel[last.modality]} · {info.unit.title}</p><h2>{info.title}</h2>
        <div className="evidence-heading"><p>Último intento de esta selección · <RecordedDate at={last.at}/></p><span className={`evidence-tag outcome-${last.outcome}`}>{outcomeLabel[last.outcome]}</span></div>
        <p className="response-label">Tu respuesta · {last.mode==='review'?'Repaso':'Estudio'}</p><blockquote className="recorded-response" lang={last.modality==='produccion_escrita'?'ja':undefined}>{last.outcome==='unknown'?'No lo sé':last.response}</blockquote>
        <AttemptConditions event={last}/>
        <details className="objective-history"><summary>Ver los {attempts.length} {attempts.length===1?'intento':'intentos'} de este objetivo en la selección</summary>
          <ol>{attempts.map(e=><li className="attempt-record" key={e.id}><p><RecordedDate at={e.at}/> · {e.mode==='review'?'Repaso':'Estudio'} · {outcomeLabel[e.outcome]}</p><p className="attempt-prompt">Actividad: {questionFor(e.questionId)!.prompt}</p><blockquote className="recorded-response" lang={e.modality==='produccion_escrita'?'ja':undefined}>{e.outcome==='unknown'?'No lo sé':e.response}</blockquote><AttemptConditions event={e}/><details className="attempt-technical"><summary>Datos técnicos del intento</summary><dl><dt>ID del intento</dt><dd>{e.id}</dd><dt>Objetivo / actividad</dt><dd>{e.objective} / {e.questionId}</dd><dt>Fecha guardada</dt><dd>{e.at}</dd><dt>Revisión de contenido</dt><dd>{e.contentRevision}</dd><dt>Evaluador / política</dt><dd>{e.evaluator} / {e.policy}</dd></dl></details></li>)}</ol>
        </details>
      </article>;})}</div>
    </>}
    <details className="learning-details"><summary>Cómo leer esta evidencia</summary><p>«Coincidencia reconocida» solo significa que la respuesta coincide con una variante del borrador. «Sin ayuda registrada» no garantiza una recuperación lograda. Un intento con apoyo o una repetición sin separación no acredita recuperación independiente.</p><p>El registro conserva si hubo apoyo, pero no distingue retrospectivamente guía de pista ni guarda la fecha individual de cada ayuda. No hay evidencia de habla o escritura manual a partir de estas respuestas por teclado. Todos los intentos pertenecen al piloto; las cinco muestras y sus audios siguen sin revisión competente.</p></details>
  </section>;
}
