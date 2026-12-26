import {
  clearStoredApackPacks,
  computeSha256Hex,
  getStoredApackMeta,
  listStoredApackMeta,
  parseApackArchive,
  putStoredApackPack,
  type ApackCodec,
  type StoredApackMeta
} from '../audio/apack-loader';

export type OfflineCacheStatus = {
  state: 'unsupported' | 'registered' | 'registration-failed';
  messageEs: string;
  controlled: boolean;
};

export type OfflineWorkerMessage = {
  type: 'shirube:offline-status';
  state: 'ready' | 'offline' | 'cache-miss' | 'identity-changed' | 'error';
  messageEs: string;
};

export interface PersistentStorageResult {
  persisted: boolean;
  usageBytes: number;
  quotaBytes: number;
}

export interface OfflineAudioPackDescriptor {
  packId: string;
  url: string;
  codec: ApackCodec;
  sha256: string;
  stage: string;
  bytes?: number;
}

export interface OfflineDownloadProgress {
  completed: number;
  total: number;
  downloadedBytes: number;
  totalBytes: number;
  currentPackId: string | null;
}

export interface DownloadAudioPacksOptions {
  signal?: AbortSignal;
  onProgress?: (progress: OfflineDownloadProgress) => void;
  fetchFn?: typeof fetch;
  sha256Fn?: (buffer: ArrayBuffer) => Promise<string | null>;
}

export interface DownloadAudioPacksResult {
  completed: number;
  skipped: number;
  downloaded: number;
  downloadedBytes: number;
  totalBytes: number;
  aborted: boolean;
}

export interface OfflineAudioStatus {
  packCount: number;
  totalBytes: number;
  packs: StoredApackMeta[];
}

export const OFFLINE_DOWNLOAD_CONCURRENCY = 2;

type WakeLockSentinelLike = { release(): Promise<void> };
type NavigatorWithWakeLock = Navigator & {
  wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> };
};

/** Registra el worker de raíz; `registered` no significa que haya sesión ni caché descargada. */
export async function registerOfflineCache(): Promise<OfflineCacheStatus> {
  if (!('serviceWorker' in navigator)) return {
    state: 'unsupported', messageEs: 'Este navegador no admite caché sin conexión.', controlled: false,
  };
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    const active = registration.active || registration.waiting || registration.installing;
    return {
      state: 'registered',
      messageEs: active
        ? 'Worker registrado. Descarga la app o la lección mientras tengas sesión y conexión.'
        : 'Registro creado; el worker aún está pendiente de activación.',
      controlled: Boolean(navigator.serviceWorker.controller),
    };
  } catch {
    return {
      state: 'registration-failed',
      messageEs: 'No se pudo preparar el acceso sin conexión. Comprueba la conexión y vuelve a intentarlo.',
      controlled: false,
    };
  }
}

/** Notifica el cierre sin enviar identidad, correo, token ni cookies al worker. */
export async function clearOfflineCacheOnLogout(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const worker = navigator.serviceWorker.controller || registration?.active || registration?.waiting;
  if (!worker) return false;
  worker.postMessage({ type: 'shirube:logout' });
  return true;
}

export function subscribeOfflineCacheStatus(listener: (message: OfflineWorkerMessage) => void): () => void {
  if (!('serviceWorker' in navigator)) return () => {};
  const onMessage = (event: MessageEvent<unknown>) => {
    const value = event.data as Partial<OfflineWorkerMessage> | null;
    if (value?.type === 'shirube:offline-status' && typeof value.state === 'string' && typeof value.messageEs === 'string')
      listener(value as OfflineWorkerMessage);
  };
  navigator.serviceWorker.addEventListener('message', onMessage);
  return () => navigator.serviceWorker.removeEventListener('message', onMessage);
}

/** Solicita almacenamiento persistente y reporta uso/cuota sin fallar si el navegador no soporta la API. */
export async function requestPersistentStorage(): Promise<PersistentStorageResult> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  let persisted = false;
  let usageBytes = 0;
  let quotaBytes = 0;

  if (storage && typeof storage.persist === 'function') {
    try {
      persisted = await storage.persist();
    } catch {
      persisted = false;
    }
  }
  if (storage && typeof storage.estimate === 'function') {
    try {
      const estimate = await storage.estimate();
      usageBytes = typeof estimate.usage === 'number' ? estimate.usage : 0;
      quotaBytes = typeof estimate.quota === 'number' ? estimate.quota : 0;
    } catch {
      usageBytes = 0;
      quotaBytes = 0;
    }
  }
  return { persisted, usageBytes, quotaBytes };
}

