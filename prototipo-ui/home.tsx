import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ArrowRight, Keyboard } from 'lucide-react';
import { courseOverview, prerequisiteDetails, resumeDescription } from '../src/course/overview';
import { loadCourseDescriptions } from '../src/course/catalog-runtime';
import type { Session } from '../src/course/session';
import { courseArt, courseArtAlt } from './course-art';
import {mediaUsable} from '../src/course/media';
import { Card, Title } from './layout';
import VoicevoxCredits from './voicevox-credits';

type Overview = ReturnType<typeof courseOverview>;

export default function Home({ session, overview, primary, cards, onShowLesson }: {
  session: Session; overview: Overview; primary: ReactNode; cards: ReactNode; onShowLesson: (lessonId: string) => void;
}) {
  const [descriptions, setDescriptions] = useState<Record<string, string>>();
  useEffect(() => { let active = true; void loadCourseDescriptions().then(value => { if (active) setDescriptions(value.lessons); }).catch(() => { if (active) setDescriptions({}); }); return () => { active = false; }; }, []);
  const description = (lessonId: string) => descriptions?.[lessonId] ?? (descriptions ? 'Descripción no disponible.' : 'Cargando descripción…');
  const { started, target, next, counts, previewItems, candidates } = overview;
  if(!overview.preview&&!overview.targetEligibility.eligible)return <><Title label="CURSO" title="Contenido en preparación."/><Card title="Material pendiente de revisión"><p>Este contenido necesita sus revisiones antes de estar disponible.</p><p>{next.reason}</p><a className="text-link" href="#curso">Ver el recorrido<ArrowRight size={15}/></a></Card></>;
  const complete = next.kind === 'complete';
  const blocked = next.kind === 'blocked';
  const heading = complete ? 'Recorriste el contenido inicial.' : blocked ? 'Revisa tus bases para continuar.' : started ? 'Retoma donde lo dejaste.' : 'Tu japonés empieza aquí.';
  return <>
    <Title label={started?'TU SIGUIENTE PASO':'BIENVENIDO A SHIRUBE'} title={heading}/>
    <div className="home-top">
      <Card className="continue-card beginner-welcome">
        <div className="continue-copy">
          <span className="eyebrow">{target.reference}</span>
          <h2>{complete?'Vuelve a encontrar lo aprendido.':target.title}</h2>
          <p aria-busy={!descriptions}>{complete?'El recorrido registra las actividades realizadas. Puedes consultar los resultados y seguir practicando por habilidad.':started&&target.id===overview.active.id?resumeDescription(session,target):target.intro??description(target.id)}</p>
          {primary}
          <div className="next-context"><span className="status-dot"/>{started?'Pausa y retoma con tu perfil':'Explicación → práctica con apoyo → respuesta por tu cuenta'}</div>
          {started&&<p className="home-recommendation-reason"><strong>Por qué aparece:</strong> {next.reason}</p>}
        </div>
        <div className="beginner-hero-art">
          {target.coverMediaId&&mediaUsable(target.coverMediaId,{purpose:'course-cover',access:overview.preview?'preview':'published'}).usable&&<img src={courseArt(target.coverMediaId)} alt={courseArtAlt(target.coverMediaId)} width="300" height="220"/>}
          <div lang="ja">{previewItems.map(item=><span key={item.id}>{item.form} </span>)}</div>
        </div>
      </Card>
      <Card title={started?'Lo que has practicado':'Este será tu primer paso'}>
        {started?<>
          <dl className="beginner-stats">
            <div><dt>Objetivos practicados</dt><dd>{counts.practicedObjectives}</dd></div>
            <div><dt>Con acierto sin ayuda</dt><dd>{counts.independentCorrectObjectives}</dd></div>
            <div><dt>Intentos de repaso</dt><dd>{counts.reviewAttempts}</dd></div>
          </dl>
          <p className="small text-secondary">Datos de tus respuestas en este perfil. Un acierto no se presenta como dominio.</p>
          <a className="text-link" href="#historial">Ver tus intentos<ArrowRight size={15}/></a>
        </>:<>
          <span className="eyebrow">{target.reference} · {target.title}</span>
          <div className="first-vowel-preview" lang="ja">{previewItems.map(item=>item.form).join(' ')}</div>
          <p aria-busy={!descriptions}>{description(target.id)}</p>
          <div className="first-instruction"><Keyboard size={20}/><span>Responderás escribiendo con tu teclado habitual.</span></div>
          <p className="small text-secondary">Todavía no tienes intentos registrados.</p>
        </>}
      </Card>
    </div>
    {(blocked||overview.targetEligibility.missingPrerequisites.length>0)&&<Card title="Qué falta presentar o recuperar">
      <p>{next.reason}</p>
      <ul>{prerequisiteDetails(overview.targetEligibility.missingPrerequisites).map(requirement=><li key={requirement.objectiveId}>{requirement.label}: <span lang="ja">{requirement.form}</span>{requirement.lessonId&&<button type="button" className="btn btn-link" onClick={()=>onShowLesson(requirement.lessonId!)}>Revisar esta base</button>}</li>)}</ul>
      <a className="text-link" href="#curso">Ver las bases y actividades<ArrowRight size={15}/></a>
    </Card>}
    {candidates.length>0&&<Card title="También puedes explorar">
      <div className="home-learning-options">{candidates.map(({lesson})=><button type="button" className="home-learning-option" key={lesson.id} onClick={()=>onShowLesson(lesson.id)}>
        <strong>{lesson.title}</strong><span aria-busy={!descriptions}>{description(lesson.id)}</span><small>Sus requisitos tienen evidencia observada. {lesson.review?'Repaso de contenidos presentados.':'Ver la explicación de esta actividad.'}</small><ArrowRight size={16}/>
      </button>)}</div>
    </Card>}
    <div className="section-heading"><div><h2>Tu recorrido</h2><p>{counts.courseUnits} unidades en desarrollo · {counts.courseLessons} tramos de estudio · {counts.courseReviews} rutas de repaso.</p></div><a className="text-link" href="#curso">Ver el recorrido<ArrowRight size={15}/></a></div>
    {cards}
    <VoicevoxCredits/>
  </>;
}
