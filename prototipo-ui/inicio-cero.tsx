import { listeningPracticeHeading } from '../src/course/response-contract';
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Home, Layers, ListTree, Menu, RotateCcw, Settings, X } from 'lucide-react';
import { evaluateAttempt, independent, itemFor, lessons, activeLesson, nextTask, objectiveForTask } from './beginner-course';
const BeginnerPractice=lazy(()=>import('./beginner-practice'));
const BeginnerEvidence=lazy(()=>import('./beginner-evidence'));

import './vendor/tabler-used-1.6.1.css';
import './style.css';
import { readUiTheme, applyUiTheme, readUiFontSize, saveUiFontSize } from './ui-preferences';
import uiSettings from './ui-settings.json';
import './inicio-cero.css';
import './theme-bridge.css';
import { useProfileSession } from './use-profile-session';
import SyncPanel from './sync-panel';
import ContentLoadBoundary from './content-load-boundary';
const LearningHistory=lazy(()=>import('./learning-history'));
const AppSettings=lazy(()=>import('./app-settings'));
const ReviewHub=lazy(()=>import('./review-hub'));
import UnitCards from './unit-cards';
import { courseRoute } from '../src/course/route';
import { Card, Title } from './layout';
import type {ReviewGroup} from '../src/course/reviews';
import HomeView from './home';
import { courseAccess, courseOverview } from '../src/course/overview';
import { eligibilityForLesson, eligibilityForActiveLesson, eligibilityForTask } from '../src/course/eligibility';
import { advanceTeaching, beginLessonPractice, openLesson } from '../src/course/session';

const CourseSyllabus=lazy(()=>import('./course-syllabus'));
const CourseRouteView=lazy(()=>import('./course-route'));
const StudyIntroduction=lazy(()=>import('./study-introduction'));
import {courseLocation} from '../src/course/location';
import {levelLabel} from '../src/course/labels';
import {practiceRound} from '../src/course/practice-round';
import { teachingIndexForLesson as teachingForLesson } from '../src/course/teaching-index';
import type { TeachingPlan } from '../src/course/teaching';

