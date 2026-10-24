import { responseFormatLabel, responseInstruction } from '../src/course/response-contract';
import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type KeyboardEvent, type SetStateAction } from 'react';
import { ArrowRight, Check, CircleHelp, Keyboard, RotateCcw, X } from 'lucide-react';
import { itemFor, items, recordAnswer, type Lesson, type Session, type Task } from './beginner-course';
import { convertBeginnerEdit, feedbackFor, finalizeBeginnerAnswer, inputModeForTask } from './beginner-input';
import { responseLanguageTag } from '../src/course/response-contract';
import { lessons as courseLessons, objectiveForTask } from '../src/course/catalog-runtime';
import { loadLessonPayload, requireLessonPayload, taskFromLessonPayload, type LessonPayload } from '../src/course/lesson-payload-contract';
import { listeningAudioFor } from './listening-practice-audio';
import ListeningPracticeAudio from './listening-practice-audio';
import { textForRef } from '../src/course/texts';
import { practiceRound } from '../src/course/practice-round';
import './beginner-practice.css';

type Props = {
  session:Session;
  lesson:Lesson;
  task:Task;
  access:'preview'|'published';
  ready:boolean;
  setSession:Dispatch<SetStateAction<Session>>;
  onAdvance:()=>void;
};

function japaneseAwareText(text:string) {
  const parts=text.split(/([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}、。，．・：；？！「」『』（）［］｛｝〜ー々〆ヵヶ]+)/u);
  return parts.map((part,index)=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(part)?<span key={index} lang="ja">{part}</span>:part);
}

