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
let pendingAutoplayItem: {
  item: { id?: string; reading?: string; jp: string; audioAssetId?: string | null };
  options?: { autoPlay?: boolean; force?: boolean };
} | null = null;

export function unlockAudioOnUserGesture(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass && !audioContextUnlocked) {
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
    if ('speechSynthesis' in window) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  } catch {
    // Entorno sin audio activo
  }

  // Si había una reproducción automática pendiente retenida por restricciones de autoplay,
  // dispararla solo si el audio no está ya en curso de reproducción para evitar audios dobles.
  if (pendingAutoplayItem) {
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.speaking
    ) {
      pendingAutoplayItem = null;
      return;
    }
    const target = pendingAutoplayItem;
    pendingAutoplayItem = null;
    playUnifiedItemAudio(target.item, { ...target.options, force: true, autoPlay: false });
  }
}

export function clearPendingAutoplay(): void {
  pendingAutoplayItem = null;
}

if (typeof window !== 'undefined') {
  const onFirstInteraction = () => {
    unlockAudioOnUserGesture();
  };
  window.addEventListener('pointerdown', onFirstInteraction, { passive: true });
  window.addEventListener('keydown', onFirstInteraction, { passive: true });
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

let cachedJapaneseVoice: SpeechSynthesisVoice | null = null;

/**
 * Selección determinista y unificada de la voz japonesa (ja-JP) para toda la aplicación.
 * Prioriza una voz natural de alta fidelidad y la fija de manera consistente para evitar
 * alteraciones tímbricas entre kanas, vocabulario y pantallas.
 */
export function resolveJapaneseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  if (cachedJapaneseVoice) return cachedJapaneseVoice;
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  if (voices.length === 0) return null;

  const jaVoices = voices.filter((v) => {
    const lang = (v.lang || '').replace('_', '-').toLowerCase();
    return lang === 'ja-jp' || lang.startsWith('ja');
  });

  if (jaVoices.length === 0) {
    const nameMatch = voices.find((v) => /japanese|nihongo/i.test(v.name));
    if (nameMatch) {
      cachedJapaneseVoice = nameMatch;
      return cachedJapaneseVoice;
    }
    return null;
  }

  // Selección canónica uniforme: preferir voz natural/online estándar o la primera ja-JP disponible
  const preferred =
    jaVoices.find((v) => /google\s*日本語/i.test(v.name)) ||
    jaVoices.find((v) => /kyoko/i.test(v.name)) ||
    jaVoices.find((v) => /nanami/i.test(v.name)) ||
    jaVoices.find((v) => /natural/i.test(v.name)) ||
    jaVoices.find((v) => /ayumi|haruka|sayaka/i.test(v.name)) ||
    jaVoices.find((v) => (v.lang || '').replace('_', '-').toLowerCase() === 'ja-jp') ||
    jaVoices[0];

  cachedJapaneseVoice = preferred ?? jaVoices[0] ?? null;
  return cachedJapaneseVoice;
}

export function resetCachedJapaneseVoice(): void {
  cachedJapaneseVoice = null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      resetCachedJapaneseVoice();
      resolveJapaneseVoice();
    });
  } catch {
    window.speechSynthesis.onvoiceschanged = () => {
      resetCachedJapaneseVoice();
      resolveJapaneseVoice();
    };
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
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Reproduce una lectura japonesa mediante Web Speech API (ja-JP) con entonación natural y la voz canónica unificada.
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

    const jaVoice = resolveJapaneseVoice();
    const voicesAvailable = (window.speechSynthesis.getVoices?.() ?? []).length;

    // Si aún no han cargado las voces en el navegador, diferir brevemente la emisión para fijar la voz canónica
    if (!jaVoice && voicesAvailable === 0 && 'speechSynthesis' in window) {
      const pendingText = cleanText;
      let executed = false;
      const onVoicesReady = () => {
        if (!executed) {
          executed = true;
          resetCachedJapaneseVoice();
          const voice = resolveJapaneseVoice();
          if (voice) {
            speakWithResolvedVoice(pendingText, voice);
          }
        }
      };

      const timeoutId = setTimeout(onVoicesReady, 150);
      try {
        window.speechSynthesis.addEventListener?.(
          'voiceschanged',
          () => {
            clearTimeout(timeoutId);
            onVoicesReady();
          },
          { once: true }
        );
      } catch {
        const oldHandler = window.speechSynthesis.onvoiceschanged;
        window.speechSynthesis.onvoiceschanged = (ev) => {
          clearTimeout(timeoutId);
          if (typeof oldHandler === 'function') {
            try {
              oldHandler.call(window.speechSynthesis, ev);
            } catch {
              // ignore
            }
          }
          onVoicesReady();
        };
      }
      return true;
    }

    // Si las voces ya cargaron pero el sistema carece de voz ja-JP, no sintetizar con voz por defecto en otro idioma
    if (!jaVoice) {
      return false;
    }

    return speakWithResolvedVoice(cleanText, jaVoice);
  } catch {
    return false;
  }
}

