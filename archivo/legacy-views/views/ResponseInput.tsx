import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import type { InputMode } from '../learning/study-contract';
import { convertTypedEdit, finalizeJapaneseInput, type PendingLatinBuffer } from '../learning/input-conversion';

export default function ResponseInput({value,persistedResponse,mode,pendingLatin,language,disabled,saving,onValueChange,onModeChange,onSubmit,onCompositionChange,inputRef,promptId,rows}:{
  value:string;persistedResponse:string;mode:InputMode;pendingLatin?:PendingLatinBuffer;language:'ja'|'es'|'romaji';disabled:boolean;
  saving:boolean;rows:1|3;
  onValueChange:(value:string,pendingLatin?:PendingLatinBuffer)=>void;onModeChange:(mode:InputMode)=>void;onSubmit:()=>void;onCompositionChange:(value:boolean)=>void;inputRef:(element:HTMLTextAreaElement|null)=>void;promptId:string;
}) {
  const [activeMode,setActiveMode]=useState(mode);
  const localRef=useRef<HTMLTextAreaElement|null>(null),previous=useRef(value),pending=useRef(pendingLatin),selection=useRef<{start:number;end:number}|null>(null),composing=useRef(false),ignoreFinalEnter=useRef(false),lastMode=useRef(mode),queuedMode=useRef<InputMode|undefined>(undefined),mounted=useRef(false);
  useEffect(()=>{
    if(lastMode.current!==mode){lastMode.current=mode;if(queuedMode.current!==mode&&!queuedMode.current){setActiveMode(mode);pending.current=undefined;previous.current=value;}}
    if(!saving&&queuedMode.current){if(queuedMode.current!==mode){setActiveMode(mode);pending.current=undefined;previous.current=value;}queuedMode.current=undefined;}
    if(!saving&&!queuedMode.current&&persistedResponse===value)pending.current=pendingLatin;
  },[mode,value,persistedResponse,pendingLatin,saving]);
  useLayoutEffect(()=>{
    previous.current=value;
    const field=localRef.current;
    const resize=()=>{if(!field)return;field.style.height='auto';field.style.height=`${Math.max(field.scrollHeight+field.offsetHeight-field.clientHeight,46)}px`;};
    resize();window.addEventListener('resize',resize);
    if(selection.current&&localRef.current){localRef.current.setSelectionRange(selection.current.start,selection.current.end);selection.current=null;}
    else if(!mounted.current&&localRef.current)localRef.current.setSelectionRange(value.length,value.length);
    mounted.current=true;
    return()=>window.removeEventListener('resize',resize);
  },[value,rows]);
  function assign(element:HTMLTextAreaElement|null){localRef.current=element;inputRef(element);}
  function finalizePending(){
    if((activeMode!=='hiragana'&&activeMode!=='katakana')||!pending.current)return;
    const current=localRef.current?.value??value;
    const next=finalizeJapaneseInput(current,activeMode,pending.current);
    pending.current=undefined;previous.current=next;
    if(next!==current){const caret=localRef.current?.selectionStart??next.length;const shift=next.length-current.length;selection.current={start:Math.max(0,caret+shift),end:Math.max(0,caret+shift)};onValueChange(next,undefined);}
    else onValueChange(current,undefined);
  }
  function changed(event:ChangeEvent<HTMLTextAreaElement>){
    const target=event.currentTarget,native=event.nativeEvent as InputEvent;
    const result=convertTypedEdit(previous.current,target.value,target.selectionStart,target.selectionEnd,activeMode,native.inputType??'',composing.current,pending.current);
    pending.current=result.pendingLatin;previous.current=result.value;
    if(result.value!==target.value){selection.current={start:result.selectionStart,end:result.selectionEnd};}
    onValueChange(result.value,result.pendingLatin);
  }
  function keyDown(event:KeyboardEvent<HTMLTextAreaElement>){
    if(event.key!=='Enter'){ignoreFinalEnter.current=false;return;}
    if(event.shiftKey||composing.current||event.nativeEvent.isComposing||event.keyCode===229)return;
    if(ignoreFinalEnter.current){ignoreFinalEnter.current=false;event.preventDefault();return;}
    event.preventDefault();finalizePending();onSubmit();
  }
  function changeMode(next:InputMode){pending.current=undefined;queuedMode.current=next;setActiveMode(next);onModeChange(next);}
  const responseLabel=language==='ja'?'Respuesta en japonés':language==='romaji'?'Respuesta en letras latinas':'Respuesta en español';
  const conversionHint=language!=='ja'?undefined:activeMode==='hiragana'?'El romaji se convierte a hiragana al escribir.':activeMode==='katakana'?'El romaji se convierte a katakana al escribir.':'Modo latino: el texto existente se conserva.';
  const modes:[InputMode,string,string][]=[['hiragana','あ','Hiragana'],['katakana','ア','Katakana'],['latin','A','Letras latinas']];
  return <>
    <div className="response-heading"><label htmlFor="response">{responseLabel}</label>{conversionHint&&<span id="response-hint" className="input-hint">{conversionHint}</span>}</div>
    {language==='ja'&&<div className="input-mode" role="group" aria-label="Modo de escritura">{modes.map(([mode,symbol,label])=><button key={mode} type="button" aria-label={label} aria-pressed={activeMode===mode} disabled={disabled} onClick={()=>changeMode(mode)}>{symbol}</button>)}</div>}
    <textarea id="response" ref={assign} rows={rows} lang={language==='ja'?'ja':language==='romaji'?'ja-Latn':'es'} aria-describedby={conversionHint?`${promptId} response-hint`:promptId} autoComplete="off" autoCapitalize="off" spellCheck={false} value={value} disabled={disabled} onChange={changed}
      onCompositionStart={()=>{composing.current=true;onCompositionChange(true);}}
      onCompositionEnd={()=>{composing.current=false;ignoreFinalEnter.current=true;onCompositionChange(false);}}
      onKeyDown={keyDown} onKeyUp={event=>{if(event.key==='Enter'&&ignoreFinalEnter.current)ignoreFinalEnter.current=false;}}/>
  </>;
}
