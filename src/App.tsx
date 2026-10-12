import { useEffect, useRef, useState } from 'react';
import { units, media, allQuestions, questionFor, unitFor } from './learning/content';
import { appendAttempt, dueReviews, freshSession, freshSnapshot, makeAttempt, mergeBackup, type Snapshot } from './learning/engine';
import { inputModeFor, responseRows, responseSpec, nextIntroducedStudyRoute, type InputMode } from './learning/study-contract';
import { finalizeJapaneseInput } from './learning/input-conversion';
import * as store from './learning/store';
import { download, exportBackup, importBackup } from './learning/backup';
import Start from './views/Start';
import CurriculumLoader from './views/CurriculumLoader';
import StudyIntroduction from './views/StudyIntroduction';
import Reviews from './views/Reviews';
import Learning from './views/Learning';
import ResponseInput from './views/ResponseInput';
import { modalityLabel } from './views/learning-display';
import { guidedExampleFor, studyPresentationFor } from './learning/study-presentation';
import { ArrowLeft, Settings2, X } from 'lucide-react';
import './proposal.css';
const params = new URLSearchParams(location.search);
const proposal = params.get('propuesta') === 'enfoque' ? 'enfoque' : 'cuaderno';
const isProposal = params.get('laboratorio') !== '1';
const themes = Object.values(import.meta.glob<{id:string;name:string;scheme:string;colors:Record<string,string>}>('./themes/*.json',{eager:true,import:'default'}));
export default function App() {
  const [state,setState] = useState<Snapshot|null>(null), [error,setError] = useState(''), [status,setStatus] = useState('Abriendo guardado local…');
  const [draft,setDraft] = useState('');
  const [incoming,setIncoming] = useState<Snapshot|null>(null);
  const [switchTo,setSwitchTo] = useState<string|null>(null);
  const dialog=useRef<HTMLDialogElement>(null), dialogOpener=useRef<HTMLElement|null>(null);
  const settings=useRef<HTMLDialogElement>(null), settingsOpener=useRef<HTMLButtonElement>(null);
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [curriculumChapter,setCurriculumChapter]=useState<string|null>(null);
  const submitting=useRef(false);
  const [audioPlaying,setAudioPlaying] = useState(false);
  const saving = useRef(0);
  const [view,setView] = useState(isProposal ? 'home':'study'), [pending,setPending] = useState(false);
  const latest = useRef<Snapshot|null>(null), queue = useRef(Promise.resolve()), failed = useRef(false), composing = useRef(false);
  const feedbackButton = useRef<HTMLButtonElement>(null);
  const studyTitle = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLTextAreaElement>(null), audio = useRef<HTMLAudioElement|null>(null);
  async function boot() {
    try { const found = await store.load(); const data = found ?? await store.save(freshSnapshot(),0); latest.current=data; setDraft(data.session.response); failed.current=false; setState(data); setError(''); setStatus('Guardado en este navegador.'); }
    catch(e) { failed.current=true; setError(String(e)); setStatus('Guardado no confirmado.'); }
  }
  useEffect(() => { void boot(); return () => audio.current?.pause(); },[]);
  useEffect(() => {
    const theme=themes.find(t => t.id === state?.theme) ?? themes.find(t=>t.id==='papel')!;
    for (const [key,value] of Object.entries(theme.colors)) document.documentElement.style.setProperty(`--${key}`,value);
    document.documentElement.style.colorScheme=theme.scheme;
  },[state?.theme]);
  useEffect(() => { setDraft(state?.session.response ?? ''); },[state?.session.unitId,state?.session.index,state?.session.phase,state?.session.reviewQuestionId]);
  useEffect(() => { if(state?.session.feedback)setDraft(state.session.response); },[state?.session.feedback,state?.session.response]);
  useEffect(() => { if(view==='study') { if(state?.session.phase==='explanation'||state?.session.phase==='complete')studyTitle.current?.focus();else if(state?.session.feedback)feedbackButton.current?.focus();else answer.current?.focus(); } },[view,state?.session.unitId,state?.session.phase,state?.session.index,state?.session.reviewQuestionId,state?.session.feedback]);
  useEffect(() => { audio.current?.pause(); setAudioPlaying(false); },[view,state?.session.unitId,state?.session.phase,state?.session.index,state?.session.reviewQuestionId]);
  useEffect(()=>{if(incoming||switchTo){if(switchTo&&view==='study')dialogOpener.current=studyTitle.current;dialog.current?.showModal();}},[incoming,switchTo,view]);
  useEffect(()=>{
    if(!settingsOpen)return;
    settings.current?.showModal();
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=overflow;};
  },[settingsOpen]);
  function closeSettings() { settings.current?.close();setSettingsOpen(false);settingsOpener.current?.focus(); }
  function closeDialog() { dialog.current?.close();setIncoming(null);setSwitchTo(null);dialogOpener.current?.focus(); }
  function commit(change: (s:Snapshot)=>Snapshot) {
    saving.current++; setPending(true);
    queue.current=queue.current.then(async () => {
      if (failed.current || !latest.current) return;
      try {
        const old=latest.current, saved=await store.save(change(old),old.revision);
        latest.current=saved; setState(saved); setStatus('Guardado en este navegador.');
      } catch(e) { failed.current=true; setError(String(e)); setStatus('No se guardó. Recarga para recuperar el último estado confirmado.'); }
    }).finally(() => { saving.current--; setPending(saving.current>0); });
    return queue.current;
  }
  const updateSession = (patch: Partial<Snapshot['session']>) => commit(s => ({...s,session:{...s.session,...patch}}));
  function openCurriculum(chapterId?:string) { if(chapterId)setCurriculumChapter(chapterId);setView('catalog'); }
  async function backup() { try { await queue.current; if (latest.current) download(await exportBackup(latest.current),'shirube-respaldo.json'); } catch(e) { setError(`No se pudo preparar el respaldo: ${String(e)}`); } }
  async function restore(file?:File,opener?:HTMLElement) {
    if (!file) return;
    const restoreOpener=opener ?? document.activeElement as HTMLElement;
    try {
      const incoming=await importBackup(JSON.parse(await file.text()));
      await queue.current;
      if (!latest.current || failed.current) return;
      mergeBackup(latest.current,incoming,true); // Validar antes de pedir confirmación.
      dialogOpener.current=restoreOpener;
      setIncoming(incoming);
    }
    catch(e) { setError(String(e)); }
  }
  if (!state) return <main><h1>Shirube · piloto local</h1><p role="alert">{error || status}</p><button disabled={!error} onClick={() => void boot()}>Reintentar apertura</button><button disabled={!error} onClick={async () => {try{download(await store.readRaw(),'shirube-rescate-sin-validar.json');}catch(e){setError(String(e));}}}>Rescatar datos originales</button></main>;
  const session=state.session, unit=units.find(u => u.id===session.unitId)!, question=questionFor(session.reviewQuestionId ?? unit.questions[session.index].id)!, responseLanguage=responseSpec(question.id).language, inputMode=inputModeFor(session,question.id);
  const audioResource=media.find(m => m.id===question.audioId), due=dueReviews(state.events), feedbackAttempt=[...state.events].reverse().find(e=>e.questionId===question.id);
  const nextRoute=session.phase==='complete'&&!session.reviewQuestionId?nextIntroducedStudyRoute(unit.id):undefined;
  const studyPresentation=studyPresentationFor(unit.id);
  const guidedExample=session.phase==='guided'&&unit.id==='p1.kana-palabras'?guidedExampleFor(unit.id,question.objective):undefined;
  const lastQuestion=session.index===unit.questions.length-1;
  const feedbackNextLabel=session.reviewQuestionId?'Volver a mi estudio':lastQuestion?(session.phase==='guided'?'Practicar sin ayuda':'Terminar práctica'):'Siguiente actividad';
  const feedbackTitle=session.feedback?.outcome==='correct'?'Correcto':session.feedback?.outcome==='incorrect'?'Revisa tu respuesta':session.feedback?.outcome==='pending'?'Necesita revisión':'No lo sé';
  function begin(unitId:string) {
    audio.current?.pause();
    void commit(s => ({...s,session:freshSession(unitId),resume:null})); setView('study');
  }
  function chooseSample(unitId:string) {
    if (pending) return;
    if (unitId!==session.unitId||session.phase!=='explanation'||session.response||state!.resume) {
      if(view==='samples')setView('study');else dialogOpener.current=document.activeElement as HTMLElement;setSwitchTo(unitId);
    } else begin(unitId);
  }
  async function confirmRestore() {
    if(!incoming||pending)return;
    await queue.current;
    if(!latest.current||failed.current)return;
    try {
      const previous=await exportBackup(latest.current);
      download(previous,'shirube-antes-de-restaurar.json');
      await commit(s=>mergeBackup(s,incoming,true));
      if(!failed.current){setDraft(incoming.session.response);setStatus('Respaldo restaurado. Se conservó una descarga del estado anterior.');closeDialog();}
    } catch(e){setError(String(e));closeDialog();}
  }
  function review(questionId:string) {
    if(pending||session.reviewQuestionId)return;
    audio.current?.pause();
    const original=questionFor(questionId)!;
    questionId=allQuestions.find(q=>q.objective===original.objective && q.id!==questionId)?.id ?? questionId;
    const owner=unitFor(questionId)!;
    void commit(s => ({...s,resume:s.resume ?? s.session,session:{...freshSession(owner.id),phase:'independent',reviewQuestionId:questionId}})); setView('study');
  }
  async function play() {
    const key = (s:Snapshot['session']) => `${s.unitId}:${s.phase}:${s.index}:${s.reviewQuestionId}`;
    const startedFor=key(session);
    audio.current?.pause();
    setError('');
    const player = new Audio(audioResource!.url); audio.current=player;
    player.onended=()=>{
      if(audio.current!==player)return;
      setAudioPlaying(false);
      void commit(s=>key(s.session)===startedFor ? {...s,session:{...s.session,played:true}} : s);
    };
    player.onerror=()=>{setAudioPlaying(false);setError('No se pudo cargar el audio. Reintenta la reproducción; no se registró escucha.');};
    try { await player.play(); if(audio.current===player)setAudioPlaying(true); }
    catch(e) { setAudioPlaying(false); setError(`No se pudo reproducir el audio: ${String(e)}. Puedes reintentarlo.`); }
  }
  async function submit(unknown=false) {
    if(submitting.current||composing.current)return;
    submitting.current=true;
    try {
    await queue.current;
    if (failed.current || !latest.current?.session || latest.current.session.feedback) return;
    const currentQuestion=questionFor(latest.current.session.reviewQuestionId ?? units.find(u=>u.id===latest.current!.session.unitId)!.questions[latest.current!.session.index].id)!;
    if ((currentQuestion.audioId && !latest.current.session.played) || (!unknown && !latest.current.session.response.trim())) return;
    await commit(s => {
      const q=questionFor(s.session.reviewQuestionId ?? units.find(u=>u.id===s.session.unitId)!.questions[s.session.index].id)!;
      const spec=responseSpec(q.id), mode=inputModeFor(s.session,q.id);
      const response=spec.language==='ja'&&mode!=='latin'?finalizeJapaneseInput(s.session.response,mode,s.session.pendingLatin):s.session.response;
      const prepared={...s,session:{...s.session,response,pendingLatin:undefined}};
      return appendAttempt(prepared,makeAttempt(prepared,q.id,response,unknown));
    });
    } finally { submitting.current=false; }
  }
  function returnToBlock() {
    if(pending||!session.reviewQuestionId)return;
    audio.current?.pause();
    void commit(s=>({...s,session:s.resume??freshSession(),resume:null})).then(()=>{if(!failed.current)setView('study');});
  }
  function next() {
    if(session.reviewQuestionId){returnToBlock();return;}
    audio.current?.pause();
    void commit(s => {
      const last=s.session.index===unit.questions.length-1;
      const phase=last ? (s.session.phase==='guided' ? 'independent':'complete') : s.session.phase;
      return {...s,session:{...s.session,index:last?0:s.session.index+1,phase,response:'',inputMode:undefined,pendingLatin:undefined,helped:false,played:false,feedback:null}};
    });
  }
  const errorNotice=error && <div role="alert" className="error"><p>{error}</p>{failed.current ? <><p>Antes de recargar, copia el texto que aún tengas o rescata el guardado original.</p>{draft&&<label>Texto recuperable<textarea readOnly value={draft}/></label>}<button onClick={()=>location.reload()}>Recargar guardado confirmado</button><button onClick={async()=>{try{download(await store.readRaw(),'shirube-rescate-sin-validar.json');}catch(e){setError(String(e));}}}>Rescatar datos originales</button></> : <button onClick={()=>setError('')}>Cerrar aviso</button>}</div>;
  const preferences=<><section className="settings-section"><h3>Apariencia</h3><label>Tema <select aria-label="Tema" value={themes.some(t=>t.id===state.theme)?state.theme:'papel'} disabled={pending||failed.current} onChange={e=>{const theme=e.target.value;void commit(s=>({...s,theme}));}}>{themes.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>{!themes.some(t=>t.id===state.theme)&&<p role="status">El tema guardado «{state.theme}» no está instalado. Se muestra Papel; elige un tema para guardar tu preferencia.</p>}<p>Tu preferencia se guarda en este navegador.</p></section><details className="settings-section"><summary>Laboratorio de pruebas</summary><p>Las muestras sirven para probar flujos; no forman una secuencia curricular ni representan material aprobado.</p><button disabled={pending} onClick={()=>{closeSettings();setView('samples');}}>Abrir muestras de prueba</button></details><details className="settings-section"><summary>Respaldo y recuperación</summary><p>Conserva una copia de tu perfil, intentos y bloque activo, incluida la respuesta en curso.</p><button disabled={pending} onClick={()=>void backup()}>Descargar respaldo</button><label className="file">Restaurar respaldo JSON <input type="file" accept="application/json,.json" disabled={pending||failed.current} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void restore(file,e.currentTarget);}}/></label><p>Antes de restaurar podrás revisar el cambio. Se descargará una copia del estado anterior; reimportar el mismo respaldo no duplica intentos.</p><p>No se mezclan perfiles con intentos. Una pestaña con cambios antiguos debe recargar antes de escribir.</p></details><details className="settings-section"><summary>Atribuciones de software</summary><p>Conversión de romaji: WanaKana 5.3.1, licencia MIT. <a href="/licenses/wanakana-MIT.txt" target="_blank" rel="noreferrer">Consultar el texto de la licencia</a>.</p></details><p className="settings-note">Un perfil local en este navegador. Si borras sus datos, necesitarás tu respaldo para recuperarlos. No hay sincronización en la nube.</p></>;
  return <div className={isProposal ? `proposal variant-${proposal}${view==='study'?' study-active':''}` : undefined}>
    {isProposal ? <header className="proposal-header"><a href="#main" className="skip">Ir al contenido</a><button className="brand" onClick={()=>setView('home')} aria-label="Shirube, inicio"><span className="brand-mark" aria-hidden="true">道</span><span>shirube<small>JAPONÉS, PASO A PASO</small></span></button><nav aria-label="Principal">{[['home','Inicio'],['catalog','Curso'],['reviews','Repasos'],['history','Mi aprendizaje']].map(([id,label])=><button key={id} aria-current={view===id?'page':undefined} onClick={()=>id==='catalog'?openCurriculum():setView(id)}>{label}{id==='reviews' && due.length>0 && <span className="nav-count">{due.length}</span>}</button>)}</nav><button ref={settingsOpener} className="icon-button" aria-label="Preferencias y datos" aria-haspopup="dialog" onClick={()=>setSettingsOpen(true)}><Settings2 size={21}/></button></header> : <header><a href="#main" className="skip">Ir al contenido</a><strong>道標 Shirube</strong><span>Laboratorio P1 · contenido borrador</span><label>Tema <select aria-label="Tema" value={themes.some(t=>t.id===state.theme)?state.theme:'papel'} onChange={e => { const theme=e.target.value; void commit(s => ({...s,theme})); }}>{themes.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></header>}
    <div className="shell"><aside aria-label="Navegación" hidden={isProposal}><nav>{[['study','Estudio'],['samples','Muestras'],['reviews',`Repasos (${due.length})`],['history','Evidencia'],['catalog','Temario'],['data','Datos locales']].map(([id,label])=><button aria-current={view===id?'page':undefined} key={id} onClick={()=>setView(id)}>{label}</button>)}</nav><p>Un perfil local: {state.profileId.slice(0,8)}.</p><p>Las muestras prueban el motor. Ninguna está disponible como material aprobado.</p></aside>
    <main id="main" tabIndex={-1}>{isProposal && view==='study' && <div className="study-topline"><button className="text-button" onClick={()=>setView('home')}><ArrowLeft size={16}/>Pausar y volver al inicio</button>{session.reviewQuestionId&&state.resume&&<div className="review-return"><button className="text-button" disabled={pending} onClick={returnToBlock}>Volver a mi bloque</button><span>Conserva los intentos enviados; descarta el texto sin enviar del repaso.</span></div>}</div>}<p className="status" role="status">{pending?'Guardando…':status}</p>{!settingsOpen && errorNotice}
      <fieldset disabled={failed.current} className="workspace">
      {view==='home' && <Start state={state} onContinue={()=>setView('study')} onNext={begin} onRepeat={chooseSample} onBeginVowels={()=>chooseSample('p1.kana')} pending={pending}/>}
      {view==='study' && <article className="study-page"><p className="material-status">Material de prueba · revisión pendiente</p><h1 ref={studyTitle} tabIndex={-1}>{unit.title}</h1>{studyPresentation&&<p className="study-location"><button className="text-button" aria-label={`Ver ${unit.title} en Fundamentos, capítulo ${studyPresentation.chapterId}`} onClick={()=>openCurriculum(studyPresentation.chapterId)}>{studyPresentation.location} · Ver en Curso</button></p>}
        {session.phase==='explanation' ? <StudyIntroduction unitId={unit.id} explanation={unit.explanation} pending={pending} onContinue={()=>void updateSession({phase:'guided',inputMode:undefined,pendingLatin:undefined})}/> : session.phase==='complete' ? <><h2>Terminaste esta práctica</h2><p>Los intentos están guardados. Terminar este recorrido de prueba no certifica dominio ni aprueba el material. {nextRoute?'La siguiente actividad introduce dos palabras para escribir en hiragana.':'No hay otra actividad introducida después de esta muestra en el piloto.'}</p><div className="actions">{nextRoute?<button className="primary" disabled={pending} onClick={()=>begin(nextRoute.nextUnitId)}>Aplicar en palabras</button>:<button className="primary" disabled={pending} onClick={()=>chooseSample(unit.id)}>Volver a practicar</button>}<button disabled={pending} onClick={()=>setView('home')}>Volver a Inicio</button><button disabled={pending} onClick={()=>setView('reviews')}>Consultar repasos</button></div></> : <>
        <p className="phase-line">{session.reviewQuestionId?'Repaso provisional':`${session.phase==='guided'?(unit.id==='p1.kana-palabras'?'Copia con ejemplo':'Practica con apoyo'):(unit.id==='p1.kana-palabras'?'Escribe de memoria':'Recuerda')} · actividad ${session.index+1} de ${unit.questions.length}`}</p><p id="prompt">{question.id.startsWith('kana.1.')?'Lee el carácter y escribe su vocal en letras latinas.':question.prompt}</p>{question.stimulus && <div lang="ja" className="stimulus">{question.stimulus}</div>}
        {audioResource && <div><button disabled={pending} onClick={()=>void play()}>{session.played?'Volver a escuchar':'Reproducir pedido'}</button>{audioPlaying && <button onClick={()=>{audio.current?.pause();setAudioPlaying(false);}}>Detener audio</button>}<p role="status">{audioPlaying?'Reproduciendo…':session.played?'Reproducción terminada.':'Escucha el pedido completo antes de responder.'}</p><p>Audio sintético borrador, no revisado. <a href="/media/LICENSE-Mei.txt">Voz Mei · CC BY 3.0</a></p><p>{audioResource.attribution}</p></div>}
        {session.phase==='guided' && (unit.id==='p1.kana-palabras' ? guidedExample&&<div className="help guided-copy-example"><h3>Ejemplo para copiar</h3><p><span lang="ja">{guidedExample.form}</span>{guidedExample.meaning&&<> · <span lang="es">{guidedExample.meaning}</span></>}</p></div> : <div className="help"><h3>Apoyo guiado</h3><p>{unit.support}</p>{audioResource && <p lang="ja">{audioResource.transcript}</p>}</div>)}
        {session.helped && <div className="help"><h3>Ayuda consultada</h3><p>{unit.support}</p>{audioResource && <p lang="ja">{audioResource.transcript}</p>}<p>Este intento no cuenta como recuperación independiente.</p></div>}
        <div className="response-controls"><ResponseInput key={`${question.id}:${session.phase}`} value={draft} persistedResponse={session.response} mode={inputMode} pendingLatin={session.pendingLatin} language={responseLanguage} rows={responseRows[question.id]??1} disabled={!!session.feedback} saving={pending} inputRef={element=>{answer.current=element;}} onValueChange={(value,pendingLatin)=>{setDraft(value);void updateSession({response:value,pendingLatin});}} onModeChange={(mode:InputMode)=>void updateSession({inputMode:mode,pendingLatin:undefined})} onCompositionChange={value=>{composing.current=value;}} onSubmit={()=>{if(!session.feedback)void submit();}} promptId="prompt"/></div>
        {!session.feedback ? <div className="actions"><button className="primary" disabled={pending||!session.response.trim()||(!!audioResource&&!session.played)} onClick={()=>void submit()}>Comprobar respuesta</button><button disabled={pending||(!!audioResource&&!session.played)} onClick={()=>void submit(true)}>No lo sé</button>{session.phase!=='guided'&&!session.helped && <button disabled={pending} onClick={()=>void updateSession({helped:true})}>Consultar ayuda</button>}</div> : <div className={`feedback outcome-${session.feedback.outcome}`} role="status"><h3>{feedbackTitle}</h3>{session.feedback.outcome==='correct' ? <>{feedbackAttempt?.assisted&&<p>Esta vez respondiste con apoyo.</p>}{feedbackAttempt?.clockDoubt&&<p>Revisa la hora del equipo.</p>}</> : <p>{session.feedback.outcome==='incorrect'?`La respuesta esperada es: ${question.answers.join(' / ')}.`:session.feedback.outcome==='pending'?'Necesita revisión humana; no se marca como incorrecta.':'Respuesta registrada. Puedes consultar el modelo antes de continuar.'}{feedbackAttempt?.assisted?' Esta vez respondiste con apoyo.':''}{feedbackAttempt?.clockDoubt?' Revisa la hora del equipo.':''}</p>}{session.feedback.outcome==='unknown'&&<p lang={responseLanguage==='ja'?'ja':undefined}>{question.answers.join(' / ')}</p>}{audioResource && <p lang="ja">{audioResource.transcript}</p>}<button ref={feedbackButton} className="primary" disabled={pending} onClick={next}>{feedbackNextLabel}</button></div>}
        </>}
        <details className="study-details"><summary>Instrucciones y referencias</summary><p>Enter comprueba; Mayús + Enter inserta una línea. La confirmación de composición del IME no envía la respuesta.</p>{unit.id==='p1.kana-palabras'&&session.phase==='independent'&&!session.helped&&!session.feedback ? <p>Referencias: {unit.references.join(', ')}. {unit.license}</p> : <p>{unit.provenance} · Referencias: {unit.references.join(', ')}. {unit.license}</p>}{studyPresentation&&<p>Fuente de esta presentación: {studyPresentation.provenance}</p>}</details>
      </article>}
      {view==='samples' && <section className="sample-lab"><button className="text-button" onClick={()=>setView('home')}><ArrowLeft size={16}/>Volver</button><h1>Laboratorio de pruebas</h1><p>Estas muestras independientes no forman una secuencia curricular. Abrir otra puede reiniciar la actividad actual; tus intentos se conservan y puedes cancelar.</p>{units.map(u=><article className="card" key={u.id}><h2>{u.title}</h2><p>{u.family} · {modalityLabel[u.modality]} · material de prueba, revisión pendiente.</p><button disabled={pending} onClick={()=>chooseSample(u.id)}>Abrir muestra: {u.title}</button></article>)}</section>}
      {view==='reviews' && <Reviews state={state} pending={pending} onReview={review} onContinue={()=>setView('study')} onReturn={returnToBlock} onBrowse={()=>setView('catalog')}/>}
      {view==='history' && <Learning events={state.events} onContinue={()=>setView('study')}/>}
      {view==='catalog' && <CurriculumLoader pending={pending} onStudy={()=>setView('study')} initialChapterId={curriculumChapter} activeUnitId={session.unitId} onStudyUnit={id=>id===session.unitId?setView('study'):chooseSample(id)}/>}
      {view==='data' && <section><h1>Preferencias y datos</h1>{preferences}</section>}
      </fieldset>
    </main></div>{isProposal && <dialog ref={settings} className="settings-panel" aria-labelledby="settings-title" onCancel={e=>{e.preventDefault();closeSettings();}}><div className="settings-heading"><h2 id="settings-title">Preferencias y datos</h2><button className="icon-button" aria-label="Cerrar opciones" onClick={closeSettings}><X size={20}/></button></div><p className="settings-status" role="status">{pending?'Guardando…':status}</p>{settingsOpen && errorNotice}{preferences}</dialog>}<dialog ref={dialog} aria-labelledby="confirmation-title" onCancel={e=>{e.preventDefault();closeDialog();}}><h2 id="confirmation-title">{incoming?'Revisar restauración':'Cambiar de muestra'}</h2>{incoming?<><p>Perfil actual: {state.profileId.slice(0,8)}. Perfil del respaldo: {incoming.profileId.slice(0,8)}.</p><p>{state.profileId!==incoming.profileId?'El perfil actual no tiene intentos. Confirmar lo sustituirá por el perfil del respaldo.':'Se conservarán los intentos de este mismo perfil sin duplicarlos.'}</p><p>El bloque, respuesta y tema guardados pasarán a los del respaldo: {units.find(u=>u.id===incoming.session.unitId)!.title}, {incoming.session.phase}. Se descargará un respaldo del estado anterior antes de escribir.</p></>:<p>Abrir «{units.find(u=>u.id===switchTo)?.title}» reinicia el recorrido activo y su respuesta. Tus intentos se conservan. Puedes cancelar para continuar o descargar un respaldo antes del cambio.</p>}<div className="actions"><button autoFocus disabled={pending} onClick={closeDialog}>Conservar sesión actual</button><button disabled={pending} onClick={()=>void backup()}>Descargar respaldo actual</button><button className="primary" disabled={pending} onClick={()=>{if(incoming)void confirmRestore();else if(switchTo){begin(switchTo);closeDialog();}}}>{incoming?'Confirmar restauración':'Abrir y reiniciar recorrido'}</button></div></dialog></div>;
}
