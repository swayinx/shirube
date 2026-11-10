import audioManifestData from './manifest.json';

export interface AudioManifestEntry {
  id: string;
  file: string;
  jp: string;
  reading: string;
  romaji: string;
  durationMs: number;
  sha256: string;
  origin: 'archivo' | 'voz-verificada' | 'ninguno';
  reviewStatus: 'revisado-fuente' | 'sin revisar';
  license: string;
}

export interface AudioManifest {
  version: string;
  generatedAt: string;
  apiCallsCount: number;
  filesGeneratedCount: number;
  newlyWrittenInLastRun: number;
  entriesCount: number;
  policy: string;
  entries: Record<string, AudioManifestEntry>;
}

export const AUDIO_MANIFEST: AudioManifest = audioManifestData as AudioManifest;

const rawGlobModules =
  typeof import.meta !== 'undefined' &&
  typeof (import.meta as unknown as { glob?: unknown }).glob === 'function'
    ? (
        import.meta as unknown as {
          glob: (
            pattern: string,
            opts: { eager: boolean; import: string }
          ) => Record<string, string>;
        }
      ).glob('../../prototipo-ui/assets/audio/*.wav', {
        eager: true,
        import: 'default'
      })
    : {};

const BUNDLED_AUDIO_URLS: Record<string, string> = {};
for (const [modulePath, assetUrl] of Object.entries(rawGlobModules)) {
  const fileName = modulePath
    .split('/')
    .pop()
    ?.replace(/\.wav$/i, '');
  if (fileName) {
    BUNDLED_AUDIO_URLS[fileName] = assetUrl;
  }
}

export function getAudioManifestEntry(
  audioAssetId?: string | null
): AudioManifestEntry | undefined {
  if (!audioAssetId) return undefined;
  return AUDIO_MANIFEST.entries[audioAssetId.trim()];
}

/**
 * Devuelve true solo si existe una entrada verificada o generada en el manifest de audio.
 * Regla Parte 2.1: Si un ítem no tiene audio en el manifest, su ficha no muestra botón de audio
 * y P2 no se ofrece para él.
 */
export function hasAudioAsset(audioAssetId?: string | null): boolean {
  return Boolean(getAudioManifestEntry(audioAssetId));
}

export function resolveAudioUrl(audioAssetId?: string | null): string | undefined {
  const entry = getAudioManifestEntry(audioAssetId);
  if (!entry) return undefined;
  const baseName = entry.file
    .split('/')
    .pop()
    ?.replace(/\.wav$/i, '');
  if (baseName && BUNDLED_AUDIO_URLS[baseName]) {
    return BUNDLED_AUDIO_URLS[baseName];
  }
  return `/${entry.file}`;
}

export function playTeachingAudio(
  _japaneseText: string,
  audioAssetId?: string
): void {
  if (typeof window === 'undefined') return;
  const assetUrl = resolveAudioUrl(audioAssetId);
  if (!assetUrl) {
    return;
  }

  try {
    const player = new Audio(assetUrl);
    void player.play().catch(() => {
      // Ignorar rechazo de autoplay del navegador sin usar voz sintética no verificada
    });
  } catch {
    // Entorno sin constructor Audio activo
  }
}

/**
 * Comprueba si el navegador actual dispone de Web Speech API para pronunciación de referencia (ja-JP).
 * Nota: Nunca habilita ejercicios P2 de dictado; P2 exige siempre archivo WAV registrado en manifest.json.
 */
export function canUseBrowserJapaneseTts(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window. SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Reproduce una lectura japonesa mediante Web Speech API (ja-JP) únicamente cuando el usuario
 * pulsa explícitamente el botón de pronunciación de referencia en exposición o tras ver la respuesta.
 */
export function speakJapaneseWithBrowserTts(japaneseReading: string): boolean {
  if (!canUseBrowserJapaneseTts()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(japaneseReading);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.9;
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const jaVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith('ja')
    );
    if (jaVoice) {
      utterance.voice = jaVoice;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

