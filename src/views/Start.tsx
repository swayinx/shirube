import { ArrowUpRight, ArrowRight, BookOpen } from 'lucide-react';
import { units } from '../learning/content';
import { nextIntroducedStudyRoute } from '../learning/study-contract';
import type { Snapshot } from '../learning/engine';

const phaseName = { explanation:'Antes de practicar', guided:'Con apoyo', independent:'Sin ayuda', complete:'Recorrido terminado' };
export default function Start({state,due,onContinue,onNext,onBrowse,onReviews,onRepeat,onSamples,pending}:{state:Snapshot;due:number;onContinue:()=>void;onNext:(id:string)=>void;onBrowse:()=>void;onReviews:()=>void;onRepeat:(id:string)=>void;onSamples:()=>void;pending:boolean}) {
  const unit=units.find(u=>u.id===state.session.unitId)!;
  const nextRoute=state.session.phase==='complete'&&!state.session.reviewQuestionId?nextIntroducedStudyRoute(unit.id):undefined;
  const isComplete=state.session.phase==='complete'&&!state.session.reviewQuestionId;
  const mainAction=nextRoute
    ? {label:'Seguir estudiando',run:()=>onNext(nextRoute.nextUnitId)}
    : isComplete
      ? {label:'Volver a practicar',run:()=>onRepeat(unit.id)}
      : {label:state.session.reviewQuestionId?'Continuar mi repaso':state.session.phase==='explanation'?'Estudiar':'Continuar',run:onContinue};
  const signs=unit.id==='p1.kana'?['あ','い','う','え','お']:unit.id==='p1.kana-palabras'?['いえ','あお']:unit.id==='p1.lexico'?['水']:unit.id==='p1.lectura'?['返','却']:['お','茶'];
  return <section className="start">
    <div className="intro"><p className="eyebrow">TU ESPACIO PARA APRENDER JAPONÉS</p><h1>Un paso más. <br/><em>Una nueva forma</em> <br/>de entender.</h1><p className="intro-copy">Lee, escribe y encuentra sentido a lo que aprendes. <br/>Continúa desde donde lo dejaste, a tu ritmo.</p></div>
    <section className="continue-card" aria-labelledby="continue-title"><div className="card-top"><span className="tag">{state.session.reviewQuestionId?'TU REPASO EN CURSO':'TU BLOQUE ACTUAL'}</span><span className="small-label">{phaseName[state.session.phase]}</span></div><div className="kana-art" lang="ja" aria-hidden="true">{signs.map((sign,i)=><span key={i}>{sign}</span>)}</div><div className="continue-bottom"><p className="eyebrow">{unit.family} · {unit.modality==='lectura'?'Lectura':unit.modality==='escucha'?'Escucha':'Escritura'}</p><h2 id="continue-title">{unit.title}</h2><p>{state.session.reviewQuestionId?'Tu bloque anterior sigue guardado. Puedes volver a él desde Repasos.':nextRoute?'Las vocales están completas. Aprende dos palabras breves usando lo que acabas de practicar.':isComplete?'La muestra terminó. Puedes volver a practicar sin perder tus intentos.':'Explicación, práctica y una oportunidad de responder por tu cuenta.'}</p><button className="primary" disabled={pending} onClick={mainAction.run}>{mainAction.label}<ArrowRight size={19}/></button></div></section>
    <div className="start-secondary"><section className="review-preview"><span className="section-icon"><BookOpen size={21}/></span><div><h2>Volver a recordar</h2><p>{due ? `${due} objetivos pendientes de repaso en este piloto.` : 'No tienes repasos pendientes ahora.'}</p></div><button className="icon-button" aria-label="Consultar repasos" onClick={onReviews}><ArrowUpRight size={23}/></button></section><section className="course-preview"><p className="eyebrow">EL MAPA, A TU ALCANCE</p><h2>Desde los primeros signos<br/>hasta los matices.</h2><div className="levels" aria-label="Bandas editoriales">{['Fundamentos','N5','N4','N3','N2','N1'].map(l=><span key={l}>{l}</span>)}</div><button className="text-button" onClick={onBrowse}>Explorar el temario de referencia <ArrowUpRight size={18}/></button></section></div>
    <section className="sample-preview"><div className="section-heading"><div><p className="eyebrow">PRÁCTICA Y EVIDENCIA</p><h2>Más opciones</h2></div><span className="draft-label">Muestras en borrador</span></div><button className="text-button" disabled={pending} onClick={onSamples}>Explorar las muestras del motor <ArrowRight size={16}/></button><p className="small-label">Abrir otra muestra puede reiniciar el recorrido activo; los intentos se conservan.</p></section>
    <p className="pilot-note">Tu espacio se guarda localmente. Las muestras y los dos audios son borradores sin revisión humana; el temario completo es una referencia, no un curso disponible.</p>
  </section>;
}
