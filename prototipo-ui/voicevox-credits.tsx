import voiceCatalog from '../src/course/audio-voice-catalog.json';
import { Card } from './layout';

export default function VoicevoxCredits() {
  return <Card title="Créditos de audio sintetizado">
    <p>Shirube usa {voiceCatalog.engine.name}. Cada voz conserva sus propios términos de uso:</p>
    <ul className="beginner-sources">
      {voiceCatalog.voices.map(voice=><li key={voice.id}>
        <a href={voice.license.url} target="_blank" rel="noreferrer">{voice.credit}</a>
        {' · '}{voice.license.name}
      </li>)}
    </ul>
    <p><a href={voiceCatalog.engine.termsUrl} target="_blank" rel="noreferrer">Términos del software VOICEVOX</a></p>
  </Card>;
}
