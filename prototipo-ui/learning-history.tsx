import { responseLanguageTag } from '../src/course/response-contract';
import {useEffect,useState,type ReactNode} from 'react';
import {BookOpen,ArrowRight} from 'lucide-react';
import {didacticUnits,itemFor,loadUnitNotes,type Modality,type UnitRuntimeNotes} from '../src/course/catalog-runtime';
import {learningReport,learningScope,type LearningFilter,type AttemptSupport} from '../src/course/learning-report';
import {dimensionLabels,modalityLabels} from '../src/course/labels';
import type {Session} from '../src/course/session';
import {feedbackForAttempt} from './beginner-input';
import EvidenceSummary from './evidence-summary';
import {Card,Title} from './layout';
import uiSettings from './ui-settings.json';

const supportLabels:Record<AttemptSupport,string>={none:'Sin apoyo registrado',guided:'Práctica guiada',helped:'Con ayuda',corrected:'Tras ver la corrección'};
const dateFormat=new Intl.DateTimeFormat('es-PE',{year:'numeric',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
const dateLabel=(value:string)=>dateFormat.format(new Date(value));
const pageSize=uiSettings.historyPageSize;
if(!Number.isSafeInteger(pageSize)||pageSize<1)throw new TypeError('Tamaño del historial no válido.');

type Props={session:Session;primary:ReactNode;onShowLesson:(lessonId:string)=>void};
export default function LearningHistory({session,primary,onShowLesson}:Props){
  const [filter,setFilter]=useState<LearningFilter>({});
  const [pageIndex,setPageIndex]=useState(0);
  const [unitNotes,setUnitNotes]=useState<{unitId:string;status:'loading'|'ready'|'error';notes?:UnitRuntimeNotes}>();
  const scope=learningScope({...filter,objectiveId:undefined});
  const notesForUnit=unitNotes&&unitNotes.unitId===scope.unit?.id?unitNotes:undefined;
  const readyNotes=notesForUnit?.status==='ready'?notesForUnit.notes:undefined;
  const notesFailed=notesForUnit?.status==='error';
  const report=learningReport(session,filter);
  const {coverage,counts}=report;
  const coverageLabel=(value:number)=>coverage.totalObjectives?`${value}/${coverage.totalObjectives}`:'Sin objetivos';
  const pages=Math.max(1,Math.ceil(report.records.length/pageSize));
  const page=Math.min(pageIndex,pages-1);
  const records=[...report.records].reverse().slice(page*pageSize,(page+1)*pageSize);
  const update=(next:LearningFilter)=>{setFilter(next);setPageIndex(0);};
  useEffect(()=>{
    const unitId=scope.unit?.id;
    if(!unitId){setUnitNotes(undefined);return;}
    let active=true;
    setUnitNotes({unitId,status:'loading'});
    void loadUnitNotes(unitId).then(notes=>{if(active)setUnitNotes({unitId,status:'ready',notes});}).catch(()=>{if(active)setUnitNotes({unitId,status:'error'});});
    return()=>{active=false;};
  },[scope.unit?.id]);
  return <>
    <Title label="MI APRENDIZAJE" title={session.attempts.length?'Lo que respondiste, intento a intento.':'Tu registro empieza contigo.'}/>
    <Card title="Tu evidencia" className="learning-report">
      <div className="learning-filters">
        <label>Unidad<select className="form-select" value={filter.unitId??''} onChange={e=>update({modality:filter.modality,unitId:e.target.value||undefined})}><option value="">Todas las unidades</option>{didacticUnits.map(unit=><option key={unit.id} value={unit.id}>{unit.title}</option>)}</select></label>
        {scope.unit&&<label>Subtema<select className="form-select" value={filter.partId??''} onChange={e=>update({...filter,partId:e.target.value||undefined,objectiveId:undefined})}><option value="">Todos los subtemas</option>{scope.unit.parts.map(part=><option key={part.id} value={part.id}>{part.editorialId}{readyNotes?.partScopes[part.id]?` · ${readyNotes.partScopes[part.id]}`:''}</option>)}</select></label>}
        <label>Habilidad<select className="form-select" value={filter.modality??''} onChange={e=>update({...filter,modality:e.target.value as Modality||undefined,objectiveId:undefined})}><option value="">Todas las habilidades</option>{Object.entries(modalityLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <label>Objetivo<select className="form-select" value={filter.objectiveId??''} onChange={e=>update({...filter,objectiveId:e.target.value||undefined})}><option value="">Todos los objetivos</option>{scope.scopeObjectives.map(objective=><option key={objective.id} value={objective.id}>{itemFor(objective.itemId).form} · {dimensionLabels[objective.dimension]}</option>)}</select></label>
      </div>
      {scope.part&&<p className="learning-scope">{scope.part.editorialId}: {readyNotes?.partScopes[scope.part.id]??(notesFailed?'No se pudo cargar el alcance.':'Cargando alcance…')}{scope.part.status!=='implemented'&&' · Contenido parcial o pendiente.'}</p>}
      <dl className="learning-counts" aria-label="Cobertura del contenido seleccionado"><div><dt>Objetivos presentados</dt><dd data-learning-count="introduced">{coverageLabel(coverage.introducedObjectives)}</dd></div><div><dt>Con respuesta independiente</dt><dd data-learning-count="covered">{coverageLabel(coverage.coveredObjectives)}</dd></div><div><dt>Con algún primer acierto independiente</dt><dd data-learning-count="correct">{coverageLabel(coverage.correctObjectives)}</dd></div></dl>
      <EvidenceSummary rows={report.rows} label="Evidencia observada de la selección"/>
      {!!report.notEvaluated.length&&<p className="evidence-note">Sin objetivos evaluables en este alcance: {report.notEvaluated.map(modality=>modalityLabels[modality]).join(', ')}. No se les asigna un porcentaje.</p>}
      {scope.unit&&<button type="button" className="btn btn-outline-secondary" onClick={()=>onShowLesson(scope.part?.lessonIds[0]??scope.unit!.lessons[0])}>Ver esta unidad<ArrowRight size={16}/></button>}
    </Card>
    {!session.attempts.length&&<Card className="beginner-empty"><BookOpen size={34}/><h2>Aún no hay intentos.</h2><p>Las explicaciones y los ejemplos de audio no cuentan como respuestas. Continúa para practicar.</p>{primary}</Card>}
    <Card title="Registro de respuestas" className="learning-history">
      <p className="history-result-count" role="status">{counts.attempts} intentos en la selección · {counts.outcomes.correct} aciertos · {counts.outcomes.wrong} errores · {counts.outcomes.omitted} omisiones · {counts.outcomes.redirected} respuestas para otra consigna.</p>
      <details className="evidence-method"><summary>Apoyos y reintentos registrados</summary><p>{counts.support.guided} guiados · {counts.support.helped} con ayuda · {counts.support.corrected} tras corrección · {counts.support.none} sin apoyo registrado. Son categorías excluyentes, con prioridad para corrección.</p><p>{counts.retries} reintentos de una pregunta y ronda ya registradas; {counts.reviewAttempts} intentos de repaso. El porcentaje de arriba usa primeras respuestas; este registro conserva todos los intentos.</p></details>
      {!records.length?<p>No hay respuestas que coincidan con esta selección.</p>:<>
        <p className="evidence-note">Del registro más reciente al anterior. Las fechas usan la zona de este dispositivo; no se reordena el historial si el reloj retrocede.</p>
        <div className="history-list">{records.map(({attempt,objective,unit,lesson,support,evaluated,firstForTaskRound,evidenceCurrent,includedInRate})=>{
          const item=itemFor(attempt.itemId);const feedback=feedbackForAttempt(attempt);const response=lesson.tasks.find(task=>task.id===attempt.taskId)?.responseSpec;
          const rateLabel=!evidenceCurrent?'Estímulo anterior; fuera del porcentaje':!firstForTaskRound?'Reintento':includedInRate?'Primera respuesta incluida en el porcentaje':'Fuera del porcentaje';
          return <article className="beginner-history-row" key={attempt.id} data-attempt-id={attempt.id} data-history-objective={objective.id}>
            <span className="history-modality">{dimensionLabels[objective.dimension]}{attempt.mode==='review'&&<small>Repaso</small>}</span>
            <div><h3><span lang="ja">{item.form}</span><span>{item.reading}{item.meaning?` · ${item.meaning}`:''}</span></h3><p>Tu respuesta: <span lang={response?responseLanguageTag(response):undefined}>{attempt.answer||'No lo recuerdo'}</span></p><small>{unit.title} · {lesson.title}</small><small>{supportLabels[support]} · {rateLabel}</small>{evaluated.reclassified&&<p className="history-correction">Evaluación anterior corregida: significado válido; lectura sin evaluar. Se conserva el registro original.</p>}</div>
            <span className={`beginner-outcome result-${feedback.visualResult}`}>{feedback.title}</span><time dateTime={attempt.at}>{dateLabel(attempt.at)}</time>
          </article>;
        })}</div>
        <nav className="history-pagination" aria-label="Páginas de respuestas"><button className="btn btn-outline-secondary" disabled={page===0} onClick={()=>setPageIndex(page-1)}>Más recientes</button><span>Página {page+1} de {pages}</span><button className="btn btn-outline-secondary" disabled={page+1>=pages} onClick={()=>setPageIndex(page+1)}>Más antiguas</button></nav>
      </>}
    </Card>
    <Card title="Presentaciones de contenido" className="learning-presentations">
      <p className="evidence-note">Confirmar una explicación registra presentación, sin acierto ni dominio. Los ejemplos de audio no generan una evaluación de escucha.</p>
      <details className="evidence-method"><summary>{report.presentations.length} presentaciones con fecha en esta selección</summary><ul>{[...report.presentations].reverse().map(presentation=><li key={presentation.id}><span>{presentation.lesson.title} · {presentation.objectiveIds.length} objetivos de la selección</span><time dateTime={presentation.at}>{dateLabel(presentation.at)}</time></li>)}</ul></details>
      {coverage.introducedObjectives>0&&!report.presentations.length&&<p>Hay contenido presentado en registros anteriores sin evento de presentación fechado. No se inventa una fecha.</p>}
    </Card>
  </>;
}