/**
 * Descarga packs `.apack` en primer plano con concurrencia fija = 2 y Screen Wake Lock.
 * Salta packs ya guardados en IndexedDB cuyo `sha256` coincida.
 */
export async function downloadAudioPacksOffline(
  packs: ReadonlyArray<OfflineAudioPackDescriptor>,
  options: DownloadAudioPacksOptions = {}
): Promise<DownloadAudioPacksResult> {
  const total = packs.length;
  const totalBytes = packs.reduce((acc, pack) => acc + (pack.bytes ?? 0), 0);
  const fetchFn =
    options.fetchFn ??
    ((input: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(input, init));
  const sha256Fn = options.sha256Fn ?? computeSha256Hex;
  const signal = options.signal;

  if (total === 0) {
    return { completed: 0, skipped: 0, downloaded: 0, downloadedBytes: 0, totalBytes: 0, aborted: false };
  }

  let wakeLock: WakeLockSentinelLike | null = null;
  const nav = typeof navigator !== 'undefined' ? (navigator as NavigatorWithWakeLock) : undefined;
  if (nav?.wakeLock && typeof nav.wakeLock.request === 'function') {
    try {
      wakeLock = await nav.wakeLock.request('screen');
    } catch {
      wakeLock = null;
    }
  }

  let nextIndex = 0;
  let completed = 0;
  let skipped = 0;
  let downloaded = 0;
  let downloadedBytes = 0;
  let aborted = Boolean(signal?.aborted);
  let fatalError: unknown = null;

  const emitProgress = (currentPackId: string | null) => {
    options.onProgress?.({
      completed,
      total,
      downloadedBytes,
      totalBytes,
      currentPackId
    });
  };

  const worker = async (): Promise<void> => {
    while (!aborted && fatalError === null) {
      if (signal?.aborted) {
        aborted = true;
        return;
      }
      const index = nextIndex++;
      if (index >= total) return;

      const pack = packs[index]!;
      emitProgress(pack.packId);

      try {
        const expectedSha = pack.sha256.trim().toLowerCase();
        if (expectedSha) {
          const existingMeta = await getStoredApackMeta(pack.packId);
          if (existingMeta && existingMeta.sha256.trim().toLowerCase() === expectedSha) {
            skipped += 1;
            completed += 1;
            emitProgress(pack.packId);
            continue;
          }
        }

        const response = await fetchFn(pack.url, { signal });
        if (!response.ok) {
          throw new Error(`Failed to download offline pack "${pack.packId}": HTTP ${response.status}`);
        }
        const buffer = await response.arrayBuffer();
        if (signal?.aborted) {
          aborted = true;
          return;
        }

        const computedSha = (await sha256Fn(buffer))?.trim().toLowerCase() ?? '';
        if (expectedSha && computedSha && computedSha !== expectedSha) {
          throw new Error(
            `Integrity mismatch for offline pack "${pack.packId}": expected ${expectedSha}, got ${computedSha}`
          );
        }

        const archive = parseApackArchive(buffer);
        await putStoredApackPack({
          packId: pack.packId,
          stage: pack.stage,
          codec: archive.codec,
          sha256: computedSha || expectedSha,
          buffer
        });

        downloaded += 1;
        downloadedBytes += buffer.byteLength;
        completed += 1;
        emitProgress(pack.packId);
      } catch (err) {
        if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
          aborted = true;
          return;
        }
        fatalError = err;
        return;
      }
    }
  };

  try {
    const workerCount = Math.min(OFFLINE_DOWNLOAD_CONCURRENCY, total);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    if (fatalError !== null) {
      throw fatalError;
    }
    return {
      completed,
      skipped,
      downloaded,
      downloadedBytes,
      totalBytes,
      aborted
    };
  } finally {
    if (wakeLock) {
      try {
        await wakeLock.release();
      } catch (_err) {
        // ignore release errors
      }
    }
  }
}

/** Lista el estado de packs offline leyendo solo `pack_meta` (sin cargar buffers pesados). */
export async function getOfflineAudioStatus(): Promise<OfflineAudioStatus> {
  const packs = await listStoredApackMeta();
  const totalBytes = packs.reduce((acc, meta) => acc + (meta.bytes ?? 0), 0);
  return {
    packCount: packs.length,
    totalBytes,
    packs
  };
}

/** Borra todos los packs binarios y metadatos offline almacenados en IndexedDB. */
export async function clearOfflineAudioPacks(): Promise<boolean> {
  return clearStoredApackPacks();
}
