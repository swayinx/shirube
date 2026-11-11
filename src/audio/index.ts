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

let audioContextUnlocked = false;

export function unlockAudioOnUserGesture(): void {
  if (audioContextUnlocked || typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      const ctx = new AudioContextClass();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      audioContextUnlocked = true;
    }
    if ('speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Entorno sin audio activo
  }
}

let activeAudioPlayer: HTMLAudioElement | null = null;

export function stopAnyActiveAudio(): void {
  if (typeof window === 'undefined') return;
  if (activeAudioPlayer) {
    try {
      activeAudioPlayer.pause();
      activeAudioPlayer.currentTime = 0;
      activeAudioPlayer.src = '';
    } catch {
      // ignore
    }
    activeAudioPlayer = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function playTeachingAudio(
  _japaneseText: string,
  audioAssetId?: string
): void {
  if (typeof window === 'undefined') return;
  stopAnyActiveAudio();
  const assetUrl = resolveAudioUrl(audioAssetId);
  if (!assetUrl) {
    return;
  }

  try {
    const player = new Audio(assetUrl);
    activeAudioPlayer = player;
    player.onended = () => {
      if (activeAudioPlayer === player) {
        activeAudioPlayer = null;
      }
    };
    void player.play().catch(() => {
      // Ignorar rechazo de autoplay del navegador sin romper el flujo
    });
  } catch {
    // Entorno sin constructor Audio activo
  }
}

let cachedJapaneseVoice: SpeechSynthesisVoice | null = null;

function resolveJapaneseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  if (cachedJapaneseVoice) return cachedJapaneseVoice;
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const jaVoice =
    voices.find((v) => v.lang.replace('_', '-').toLowerCase() === 'ja-jp') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('ja'));
  if (jaVoice) {
    cachedJapaneseVoice = jaVoice;
  }
  return jaVoice ?? null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    resolveJapaneseVoice();
  };
}

/**
 * Comprueba si el navegador actual dispone de Web Speech API para pronunciación de referencia (ja-JP).
 * Nota: Nunca habilita ejercicios P2 de dictado; P2 exige siempre archivo WAV registrado en manifest.json.
 */
export function canUseBrowserJapaneseTts(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Reproduce una lectura japonesa mediante Web Speech API (ja-JP) con entonación natural y rate calibrado.
 */
export function speakJapaneseWithBrowserTts(japaneseReading: string): boolean {
  if (!canUseBrowserJapaneseTts()) return false;
  try {
    stopAnyActiveAudio();
    const cleanText = japaneseReading.trim();
    if (!cleanText) return false;

    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const utterance = new window.SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.88;
    const jaVoice = resolveJapaneseVoice();
    if (jaVoice) {
      utterance.voice = jaVoice;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

let lastPlayedAudioKey: string | null = null;
let lastPlayedAudioTimestamp = 0;

/**
 * Motor de audio unificado:
 * 1. Si existe un archivo WAV de locutor verificado ('revisado-fuente'), lo reproduce.
 * 2. Si no es un audio verificado, sintetiza la pronunciación con Web Speech API en ja-JP nativo.
 * 3. Si Web Speech API no está disponible, cae de forma segura al WAV local.
 */
export function playUnifiedItemAudio(
  item: { id?: string; reading?: string; jp: string; audioAssetId?: string | null },
  options?: { autoPlay?: boolean; force?: boolean }
): void {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  const itemKey = item.id || item.audioAssetId || item.reading || item.jp;

  // Evitar duplicados por doble mount en React StrictMode o re-render rápido (<400ms) salvo que sea un clic explícito (force)
  if (!options?.force && itemKey === lastPlayedAudioKey && now - lastPlayedAudioTimestamp < 400) {
    return;
  }
  lastPlayedAudioKey = itemKey;
  lastPlayedAudioTimestamp = now;

  stopAnyActiveAudio();

  const entry = getAudioManifestEntry(item.audioAssetId);
  const textToSpeak = item.reading || item.jp;

  // Si existe archivo verificado de locutor real, reproducirlo con prioridad
  if (entry && entry.reviewStatus === 'revisado-fuente') {
    playTeachingAudio(textToSpeak, item.audioAssetId ?? undefined);
    return;
  }

  // De lo contrario, usar TTS japonés nativo del navegador de alta calidad
  const ttsSuccess = speakJapaneseWithBrowserTts(textToSpeak);
  if (!ttsSuccess && entry) {
    // Fallback a WAV local si el navegador no tiene soporte de TTS activo
    playTeachingAudio(textToSpeak, item.audioAssetId ?? undefined);
  }
}

