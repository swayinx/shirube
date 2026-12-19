import audioMetaData from '../generated/stage-shards/audio-meta.json';
import { AudioTarBundleCache } from './tar-bundle-loader';

export type AudioStageId = 'Fundamentos' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
const ALL_AUDIO_STAGES: readonly AudioStageId[] = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

export interface AudioManifestEntry {
  id: string;
  file: string;
  jp: string;
  reading: string;
  romaji: string;
  durationMs: number;
  sha256: string;
  origin: 'archivo' | 'voz-verificada' | 'sintesis-local' | 'ninguno';
  reviewStatus: 'revisado-fuente' | 'sin revisar';
  license: string;
  bundleUrl?: string;
  bundleEntry?: string;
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

const parsedAudioMeta = audioMetaData as unknown as Omit<AudioManifest, 'entries'> & {
  seedEntries?: Record<string, AudioManifestEntry>;
};

export const AUDIO_MANIFEST: AudioManifest = {
  version: parsedAudioMeta.version,
  generatedAt: parsedAudioMeta.generatedAt,
  apiCallsCount: parsedAudioMeta.apiCallsCount,
  filesGeneratedCount: parsedAudioMeta.filesGeneratedCount,
  newlyWrittenInLastRun: parsedAudioMeta.newlyWrittenInLastRun,
  entriesCount: parsedAudioMeta.entriesCount,
  policy: parsedAudioMeta.policy,
  entries: { ...(parsedAudioMeta.seedEntries ?? {}) }
};

const loadedAudioStages = new Set<AudioStageId>();
const audioStagePromises = new Map<AudioStageId, Promise<void>>();

function importAudioStageShard(
  stage: AudioStageId
): Promise<{ default?: { entries?: Record<string, AudioManifestEntry> }; entries?: Record<string, AudioManifestEntry> }> {
  switch (stage) {
    case 'Fundamentos':
      return import('../generated/stage-shards/audio-Fundamentos.json') as Promise<{
        default?: { entries?: Record<string, AudioManifestEntry> };
        entries?: Record<string, AudioManifestEntry>;
      }>;
    case 'N5':
      return import('../generated/stage-shards/audio-N5.json') as Promise<{
        default?: { entries?: Record<string, AudioManifestEntry> };
        entries?: Record<string, AudioManifestEntry>;
      }>;
    case 'N4':
      return import('../generated/stage-shards/audio-N4.json') as Promise<{
        default?: { entries?: Record<string, AudioManifestEntry> };
        entries?: Record<string, AudioManifestEntry>;
      }>;
    case 'N3':
      return import('../generated/stage-shards/audio-N3.json') as Promise<{
        default?: { entries?: Record<string, AudioManifestEntry> };
        entries?: Record<string, AudioManifestEntry>;
      }>;
    case 'N2':
      return import('../generated/stage-shards/audio-N2.json') as Promise<{
        default?: { entries?: Record<string, AudioManifestEntry> };
        entries?: Record<string, AudioManifestEntry>;
      }>;
    case 'N1':
      return import('../generated/stage-shards/audio-N1.json') as Promise<{
        default?: { entries?: Record<string, AudioManifestEntry> };
        entries?: Record<string, AudioManifestEntry>;
      }>;
  }
}

export function isAudioStageLoaded(stage: AudioStageId): boolean {
  return loadedAudioStages.has(stage);
}

export function ensureAudioStageLoaded(stage: AudioStageId): Promise<void> {
  if (loadedAudioStages.has(stage)) {
    return Promise.resolve();
  }
  const existing = audioStagePromises.get(stage);
  if (existing) {
    return existing;
  }
  const promise = importAudioStageShard(stage)
    .then((mod) => {
      const entries = mod.default?.entries ?? mod.entries ?? {};
      Object.assign(AUDIO_MANIFEST.entries, entries);
      loadedAudioStages.add(stage);
    })
    .catch((err) => {
      audioStagePromises.delete(stage);
      throw err;
    });
  audioStagePromises.set(stage, promise);
  return promise;
}

export async function ensureAllAudioStagesLoaded(): Promise<void> {
  await Promise.all(ALL_AUDIO_STAGES.map((stage) => ensureAudioStageLoaded(stage)));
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
  if (!entry || !entry.file || !entry.file.trim()) return undefined;
  const versionTag = entry.sha256 ? entry.sha256.slice(0, 12) : '';
  const fileName = entry.file.split('/').pop();
  const basePath = fileName ? `/audio/${fileName}` : `/${entry.file.replace(/^public\//, '')}`;
  return versionTag ? `${basePath}?v=${versionTag}` : basePath;
}

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let sharedAudioContext: AudioContext | null = null;
let audioContextUnlocked = false;
let audioElementUnlocked = false;
let pendingAutoplayItem: {
  item: { id?: string; reading?: string; jp: string; audioAssetId?: string | null };
  options?: { autoPlay?: boolean; force?: boolean };
} | null = null;

let sharedAudioElement: HTMLAudioElement | null = null;
export interface AudioDebugSnapshot {
  id: string | null;
  mode: 'html-wav' | 'webaudio' | 'html-blob' | 'error';
  ctxState?: string;
  durationSec?: number;
  peakAmplitude?: number | null;
  url?: string;
  error: string | null;
  at: number;
}

const audioDebugListeners = new Set<(snap: AudioDebugSnapshot) => void>();
let lastAudioDebugSnapshot: AudioDebugSnapshot | null = null;

function publishAudioDebug(snap: AudioDebugSnapshot): void {
  lastAudioDebugSnapshot = snap;
  if (typeof window !== 'undefined') {
    (window as unknown as { __shirubeAudioDebug?: AudioDebugSnapshot }).__shirubeAudioDebug = snap;
  }
  for (const listener of audioDebugListeners) {
    try {
      listener(snap);
    } catch {
      // ignore
    }
  }
}

export function getLastAudioDebug(): AudioDebugSnapshot | null {
  return lastAudioDebugSnapshot;
}

export function subscribeAudioDebug(listener: (snap: AudioDebugSnapshot) => void): () => void {
  audioDebugListeners.add(listener);
  if (lastAudioDebugSnapshot) {
    listener(lastAudioDebugSnapshot);
  }
  return () => {
    audioDebugListeners.delete(listener);
  };
}

let activeAudioPlayer: HTMLAudioElement | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let tarBundleCache: AudioTarBundleCache | null = null;
let activePlaybackToken = 0;
let activeSequenceTimer: ReturnType<typeof setTimeout> | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioContext) return sharedAudioContext;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (typeof AudioContextClass !== 'function') return null;
  try {
    sharedAudioContext = new AudioContextClass();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function getTarBundleCache(): AudioTarBundleCache {
  if (!tarBundleCache) {
    tarBundleCache = new AudioTarBundleCache({
      audioContext: () => getOrCreateAudioContext()
    });
  }
  return tarBundleCache;
}

let lastPlayedAudioKey: string | null = null;
let lastPlayedAudioTimestamp = 0;
let lastUnlockReplayKey: string | null = null;
let lastUnlockReplayTimestamp = 0;

function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioElement && typeof Audio !== 'undefined') {
    try {
      sharedAudioElement = new Audio();
      sharedAudioElement.preload = 'auto';
      // Compatibilidad con iOS Safari / WebKit para evitar pantalla completa forzada o bloqueos
      (sharedAudioElement as unknown as { playsInline?: boolean }).playsInline = true;
      sharedAudioElement.setAttribute?.('playsinline', 'true');
    } catch {
      // ignore
    }
  }
  return sharedAudioElement;
}

