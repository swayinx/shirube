import { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import index from '../generated/curriculum-index.json';
import { curriculumPracticeUnits } from '../learning/study-presentation';
import { units } from '../learning/content';

type Chapter={id:string;title:string;body:string;source:string};
const chapters=import.meta.glob<{default:Chapter}>('../generated/chapters/*.json');
const levels=[
  {id:'F',name:'Fundamentos',description:'Escrituras, sonidos y herramientas.'},
  {id:'N5',name:'N5',description:'Enunciados y situaciones iniciales.'},
  {id:'N4',name:'N4',description:'Conexiones, experiencias y vida cotidiana.'},
  {id:'N3',name:'N3',description:'Textos, matices y conversación.'},
  {id:'N2',name:'N2',description:'Registro, estructuras y comprensión amplia.'},
  {id:'N1',name:'N1',description:'Argumentación, precisión y usos especializados.'},
  {id:'T',name:'Temas transversales',description:'Vocabulario y usos organizados por situaciones.'},
];

export default function Curriculum({pending,initialChapterId,activeUnitId,onStudyUnit}:{pending:boolean;initialChapterId?:string|null;activeUnitId:string;onStudyUnit:(unitId:string)=>void}) {
  const [level,setLevel]=useState<string|null>(null),[text,setText]=useState('');
  const [chapter,setChapter]=useState<Chapter|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const search=useRef<HTMLInputElement>(null);
  const title=useRef<HTMLHeadingElement>(null),request=useRef(0),returnFocus=useRef('');
  const requestedInitial=useRef('');
  const selected=levels.find(l=>l.id===level);
  const [syllabus,references]=chapter?.body.split(/\n(?=\*\*Referencias cercanas)/) ?? [];
  const matches=index.filter(c=>c.level===level&&`${c.id} ${c.title}`.toLocaleLowerCase().includes(text.toLocaleLowerCase().trim()));
  useEffect(()=>{
    const target=returnFocus.current?document.getElementById(returnFocus.current):title.current;
    target?.focus();returnFocus.current='';
  },[level,chapter,loading,error]);
  useEffect(()=>{
    if(initialChapterId&&requestedInitial.current!==initialChapterId){requestedInitial.current=initialChapterId;setLevel(initialChapterId.split('.')[0]);void open(initialChapterId);}
  },[initialChapterId]);
  function chooseLevel(id:string) { request.current++;setLevel(id);setText('');setChapter(null);setError('');setLoading(false); }
  function back() {
    request.current++;
    returnFocus.current=chapter?`course-unit-${chapter.id}`:`course-level-${level}`;
    if(chapter)setChapter(null);else{setLevel(null);setText('');}
    setLoading(false);setError('');
  }
  async function open(id:string) {
    const current=++request.current;setLoading(true);setError('');
    try {
      const key=Object.keys(chapters).find(k=>k.endsWith(`/${id}.json`));
      if(!key)throw new Error('Referencia de unidad no encontrada.');
      const data=await chapters[key]();
      if(current===request.current)setChapter(data.default);
    } catch { if(current===request.current)setError('No se pudo cargar esta unidad. Puedes elegir otra o recargar para volver a intentarlo. Tu sesión de estudio se conserva.'); }
    finally { if(current===request.current)setLoading(false); }
  }
  return <section className="course-page">
    {selected && <nav className="course-path" aria-label="Ubicación en el curso"><button className="text-button" onClick={back}><ArrowLeft size={16}/>{chapter?`Unidades de ${selected.name}`:'Todos los niveles'}</button><span>{chapter?`${selected.name} / ${chapter.id}`:selected.name}</span></nav>}
    <p className="eyebrow">{chapter?'UNIDAD DEL TEMARIO':selected?'EXPLORA ESTE NIVEL':'EL MAPA DE TU JAPONÉS'}</p>
    <h1 ref={title} tabIndex={-1}>{chapter?chapter.title:selected?selected.name:'Un curso, paso a paso.'}</h1>
    <p className="course-intro">{chapter?'Estos apartados describen el alcance de la unidad editorial. Todavía no constituyen una lección revisada.':selected?'Elige una unidad para consultar sus apartados. Puedes explorar libremente; consultar el temario no registra aprendizaje.':'Elige un nivel y después una unidad. Así puedes orientarte sin desplegar todo el temario.'}</p>
    <p className="course-state"><BookOpen size={16}/><span>Temario de referencia · material de estudio planificado</span></p>
    {!selected ? <><div className="level-grid" aria-label="Niveles del curso">{levels.filter(l=>l.id!=='T').map((l,i)=><button id={`course-level-${l.id}`} className="level-card" key={l.id} onClick={()=>chooseLevel(l.id)}><span className="level-order">{String(i+1).padStart(2,'0')}</span><span className="level-name">{l.name}</span><span className="level-description">{l.description}</span><span className="level-meta">{index.filter(c=>c.level===l.id).length} unidades del temario <ArrowRight size={17}/></span></button>)}</div><div className="course-transversal"><div><h2>Temas para la vida cotidiana</h2><p>Una consulta transversal de vocabulario y situaciones, separada de los niveles.</p></div><button id="course-level-T" className="text-button" onClick={()=>chooseLevel('T')}>Explorar temas transversales <ArrowRight size={17}/></button></div><p className="course-note">Los niveles organizan nuestra referencia editorial. Las unidades no equivalen a bloques didácticos disponibles ni a dominio del estudiante.</p></> : chapter ? <article className="unit-detail"><div className="unit-detail-heading"><span>{chapter.id}</span><span>Referencia editorial</span></div><div className="unit-content"><Markdown remarkPlugins={[remarkGfm]} components={{table:({children})=><table tabIndex={0} aria-label="Tabla de referencia">{children}</table>}}>{syllabus}</Markdown></div>{references&&<details className="unit-references"><summary>Referencias del proyecto</summary><Markdown components={{a:({href,children})=><span>{children} <code>{href}</code></span>}}>{references}</Markdown><p>Son rutas de documentos del proyecto, no páginas web del curso.</p></details>}{(curriculumPracticeUnits[chapter.id]??[]).length>0&&<section className="course-practices" aria-labelledby="course-practices-title"><h2 id="course-practices-title">Prácticas de prueba relacionadas</h2><p>Son asociaciones de aprendizaje del piloto; no convierten este apartado en lección revisada ni acreditan dominio.</p>{(curriculumPracticeUnits[chapter.id]??[]).map(id=>{const unit=units.find(candidate=>candidate.id===id)!;return <article className="course-practice" key={id}><div><h3>{unit.title}</h3><p>{unit.id==='p1.kana'?'Reconocer formas de hiragana y relacionarlas con su transcripción latina.':'Escribir dos palabras breves en hiragana a partir de su significado.'}</p><small>Material de prueba · revisión pendiente</small></div><button disabled={pending} onClick={()=>onStudyUnit(id)}>{activeUnitId===id?'Retomar práctica':'Abrir muestra de prueba'} <ArrowRight size={16}/></button></article>})}</section>}<p className="course-note">Fuente: {chapter.source}.{(curriculumPracticeUnits[chapter.id]??[]).length>0?' Estas asociaciones enlazan dos muestras del piloto; ambas continúan en borrador.':' Este capítulo es referencia editorial; no tiene una práctica de prueba asociada en el piloto.'}</p></article> : <><label className="course-search">Buscar unidad en {selected.name}<input type="search" ref={search} value={text} onChange={e=>setText(e.target.value)} placeholder="Título o ID de la unidad"/></label><p className="course-count" role="status">{loading?'Cargando unidad…':`${matches.length} ${matches.length===1?'unidad':'unidades'}${text.trim()?' encontradas':' en este nivel'}`}</p>{error&&<div role="alert" className="error"><p>{error}</p><button disabled={pending} onClick={()=>location.reload()}>Recargar y reintentar</button><p>{pending?'Espera a que termine el guardado.':'Tras recargar, abre Curso y vuelve a esta unidad.'}</p></div>}{matches.length===0&&<p>No hay unidades que coincidan en {selected.name}. <button className="text-button" onClick={()=>{setText('');search.current?.focus();}}>Restablecer búsqueda</button></p>}<div className="unit-list">{matches.map(c=><button id={`course-unit-${c.id}`} key={c.id} onClick={()=>void open(c.id)} disabled={loading}><span className="unit-id">{c.id}</span><span className="unit-name">{c.title}<small>{c.subtopicCount} apartados · referencia</small></span><ArrowRight size={18}/></button>)}</div></>}
  </section>;
}
