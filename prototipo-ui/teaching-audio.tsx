import { useEffect, useRef, useState } from 'react';
import { itemFor } from '../src/course/catalog-runtime';
import { mediaUsable, teachingAudioForItem, type CourseMedia, type MediaAccess } from '../src/course/media';
import { courseAudioUrl } from './course-audio-url';

function AudioModel({media,itemId,hideUnavailable}:{media:CourseMedia;itemId:string;hideUnavailable:boolean}) {
  const player=useRef<HTMLAudioElement>(null);
  const [failed,setFailed]=useState(false);
  const url=courseAudioUrl(media.file);
  useEffect(()=>{const audio=player.current;return()=>{audio?.pause();};},[media.id]);
  if(!url||failed)return hideUnavailable?null:<p className="teaching-audio-note" role="status">El audio no pudo cargarse. Puedes continuar con el modelo escrito.</p>;
  return <div className="teaching-audio">
    <audio ref={player} controls preload="none" aria-label={`Escuchar ${itemFor(itemId).form}`} onError={()=>setFailed(true)}><source src={url} type={media.mimeType}/>Tu navegador no puede reproducir este audio.</audio>
    <p className="teaching-audio-note">{media.production?.method==='synthesized'?'Voz sintética':'Grabación'} pendiente de revisión de pronunciación. Escuchar el modelo no es una evaluación.</p>
    <p className="teaching-audio-credit"><a href={media.source.url} target="_blank" rel="noreferrer">{media.source.speaker??media.source.creator??media.source.provider}</a> · <a href={media.source.licenseUrl} target="_blank" rel="noreferrer">{media.license?.name}</a>{media.production?.method!=='synthesized'&&' · Archivo sin modificar.'}</p>
  </div>;
}

export default function TeachingAudio({itemId,access,hideUnavailable=false}:{itemId:string;access:MediaAccess;hideUnavailable?:boolean}) {
  const candidates=teachingAudioForItem(itemId);
  const available=candidates.filter(media=>mediaUsable(media.id,{purpose:'teaching-audio',access}).usable);
  return available.length?<>{available.map(media=><AudioModel key={media.id} media={media} itemId={itemId} hideUnavailable={hideUnavailable}/>)}</>:candidates.length&&!hideUnavailable?<p className="teaching-audio-note">Audio de este modelo pendiente de incorporar o revisar.</p>:null;
}