function getItemAudioKey(item: {
  id?: string;
  reading?: string;
  jp: string;
  audioAssetId?: string | null;
}): string {
  return item.id || item.audioAssetId || item.reading || item.jp;
}

function stopActivePlaybackInternal(): void {
  if (typeof window === 'undefined') return;
  activePlaybackToken++;
  if (activeSequenceTimer !== null) {
    clearTimeout(activeSequenceTimer);
    activeSequenceTimer = null;
  }
  if (activeAudioPlayer) {
    const player = activeAudioPlayer;
    activeAudioPlayer = null;
    try {
      player.pause();
    } catch {
      // ignore
    }
    try {
      if (player.readyState === undefined || player.readyState > 0) {
        player.currentTime = 0;
      }
    } catch {
      // ignore
    }
    try {
      player.onended = null;
      player.onerror = null;
    } catch {
      // ignore
    }
  }
  if (activeBufferSource) {
    const source = activeBufferSource;
    activeBufferSource = null;
    try {
      source.onended = null;
    } catch {
      // ignore
    }
    try {
      source.stop(0);
    } catch {
      // ignore
    }
    try {
      source.disconnect();
    } catch {
      // ignore
    }
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function unlockAudioOnUserGesture(): void {
  if (typeof window === 'undefined') return;
  if (audioContextUnlocked && audioElementUnlocked && !pendingAutoplayItem) {
    return;
  }
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && !audioContextUnlocked) {
      const playSilentNode = () => {
        if (ctx.state === 'running' && !audioContextUnlocked) {
          const buffer = ctx.createBuffer(1, 1, 22050);
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(ctx.destination);
          source.start(0);
          audioContextUnlocked = true;
        }
      };
      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => {
            playSilentNode();
          })
          .catch(() => {
            // Sigue suspendido fuera de gesto válido
          });
      } else {
        playSilentNode();
      }
    }

    // Desbloquear el elemento HTMLAudioElement persistente solo una vez y sin pisar una reproducción real
    const player = getSharedAudioElement();
    const currentAttrSrc = player?.getAttribute?.('src');
    const hasSrc = Boolean(currentAttrSrc || player?.src);
    if (player && !audioElementUnlocked && !activeAudioPlayer && player.paused && !hasSrc) {
      const unlockToken = activePlaybackToken;
      player.src = SILENT_WAV_DATA_URI;
      const unlockPromise = player.play();
      if (unlockPromise && typeof unlockPromise.then === 'function') {
        unlockPromise
          .then(() => {
            audioElementUnlocked = true;
            // Pausar solo si ninguna reproducción real tomó el control del elemento compartido
            if (activePlaybackToken === unlockToken && !activeAudioPlayer) {
              try {
                player.pause();
                if (player.readyState === undefined || player.readyState > 0) {
                  player.currentTime = 0;
                }
              } catch {
                // ignore
              }
            }
          })
          .catch(() => {
            // ignore
          });
      }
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
      activeAudioPlayer ||
      activeBufferSource ||
      (typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        window.speechSynthesis.speaking)
    ) {
      pendingAutoplayItem = null;
      return;
    }
    const target = pendingAutoplayItem;
    pendingAutoplayItem = null;
    lastUnlockReplayKey = getItemAudioKey(target.item);
    lastUnlockReplayTimestamp = Date.now();
    playUnifiedItemAudio(target.item, { ...target.options, force: true, autoPlay: false });
  }
}