function speakWithResolvedVoice(
  cleanText: string,
  voice: SpeechSynthesisVoice | null
): boolean {
  if (!voice) return false;
  try {
    const utterance = new window.SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.88;
    utterance.voice = voice;
    utterance.onstart = () => {
      if (pendingAutoplayItem && (pendingAutoplayItem.item.reading || pendingAutoplayItem.item.jp).trim() === cleanText) {
        pendingAutoplayItem = null;
      }
    };
    utterance.onerror = (ev) => {
      // Si el fallo no fue por bloqueo de autoplay, descartar reintento
      if (ev && (ev as SpeechSynthesisErrorEvent).error !== 'not-allowed') {
        if (pendingAutoplayItem && (pendingAutoplayItem.item.reading || pendingAutoplayItem.item.jp).trim() === cleanText) {
          pendingAutoplayItem = null;
        }
      }
    };
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function playTeachingAudio(
  japaneseText: string,
  audioAssetId?: string
): void {
  if (typeof window === 'undefined') return;

  // Si Web Speech API está disponible, priorizar la voz canónica para mantener la consistencia en toda la app
  if (canUseBrowserJapaneseTts()) {
    const textToSpeak = japaneseText.trim();
    if (textToSpeak && speakJapaneseWithBrowserTts(textToSpeak)) {
      return;
    }
  }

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
    const playPromise = player.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          pendingAutoplayItem = null;
        })
        .catch(() => {
          // Autoplay bloqueado por el navegador: se mantiene pendingAutoplayItem para el primer gesto
        });
    }
  } catch {
    // Entorno sin constructor Audio activo
  }
}

let lastPlayedAudioKey: string | null = null;
let lastPlayedAudioTimestamp = 0;

/**
 * Motor de audio unificado:
 * Aplica una única voz uniforme para todas las pronunciaciones de kanas y vocabulario.
 * 1. Utiliza Web Speech API con la voz canónica japonesa seleccionada para todo el contenido de estudio.
 * 2. Si Web Speech API no está disponible en el entorno, recurre de forma segura al WAV local.
 * 3. En caso de restricciones de autoplay del navegador, encola la ficha activa y la reproduce en cuanto
 *    el usuario realiza la primera interacción con el documento, evitando fallos silenciosos.
 */
export function playUnifiedItemAudio(
  item: { id?: string; reading?: string; jp: string; audioAssetId?: string | null },
  options?: { autoPlay?: boolean; force?: boolean }
): void {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  const itemKey = item.id || item.audioAssetId || item.reading || item.jp;

  // Evitar duplicados por doble render o montaje inmediato (<350ms) salvo que sea un clic forzado
  if (!options?.force && itemKey === lastPlayedAudioKey && now - lastPlayedAudioTimestamp < 350) {
    return;
  }
  lastPlayedAudioKey = itemKey;
  lastPlayedAudioTimestamp = now;

  stopAnyActiveAudio();

  const entry = getAudioManifestEntry(item.audioAssetId);
  const textToSpeak = (item.reading || item.jp).trim();

  // Guardar ficha activa por si el navegador bloquea la reproducción automática sin gesto de usuario previo
  if (options?.autoPlay) {
    pendingAutoplayItem = { item, options };
  } else {
    pendingAutoplayItem = null;
  }

  // 1. Priorizar Web Speech API con voz única consistente para TODO el catálogo (kanas y vocabulario sin bifurcar)
  if (canUseBrowserJapaneseTts()) {
    const ttsSuccess = speakJapaneseWithBrowserTts(textToSpeak);
    if (ttsSuccess) {
      return;
    }
  }

  // 2. Si Web Speech API no está disponible o falla, usar el archivo WAV de respaldo
  if (entry) {
    playTeachingAudio(textToSpeak, item.audioAssetId ?? undefined);
  }
}

