import { ArrowRight } from 'lucide-react';
import { units } from '../learning/content';
import { nextIntroducedStudyRoute } from '../learning/study-contract';
import { progressForUnit, studyPresentationFor } from '../learning/study-presentation';
import type { Snapshot } from '../learning/engine';

export default function Start({state,onContinue,onNext,onRepeat,onBeginVowels,pending}:{state:Snapshot;onContinue:()=>void;onNext:(id:string)=>void;onRepeat:(id:string)=>void;onBeginVowels:()=>void;pending:boolean}) {
  const session=state.session;
  const unit=units.find(u=>u.id===session.unitId)!;
  const nextRoute=session.phase==='complete'&&!session.reviewQuestionId?nextIntroducedStudyRoute(unit.id):undefined;
  const initial=unit.id==='p1.kana'&&session.phase==='explanation'&&state.events.length===0&&!state.resume;
  const complete=session.phase==='complete'&&!session.reviewQuestionId;
  const targetUnit=units.find(candidate=>candidate.id===(nextRoute?.nextUnitId ?? unit.id))!;
  const presentation=studyPresentationFor(targetUnit.id);
  const progress=progressForUnit(targetUnit.id,state.events);
  const mainAction=nextRoute
    ? {label:'Aplicar en palabras',run:()=>onNext(nextRoute.nextUnitId)}
    : complete
      ? {label:'Volver a practicar',run:()=>onRepeat(unit.id)}
      : {label:session.reviewQuestionId?'Continuar repaso':session.phase==='explanation'?unit.id==='p1.kana'?'Aprender vocales':unit.id==='p1.kana-palabras'?'Aprender palabras':'Estudiar':'Continuar',run:onContinue};
  let description:string;
  if(initial) description='Conoce las cinco vocales del hiragana. Primero verás cómo se leen; después practicarás escribir su lectura con letras latinas.';
  else if(nextRoute) description='Terminaste esta práctica. Sigue con dos palabras breves para escribir en hiragana.';
  else if(complete) description='Terminaste esta práctica de prueba. Puedes volver a practicarla; tus intentos se conservan.';
  else if(session.reviewQuestionId) description='Tu repaso está en curso. El bloque que pausaste permanece guardado.';
  else if(session.phase==='explanation'&&unit.id==='p1.kana') description='Verás las cinco formas juntas y luego practicarás sus lecturas.';
  else if(session.phase==='explanation'&&unit.id==='p1.kana-palabras') description='Verás いえ (casa) y あお (azul) antes de escribirlas.';
  else if(session.phase==='explanation') description='La explicación de esta muestra está disponible antes de practicar.';
  else if(unit.id==='p1.kana') description='Continúa con la práctica de las vocales. Tu respuesta y tus intentos se guardan en este navegador.';
  else description=`Retoma «${unit.title}» donde lo dejaste. Tu respuesta y tus intentos se conservan.`;

  return <section className="start">
    <article className="continue-card">
      <p className="material-status">Material de prueba · revisión pendiente</p>
      <h1>{targetUnit.title}</h1>
      {presentation&&<p className="study-location">{presentation.location}</p>}
      <p>{description}</p>
      <dl className="home-progress" aria-label={`Evidencia guardada de ${targetUnit.title}`}>
        <div><dt>Practicados</dt><dd>{progress.practiced}<span>/{progress.objectiveCount}</span></dd></div>
        <div><dt>Con acierto sin ayuda</dt><dd>{progress.independentCorrect}<span>/{progress.objectiveCount}</span></dd></div>
        <div><dt>Repasos pendientes</dt><dd>{progress.due}</dd></div>
      </dl>
      <div className="home-actions">
        <button className="primary" disabled={pending} onClick={mainAction.run}>{mainAction.label}<ArrowRight size={18}/></button>
        {unit.id!=='p1.kana'&&<button className="secondary" disabled={pending} onClick={onBeginVowels}>Empezar por las vocales</button>}
      </div>
      {presentation&&<details className="home-curriculum-context"><summary>Contexto del temario</summary><p>{presentation.provenance}</p></details>}
      <details className="home-progress-context"><summary>Cómo se cuentan</summary><p>Se cuentan objetivos distintos de esta actividad con intentos guardados. Un acierto sin ayuda requiere un intento independiente correcto, sin corrección ni duda de reloj. Los repasos pendientes usan las fechas reales del registro. Abrir esta pantalla o la explicación no registra intentos.</p></details>
    </article>
  </section>;
}
