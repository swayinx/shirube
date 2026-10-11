import { useState } from 'react';
import index from '../generated/curriculum-index.json';
const chapters=import.meta.glob<{default:{id:string;title:string;body:string}}>('../generated/chapters/*.json');
export default function Curriculum() {
  const [text,setText]=useState(''),[body,setBody]=useState(''),[error,setError]=useState('');
  const matches=index.filter(c=>`${c.id} ${c.title} ${c.level}`.toLocaleLowerCase().includes(text.toLocaleLowerCase()));
  async function open(id:string) {
    try {const key=Object.keys(chapters).find(k=>k.endsWith(`/${id}.json`)); if(!key)throw new Error('Referencia de capítulo no encontrada.'); const data=await chapters[key]();setBody(data.default.body);setError('');}catch(e){setError(String(e));}
  }
  return <section><h1>Temario editorial de referencia</h1><p>El índice completo no equivale a lecciones disponibles. Aquí se consultan documentos; las cinco muestras se abren desde Inicio.</p><label>Buscar capítulo <input value={text} onChange={e=>setText(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}{matches.length===0&&<p role="status">No hay capítulos que coincidan. <button onClick={()=>setText('')}>Restablecer búsqueda</button></p>}<div className="chapter-list">{matches.map(c=><button key={c.id} onClick={()=>void open(c.id)}>{c.id} · {c.title} · {c.subtopicCount} apartados · referencia</button>)}</div>{body&&<pre className="chapter">{body}</pre>}</section>;
}
