import type {EvidenceRow} from '../src/course/evidence';
import {dimensionLabels,modalityLabels} from '../src/course/labels';

export default function EvidenceSummary({rows,label}:{rows:EvidenceRow[];label:string}){
  return <section className="unit-evidence" aria-label={label}>
    <h3>Evidencia por habilidad</h3>
    <p className="evidence-note">Porcentaje de primeras respuestas independientes en estos objetivos, incluidas otras actividades y repasos. No estima dominio ni probabilidad de recordar.</p>
    {!rows.length&&<p>No hay objetivos evaluables en esta selección.</p>}
    {rows.map(row=><details key={`${row.modality}:${row.dimension}`} className="evidence-skill" data-evidence-skill={`${row.modality}:${row.dimension}`}>
      <summary><span>{modalityLabels[row.modality]} · {dimensionLabels[row.dimension]}<small>{row.coveredObjectives}/{row.totalObjectives} objetivos con respuestas independientes</small></span><strong>{row.percent===null?'Sin datos':`${Math.round(row.percent)} %`}</strong></summary>
      {row.total>0&&<p>{row.correct} aciertos de {row.total} primeras respuestas independientes · {row.wrong} errores · {row.omitted} sin respuesta.</p>}
      {row.helped>0&&<p>{row.helped} primeras respuestas con apoyo, fuera del porcentaje.</p>}
      {row.redirected>0&&<p>{row.redirected} primeras respuestas válidas para otra consigna, fuera del porcentaje.</p>}
      <ul>{row.objectives.map(objective=><li key={objective.objectiveId} data-objective-id={objective.objectiveId}><span lang="ja">{objective.form}</span><span>{objective.percent===null?'Sin respuestas independientes':`${Math.round(objective.percent)} % · ${objective.correct}/${objective.total}`}</span></li>)}</ul>
    </details>)}
    <details className="evidence-method"><summary>Cómo se calcula</summary><p>Cuenta la primera respuesta registrada por pregunta y ronda. Una omisión independiente cuenta en el denominador; ayuda, corrección y respuesta para otra consigna quedan aparte. Un reintento no reemplaza el primer resultado. La cobertura se refiere al catálogo actual.</p><p>Producir una forma con teclado no acredita escritura manual, habla ni producción libre de mensajes. Escuchar un ejemplo tampoco acredita una respuesta de escucha.</p></details>
  </section>;
}
