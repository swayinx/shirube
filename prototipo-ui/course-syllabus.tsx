import { useState } from 'react';
import type { Session } from '../src/course/session';
import type { CourseRoute } from '../src/course/route';
import { courseLocation } from '../src/course/location';
import { levelLabel } from '../src/course/labels';
import syllabusArt from '../src/course/syllabus-art-catalog.json';
import EditorialMap from './editorial-map';

const levels = syllabusArt.map(({ band }) => band);
type Level = typeof syllabusArt[number]['band'];

function LevelArtwork({ level }: { level: Level }) {
  const item = syllabusArt.find(({ band }) => band === level)!;
  return <img className="syllabus-level-art" src={item.assetPath} alt="" aria-hidden="true" data-art-id={item.id} width={500} height={500} decoding="async" />;
}

export default function CourseSyllabus({ session, route, onSelectLesson, onBack }: { session: Session; route: CourseRoute; onSelectLesson: (id: string) => void; onBack: () => void }) {
  const [selectedLevel, setSelectedLevel] = useState<Level | null>(null);
  const location = courseLocation(session);

  return <section className="syllabus-overview">
    {!selectedLevel && <>
      <div className="syllabus-heading">
        <button className="btn btn-outline-secondary syllabus-return" type="button" onClick={onBack}>← Volver</button>
        <h1 className="page-title" tabIndex={-1}>Temario</h1>
      </div>
      <div className="syllabus-level-grid" aria-label="Niveles del curso">
        {levels.map(level => <button
          className="syllabus-level-card"
          key={level}
          type="button"
          data-cover={syllabusArt.find(item => item.band === level)!.coverTone}
          aria-label={`Explorar ${levelLabel(level)}${location.band === level ? ', etapa actual' : ''}`}
          aria-current={location.band === level ? 'step' : undefined}
          onClick={() => setSelectedLevel(level)}
        >
          <LevelArtwork level={level} />
          <span>{levelLabel(level)}</span>
        </button>)}
      </div>
      <details className="syllabus-art-credit">
        <summary>Fuentes y licencias de las ilustraciones</summary>
        <ul>{syllabusArt.map(item => <li key={item.id}>{levelLabel(item.band)}: <a href={item.sourcePage} target="_blank" rel="noreferrer">{item.sourceName} · {item.author}</a> · <a href={item.licenseUrl} target="_blank" rel="noreferrer">{item.license}</a></li>)}</ul>
      </details>
    </>}
    {selectedLevel ? <section className="syllabus-level-detail" aria-label={`Contenido de ${levelLabel(selectedLevel)}`}>
      <button className="btn btn-link syllabus-back" type="button" onClick={() => setSelectedLevel(null)}>← Volver a niveles</button>
      <h2>{levelLabel(selectedLevel)}</h2>
      <EditorialMap key={selectedLevel} initialTopicId={null} initialBand={selectedLevel} route={route} onSelectLesson={onSelectLesson} />
    </section> : null}
  </section>;
}
