import audioMetaData from '../generated/stage-shards/audio-meta.json';
import {
  AudioApackCache,
  type ApackCodec,
  MAX_RAM_PACKS,
  APACK_DB_NAME,
  APACK_PACKS_STORE,
  APACK_META_STORE,
  parseApackArchive,
  buildApackArchive,
  listStoredApackMeta,
  clearStoredApackPacks,
  deleteStoredApackPack,
  getStoredApackMeta,
  getStoredApackPack,
  putStoredApackPack
} from './apack-loader';
import { AudioTarBundleCache } from './tar-bundle-loader';

export {
  AudioApackCache,
  type ApackCodec,
  MAX_RAM_PACKS,
  APACK_DB_NAME,
  APACK_PACKS_STORE,
  APACK_META_STORE,
  parseApackArchive,
  buildApackArchive,
  listStoredApackMeta,
  clearStoredApackPacks,
  deleteStoredApackPack,
  getStoredApackMeta,
  getStoredApackPack,
  putStoredApackPack
};

export type AudioStageId = 'Fundamentos' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
const ALL_AUDIO_STAGES: readonly AudioStageId[] = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

export interface AudioDialogueTurnTimestamp {
  speaker: string;
  display_text?: string;
  start_ms: number;
  end_ms: number;
}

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
  display_text?: string;
  audio_path?: string | null;
  audio_hash?: string;
  turns?: AudioDialogueTurnTimestamp[] | null;
  bundleUrl?: string;
  bundleEntry?: string;
  apackOpusUrl?: string;
  apackAacUrl?: string;
  apackEntry?: string;
  apackSha256?: string;
  apackOpusSha256?: string;
  apackAacSha256?: string;
  apackPackId?: string;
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
 * Devuelve true solo si existe una entrada reproducible en el manifest de audio.
 * Ítems sin audio aislado (ej. `っ` con `audio_path: null`) devuelven false.
 */
export function hasAudioAsset(audioAssetId?: string | null): boolean {
  const entry = getAudioManifestEntry(audioAssetId);
  if (!entry) return false;
  if (entry.audio_path === null) return false;
  if (entry.apackEntry && (entry.apackOpusUrl || entry.apackAacUrl)) return true;
  if (entry.bundleUrl && entry.bundleEntry) return true;
  if (typeof entry.audio_path === 'string' && entry.audio_path.trim().length > 0) return true;
  return Boolean(entry.file && entry.file.trim().length > 0);
}

export function getAudioDialogueTurns(
  audioAssetId?: string | null
): AudioDialogueTurnTimestamp[] | null {
  const entry = getAudioManifestEntry(audioAssetId);
  if (!entry || !Array.isArray(entry.turns) || entry.turns.length === 0) return null;
  return entry.turns;
}

export function findActiveTurnIndex(
  turns: readonly AudioDialogueTurnTimestamp[] | null | undefined,
  currentMs: number
): number {
  if (!turns || turns.length === 0 || !Number.isFinite(currentMs) || currentMs < 0) return -1;
  for (let i = 0; i < turns.length; i += 1) {
    const turn = turns[i]!;
    if (currentMs >= turn.start_ms && currentMs <= turn.end_ms) {
      return i;
    }
  }
  return -1;
}

