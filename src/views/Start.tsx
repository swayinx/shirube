import { ArrowRight } from 'lucide-react';
import { units } from '../learning/content';
import { nextIntroducedStudyRoute } from '../learning/study-contract';
import type { Snapshot } from '../learning/engine';

export default function Start({state,onContinue,onNext,onRepeat,onBeginVowels,pending}:{state:Snapshot;onContinue:()=>void;onNext:(id:string)=>void;onRepeat:(id:string)=>void;onBeginVowels:()=>void;pending:boolean}) {
  const session=state.session;
  const unit=units.find(u=>u.id===session.unitId)!;
  const nextRoute=session.phase==='complete'&&!session.reviewQuestionId?nextIntroducedStudyRoute(unit.id):undefined;
  const initial=unit.id==='p1.kana'&&session.phase==='explanation'&&state.events.length===0&&!state.resume;
  const complete=session.phase==='complete'&&!session.reviewQuestionId;
  const mainAction=nextRoute
    ? {label:'Seguir con la siguiente actividad',run:()=>onNext(nextRoute.nextUnitId)}
    : complete
      ? {label:'Volver a practicar',run:()=>onRepeat(unit.id)}
      : {label:session.reviewQuestionId?'Continuar mi repaso':session.phase==='explanation'?'Estudiar':'Continuar',run:onContinue};
  let description:string;
  if(initial) description='Conoce las cinco vocales del hiragana; primero verás cómo se leen.';
  else if(nextRoute) description='Terminaste esta práctica. La siguiente actividad introduce dos palabras para escribir en hiragana.';
  else if(complete) description='Terminaste esta práctica de prueba. Puedes volver a practicarla; tus intentos se conservan.';
  else if(session.reviewQuestionId) description='Tu repaso está en curso. El bloque que pausaste permanece guardado.';
  else if(unit.id==='p1.kana') description='Continúa con la práctica de las vocales. Tu respuesta y tus intentos se guardan en este navegador.';
  else description=`Retoma «${unit.title}» donde lo dejaste. Tu respuesta y tus intentos se conservan.`;

  return <section className="start">
    <article className="continue-card">
      <p className="material-status">Material de prueba · revisión pendiente</p>
      <h1>{nextRoute?units.find(u=>u.id===nextRoute.nextUnitId)?.title:unit.title}</h1>
      <p>{description}</p>
      <div className="home-actions">
        <button className="primary" disabled={pending} onClick={mainAction.run}>{mainAction.label}<ArrowRight size={18}/></button>
        {unit.id!=='p1.kana'&&<button className="secondary" disabled={pending} onClick={onBeginVowels}>Empezar por las vocales</button>}
      </div>
    </article>
  </section>;
}