/** Una misma interacción para práctica y repaso; contenido y resultado se conservan en Session. */
export default function BeginnerPractice({session,lesson,task:taskInput,access,ready,setSession,onAdvance}:Props) {
  const practiceWindow=practiceRound(session.taskIndex,lesson.tasks.length,lesson.reference);
  const continueLabel=practiceWindow.endsLesson?'Ver cierre':practiceWindow.endsRound?`Comenzar ronda ${practiceWindow.number+1} de ${practiceWindow.count}`:'Siguiente';
  const field=useRef<HTMLInputElement|HTMLTextAreaElement>(null),continueButton=useRef<HTMLButtonElement>(null),audioAction=useRef<HTMLButtonElement>(null);
  const dialog=useRef<HTMLDialogElement>(null),helpButton=useRef<HTMLButtonElement>(null);
  const composing=useRef(false),imeEnter=useRef(false);
  const selection=useRef<{start:number;end:number}|null>(null);
  const previous=useRef(session.answer),returnToField=useRef(false);
  const deferred=taskInput.payloadLoading==='deferred';
  const unitPayloadLesson=courseLessons.find(candidate=>candidate.reviewForUnitId===objectiveForTask(taskInput).unitId&&candidate.payloadLoading==='deferred');
  const payloadLesson=lesson.reviewBank?unitPayloadLesson:lesson.payloadLoading==='deferred'?lesson:unitPayloadLesson;
  const payloadId=deferred?payloadLesson?.id:undefined;
  const [empty,setEmpty]=useState(false),[hint,setHint]=useState(false),[pad,setPad]=useState(false),[payload,setPayload]=useState<LessonPayload>(),[payloadError,setPayloadError]=useState(false),[audioFailed,setAudioFailed]=useState(false),[audioHeard,setAudioHeard]=useState(false),[audioEndCount,setAudioEndCount]=useState(0);
  useEffect(()=>{let active=true;setPayload(undefined);setPayloadError(false);if(!deferred)return()=>{active=false;};if(!payloadId){setPayloadError(true);return()=>{active=false;};}loadLessonPayload(payloadId).then(value=>{if(active){try{setPayload(requireLessonPayload(value,payloadId));}catch{setPayloadError(true);}}}).catch(()=>{if(active)setPayloadError(true);});return()=>{active=false;};},[deferred,payloadId]);
  const payloadTask=payload?.tasks.find(candidate=>candidate.itemId===taskInput.itemId&&candidate.objectiveId===taskInput.objectiveId&&candidate.kind===taskInput.kind),task=payload&&payloadTask&&deferred?taskFromLessonPayload(payload,taskInput):taskInput;
  const payloadItem=payload?.items.find(candidate=>candidate.id===taskInput.itemId),item=payloadItem??itemFor(task.itemId),writing=task.kind==='writing',meaning=task.kind==='meaning',shortAnswer=task.kind==='short-answer',openResponse=task.kind==='open-response',mode=inputModeForTask(task);
  const listening=objectiveForTask(task).dimension==='listening-comprehension';
  const textPassage=textForRef(task.textRef);
  const sequenceTracks=textPassage?.kind==='listening'?textPassage.turns?.map(turn=>listeningAudioFor(turn.audioRef,access)):undefined;
  const completeSequence=sequenceTracks?.length&&sequenceTracks.every((entry):entry is NonNullable<typeof entry>=>!!entry)?sequenceTracks:undefined;
  const listeningAudio=listeningAudioFor(task.audioRef,access);
  const playback=completeSequence?.[0]??listeningAudio;
  const listeningReady=!!playback&&!audioFailed&&audioHeard;
  const structuredAnswer=shortAnswer&&objectiveForTask(task).dimension==='written-structure-retrieval';
  const result=session.feedback?feedbackFor(session,item,task):null;
  const responseFormat=responseFormatLabel(task.responseSpec);
  const listeningPlayer=listening?(playback
    ? <ListeningPracticeAudio key={task.id} media={playback.media} url={playback.url} sequence={completeSequence} actionRef={audioAction} onError={()=>setAudioFailed(true)} onEnded={()=>{setAudioHeard(true);setAudioEndCount(count=>count+1);}}/>
    : <p className="listening-audio-status" role="status">Audio no disponible o pendiente de revisión. Esta pregunta todavía no se puede responder.</p>):null;
  const introducedKanaIds=new Set([...(session.presentations??[]).flatMap(event=>event.objectiveIds),...lesson.introducedObjectiveIds]);
  const supportKana=items.filter(candidate=>candidate.id.startsWith('kana.')&&introducedKanaIds.has(`obj.${candidate.id}.kana-decoding`));

  useLayoutEffect(()=>{
    previous.current=session.answer;
    if(selection.current&&field.current){
      field.current.setSelectionRange(selection.current.start,selection.current.end);
      selection.current=null;
    }
  },[session.answer]);
  useLayoutEffect(()=>{
    const target=session.feedback?continueButton.current:listening&&!listeningReady?audioAction.current:field.current;
    if(ready&&target&&!target.matches(':disabled'))target.focus({preventScroll:true});
  },[session.feedback,task.id,ready,payload,listeningReady,audioEndCount]);
  if(deferred&&!payload&&!payloadError) return <section className="card practice-card" aria-live="polite"><div className="card-body">Verificando el contenido de la actividad…</div></section>;
  if(payloadError) return <section className="card practice-card" role="alert"><div className="card-body"><p>No se pudo verificar el contenido. Tu sesión permanece guardada.</p><button type="button" className="btn btn-outline-secondary" onClick={()=>window.location.reload()}>Recargar y reintentar</button></div></section>;
  if(deferred&&payload&&(!payloadTask||!payloadItem||payload.lessonId!==payloadId)) return <section className="card practice-card" role="alert"><div className="card-body">El payload no contiene la pregunta seleccionada. Tu sesión permanece guardada.</div></section>;
  function submit(omitted=false,explicitButton=false) {
    if(composing.current||(!explicitButton&&imeEnter.current)||session.feedback)return;
    if(listening&&!listeningReady)return;
    if(explicitButton)imeEnter.current=false;
    const rawAnswer=field.current?.value??session.answer;
    const answer=openResponse?rawAnswer:finalizeBeginnerAnswer(rawAnswer,task,session.pendingLatin);
    if(!omitted&&!answer.trim()){setEmpty(true);field.current?.focus();return;}
    setEmpty(false);
    setSession(s=>recordAnswer({...s,answer,pendingLatin:undefined},omitted,item,task));
  }
  function retry() {
    imeEnter.current=false;
    if(listening)setAudioHeard(false);
    setSession(s=>({...s,feedback:null,answer:'',pendingLatin:undefined,correctionUsed:true}));
  }
  function openHelp() { setSession(s=>({...s,helpUsed:true})); dialog.current?.showModal(); }
  function closeHelp() { dialog.current?.close(); }
  function insertKana(kana:string) {
    const answer=finalizeBeginnerAnswer(session.answer,task,session.pendingLatin);
    const start=field.current?.selectionStart??answer.length,end=field.current?.selectionEnd??start;
    const next=answer.slice(0,start)+kana+answer.slice(end);
    selection.current={start:start+kana.length,end:start+kana.length};
    setSession(s=>({...s,answer:next,pendingLatin:undefined,helpUsed:true}));
    returnToField.current=true;closeHelp();
  }

  function handleAnswerKeyDown(event:KeyboardEvent<HTMLInputElement|HTMLTextAreaElement>) {
    if(event.key!=='Enter') { imeEnter.current=false; return; }
    if(composing.current||event.nativeEvent.isComposing||event.keyCode===229) { imeEnter.current=true; return; }
    if(openResponse) {
      if(imeEnter.current) { event.preventDefault(); return; }
      if(event.ctrlKey||event.metaKey) { event.preventDefault(); if(!event.repeat)submit(false,true); }
      return;
    }
    event.preventDefault();
    if(imeEnter.current||event.repeat)return;
    submit();
  }

  if(openResponse) return <section className="card practice-card open-response-card" aria-label="Respuesta abierta">
    <div className="card-body">
      <div className="task-meta"><span><Keyboard size={16}/>{listening?'Comprensión auditiva':'Respuesta escrita'} · {responseFormat}</span><span>Por tu cuenta</span></div>
      {session.feedback==='submitted-for-review'?<div className="open-response-status" role="status" aria-live="polite">
        <h2>Respuesta enviada</h2><p>Tu respuesta quedó pendiente de revisión humana. Aún no tiene evaluación.</p>
        <p className="open-response-submission"><span>Tu respuesta:</span><span lang={responseLanguageTag(task.responseSpec)}>{session.answer}</span></p>
        <section aria-labelledby="open-response-model-title">
          <h3 id="open-response-model-title">Respuesta modelo</h3><p lang={responseLanguageTag(task.responseSpec)} className="open-response-model">{task.modelAnswer}</p>
        </section>
        <section aria-labelledby="open-response-self-check-title">
          <h3 id="open-response-self-check-title">Criterios de la rúbrica · {task.rubricRef}</h3>
          <ul>{task.selfCheckCriteria?.map((criterion,index)=><li key={`${index}-${criterion}`}>{criterion}</li>)}</ul>
          <p>La autoevaluación no cambia el resultado ni registra un acierto.</p>
        </section>
        <button ref={continueButton} type="button" className="btn btn-primary" onClick={onAdvance}>{continueLabel} <ArrowRight size={16}/></button>
      </div>:<><div className="practice-prompt open-response-prompt" id="open-response-prompt">
        <p>{japaneseAwareText(task.stimulus??'')}</p><h2>{task.prompt}</h2>
        {listeningPlayer}
      </div>
      <form onSubmit={event=>{event.preventDefault();submit(false,true);}} data-task-id={task.id}>
        <label className="form-label" htmlFor="beginner-open-response">Tu respuesta en {responseFormat}</label>
        <textarea id="beginner-open-response" ref={node=>{field.current=node;}} className="form-control beginner-answer open-response-answer" lang={responseLanguageTag(task.responseSpec)} value={session.answer} disabled={listening&&!listeningReady}
          aria-describedby={`open-response-prompt open-response-instruction${empty?' open-response-empty':''}`} aria-invalid={empty||undefined}
          autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} rows={5}
          placeholder="Escribe tu respuesta…" onChange={event=>{setEmpty(false);setSession(s=>({...s,answer:event.currentTarget.value,pendingLatin:undefined}));}}
          onCompositionStart={()=>{composing.current=true;imeEnter.current=false;}}
          onCompositionEnd={()=>{composing.current=false;imeEnter.current=true;}}
          onKeyDown={handleAnswerKeyDown}
          onKeyUp={event=>{if(event.key==='Enter')imeEnter.current=false;}}/>
        <p id="open-response-instruction" className="input-instruction">{listening&&!listeningReady?'Primero reproduce el audio completo. ':''}Escribe libremente en {responseFormat}. Enter añade una línea. Para enviar, usa el botón o Ctrl+Enter (Windows/Linux) o Cmd+Enter (Mac).</p>
        {empty&&<p id="open-response-empty" className="empty-answer" role="status">Escribe una respuesta antes de enviarla.</p>}
        <div className="practice-actions"><button type="submit" className="btn btn-primary" disabled={listening&&!listeningReady}>Enviar para revisión <ArrowRight size={16}/></button></div>
      </form></>}
    </div>
  </section>;

  return <section className="card practice-card" aria-label={lesson.review?'Actividad de repaso':'Actividad de práctica'}>
    <div className="card-body">
    <div className="task-meta"><span><Keyboard size={16}/>{listening?`Comprensión auditiva · ${responseFormat}`:meaning?'Significado · español':shortAnswer?structuredAnswer?'Construcción escrita':'Respuesta breve':mode==='latin'?'Lectura · letras latinas':mode==='katakana'?'Producción por teclado · katakana':'Producción por teclado · hiragana'}</span><span>{task.mode==='guided'?'Con apoyo':task.mode==='review'?'Repaso':'Por tu cuenta'}</span></div>
      {!result?<>
        <div className="practice-prompt" id="practice-prompt">
          <p>{responseInstruction(task)}</p>
          {listening ? listeningPlayer
            : <h2 lang={writing||shortAnswer?'es':meaning?'ja':'ja'} className={writing||meaning||shortAnswer?'meaning-stimulus':'kana-stimulus'}>{shortAnswer?japaneseAwareText(task.stimulus??item.form):task.stimulus??(writing?item.meaning:item.form)}</h2>}
          {writing&&!task.stimulus&&<span>{item.context}</span>}
        </div>
        {task.mode==='guided'&&<p className="practice-guided"><span>Ejemplo con apoyo: </span><strong lang="ja">{item.form}</strong> → {writing||meaning?item.meaning:item.reading}</p>}
        <form onSubmit={event=>{event.preventDefault();submit();}} data-task-id={task.id}>
          <label className="form-label" htmlFor="beginner-answer">{listening?`Respuesta en ${responseFormat}`:writing?`Respuesta en ${mode==='katakana'?'katakana':'hiragana'}`:meaning?'Significado en español':shortAnswer?task.responseSpec.language==='ja'&&task.responseSpec.system==='free-text'?'Respuesta breve en japonés':task.responseSpec.system==='romaji'?'Respuesta breve en letras latinas':task.responseSpec.system==='hiragana'?'Respuesta breve en hiragana':task.responseSpec.system==='katakana'?'Respuesta breve en katakana':'Respuesta breve':'Lectura en letras latinas'}</label>
          <input id="beginner-answer" ref={node=>{field.current=node;}} type="text" className="form-control beginner-answer" lang={responseLanguageTag(task.responseSpec)} value={session.answer} disabled={listening&&!listeningReady}
            aria-describedby={`practice-prompt input-instruction${empty?' empty-answer':''}`} aria-invalid={empty||undefined}
            autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done"
            placeholder={writing?'Escribe con tu teclado habitual…':meaning?'Escribe el significado…':shortAnswer?'Escribe tu respuesta…':'Escribe la lectura…'}
            onChange={event=>{
              const target=event.currentTarget,native=event.nativeEvent as InputEvent;
              const edit=convertBeginnerEdit(previous.current,target.value,target.selectionStart??target.value.length,target.selectionEnd??target.value.length,task,native.inputType??'insertText',composing.current,session.pendingLatin);
              previous.current=edit.value;
              if(edit.value!==target.value)selection.current={start:edit.selectionStart,end:edit.selectionEnd};
              setEmpty(false);setSession(s=>({...s,answer:edit.value,pendingLatin:edit.pendingLatin}));
            }}
            onCompositionStart={()=>{composing.current=true;imeEnter.current=false;}}
            onCompositionEnd={()=>{composing.current=false;imeEnter.current=true;}}
            onKeyDown={handleAnswerKeyDown}
            onKeyUp={event=>{if(event.key==='Enter')imeEnter.current=false;}}/>
          <p id="input-instruction" className="input-instruction">{listening?listeningReady?`Responde en ${responseFormat}. Puedes reproducir el audio de nuevo.`:`Primero reproduce el audio completo; luego podrás responder en ${responseFormat}.`:writing?`Romaji → ${mode==='katakana'?'katakana':'hiragana'} automáticamente.`:shortAnswer?task.responseSpec.language==='ja'&&task.responseSpec.system==='free-text'?'Responde en japonés; se aceptan las variantes declaradas.':task.responseSpec.system==='hiragana'?'Responde en hiragana.':task.responseSpec.system==='katakana'?'Responde en katakana.':task.responseSpec.language==='es'?'Responde en español.':'Responde según el sistema indicado.':'Aquí la respuesta se conserva en letras latinas.'} {!listening&&<><kbd>Enter</kbd> comprueba.</>}</p>
          {empty&&<p id="empty-answer" className="empty-answer" role="status">Escribe una respuesta o elige «No lo recuerdo».</p>}
          <div className="practice-actions">
            <button className="btn btn-link" type="button" disabled={listening&&!listeningReady} onClick={()=>submit(true,true)}>No lo recuerdo</button>
            <button className="btn btn-primary" type="button" disabled={listening&&!listeningReady} onClick={()=>submit(false,true)}>Comprobar <ArrowRight size={16}/></button>
          </div>
        </form>
        {!listening&&<div className="practice-support"><button ref={helpButton} type="button" className="btn btn-outline-secondary" onClick={openHelp}><CircleHelp size={16}/>Ayuda</button><small>{session.correctionUsed?'Ya viste la corrección de esta pregunta.':session.helpUsed?'La ayuda que abriste queda registrada.':task.mode==='guided'?'Esta pregunta tiene el ejemplo a la vista.':'Puedes responder sin abrir ayuda.'}</small></div>}
      </>:<div className={`practice-feedback result-${result.visualResult}`} role="status" aria-atomic="true">
        <span className="practice-result-icon">{result.outcome==='correct'||result.kind==='redirected'?<Check size={25}/>:<RotateCcw size={25}/>}</span>
        <h2>{result.title}</h2>
        <p className="practice-expected"><span lang="ja">{item.form}</span><span>{meaning?'Significado':writing?'Forma esperada':shortAnswer?'Respuesta esperada':'Lectura esperada'}: <strong lang={shortAnswer?responseLanguageTag(task.responseSpec):writing?'ja':meaning?'es':'ja-Latn'}>{result.expected}</strong></span></p>
        <p className="practice-your-answer">Tu respuesta: <span lang={shortAnswer?responseLanguageTag(task.responseSpec):writing?'ja':meaning||result.kind==='redirected'?'es':'ja-Latn'}>{session.answer||'No lo recuerdo'}</span></p>
        {listening&&(completeSequence?.length||listeningAudio?.media.transcript)&&<div className="listening-transcript"><h3>Transcripción</h3>{completeSequence?completeSequence.map((track,index)=><p key={`${index}-${track.media.id}`} lang="ja">{track.media.transcript}</p>):<p lang="ja">{listeningAudio?.media.transcript}</p>}</div>}
        <p>{result.explanation}</p><small>{result.evidenceText}</small>
        <div className="practice-actions">
          {result.outcome!=='correct'&&<button type="button" className="btn btn-outline-secondary" onClick={retry}>{result.kind==='redirected'?'Practicar la lectura':'Reintentar'}</button>}
          <button ref={continueButton} type="button" className="btn btn-primary" onKeyDown={event=>{if(event.key==='Enter'&&event.repeat)event.preventDefault();}} onClick={onAdvance}>{continueLabel} <ArrowRight size={16}/></button>
        </div><p className="input-instruction"><kbd>Enter</kbd> continúa. {result.outcome!=='correct'&&(result.kind==='redirected'?'Volver a leer será práctica con apoyo.':'Reintentar cuenta como práctica tras corrección.')}</p>
      </div>}
    </div>
    <dialog ref={dialog} className="practice-help" aria-labelledby="practice-help-title" onClose={()=>{if(returnToField.current)field.current?.focus({preventScroll:true});else helpButton.current?.focus({preventScroll:true});returnToField.current=false;}}>
      <div className="practice-help-heading"><h2 id="practice-help-title">Ayuda para esta pregunta</h2><button className="btn btn-link" type="button" onClick={closeHelp} aria-label="Cerrar ayuda"><X/></button></div>
      <p>{writing?'Escribe romaji y se convertirá al kana de la actividad. También puedes usar el teclado japonés de tu dispositivo.':meaning?'Escribe el significado en español. Se aceptan las variantes registradas para esta palabra.':shortAnswer?'Responde en texto a la consigna. La referencia queda disponible si muestras la pista.':'Escribe la lectura con letras latinas. En este ejercicio no se convierte a hiragana.'}</p>
      <p className="small text-secondary">La conversión de teclado no revela qué respuesta se espera. Mostrar una pista o usar los signos de abajo sí cuenta como apoyo.</p>
      <button type="button" className="btn btn-outline-secondary" onClick={()=>{setHint(true);setSession(s=>({...s,helpUsed:true}));}}>Mostrar pista</button>
      {hint&&<p className="hint-box">{shortAnswer?<>Respuesta de referencia: {task.acceptedAnswers?.[0]}</>:<><span lang="ja">{item.form}</span> → {writing||meaning?item.meaning:item.reading}</>}</p>}
      {writing&&<><button type="button" className="btn btn-outline-secondary" onClick={()=>{setPad(true);setSession(s=>({...s,helpUsed:true}));}}>Abrir teclado de apoyo</button>{pad&&<div className="beginner-kana-pad">{supportKana.map(kana=><button key={kana.id} type="button" className="btn btn-outline-secondary" lang="ja" aria-label={`Insertar ${kana.form}`} onClick={()=>insertKana(kana.form)}>{kana.form}</button>)}</div>}</>}
      <p><kbd>Esc</kbd> cierra la ayuda. <kbd>Tab</kbd> recorre sus controles.</p>
    </dialog>
  </section>;
}
