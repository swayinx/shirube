import { allQuestions, questionFor, unitFor } from '../learning/content';
import type { Attempt } from '../learning/engine';

export const outcomeLabel = {correct:'Coincidencia reconocida',incorrect:'Respuesta por corregir',pending:'Revisión pendiente',unknown:'No lo sé'};
export const modalityLabel:Record<string,string> = {lectura:'Lectura',escucha:'Escucha',produccion_escrita:'Producción escrita'};

// Copy de presentación: no modifica objetivos, variantes ni el manifiesto del curso.
const objectiveNames:Record<string,string> = {
  'lectura.palabra.mizu':'Leer una palabra en hiragana',
  'lectura.sentido.mizu':'Interpretar una palabra en contexto',
  'lectura.aviso.plazo':'Identificar el plazo de devolución',
  'lectura.aviso.condicion':'Localizar el trámite de ampliación',
  'lectura.aviso.sintesis':'Resumir plazo y condición',
};
export function describeObjective(questionId:string) {
  const question=questionFor(questionId)!;
  const unit=unitFor(questionId)!;
  const canonical=allQuestions.find(q=>q.objective===question.objective)!;
  const ordinal=[...new Set(unit.questions.map(q=>q.objective))].indexOf(question.objective)+1;
  const title=question.audioId ? `Identificar bebida y cantidad · pedido ${ordinal}`
    :question.objective.startsWith('lectura.kana.') ? `Reconocer el hiragana 「${canonical.stimulus}」`
    :objectiveNames[question.objective] ?? canonical.prompt;
  return {title,unit};
}
export function RecordedDate({at}:{at:string}) {
  return <time dateTime={at}>{new Date(at).toLocaleString('es',{timeZoneName:'short'})}</time>;
}
export function AttemptConditions({event}:{event:Attempt}) {
  return <ul className="attempt-conditions">
    <li>{event.assisted?'Con apoyo (guía o ayuda consultada)':'Sin ayuda registrada'}</li>
    {event.correction&&<li>Repetición sin separación; no es recuperación independiente.</li>}
    {event.clockDoubt&&<li>Hora dudosa; no actualiza memoria. Revisa el reloj del equipo.</li>}
    {event.outcome==='pending'&&<li>Sin dictamen humano; no cuenta como acierto ni fallo de memoria.</li>}
    {event.outcome==='unknown'&&<li>No se recuperó la respuesta; no es un acierto.</li>}
    {event.independent&&<li>Intento en condiciones independientes; no certifica dominio.</li>}
  </ul>;
}