export function clearPendingAutoplay(expectedItemKey?: string): void {
  if (!expectedItemKey || !pendingAutoplayItem) {
    pendingAutoplayItem = null;
    return;
  }
  if (getItemAudioKey(pendingAutoplayItem.item) === expectedItemKey) {
    pendingAutoplayItem = null;
  }
}

if (typeof window !== 'undefined') {
  const onFirstInteraction = () => {
    unlockAudioOnUserGesture();
  };
  window.addEventListener('pointerdown', onFirstInteraction, { passive: true });
  window.addEventListener('keydown', onFirstInteraction, { passive: true });
}

export function stopAnyActiveAudio(): void {
  stopActivePlaybackInternal();
  lastPlayedAudioKey = null;
  lastPlayedAudioTimestamp = 0;
  lastUnlockReplayKey = null;
  lastUnlockReplayTimestamp = 0;
}

export function resetAudioStateForTests(): void {
  stopAnyActiveAudio();
  clearPendingAutoplay();
  tarBundleCache?.clear();
  tarBundleCache = null;
  sharedAudioElement = null;
  sharedAudioContext = null;
  audioContextUnlocked = false;
  audioElementUnlocked = false;
  cachedJapaneseVoice = null;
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
    stopActivePlaybackInternal();
    const cleanText = japaneseReading.trim();
    if (!cleanText) return false;

    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const jaVoice = resolveJapaneseVoice();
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

type PendingAutoplaySpec = {
  item: { id?: string; reading?: string; jp: string; audioAssetId?: string | null };
  options?: { autoPlay?: boolean; force?: boolean };
};

function playHtmlAudioUrl(
  assetUrl: string,
  token: number,
  options?: {
    audioAssetId?: string;
    pendingOnBlock?: PendingAutoplaySpec;
    onEndedOrError?: () => void;
  }
): void {
  try {
    const player = getSharedAudioElement() || new Audio(assetUrl);
    activeAudioPlayer = player;
    const currentAttrSrc = player.getAttribute?.('src');
    const currentSrc = currentAttrSrc ?? player.src;
    if (currentSrc !== assetUrl) {
      player.src = assetUrl;
    }
    try {
      if (player.readyState === undefined || player.readyState > 0) {
        player.currentTime = 0;
      }
    } catch {
      // ignore InvalidStateError antes de cargar metadatos
    }
    player.onended = () => {
      if (activePlaybackToken !== token) return;
      if (options?.onEndedOrError) {
        options.onEndedOrError();
      } else if (activeAudioPlayer === player) {
        activeAudioPlayer = null;
      }
    };
    player.onerror = () => {
      if (activePlaybackToken !== token) return;
      if (
        !options?.onEndedOrError &&
        typeof console !== 'undefined' &&
        typeof console.warn === 'function'
      ) {
        console.warn(
          '[shirube:audio] Error al cargar/reproducir audio:',
          options?.audioAssetId ?? '(sin-id)',
          assetUrl,
          player.error?.code ?? 'unknown'
        );
      }
      if (options?.onEndedOrError) {
        options.onEndedOrError();
      } else if (activeAudioPlayer === player) {
        activeAudioPlayer = null;
      }
    };
    const playPromise = player.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          if (activePlaybackToken !== token) return;
          audioElementUnlocked = true;
          if (!options?.onEndedOrError) {
            pendingAutoplayItem = null;
          }
          publishAudioDebug({
            id: options?.audioAssetId ?? null,
            mode: 'html-wav',
            url: assetUrl,
            error: null,
            at: Date.now()
          });
        })
        .catch(() => {
          // Autoplay bloqueado por el navegador: liberar activeAudioPlayer y registrar
          // únicamente aquí pendingAutoplayItem para reintentar en el primer gesto.
          if (activePlaybackToken === token && activeAudioPlayer === player) {
            activeAudioPlayer = null;
          }
          if (options?.pendingOnBlock && activePlaybackToken === token) {
            pendingAutoplayItem = options.pendingOnBlock;
          }
        });
    }
  } catch {
    // Entorno sin constructor Audio activo
  }
}

