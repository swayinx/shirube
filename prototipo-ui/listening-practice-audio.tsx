import { useEffect, useRef, useState, type Ref } from 'react';
import { listeningPracticeUsable, mediaResources, type CourseMedia, type MediaAccess } from '../src/course/media';
import { audioPlayedCompletely } from '../src/course/audio-playback';

const files = import.meta.glob<string>('./assets/audio/**/*', { eager: true, query: '?url', import: 'default' });

export function listeningAudioFor(id: string | undefined, access: MediaAccess): { media: CourseMedia; url: string } | undefined {
  if (!id) return undefined;
  const media = mediaResources.find(candidate => candidate.id === id);
  if (!media || !listeningPracticeUsable(id, access).usable || !media.file) return undefined;
  const url = media.file.startsWith('public/')
    ? `/${media.file.replace(/^public\//u, '')}`
    : files[`./${media.file.replace(/^prototipo-ui\//u, '')}`];
  return url ? { media, url } : undefined;
}

type Track = { media: CourseMedia; url: string };
type Props = { media: CourseMedia; url: string; sequence?: Track[]; actionRef: Ref<HTMLButtonElement>; onError: () => void; onEnded: () => void };

export default function ListeningPracticeAudio({ media, url, sequence, actionRef, onError, onEnded }: Props) {
  const player = useRef<HTMLAudioElement>(null);
  const playAfterTrackChange = useRef(false);
  const [failed, setFailed] = useState(false);
  const [incomplete, setIncomplete] = useState(false);
  const tracks = sequence?.length ? sequence : [{ media, url }];
  const trackIds = tracks.map(track => track.media.id).join('|');
  const [trackIndex, setTrackIndex] = useState(0);
  const current = tracks[Math.min(trackIndex, tracks.length - 1)];
  useEffect(() => () => { player.current?.pause(); }, [media.id]);
  useEffect(() => { setTrackIndex(0); playAfterTrackChange.current = false; }, [trackIds]);
  useEffect(() => {
    if (!playAfterTrackChange.current || !player.current) return;
    playAfterTrackChange.current = false;
    void player.current.play().catch(() => { setFailed(true); onError(); });
  }, [trackIndex, onError]);
  const advance = () => {
    const audio = player.current;
    if (!audio || !audioPlayedCompletely(audio.duration, audio.played)) {
      setIncomplete(true);
      return;
    }
    setIncomplete(false);
    const next = trackIndex + 1;
    if (next < tracks.length) {
      playAfterTrackChange.current = true;
      setTrackIndex(next);
    } else {
      onEnded();
    }
  };
  const playSequence = () => {
    setIncomplete(false);
    if (trackIndex === 0 && player.current) {
      player.current.currentTime = 0;
      void player.current.play().catch(() => { setFailed(true); onError(); });
    } else {
      playAfterTrackChange.current = true;
      setTrackIndex(0);
    }
  };
  if (failed) return <p className="listening-audio-status" role="alert">No se pudo cargar el audio. Esta pregunta queda bloqueada.</p>;
  return <div className="listening-practice-audio">
    {media.production?.method === 'synthesized' && <p className="listening-audio-label">Audio generado (sin revisión nativa).</p>}
    <button ref={actionRef} type="button" className="btn btn-outline-secondary listening-sequence-start" onClick={playSequence}>{tracks.length > 1 ? `Reproducir pasaje completo (${tracks.length} turnos)` : 'Reproducir audio'}</button>
    <audio ref={player} src={current.url} controls preload="none" aria-label={`Audio en japonés, turno ${trackIndex + 1} de ${tracks.length}`}
      onEnded={advance} onError={() => { setFailed(true); onError(); }}>
      Tu navegador no puede reproducir este audio.
    </audio>
    {incomplete && <p className="listening-audio-status" role="status">Quedan fragmentos sin reproducir. Vuelve a reproducir el audio completo para continuar.</p>}
    {tracks.length > 1 && <p className="listening-audio-label">Turno {trackIndex + 1} de {tracks.length} · {current.media.source.speaker ?? current.media.source.creator ?? current.media.source.provider}</p>}
    <p className="listening-audio-credit">
      Voz declarada: {current.media.source.speaker ?? current.media.source.creator ?? current.media.source.provider} ·{' '}
      <a href={current.media.source.url} target="_blank" rel="noreferrer">Fuente</a> ·{' '}
      <a href={current.media.source.licenseUrl ?? current.media.license?.url} target="_blank" rel="noreferrer">{current.media.license?.name}</a>
    </p>
  </div>;
}
