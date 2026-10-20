import { convertTypedEdit, finalizeJapaneseInput } from '../src/learning/input-conversion';
import type { InputMode } from '../src/learning/study-contract';
import { activeAttempt, evaluateAttempt, expectedAnswer, inputModeForResponse, itemFor, lessons, matchedWrittenAlternative, normalise, type Attempt, type Item, type Session, type Task } from './beginner-course';

export type { PendingLatinBuffer } from '../src/learning/input-conversion';
export type BeginnerInputMode = InputMode;
export type BeginnerEdit = ReturnType<typeof convertTypedEdit>;

/** El contrato de respuesta declara el sistema; no se infiere desde el texto del estímulo. */
export function inputModeForTask(task:Task):BeginnerInputMode {
  return inputModeForResponse(task.responseSpec);
}

export function convertBeginnerEdit(previous:string,next:string,selectionStart:number,selectionEnd:number,task:Task,inputType:string,composing:boolean,pendingLatin?:BeginnerEdit['pendingLatin']):BeginnerEdit {
  return convertTypedEdit(previous,next,selectionStart,selectionEnd,inputModeForTask(task),inputType,composing,pendingLatin);
}

/** Finaliza el último romaji pendiente; el texto japonés confirmado por un IME permanece intacto. */
export function finalizeBeginnerAnswer(value:string,task:Task,pendingLatin?:BeginnerEdit['pendingLatin']) {
  const mode=inputModeForTask(task);
  return mode==='latin'?value:finalizeJapaneseInput(value,mode,pendingLatin);
}

export type FeedbackKind='correct'|'fail'|'near'|'omitted'|'assisted'|'retry'|'empty'|'redirected';
export type FeedbackVisualResult='success'|'failure'|'near'|'omitted'|'neutral'|'recognized';
export type DemoFeedback={
  outcome:Attempt['outcome']|null;
  kind:FeedbackKind;
  title:string;
  explanation:string;
  visualResult:FeedbackVisualResult;
  evidence:'independent'|'helped'|'retry';
  evidenceText:string;
  expected?:string;
  diagnosis?:Attempt['diagnosis'];
};

/** Devuelve feedback derivado para la pregunta activa, incluso antes de enviar una respuesta vacía. */
export function feedbackFor(session:Session,itemOverride?:Item,taskOverride?:Task):DemoFeedback|null {
  if(session.phase!=='practice')return null;
  if(!session.feedback) {
    if(session.answer.trim())return null;
    return {outcome:null,kind:'empty',title:'Escribe una respuesta',explanation:'Cuando quieras, escribe lo que recuerdas. También puedes indicar que no lo recuerdas.',visualResult:'neutral',evidence:'independent',evidenceText:'Aún no hay un intento registrado.'};
  }
  const attempt=activeAttempt(session);
  return attempt?feedbackForAttempt(attempt,itemOverride,taskOverride):null;
}

/** Feedback para cualquier intento, útil también en historial; ayuda y resultado siguen separados. */
export function feedbackForAttempt(attempt:Attempt,itemOverride?:Item,taskOverride?:Task):DemoFeedback {
  const original=attempt;
  const evaluated=evaluateAttempt(attempt);
  attempt=evaluated;
  const item=itemOverride??itemFor(attempt.itemId),task=taskOverride??lessons.find(lesson=>lesson.id===attempt.lessonId)?.tasks.find(value=>value.id===attempt.taskId),expected=expectedAnswer(item,attempt.kind,task);
  const writtenAlternative=attempt.kind==='writing'?matchedWrittenAlternative(item,attempt.answer):undefined;
  const correctExplanation=writtenAlternative?`Variante escrita aceptada: ${writtenAlternative}. La forma de referencia es ${item.form}.`:attempt.kind==='reading'&&normalise(attempt.answer,'reading')!==normalise(item.reading,'reading')?'Variante de lectura aceptada. Se muestra también la lectura de referencia.':'Coincide con la respuesta esperada.';
  const assisted=attempt.assisted||attempt.mode==='guided',retry=attempt.correction;
  const evidence=retry?'retry':assisted?'helped':'independent';
  const evidenceText=retry?'Intento tras ver la corrección.':assisted?'Con apoyo; no cuenta como recuperación independiente.':'Sin ayuda ni corrección.';
  const common={outcome:attempt.outcome,expected,evidence,evidenceText,diagnosis:attempt.diagnosis} as const;
  if(attempt.outcome==='redirected')return {...common,kind:'redirected',title:'Significado correcto',explanation:`«${original.answer.trim()}» es correcto como significado. Aquí se pide la lectura: ${item.reading}. No cuenta como fallo.`,visualResult:'recognized',evidenceText:evaluated.reclassified?'Evaluación anterior corregida; lectura aún sin evaluar.':'Significado reconocido. La lectura queda sin evaluar.'};
  if(attempt.outcome==='omitted')return {...common,kind:'omitted',title:'Vamos a repasarla',explanation:'Puedes revisar la respuesta y continuar.',visualResult:'omitted'};
  if(retry)return {...common,kind:'retry',title:attempt.outcome==='correct'?'Correcto tras la corrección':'Aún no coincide',explanation:attempt.outcome==='correct'?correctExplanation:'Compara tu respuesta con la forma esperada.',visualResult:attempt.outcome==='correct'?'success':'failure'};
  if(attempt.outcome==='correct'&&assisted)return {...common,kind:'assisted',title:'Correcto con apoyo',explanation:correctExplanation,visualResult:'success'};
  if(attempt.outcome==='correct')return {...common,kind:'correct',title:'Correcto',explanation:correctExplanation,visualResult:'success'};
  if(attempt.diagnosis==='near-form')return {...common,kind:'near',title:'Casi en la forma',explanation:`${nearDifference(attempt.answer,expected)} Sigue siendo incorrecta.`,visualResult:'near'};
  return {...common,kind:'fail',title:'Aún no coincide',explanation:'Compara tu respuesta con la forma esperada.',visualResult:'failure'};
}

function nearDifference(answer:string,expected:string) {
  const actual=[...normalise(answer,'writing')],target=[...normalise(expected,'writing')];
  let position=0;while(position<actual.length&&actual[position]===target[position])position++;
  if(actual.length<target.length)return `Falta ${target[position]} en la posición ${position+1}.`;
  if(actual.length>target.length)return `Sobra ${actual[position]} en la posición ${position+1}.`;
  return `En la posición ${position+1} corresponde ${target[position]}, no ${actual[position]}.`;
}