async function playBundleAudio(
  entry: AudioManifestEntry,
  token: number,
  options?: {
    onEnded?: () => void;
    clearPendingOnStart?: boolean;
  }
): Promise<boolean> {
  if (!entry.bundleUrl || !entry.bundleEntry) return false;
  const ctx = getOrCreateAudioContext();
  // Reanudar AudioContext dentro del mismo tick del gesto de usuario antes de cualquier await de red
  let resumePromise: Promise<void> | null = null;
  if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
    resumePromise = ctx.resume().catch(() => {});
  }

  try {
    if (resumePromise) {
      await resumePromise;
    }
    const decoded = await getTarBundleCache().getEntry(entry.bundleUrl, entry.bundleEntry);
    if (activePlaybackToken !== token) return true;

    if (decoded.kind === 'audio-buffer' && ctx && typeof ctx.createBufferSource === 'function') {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        await ctx.resume();
        if (activePlaybackToken !== token) return true;
      }
      if (ctx.state !== 'suspended') {
        const channel0 =
          typeof decoded.buffer.getChannelData === 'function'
            ? decoded.buffer.getChannelData(0)
            : null;
        let peakAmplitude = 0;
        if (channel0) {
          for (let i = 0; i < channel0.length; i += 1) {
            const abs = Math.abs(channel0[i]);
            if (abs > peakAmplitude) peakAmplitude = abs;
          }
        }
        const source = ctx.createBufferSource();
        source.buffer = decoded.buffer;
        source.connect(ctx.destination);
        activeBufferSource = source;
        source.onended = () => {
          if (activePlaybackToken !== token) return;
          if (activeBufferSource === source) {
            activeBufferSource = null;
          }
          options?.onEnded?.();
        };
        source.start(0);
        audioContextUnlocked = true;
        if (options?.clearPendingOnStart) {
          pendingAutoplayItem = null;
        }
        publishAudioDebug({
          id: entry.id,
          mode: 'webaudio',
          ctxState: ctx.state,
          durationSec: Number(decoded.buffer.duration.toFixed(3)),
          peakAmplitude: Number(peakAmplitude.toFixed(4)),
          error: null,
          at: Date.now()
        });
        return true;
      }
    }
  } catch (err) {
    if (typeof console !== 'undefined' && typeof console.warn === 'function') {
      console.warn('[shirube:audio] decodeAudioData falló, usando Blob fallback:', entry.id, err);
    }
  }

  // Fallback seguro a Blob URL en HTMLAudioElement (por ej. si decodeAudioData falla o AudioContext quedó suspendido)
  try {
    const blob = await getTarBundleCache().getBlob(entry.bundleUrl, entry.bundleEntry);
    if (activePlaybackToken !== token) return true;
    const blobUrl = URL.createObjectURL(blob);
    playHtmlAudioUrl(blobUrl, token, {
      audioAssetId: entry.id,
      onEndedOrError: () => {
        URL.revokeObjectURL(blobUrl);
        options?.onEnded?.();
      }
    });
    publishAudioDebug({
      id: entry.id,
      mode: 'html-blob',
      ctxState: ctx?.state ?? 'none',
      durationSec: entry.durationMs / 1000,
      peakAmplitude: null,
      error: null,
      at: Date.now()
    });
    return true;
  } catch (err) {
    publishAudioDebug({
      id: entry.id,
      mode: 'error',
      ctxState: ctx?.state ?? 'none',
      durationSec: 0,
      peakAmplitude: 0,
      error: err instanceof Error ? err.message : String(err),
      at: Date.now()
    });
    return false;
  }
}