export function resolveAudioUrl(audioAssetId?: string | null): string | undefined {
  const entry = getAudioManifestEntry(audioAssetId);
  if (!entry) return undefined;
  if (entry.audio_path === null) return undefined;
  const preferredPath =
    typeof entry.audio_path === 'string' && entry.audio_path.trim().length > 0
      ? entry.audio_path.trim()
      : (entry.file ?? '').trim();
  if (!preferredPath) return undefined;
  const versionTag = (entry.audio_hash || entry.sha256 || '').slice(0, 12);
  const cleaned = preferredPath.replace(/^\/+/, '').replace(/^public\//, '');
  const basePath = cleaned.startsWith('audio/')
    ? `/${cleaned}`
    : (() => {
        const fileName = cleaned.split('/').pop();
        return fileName ? `/audio/${fileName}` : `/${cleaned}`;
      })();
  return versionTag ? `${basePath}?v=${versionTag}` : basePath;
}

/**
 * Detecta el códec preferido por capacidad real del navegador (nunca por User-Agent).
 * Devuelve `'opus'` cuando el elemento de audio reporta soporte de Ogg Opus; en caso contrario `'aac'`.
 */
export function detectPreferredAudioCodec(
  audioEl?: { canPlayType?: (type: string) => string } | null
): ApackCodec {
  try {
    const probe = audioEl ?? getSharedAudioElement() ?? (typeof Audio !== 'undefined' ? new Audio() : null);
    if (probe && typeof probe.canPlayType === 'function') {
      if (probe.canPlayType('audio/ogg; codecs="opus"') !== '') {
        return 'opus';
      }
    }
  } catch (_err) {
    // Fallback seguro a AAC
  }
  return 'aac';
}

function ensurePlaybackAudioSession(): void {
  try {
    const nav =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & { audioSession?: { type?: string } })
        : undefined;
    if (nav?.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch (_err) {
    // Safari antiguo o entorno sin audioSession API
  }
}

function resolveApackPlaybackTarget(
  entry?: AudioManifestEntry | null
): { url: string; codec: ApackCodec; entryId: string; packId: string; sha256?: string } | null {
  if (!entry || !entry.apackEntry) return null;
  const preferred = detectPreferredAudioCodec();
  const url =
    preferred === 'opus'
      ? entry.apackOpusUrl || entry.apackAacUrl
      : entry.apackAacUrl || entry.apackOpusUrl;
  if (!url) return null;
  const codec: ApackCodec = url === entry.apackOpusUrl ? 'opus' : 'aac';
  const packId = entry.apackPackId ? `${entry.apackPackId}:${codec}` : url;
  return {
    url,
    codec,
    entryId: entry.apackEntry,
    packId,
    sha256:
      codec === 'opus'
        ? (entry.apackOpusSha256 ?? entry.apackSha256)
        : (entry.apackAacSha256 ?? entry.apackSha256)
  };
}

// WAV PCM silencioso exacto de 44 bytes para pre-desbloquear HTMLAudioElement en iOS.
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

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
    } catch (_err) {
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
let apackCache: AudioApackCache | null = null;
let tarBundleCache: AudioTarBundleCache | null = null;
let activePlaybackToken = 0;
let activeSequenceTimer: ReturnType<typeof setTimeout> | null = null;
let activeProgressInterval: ReturnType<typeof setInterval> | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioContext) return sharedAudioContext;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (typeof AudioContextClass !== 'function') return null;
  try {
    // No fijar sampleRate (ej. 48000): usar el nativo del dispositivo para compatibilidad iOS.
    sharedAudioContext = new AudioContextClass();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function getApackCache(): AudioApackCache {
  if (!apackCache) {
    apackCache = new AudioApackCache({
      audioContext: () => getOrCreateAudioContext()
    });
  }
  return apackCache;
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
    } catch (_err) {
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
  if (activeProgressInterval !== null) {
    clearInterval(activeProgressInterval);
    activeProgressInterval = null;
  }
  if (activeAudioPlayer) {
    const player = activeAudioPlayer;
    activeAudioPlayer = null;
    try {
      player.pause();
    } catch (_err) {
      // ignore
    }
    try {
      if (player.readyState === undefined || player.readyState > 0) {
        player.currentTime = 0;
      }
    } catch (_err) {
      // ignore
    }
    try {
      player.onended = null;
      player.onerror = null;
      player.ontimeupdate = null;
    } catch (_err) {
      // ignore
    }
  }
  if (activeBufferSource) {
    const source = activeBufferSource;
    activeBufferSource = null;
    try {
      source.onended = null;
    } catch (_err) {
      // ignore
    }
    try {
      source.stop(0);
    } catch (_err) {
      // ignore
    }
    try {
      source.disconnect();
    } catch (_err) {
      // ignore
    }
  }
}

export function unlockAudioOnUserGesture(): void {
  if (typeof window === 'undefined') return;
  if (audioContextUnlocked && audioElementUnlocked && !pendingAutoplayItem) {
    return;
  }
  ensurePlaybackAudioSession();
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
              } catch (_err) {
                // ignore
              }
            }
          })
          .catch(() => {
            // ignore
          });
      }
    }

  } catch (_err) {
    // Entorno sin audio activo
  }

  // Si había una reproducción automática pendiente retenida por restricciones de autoplay,
  // dispararla solo si el audio no está ya en curso de reproducción para evitar audios dobles.
  if (pendingAutoplayItem) {
    if (activeAudioPlayer || activeBufferSource) {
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
  apackCache?.clear();
  apackCache = null;
  tarBundleCache?.clear();
  tarBundleCache = null;
  sharedAudioElement = null;
  sharedAudioContext = null;
  audioContextUnlocked = false;
  audioElementUnlocked = false;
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
    onError?: () => void;
    onTimeUpdate?: (currentMs: number) => void;
  }
): void {
  ensurePlaybackAudioSession();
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
    } catch (_err) {
      // ignore InvalidStateError antes de cargar metadatos
    }
    player.ontimeupdate = options?.onTimeUpdate
      ? () => {
          if (activePlaybackToken !== token) return;
          const ms = Math.max(0, Math.round((player.currentTime || 0) * 1000));
          options.onTimeUpdate?.(ms);
        }
      : null;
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
      options?.onError?.();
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
    options?.onError?.();
    options?.onEndedOrError?.();
  }
}