const pages={inicio:'Inicio',curso:'Tu recorrido',temario:'Temario',estudio:'Estudio',repasos:'Repasos',historial:'Mi aprendizaje',ajustes:'Ajustes'} as const;
type Page=keyof typeof pages;
const currentPage=():Page => Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1) as Page:'inicio';
export default function BeginnerApp() {
  const storage=useProfileSession();
  const {session,setSession}=storage;
  const [page,setPage]=useState<Page>(currentPage);
  const previousPage=useRef<Page>('curso');
  const [menu,setMenu]=useState(false);
  const [selected,setSelected]=useState(0);
  const [theme,setTheme]=useState(readUiTheme);
  const [fontSize,setFontSize]=useState(readUiFontSize);
  const [storageWarning,setStorageWarning]=useState('');
  const bootSyncProfile=useRef('');
  const wasPracticing=useRef(false);
  const lesson=activeLesson(session);
  const practiceWindow=practiceRound(session.taskIndex,lesson.tasks.length,lesson.reference);
  const locationInCourse=courseLocation(session);
  const stageLabel=`${locationInCourse.band?levelLabel(locationInCourse.band):'Curso'} → ${locationInCourse.unit?.title??lesson.title}`;
  const task=lesson.tasks[session.taskIndex];
  const item=itemFor(task.itemId);
  const writing=task.kind==='writing';
  const evaluatedAttempts=session.attempts.map(evaluateAttempt);
  const overview=courseOverview(session);
  const reviewBank=!!(lesson.reviewForUnitId||lesson.reviewBank);
  const finished=session.phase==='complete'&&overview.next.kind==='complete'&&!reviewBank;
  const nextTarget=lessons.find(candidate=>candidate.id===overview.next.lessonId);
  const route=courseRoute(session,courseAccess);
  const studyBlocked=courseAccess.access==='published'&&!eligibilityForActiveLesson(session,courseAccess).eligible;
  const go=(next:Page) => { if(next===page)setMenu(false); else location.hash=next; };

  useEffect(()=>{ const navigate=()=>{const next=currentPage();if(next!==page)previousPage.current=page;setPage(next);setMenu(false);window.scrollTo(0,0);};window.addEventListener('hashchange',navigate);return()=>window.removeEventListener('hashchange',navigate);},[page]);
  useEffect(()=>{
    document.title=`Shirube · ${pages[page]}`;
    if(page==='estudio'&&(session.phase==='practice'||session.phase==='intro'&&!lesson.review))return;
    const focus=()=>{
      const heading=document.querySelector<HTMLElement>('h1.page-title');
      const target=page==='historial'?heading:document.querySelector<HTMLElement>('main [data-primary-action]')??heading;
      if(!target||target.closest('fieldset:disabled')||target.matches(':disabled'))return false;
      target.focus({preventScroll:true});return document.activeElement===target;
    };
    if(focus())return;
    const observer=new MutationObserver(()=>{if(focus())observer.disconnect();});
    observer.observe(document.querySelector('main')??document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
    return()=>observer.disconnect();
  },[page,session.phase,session.lessonIndex,session.taskIndex,session.feedback,storage.activeProfile?.id,storage.blocked,storage.loading]);
  useEffect(()=>{setSelected(session.lessonIndex);},[storage.activeProfile?.id]);
  useEffect(()=>{if(!applyUiTheme(theme))setStorageWarning('La apariencia se aplicó, pero no pudo guardarse.');},[theme]);
  useEffect(()=>{if(!saveUiFontSize(fontSize))setStorageWarning('El tamaño de letra se aplicó, pero no pudo guardarse.');},[fontSize]);
  useEffect(()=>{
    const update=()=>{const height=window.visualViewport?.height??window.innerHeight;document.documentElement.style.setProperty('--study-viewport',`${height}px`);document.documentElement.dataset.shortViewport=String(height<uiSettings.compactViewportHeight);};
    update();window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',update);
    return()=>{window.removeEventListener('resize',update);window.visualViewport?.removeEventListener('resize',update);};
  },[]);
  useEffect(()=>{
    const profileId=storage.activeProfile?.id;
    if(storage.blocked){bootSyncProfile.current='';return;}
    if(!storage.loading&&!storage.blocked&&profileId&&storage.binding?.profileId===profileId&&storage.identity&&bootSyncProfile.current!==profileId){
      bootSyncProfile.current=profileId;
      void storage.syncNow();
    }
  },[storage.loading,storage.blocked,storage.activeProfile?.id,storage.binding?.profileId,storage.identity?.ownerId]);
  useEffect(()=>{
    const syncIfSafe=()=>{if(storage.binding&&session.phase!=='practice'){if(storage.authBlocked)void storage.recheckAccess();else void storage.syncNow();}};
    window.addEventListener('online',syncIfSafe);
    window.addEventListener('focus',syncIfSafe);
    const visibility=()=>{if(document.visibilityState==='hidden')syncIfSafe();};
    document.addEventListener('visibilitychange',visibility);
    return()=>{window.removeEventListener('online',syncIfSafe);window.removeEventListener('focus',syncIfSafe);document.removeEventListener('visibilitychange',visibility);};
  },[storage.binding?.profileId,storage.authBlocked,session.phase]);
  useEffect(()=>{
    const practicing=page==='estudio'&&session.phase==='practice';
    if(wasPracticing.current&&!practicing&&storage.binding)void storage.syncNow();
    wasPracticing.current=practicing;
  },[page,session.phase,storage.binding?.profileId]);
  const continueStudy=()=>{
    const step=overview.next;
    if(courseAccess.access==='published'&&step.lessonId&&!(step.kind==='resume'?eligibilityForActiveLesson(session,courseAccess):eligibilityForLesson(step.lessonId,session,courseAccess)).eligible){setStorageWarning('El contenido de esta actividad todavía necesita revisión antes de estar disponible.');go('inicio');return;}
    if(step.kind==='blocked'){if(step.lessonId)setSelected(lessons.findIndex(candidate=>candidate.id===step.lessonId));go('curso');return;}
    if(step.kind==='complete'){go('historial');return;}
    const index=lessons.findIndex(candidate=>candidate.id===step.lessonId);
    if(index<0)return;
    setSession(s=>openLesson(s,lessons[index].id));
    go('estudio');
  };
  const advance=()=>setSession(nextTask);
  const next=()=>{
    if(session.phase!=='complete')return;
    if(reviewBank){go('repasos');return;}
    if(overview.next.kind==='complete'&&lesson.review&&eligibilityForLesson(lesson.id,session,courseAccess).eligible){
      setSession(s=>openLesson(s,lesson.id));
      go('estudio');
    }else continueStudy();
  };
  function openActivity(id:string) {
    const activity=lessons.find(candidate=>candidate.id===id);
    const resuming=lessons[session.lessonIndex].id===id&&session.phase!=='complete'||session.pausedActivities?.some(checkpoint=>checkpoint.lessonId===id);
    const resumed=resuming?openLesson(session,id):undefined;
    const availability=resumed?eligibilityForActiveLesson(resumed,courseAccess):eligibilityForLesson(id,session,courseAccess);
    if(!availability.eligible&&!(courseAccess.access==='preview'&&resuming))return;
    setSession(s=>{const opened=openLesson(s,id);return activity?.review&&opened.phase==='intro'?beginLessonPractice(opened):opened;});
    go('estudio');
  }
  function showLesson(id:string) {
    const index=lessons.findIndex(lesson=>lesson.id===id);
    if(index<0)return;
    setSelected(index);go('curso');
  }
  function startReview(group:ReviewGroup) {
    const bank=lessons.find(candidate=>candidate.id===group.lessonId);
    if(!bank?.review||!group.taskIds.length||group.taskIds.some(id=>{const task=bank.tasks.find(task=>task.id===id);return !task||!eligibilityForTask(task,session,courseAccess).eligible;})){
      setStorageWarning('Estas preguntas todavía necesitan sus bases o revisión.');return;
    }
    setSession(s=>beginLessonPractice(openLesson(s,bank.id,{reviewTaskIds:group.taskIds})));go('estudio');
  }
  const primary=<button data-primary-action className="btn btn-primary" onClick={continueStudy}>{overview.next.kind==='complete'?'Ver mis intentos':overview.next.kind==='blocked'?'Revisar requisitos':!overview.started?'Empezar':'Continuar'}<ArrowRight size={18}/></button>;
  const reset=()=>openActivity(lessons[0].id);
  const nav=[['inicio',Home],['curso',Layers],['temario',ListTree],['repasos',RotateCcw],['historial',BookOpen]] as const;
  const startPractice=(verifiedPlan?:TeachingPlan)=>{
    const eligibility=eligibilityForActiveLesson(session,courseAccess);
    const plan=verifiedPlan??(lesson.payloadLoading==='deferred'?undefined:teachingForLesson(lesson.id));
    const currentTeachingStep=plan?.steps.findIndex(step=>step.id===(session.introStepId??plan.steps[0]?.id))??-1;
    const finalTeachingStep=lesson.review||!plan||currentTeachingStep===plan.steps.length-1;
    if(!eligibility.eligible&&(courseAccess.access==='published'||finalTeachingStep)){setStorageWarning('Esta actividad espera sus requisitos. Revisa las bases indicadas antes de comenzar.');setSelected(session.lessonIndex);go('curso');return;}
    setSession(s=>lesson.review?beginLessonPractice(s,plan):advanceTeaching(s,plan));
  };
  const lessonAttempts=evaluatedAttempts.filter(a=>a.lessonId===lesson.id&&a.round===session.round);
  const cleanAttempts=lessonAttempts.filter(a=>independent(a)&&a.outcome==='correct');
  const assistedAttempts=lessonAttempts.filter(a=>a.assisted||a.correction);
  if(storage.identityChecking)return <main className="app-loading"><h1>Shirube</h1><SyncPanel storage={storage} locked/><p role="status">Comprobando el acceso antes de mostrar este perfil…</p></main>;
  if(storage.authBlocked)return <main className="app-loading"><h1>Shirube</h1><SyncPanel storage={storage} locked/><p>El progreso anterior sigue guardado en este navegador.</p></main>;
  if(!storage.activeProfile)return <main className="app-loading"><h1>Shirube</h1><p role="status">{storage.loading?'Abriendo tu aprendizaje…':storage.error}</p>{!storage.loading&&<><button className="btn btn-primary" onClick={()=>void storage.boot()}>Reintentar apertura</button><button className="btn btn-outline-secondary" onClick={()=>void storage.rescueOriginals().catch(cause=>setStorageWarning(String(cause)))}>Descargar originales para recuperar</button>{storageWarning&&<p role="alert">{storageWarning}</p>}</>}</main>;
  return <div className={`prototype beginner-demo ${page==='estudio'&&(session.phase==='practice'||(session.phase==='intro'&&lesson.review))?'beginner-focus-mode':''} ${page==='repasos'?'beginner-review-page':''}`}>
    <a href="#main" className="skip-link" onClick={event=>{event.preventDefault();document.getElementById('main')?.focus();}}>Ir al contenido</a>
    <div className="page">
      <aside className={`navbar navbar-vertical navbar-expand-lg sidebar ${menu?'is-open':''}`} aria-label="Navegación principal"><div className="container-fluid"><a className="navbar-brand" href="#inicio"><span className="brand-sign" lang="ja">道</span><span>shirube<small>JAPONÉS EN CONTEXTO</small></span></a><button className="navbar-toggler" aria-label={menu?'Cerrar navegación':'Abrir navegación'} aria-expanded={menu} aria-controls="beginner-nav" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button><div className="sidebar-content" id="beginner-nav"><div className="nav-section-title">TU APRENDIZAJE</div><ul className="navbar-nav">{nav.map(([id,NavIcon])=><li className={`nav-item ${page===id?'active':''}`} key={id}><a className="nav-link" href={`#${id}`} aria-current={page===id?'page':undefined}><span className="nav-link-icon"><NavIcon size={19}/></span><span className="nav-link-title">{pages[id]}</span></a></li>)}</ul><div className="sidebar-footer"><a className="sidebar-stage" href="#temario" aria-label={`Ubicación actual: ${stageLabel}. Ver temario`}><small>UBICACIÓN ACTUAL</small><span>{stageLabel}</span></a><a className="nav-link" href="#ajustes" aria-current={page==='ajustes'?'page':undefined}><span className="nav-link-icon"><Settings size={19}/></span><span className="nav-link-title">Ajustes</span></a><div className="profile"><span className="avatar avatar-sm">S</span><div>{storage.activeProfile?.name}<small>{storage.syncState==='syncing'?'Sincronizando…':storage.syncState==='pending'?`${storage.pendingCount} cambios pendientes`:storage.syncState==='synced'?'Sincronizado':storage.syncState==='offline'?'Sin conexión':storage.saving?'Guardando cambios…':storage.blocked?'Guardado sin confirmar':'Guardado localmente'}</small></div></div></div></div></div></aside>
      <div className={`page-wrapper ${page==='temario'?'syllabus-page':''}`}><header className="content-header"><span><span className="breadcrumb-parent">Shirube</span><ChevronRight size={14}/>{pages[page]}</span>{page!=='temario'&&<a className="header-status" href="#temario" aria-label={`Ubicación actual: ${stageLabel}. Ver temario`}>{stageLabel}</a>}</header>
        <main id="main" tabIndex={-1} className="page-body" style={{'--reader-size':`${fontSize}px`} as CSSProperties}><div className="container-fluid main-container">
          {storageWarning&&<div className="alert alert-warning" role="status">{storageWarning}</div>}
          {storage.notices.map((notice,index)=><div className="alert alert-info" role="status" key={index}>{notice}</div>)}
          {storage.error&&<div className="alert alert-danger" role="alert"><p>{storage.error}</p><button className="btn btn-outline-secondary" onClick={()=>void storage.exportBackup().catch(cause=>setStorageWarning(String(cause)))}>Descargar cambios de esta pestaña</button></div>}
          {storage.loading&&<p role="status">Abriendo el perfil…</p>}
          <ContentLoadBoundary key={page} pending={storage.saving} onHome={()=>go('inicio')}><fieldset className="session-content" disabled={storage.blocked||storage.loading}>
          {page==='inicio'&&<HomeView session={session} overview={overview} primary={primary} cards={<UnitCards route={route} onSelectLesson={showLesson}/>} onShowLesson={showLesson}/>}

          {page==='curso'&&<Suspense fallback={<p role="status">Abriendo tu recorrido…</p>}><CourseRouteView session={session} route={route} selectedLessonId={lessons[selected].id} onSelectLesson={showLesson} onOpenLesson={openActivity} next={overview.next} onContinue={continueStudy}/></Suspense>}

          {page==='temario'&&<Suspense fallback={<p role="status">Abriendo el temario…</p>}><CourseSyllabus session={session} route={route} onSelectLesson={showLesson} onBack={()=>go(previousPage.current==='temario'?'curso':previousPage.current)}/></Suspense>}

          {page==='estudio'&&studyBlocked&&<><Title label="ESTUDIO" title="Material pendiente de revisión."/><Card><p>Esta actividad se conserva en tu perfil y aún no está disponible en el curso publicado.</p><a className="btn btn-outline-secondary" href="#inicio">Volver a Inicio</a></Card></>}

          {page==='estudio'&&!studyBlocked&&session.phase==='intro'&&!lesson.review&&<Suspense fallback={<p role="status">Abriendo la explicación…</p>}><StudyIntroduction session={session} lesson={lesson} access={courseAccess.access} canPractice={eligibilityForActiveLesson(session,courseAccess).eligible} onContinue={verifiedPlan=>startPractice(verifiedPlan)} onPrevious={()=>setSession(s=>{const plan=teachingForLesson(lessons[s.lessonIndex].id);const index=plan?.steps.findIndex(step=>step.id===s.introStepId)??0;return plan&&index>0?{...s,introStepId:plan.steps[index-1].id}:s;})}/></Suspense>}

          {page==='estudio'&&!studyBlocked&&session.phase==='intro'&&lesson.review&&<>
            <Title label="REPASO DE ESTA SESIÓN" title="Recupera lo que viste."><a className="text-link" href="#inicio"><ArrowLeft size={16}/>Pausar</a></Title>
            <Card className="review-overview"><div className="review-overview-heading"><RotateCcw size={28}/><div><h2>{lesson.title}</h2><p>{lesson.tasks.length} preguntas con signos y palabras que ya se presentaron.</p></div></div><p>Escribe lo que recuerdes. Puedes pedir una pista o indicar que no lo recuerdas.</p><button data-primary-action className="btn btn-primary" onClick={()=>startPractice()}>Empezar repaso<ArrowRight size={16}/></button><p className="review-overview-note">Las pistas y las correcciones quedan registradas como apoyo. No se califica por velocidad.</p></Card>
          </>}

          {page==='estudio'&&!studyBlocked&&session.phase==='practice'&&<>
            <Title label={`${lesson.reference} · ${lesson.review?'REPASA':'PRACTICA'}`} title={session.feedback?'Tu resultado.':objectiveForTask(task).dimension==='listening-comprehension'?listeningPracticeHeading:task.kind==='meaning'?'¿Qué significa esta palabra?':writing?'Del significado a la palabra.':item.meaning?'Lee esta palabra.':'Reconoce este signo.'}><a className="text-link" href="#inicio"><ArrowLeft size={16}/>Pausar</a></Title>
            <div className="beginner-task-progress"><span>{lesson.title}</span><span>Ronda {practiceWindow.number} de {practiceWindow.count} · Pregunta {practiceWindow.position} de {practiceWindow.size}</span><progress aria-label="Avance de preguntas en esta ronda" value={practiceWindow.position-1} max={practiceWindow.size}/></div>
            <Suspense fallback={<p role="status">Abriendo la práctica…</p>}><BeginnerPractice key={`${lesson.id}:${task.id}:${session.round}`} session={session} lesson={lesson} task={task} access={courseAccess.access} ready={!storage.loading&&!storage.blocked} setSession={setSession} onAdvance={advance}/></Suspense>
          </>}

          {page==='estudio'&&!studyBlocked&&session.phase==='complete'&&<><Title label={finished?'CIERRE DEL RECORRIDO':lesson.reference} title={reviewBank?'Terminaste este repaso.':finished?'Completaste el recorrido inicial.':'Terminaste este tramo.'}/><div className="study-layout"><Card className="beginner-complete"><span className="beginner-complete-icon"><Check size={28}/></span><h2>{lesson.title}</h2><p>{finished?`Recorriste ${overview.counts.completedLessons} tramos y registraste ${overview.counts.attempts} intentos en este perfil. Este cierre no declara dominio.`:'Estas son las respuestas que registraste en este tramo. Puedes revisar los detalles en Mi aprendizaje.'}</p><dl className="beginner-result-counts"><div><dt>Aciertos sin ayuda</dt><dd>{cleanAttempts.length}</dd></div><div><dt>Intentos con apoyo</dt><dd>{assistedAttempts.length}</dd></div><div><dt>Intentos registrados</dt><dd>{lessonAttempts.length}</dd></div></dl>{!finished&&nextTarget&&<div className="beginner-next"><span className="eyebrow">{overview.next.kind==='blocked'?'REVISA LAS BASES':'A CONTINUACIÓN'}</span><h3>{nextTarget.title}</h3><p>{overview.next.reason}</p></div>}<div className="beginner-complete-actions"><button data-primary-action className="btn btn-primary" onClick={next}>{reviewBank?'Volver a Repasos':finished?(lesson.review?'Repetir este repaso':'Ver mis intentos'):overview.next.kind==='blocked'?'Revisar requisitos':'Continuar'}<ArrowRight size={18}/></button><a className="btn btn-outline-secondary" href="#historial">Ver mis intentos</a></div></Card><Card><Suspense fallback={<p role="status">Cargando evidencia…</p>}><BeginnerEvidence lesson={lesson} attempts={session.attempts}/></Suspense></Card></div></>}

          {page==='repasos'&&<Suspense fallback={<p role="status">Abriendo repasos…</p>}><ReviewHub session={session} access={courseAccess.access} onStart={startReview} onResume={openActivity} onContinueCourse={continueStudy}/></Suspense>}

          {page==='historial'&&<Suspense fallback={<p role="status">Abriendo tu aprendizaje…</p>}><LearningHistory key={storage.activeProfile.id} session={session} primary={primary} onShowLesson={showLesson}/></Suspense>}

          {page==='ajustes'&&<Suspense fallback={<p role="status">Abriendo ajustes…</p>}><AppSettings storage={storage} theme={theme} setTheme={setTheme} fontSize={fontSize} setFontSize={setFontSize} reset={reset}/></Suspense>}
        </fieldset></ContentLoadBoundary></div></main><footer className="prototype-footer"><a href="#ajustes">Guardado local y ajustes<ChevronRight size={13}/></a></footer>
      </div>
    </div>
  </div>;
}