export function playTeachingAudio(
  _japaneseText: string,
  audioAssetId?: string,
  pendingOnBlock?: PendingAutoplaySpec,
  onEnded?: () => void
): void {
  if (typeof window === 'undefined') return;

  stopActivePlaybackInternal();
  const entry = getAudioManifestEntry(audioAssetId);
  const assetUrl = resolveAudioUrl(audioAssetId);
  if (!entry && !assetUrl) {
    onEnded?.();
    return;
  }

  const token = activePlaybackToken;
  if (entry?.bundleUrl && entry?.bundleEntry) {
    void playBundleAudio(entry, token, {
      clearPendingOnStart: true,
      onEnded
    }).then((played) => {
      if (!played && activePlaybackToken === token) {
        if (assetUrl) {
          playHtmlAudioUrl(assetUrl, token, {
            audioAssetId,
            pendingOnBlock,
            onEndedOrError: onEnded
          });
        } else {
          onEnded?.();
        }
      }
    });
    return;
  }

  if (assetUrl) {
    playHtmlAudioUrl(assetUrl, token, {
      audioAssetId,
      pendingOnBlock,
      onEndedOrError: onEnded
    });
  } else {
    onEnded?.();
  }
}

/**
 * Motor de audio unificado:
 * Aplica una única voz uniforme (ja-JP-NanamiNeural 48kHz) para todas las pronunciaciones de kanas y vocabulario.
 * 1. Si el ítem tiene un archivo WAV en el manifiesto, lo reproduce directamente con HTML5 Audio.
 * 2. Si es un ítem extendido sin archivo WAV previo, recurre a Web Speech API si el sistema cuenta con voz ja-JP confirmada.
 * 3. En caso de restricciones de autoplay del navegador, encola la ficha activa solo si play() fue rechazado.
 */
