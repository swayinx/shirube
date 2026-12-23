import { useEffect, useRef } from 'react';
import { units } from '../learning/content';
import { dueReviews, memoryFrom, POLICY, type Snapshot } from '../learning/engine';
import { describeObjective, modalityLabel, RecordedDate } from './learning-display';

export default function Reviews({state,pending,onReview,onContinue,onReturn,onBrowse}:{state:Snapshot;pending:boolean;onReview:(id:string)=>void;onContinue:()=>void;onReturn:()=>void;onBrowse:()=>void}) {
  const title=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{title.current?.focus();},[]);
  const now=new Date();
  const due=dueReviews(state.events,now);
  const upcoming=memoryFrom(state.events).filter(m=>Date.parse(m.due)>now.getTime()).sort((a,b)=>a.due.localeCompare(b.due)||a.objective.localeCompare(b.objective));
  const active=state.session.reviewQuestionId;
  const paused=units.find(u=>u.id===state.resume?.unitId);
  return <section className="learning-page">
    <p className="eyebrow">VOLVER A RECORDAR</p>
    <h1 ref={title} tabIndex={-1}>Repasos</h1>
    <p className="learning-intro">Un objetivo cada vez. Puedes recuperar lo aprendido y después volver a tu bloque, con la respuesta que dejaste guardada.</p>
    <div className="learning-counts"><span><strong>{due.length}</strong> {due.length===1?'pendiente ahora':'pendientes ahora'}</span><span><strong>{upcoming.length}</strong> {upcoming.length===1?'próximo':'próximos'}</span></div>
    {active&&<section className="review-current" aria-labelledby="active-review-title">
      <p className="eyebrow">REPASO EN CURSO</p><h2 id="active-review-title">{describeObjective(active).title}</h2>
      <p>{modalityLabel[describeObjective(active).unit.modality]} · {state.session.feedback?'Respuesta enviada; puedes consultar la corrección.':'Respuesta aún sin enviar.'}</p>
      {paused&&<p>Bloque pausado: <strong>{paused.title}</strong>. Su respuesta y sus ayudas se conservan.</p>}
      <div className="actions"><button className="primary" onClick={onContinue}>Continuar mi repaso</button>{paused&&<button disabled={pending} onClick={onReturn}>Volver a mi bloque</button>}</div>
      {paused&&<p className="learning-note">Volver al bloque conserva los intentos enviados. El texto sin enviar de este repaso se descarta.</p>}
    </section>}
    <section className="review-section" aria-labelledby="due-title"><div className="section-heading"><h2 id="due-title">Pendientes ahora</h2><span className="small-label">Según la fecha de este equipo</span></div>
      {!due.length ? <div className="learning-empty"><h3>No hay repasos pendientes ahora</h3><p>{upcoming.length?'Tus siguientes fechas están más abajo. Puedes continuar tu bloque.':'Aparecerán cuando registres intentos que permitan programarlos. Leer el temario o consultar una ayuda no crea un repaso.'}</p><button className="text-button" onClick={onContinue}>{active?'Continuar mi repaso':'Continuar mi bloque'}</button><button className="text-button" onClick={onBrowse}>Explorar el curso</button></div>
        : <div className="review-list">{due.map(m=>{const info=describeObjective(m.questionId);return <article className="review-item" key={m.objective} data-objective={m.objective}>
          <div><p className="learning-meta">{modalityLabel[info.unit.modality]} · {info.unit.title}</p><h3>{info.title}</h3><p className="review-date">Pendiente desde <RecordedDate at={m.due}/></p></div>
          <button className="primary" disabled={pending||!!active} onClick={()=>onReview(m.questionId)} aria-label={`Repasar: ${info.title}`}>{active?'Hay un repaso en curso':'Repasar ahora'}</button>
        </article>;})}</div>}
      {due.length>0&&!active&&<p className="learning-note">Al empezar, tu bloque actual queda pausado y guardado. Si acabas de consultar la solución de este objetivo, intercala otro antes de volver a comprobarlo.</p>}
    </section>
    <section className="review-section" aria-labelledby="upcoming-title"><div className="section-heading"><h2 id="upcoming-title">Próximos</h2><span className="small-label">Fechas de repaso, sin cuenta regresiva</span></div>
      {!upcoming.length?<p className="learning-note">No hay próximas fechas programadas.</p>:<div className="review-list">{upcoming.map(m=>{const info=describeObjective(m.questionId);return <article className="review-item" key={m.objective} data-objective={m.objective}><div><p className="learning-meta">{modalityLabel[info.unit.modality]} · {info.unit.title}</p><h3>{info.title}</h3><p className="review-date">Programado para <RecordedDate at={m.due}/></p></div><span className="evidence-tag">Más adelante</span></article>;})}</div>}
    </section>
    <details className="learning-details"><summary>Cómo se programan estos repasos</summary><p>Política provisional del piloto: 1, 3, 7 y 14 días tras coincidencias reconocidas en intentos independientes. Fallos y «No lo sé» sin ayuda ni repetición quedan pendientes de inmediato; nunca son aciertos. Las ayudas, correcciones, respuestas pendientes y horas dudosas no actualizan memoria. Repetir estudio tras una adquisición previa no sustituye un repaso.</p><p>Se conserva <code>{POLICY}</code>. No es FSRS, una estimación calibrada de recuerdo ni una medida de dominio. Fechas en la zona horaria de este dispositivo; se recalculan al entrar en esta pantalla.</p></details>
    <p className="learning-note">Muestras y audios en borrador, sin revisión competente. Esta cola no representa todo el curso.</p>
  </section>;
}
