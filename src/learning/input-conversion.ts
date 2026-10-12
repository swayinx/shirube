import { toKana, toKatakana } from 'wanakana';
import type { InputMode } from './study-contract';

export type PendingLatinBuffer = { start:number; text:string };
export type EditResult = { value:string; selectionStart:number; selectionEnd:number; pendingLatin?:PendingLatinBuffer };
const latinRun=/[A-Za-z']+$/u;

/** Convierte texto romaji recién editado; el modo latino, composición y japonés compuesto se conservan. */
export function convertTypedEdit(previous:string,next:string,selectionStart:number,selectionEnd:number,mode:InputMode,inputType:string,composing:boolean,pendingLatin?:PendingLatinBuffer):EditResult {
  const {start,oldEnd,newEnd}=diff(previous,next), inserted=next.slice(start,newEnd);
  if (mode==='latin') return {value:next,selectionStart,selectionEnd};
  if (composing) return {value:next,selectionStart,selectionEnd,pendingLatin:shiftPending(pendingLatin,next,start,oldEnd,newEnd)};
  if (inputType==='insertFromPaste'&&/^[A-Za-z']+$/u.test(inserted)) {
    const converted=finalizeRoman(inserted,mode),value=`${next.slice(0,start)}${converted}${next.slice(newEnd)}`,caret=start+converted.length;
    return {value,selectionStart:caret,selectionEnd:caret,pendingLatin:remapPending(pendingLatin,value,start,oldEnd,converted.length)};
  }
  if(inputType.startsWith('delete'))return {value:next,selectionStart,selectionEnd,pendingLatin:adjustPendingDelete(pendingLatin,next,start,oldEnd,newEnd,mode)};
  if (inputType!=='insertText') return {value:next,selectionStart,selectionEnd,pendingLatin:shiftPending(pendingLatin,next,start,oldEnd,newEnd)};
  const adjacent=pendingLatin&&pendingLatin.start+pendingLatin.text.length===start&&previous.slice(pendingLatin.start,start)===pendingLatin.text?pendingLatin:undefined;
  if (inserted&&/^[A-Za-z']+$/u.test(inserted)) {
    if (pendingLatin&&!adjacent) {
      const shifted=shiftPending(pendingLatin,next,start,oldEnd,newEnd);
      if(!shifted){
        const editEnd=Math.max(newEnd,pendingLatin.start+pendingLatin.text.length+newEnd-oldEnd),editStart=Math.min(start,pendingLatin.start),candidate=next.slice(editStart,editEnd);
        if(/^[A-Za-z']+$/u.test(candidate)){
          const converted=toKana(candidate,{IMEMode:mode==='katakana'?'toKatakana':'toHiragana'}),value=`${next.slice(0,editStart)}${converted}${next.slice(editEnd)}`,caret=editStart+converted.length,tail=converted.match(latinRun)?.[0]??'';
          return {value,selectionStart:caret,selectionEnd:caret,pendingLatin:tail?{start:caret-tail.length,text:tail}:undefined};
        }
        const converted=toKana(inserted,{IMEMode:mode==='katakana'?'toKatakana':'toHiragana'}),value=`${next.slice(0,start)}${converted}${next.slice(newEnd)}`,caret=start+converted.length,tail=converted.match(latinRun)?.[0]??'';
        return {value,selectionStart:caret,selectionEnd:caret,pendingLatin:tail?{start:caret-tail.length,text:tail}:undefined};
      }
      const active=toKana(inserted,{IMEMode:mode==='katakana'?'toKatakana':'toHiragana'}),tail=active.match(latinRun)?.[0]??'';
      if(tail){
        const resolved=finalizeRoman(shifted.text,mode),oldEndAt=shifted.start+shifted.text.length,oldDelta=resolved.length-shifted.text.length;
        const settled=`${next.slice(0,shifted.start)}${resolved}${next.slice(oldEndAt)}`,insertAt=shifted.start<=start?start+oldDelta:start;
        const value=`${settled.slice(0,insertAt)}${active}${settled.slice(insertAt+inserted.length)}`,caret=selectionStart+active.length-inserted.length+(oldEndAt<=start?oldDelta:0);
        return {value,selectionStart:caret,selectionEnd:caret,pendingLatin:{start:insertAt+active.length-tail.length,text:tail}};
      }
      const converted=finalizeRoman(inserted,mode),value=`${next.slice(0,start)}${converted}${next.slice(newEnd)}`,caret=selectionStart+converted.length-inserted.length;
      return {value,selectionStart:caret,selectionEnd:caret,pendingLatin:remapPending(pendingLatin,value,start,oldEnd,converted.length)};
    }
    const from=adjacent?.start??start,converted=toKana(`${adjacent?.text??''}${inserted}`,{IMEMode:mode==='katakana'?'toKatakana':'toHiragana'});
    const value=`${next.slice(0,from)}${converted}${next.slice(newEnd)}`,caret=from+converted.length,tail=converted.match(latinRun)?.[0]??'';
    const prior=shiftPending(pendingLatin,next,start,oldEnd,newEnd,adjacent);
    return {value,selectionStart:caret,selectionEnd:caret,pendingLatin:tail?{start:caret-tail.length,text:tail}:prior};
  }
  if (inserted&&adjacent) {
    const converted=finalizeRoman(adjacent.text,mode),value=`${next.slice(0,adjacent.start)}${converted}${next.slice(start)}`,shift=converted.length-adjacent.text.length;
    return {value,selectionStart:selectionStart+shift,selectionEnd:selectionEnd+shift,pendingLatin:shiftPending(pendingLatin,next,start,oldEnd,newEnd,adjacent)};
  }
  return {value:next,selectionStart,selectionEnd,pendingLatin:shiftPending(pendingLatin,next,start,oldEnd,newEnd)};
}

/** Finaliza únicamente el buffer que este modo dejó pendiente; texto latino anterior no se reinterpreta. */
export function finalizeJapaneseInput(value:string,mode:Exclude<InputMode,'latin'>,pendingLatin?:PendingLatinBuffer):string {
  if (!pendingLatin||value.slice(pendingLatin.start,pendingLatin.start+pendingLatin.text.length)!==pendingLatin.text) return value;
  const completed=finalizeRoman(pendingLatin.text,mode);
  return `${value.slice(0,pendingLatin.start)}${completed}${value.slice(pendingLatin.start+pendingLatin.text.length)}`;
}

export function validPendingLatin(text:string,mode:Exclude<InputMode,'latin'>) {
  if (!/^[A-Za-z']+$/u.test(text)) return false;
  return toKana(text,{IMEMode:mode==='katakana'?'toKatakana':'toHiragana'}).endsWith(text);
}

function finalizeRoman(text:string,mode:Exclude<InputMode,'latin'>) {
  const converted=toKana(text,{IMEMode:false});
  return mode==='katakana'?toKatakana(converted):converted;
}
function shiftPending(pending:PendingLatinBuffer|undefined,next:string,start:number,oldEnd:number,newEnd:number,consumed?:PendingLatinBuffer) {
  if (!pending||pending===consumed) return undefined;
  let shifted:PendingLatinBuffer;
  if (start>=pending.start+pending.text.length) shifted=pending;
  else if (oldEnd<=pending.start) shifted={...pending,start:pending.start+newEnd-oldEnd};
  else return undefined;
  return next.slice(shifted.start,shifted.start+shifted.text.length)===shifted.text?shifted:undefined;
}
function remapPending(pending:PendingLatinBuffer|undefined,next:string,start:number,oldEnd:number,replacementLength:number) {
  if(!pending)return undefined;
  const replacedLength=oldEnd-start,delta=replacementLength-replacedLength;
  let shifted:PendingLatinBuffer;
  if(oldEnd<=pending.start)shifted={...pending,start:pending.start+delta};
  else if(start>=pending.start+pending.text.length)shifted=pending;
  else return undefined;
  return next.slice(shifted.start,shifted.start+shifted.text.length)===shifted.text?shifted:undefined;
}
function adjustPendingDelete(pending:PendingLatinBuffer|undefined,next:string,start:number,oldEnd:number,newEnd:number,mode:Exclude<InputMode,'latin'>) {
  if(!pending)return undefined;
  const bufferEnd=pending.start+pending.text.length;
  if(start>=bufferEnd)return next.slice(pending.start,pending.start+pending.text.length)===pending.text?pending:undefined;
  if(oldEnd<=pending.start){const shifted={...pending,start:pending.start+newEnd-oldEnd};return next.slice(shifted.start,shifted.start+shifted.text.length)===shifted.text?shifted:undefined;}
  const removed=Math.max(0,Math.min(oldEnd,bufferEnd)-Math.max(start,pending.start));
  const candidateLength=pending.text.length-removed;
  if(candidateLength<=0)return undefined;
  const candidateStart=start<pending.start?start:pending.start;
  const candidate={start:candidateStart,text:next.slice(candidateStart,candidateStart+candidateLength)};
  return validPendingLatin(candidate.text,mode)&&next.slice(candidate.start,candidate.start+candidate.text.length)===candidate.text?candidate:undefined;
}
function diff(previous:string,next:string) {
  let start=0;while(start<previous.length&&start<next.length&&previous[start]===next[start])start++;
  let suffix=0;while(suffix<previous.length-start&&suffix<next.length-start&&previous[previous.length-1-suffix]===next[next.length-1-suffix])suffix++;
  return {start,oldEnd:previous.length-suffix,newEnd:next.length-suffix};
}