async function playApackAudio(
  entry: AudioManifestEntry,
  token: number,
  options?: {
    onEnded?: () => void;
    onTimeUpdate?: (currentMs: number) => void;
    clearPendingOnStart?: boolean;
  }
): Promise<boolean> {
  const target = resolveApackPlaybackTarget(entry);
  if (!target) return false;
  ensurePlaybackAudioSession();
  const ctx = getOrCreateAudioContext();
  // Reanudar AudioContext dentro del mismo tick del gesto de usuario antes de cualquier await.
  let resumePromise: Promise<void> | null = null;
  if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
    resumePromise = ctx.resume().catch(() => {});
  }

  try {
    if (resumePromise) {
      await resumePromise;
    }
    const decoded = await getApackCache().getEntry(target.url, target.entryId, {
      packId: target.packId,
      sha256: target.sha256
    });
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
          if (activeProgressInterval !== null) {
            clearInterval(activeProgressInterval);
            activeProgressInterval = null;
          }
          if (activePlaybackToken !== token) return;
          if (activeBufferSource === source) {
            activeBufferSource = null;
          }
          options?.onEnded?.();
        };
        const startedAt = typeof ctx.currentTime === 'number' ? ctx.currentTime : 0;
        source.start(0);
        if (options?.onTimeUpdate) {
          if (activeProgressInterval !== null) {
            clearInterval(activeProgressInterval);
          }
          options.onTimeUpdate(0);
          activeProgressInterval = setInterval(() => {
            if (activePlaybackToken !== token) {
              if (activeProgressInterval !== null) {
                clearInterval(activeProgressInterval);
                activeProgressInterval = null;
              }
              return;
            }
            const now = typeof ctx.currentTime === 'number' ? ctx.currentTime : startedAt;
            options.onTimeUpdate?.(Math.round(Math.max(0, now - startedAt) * 1000));
          }, 60);
        }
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
          url: target.url,
          error: null,
          at: Date.now()
        });
        return true;
      }
    }
  } catch (err) {
    if (typeof console !== 'undefined' && typeof console.warn === 'function') {
      console.warn('[shirube:audio] .apack decodeAudioData falló, usando Blob fallback:', entry.id, err);
    }
  }

  try {
    const blob = await getApackCache().getBlob(target.url, target.entryId, {
      packId: target.packId,
      sha256: target.sha256
    });
    if (activePlaybackToken !== token) return true;
    const blobUrl = URL.createObjectURL(blob);
    playHtmlAudioUrl(blobUrl, token, {
      audioAssetId: entry.id,
      onTimeUpdate: options?.onTimeUpdate,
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
      url: target.url,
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
      url: target.url,
      error: err instanceof Error ? err.message : String(err),
      at: Date.now()
    });
    return false;
  }
}

