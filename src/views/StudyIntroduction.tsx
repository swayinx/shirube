import { studyPresentationFor } from '../learning/study-presentation';

export default function StudyIntroduction({unitId,explanation,onContinue,pending}:{unitId:string;explanation:string;onContinue:()=>void;pending:boolean}) {
  const presentation=studyPresentationFor(unitId);
  return <>
    <h2>Aprende</h2>
    {presentation ? <section className="study-introduction" aria-label="Enseñanza de la actividad">
      <p className="study-introduction-copy">{presentation.introduction}</p>
      <div className={`presentation-cards${unitId==='p1.kana'?' vowel-cards':' word-cards'}`}>
        {presentation.cards.map(card=><article className="presentation-card" key={card.form}>
          <div className="presentation-form" lang="ja">{card.form}</div>
          <p className="presentation-reading"><span>Lectura</span><b lang="ja-Latn">{card.reading}</b></p>
          {card.meaning&&<p className="presentation-meaning"><span>Significa</span><b>{card.meaning}</b></p>}
          {card.parts&&<p className="presentation-parts">{card.parts.map(part=><span key={part.form}><span lang="ja">{part.form}</span> <b lang="ja-Latn">{part.reading}</b></span>)}</p>}
        </article>)}
      </div>
    </section> : <p>{explanation}</p>}
    <p className="study-transition">Practicarás primero con apoyo y después sin verlo.</p>
    <button className="primary" disabled={pending} onClick={onContinue}>Empezar práctica guiada</button>
  </>;
}
