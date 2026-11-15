import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import type { Item } from '../course/catalog';
import { playUnifiedItemAudio } from '../audio';
import Jp from './Jp';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
  length: number;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function normalizeJaSpeech(text: string): string {
  return text
    .trim()
    .replace(/[\s\u30fb\u3001\u3002\u300c\u300d\u300e\u300f\uff08\uff09()!?！？\u30fc\u301c\uff5e]/g, '')
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
}

/** Modalidad separada de habla (ja-JP), independiente del registro FSRS de teclado P1–P5. */
export default function SpeechPracticeBox({
  item,
  allowAudioCue
}: {
  item: Item;
  allowAudioCue: boolean;
}) {
  const ctor = getSpeechRecognitionCtor();
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [matched, setMatched] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setListening(false);
    setTranscript(null);
    setMatched(null);
    setErrorMsg(null);
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Sin reconocimiento activo al desmontar
      }
      recognitionRef.current = null;
    };
  }, [item.id]);

  function startListening() {
    if (!ctor) return;
    setErrorMsg(null);
    setTranscript(null);
    setMatched(null);
    try {
      const rec = new ctor();
      rec.lang = 'ja-JP';
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      rec.onresult = (e) => {
        const alternatives: string[] = [];
        const firstResult = e.results?.[0];
        if (firstResult) {
          for (let i = 0; i < firstResult.length; i += 1) {
            const alt = firstResult[i]?.transcript;
            if (alt) alternatives.push(alt);
          }
        }
        const best = alternatives[0] ?? '';
        setTranscript(best);
        const targets = [item.jp, item.reading]
          .filter((v): v is string => typeof v === 'string' && v.length > 0)
          .map(normalizeJaSpeech);
        const ok = alternatives.some((alt) =>
          targets.includes(normalizeJaSpeech(alt))
        );
        setMatched(ok);
      };
      rec.onerror = (err) => {
        setListening(false);
        setErrorMsg(
          err?.error === 'not-allowed'
            ? 'Permiso de micrófono denegado en este navegador.'
            : `El reconocimiento de voz no pudo completar la captura (${err?.error ?? 'error'}).`
        );
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setErrorMsg('No se pudo iniciar la captura de voz en este dispositivo.');
    }
  }

  return (
    <div className="space-y-2.5 border border-line bg-canvas p-4 rounded-[var(--r-sm)] max-w-xl mx-auto text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-bold text-ink">Práctica separada de habla</span>
          <p className="text-[11px] text-muted">
            Repite en voz alta; modalidad oral independiente del teclado P1–P5.
          </p>
        </div>

        {allowAudioCue ? (
          <button
            type="button"
            onClick={() => playUnifiedItemAudio(item, { force: true })}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-line bg-paper hover:border-brand text-ink font-bold rounded-[var(--r-sm)] cursor-pointer text-[11px]"
          >
            <Volume2 className="w-3.5 h-3.5 text-brand" />
            <span>Escuchar modelo</span>
          </button>
        ) : null}
      </div>

      {ctor ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (listening) {
                recognitionRef.current?.stop();
                setListening(false);
              } else {
                startListening();
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-bold rounded-[var(--r-sm)] cursor-pointer ${
              listening
                ? 'bg-warn text-brand-ink'
                : 'bg-brand hover:bg-brand-hover text-brand-ink'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{listening ? 'Detener escucha...' : 'Grabar pronunciación (ja-JP)'}</span>
          </button>

          {transcript !== null ? (
            <div className="flex items-center gap-2">
              <span className="text-muted">Captado:</span>
              <Jp className="font-bold text-ink">{transcript || '—'}</Jp>
              <span className={`font-bold ${matched ? 'text-ok' : 'text-warn'}`}>
                {matched ? 'Coincidencia oral' : 'Vuelve a pronunciar comparando con el modelo'}
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-[11px] text-muted leading-relaxed">
          Este navegador no expone reconocimiento de voz{' '}
          <span className="font-mono">SpeechRecognition (ja-JP)</span>. Practica
          en voz alta comparando con la reproducción de estudio y mantén tu registro
          real en teclado.
        </p>
      )}

      {errorMsg ? (
        <p className="text-[11px] text-warn font-medium">{errorMsg}</p>
      ) : null}
    </div>
  );
}