export function playUnifiedItemAudio(
  item: { id?: string; reading?: string; jp: string; audioAssetId?: string | null },
  options?: { autoPlay?: boolean; force?: boolean; onEnded?: () => void }
): void {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  const itemKey = getItemAudioKey(item);

  // Si el primer gesto (pointerdown) acaba de reanudar un autoplay pendiente para esta misma ficha,
  // evitar reiniciar el audio en el evento click inmediatamente posterior (<250ms).
  if (
    options?.force &&
    itemKey === lastUnlockReplayKey &&
    now - lastUnlockReplayTimestamp < 250 &&
    (activeAudioPlayer || activeBufferSource)
  ) {
    lastUnlockReplayKey = null;
    lastUnlockReplayTimestamp = 0;
    return;
  }

  pendingAutoplayItem = null;

  // Evitar duplicados por doble render o montaje inmediato (<350ms) salvo que sea un clic forzado
  if (!options?.force && itemKey === lastPlayedAudioKey && now - lastPlayedAudioTimestamp < 350) {
    return;
  }
  lastPlayedAudioKey = itemKey;
  lastPlayedAudioTimestamp = now;

  stopActivePlaybackInternal();

  const entry = getAudioManifestEntry(item.audioAssetId);
  const textToSpeak = (item.reading || item.jp).trim();

  // 1. Reproducir únicamente archivo WAV verificado del manifest (voz única unificada, sin fallback robótico del navegador)
  if (entry) {
    playTeachingAudio(
      textToSpeak,
      item.audioAssetId ?? undefined,
      options?.autoPlay ? { item, options } : undefined,
      options?.onEnded
    );
  } else {
    options?.onEnded?.();
  }
}

/**
 * Reproduce secuencialmente una lista de `audioAssetId` del manifest mediante HTMLAudioElement
 * o AudioContext (cuando la entrada define `bundleUrl`/`bundleEntry`), con pausas breves entre clips
 * y cancelación instantánea vía `stopAnyActiveAudio()`.
 */
export function playAudioAssetSequence(assetIds: string[], pauseMs = 90): boolean {
  if (typeof window === 'undefined') return false;
  const resolvedItems = assetIds
    .map((id) => ({
      id,
      entry: getAudioManifestEntry(id),
      url: resolveAudioUrl(id)
    }))
    .filter(
      (item) => Boolean(item.url) || Boolean(item.entry?.bundleUrl && item.entry?.bundleEntry)
    );
  if (resolvedItems.length === 0) return false;

  pendingAutoplayItem = null;
  stopActivePlaybackInternal();
  const token = activePlaybackToken;

  const playAt = (index: number) => {
    if (activePlaybackToken !== token || index >= resolvedItems.length) {
      return;
    }
    const current = resolvedItems[index]!;
    const advance = () => {
      if (activePlaybackToken !== token) return;
      if (index + 1 < resolvedItems.length) {
        activeSequenceTimer = setTimeout(() => {
          activeSequenceTimer = null;
          playAt(index + 1);
        }, pauseMs);
      } else if (activeAudioPlayer) {
        activeAudioPlayer = null;
      }
    };

    if (current.entry?.bundleUrl && current.entry?.bundleEntry) {
      void playBundleAudio(current.entry, token, { onEnded: advance }).then((played) => {
        if (played || activePlaybackToken !== token) return;
        if (current.url) {
          playHtmlAudioUrl(current.url, token, {
            audioAssetId: current.id,
            onEndedOrError: advance
          });
        } else {
          advance();
        }
      });
      return;
    }

    if (current.url) {
      playHtmlAudioUrl(current.url, token, {
        audioAssetId: current.id,
        onEndedOrError: advance
      });
    } else {
      advance();
    }
  };

  playAt(0);
  return true;
}

export function playAudioAssetById(assetId?: string | null): boolean {
  if (!assetId) return false;
  return playAudioAssetSequence([assetId], 0);
}

