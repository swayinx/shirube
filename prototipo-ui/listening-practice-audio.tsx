import { useEffect, useRef, useState } from 'react';
import { listeningPracticeUsable, mediaResources, type CourseMedia, type MediaAccess } from '../src/course/media';

const files = import.meta.glob<string>('./assets/audio/**/*', { eager: true, query: '?url', import: 'default' });

export function listeningAudioFor(id: string | undefined, access: MediaAccess): { media: CourseMedia; url: string } | undefined {
  if (!id) return undefined;
  const media = mediaResources.find(candidate => candidate.id === id);
  if (!media || !listeningPracticeUsable(id, access).usable || !media.file) return undefined;
  const url = files[`./${media.file.replace(/^prototipo-ui\//u, '')}`];
  return url ? { media, url } : undefined;
}

type Props = { media: CourseMedia; url: string; onError: () => void; onEnded: () => void };

export default function ListeningPracticeAudio({ media, url, onError, onEnded }: Props) {
  const player = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => () => { player.current?.pause(); }, [media.id]);
  if (failed) return <p className="listening-audio-status" role="alert">No se pudo cargar el audio. Esta pregunta queda bloqueada.</p>;
  return <div className="listening-practice-audio">
    {media.production?.method === 'synthesized' && <p className="listening-audio-label">Audio generado (sin revisión nativa).</p>}
    <audio ref={player} controls preload="none" aria-label="Audio de la pregunta en japonés"
      onEnded={onEnded} onError={() => { setFailed(true); onError(); }}>
      <source src={url} type={media.mimeType}/>
      Tu navegador no puede reproducir este audio.
    </audio>
    <p className="listening-audio-credit">
      Voz declarada: {media.source.speaker ?? media.source.creator ?? media.source.provider} ·{' '}
      <a href={media.source.url} target="_blank" rel="noreferrer">Fuente</a> ·{' '}
      <a href={media.source.licenseUrl ?? media.license?.url} target="_blank" rel="noreferrer">{media.license?.name}</a>
    </p>
  </div>;
}