async function playBundleAudio(
  entry: AudioManifestEntry,
  token: number,
  options?: {
    onEnded?: () => void;
    onTimeUpdate?: (currentMs: number) => void;
    clearPendingOnStart?: boolean;
  }
): Promise<boolean> {
  if (!entry.bundleUrl || !entry.bundleEntry) return false;
  ensurePlaybackAudioSession();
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
          if (activeProgressInterval !== null) {
            clearInterval(activeProgressInterval);
            activeProgressInterval = null;
          }
          if (activePlaybackToken !== token) return;
          if (activeBufferSource === source) {
            activeBufferSource = null;
          }
          options?.onEnded?.();
        };
        const startedAt = typeof ctx.currentTime === 'number' ? ctx.currentTime : 0;
        source.start(0);
        if (options?.onTimeUpdate) {
          if (activeProgressInterval !== null) {
            clearInterval(activeProgressInterval);
          }
          options.onTimeUpdate(0);
          activeProgressInterval = setInterval(() => {
            if (activePlaybackToken !== token) {
              if (activeProgressInterval !== null) {
                clearInterval(activeProgressInterval);
                activeProgressInterval = null;
              }
              return;
            }
            const now = typeof ctx.currentTime === 'number' ? ctx.currentTime : startedAt;
            options.onTimeUpdate?.(Math.round(Math.max(0, now - startedAt) * 1000));
          }, 60);
        }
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
      onTimeUpdate: options?.onTimeUpdate,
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
  const fallbackToTarOrFile = () => {
    if (activePlaybackToken !== token) return;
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
  };

  if (resolveApackPlaybackTarget(entry)) {
    void playApackAudio(entry!, token, {
      clearPendingOnStart: true,
      onEnded
    }).then((played) => {
      if (!played && activePlaybackToken === token) {
        fallbackToTarOrFile();
      }
    });
    return;
  }

  fallbackToTarOrFile();
}

/**
 * Motor de audio unificado:
 * Reproduce exclusivamente activos registrados en el manifiesto de audio, priorizando
 * packs binarios `.apack` (Opus/AAC en IndexedDB + LRU RAM de 4 packs), después bundles
 * `.tar` legacy (`AudioTarBundleCache`: `.mp3`, `.wav` o `.m4a` decodificados con Web Audio
 * `decodeAudioData` y fallback a `Blob` en `HTMLAudioElement`), y por último la URL directa
 * del archivo mediante `HTMLAudioElement`. En caso de bloqueo de autoplay del navegador,
 * encola la ficha activa para reintentar en el primer gesto del usuario.
 * No utiliza `speechSynthesis` del navegador.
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

  // 1. Reproducir únicamente activos registrados en el manifest (voz única unificada, sin speechSynthesis)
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
export function playAudioAssetSequence(
  assetIds: string[],
  pauseMs = 90,
  callbacks?: {
    onEnded?: () => void;
    onError?: () => void;
    onTimeUpdate?: (currentMs: number) => void;
  }
): boolean {
  if (typeof window === 'undefined') return false;
  const resolvedItems = assetIds
    .map((id) => ({
      id,
      entry: getAudioManifestEntry(id),
      url: resolveAudioUrl(id)
    }))
    .filter(
      (item) =>
        Boolean(item.url) ||
        Boolean(resolveApackPlaybackTarget(item.entry)) ||
        Boolean(item.entry?.bundleUrl && item.entry?.bundleEntry)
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
      } else {
        if (activeAudioPlayer) {
          activeAudioPlayer = null;
        }
        callbacks?.onEnded?.();
      }
    };

    const fallbackToTarOrFile = () => {
      if (activePlaybackToken !== token) return;
      if (current.entry?.bundleUrl && current.entry?.bundleEntry) {
        void playBundleAudio(current.entry, token, { onEnded: advance }).then((played) => {
          if (played || activePlaybackToken !== token) return;
          if (current.url) {
            playHtmlAudioUrl(current.url, token, {
              audioAssetId: current.id,
              onEndedOrError: advance,
              onError: callbacks?.onError,
              onTimeUpdate: callbacks?.onTimeUpdate
            });
          } else {
            callbacks?.onError?.();
            advance();
          }
        });
        return;
      }
      if (current.url) {
        playHtmlAudioUrl(current.url, token, {
          audioAssetId: current.id,
          onEndedOrError: advance,
          onError: callbacks?.onError,
          onTimeUpdate: callbacks?.onTimeUpdate
        });
      } else {
        callbacks?.onError?.();
        advance();
      }
    };

    if (resolveApackPlaybackTarget(current.entry)) {
      void playApackAudio(current.entry!, token, {
        onEnded: advance,
        onTimeUpdate: callbacks?.onTimeUpdate
      }).then((played) => {
        if (played || activePlaybackToken !== token) return;
        fallbackToTarOrFile();
      });
      return;
    }

    fallbackToTarOrFile();
  };

  playAt(0);
  return true;
}

export function playAudioAssetById(
  assetId?: string | null,
  callbacks?: {
    onEnded?: () => void;
    onError?: () => void;
    onTimeUpdate?: (currentMs: number) => void;
  }
): boolean {
  if (!assetId) return false;
  return playAudioAssetSequence([assetId], 0, callbacks);
}

