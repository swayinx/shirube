import { resolveDefaultProfileId } from './profile-store';
import {
  appendStudyEventsBatch,
  ExportedStudyLogPayload,
  loadAllStudyEvents,
  normalizeStoredStudyEvent,
  serializeStudyLogToJson,
  StudyLogEvent
} from './study-event-log';

export type StudySyncMode = 'local-only' | 'synced' | 'offline-fallback';
export type OfflineFallbackReason = 'network' | 'auth_expired' | 'server_error';

export interface StudySyncResult {
  mode: StudySyncMode;
  endpoint: string | null;
  profileId: string;
  events: StudyLogEvent[];
  pulledCount: number;
  pushedCount: number;
  syncedAt: string;
  messageEs: string;
  fallbackReason?: OfflineFallbackReason;
  pendingSyncCount?: number;
}

export interface SyncStatusSnapshot {
  pending: boolean;
  pendingCount: number;
  isOfflineOrDegraded: boolean;
  fallbackReason: OfflineFallbackReason | null;
  messageEs: string | null;
}

const BROADCAST_CHANNEL_NAME = 'shirube.study-sync.v1';
const STORAGE_SIGNAL_KEY = 'shirube.study-sync.signal.v1';
const SYNC_CURSOR_STORAGE_PREFIX = 'shirube.study-sync.cursor.v1';
const PENDING_SYNC_STORAGE_KEY = 'shirube.study-sync.pending.v1';
const WORKER_MAX_BATCH_EVENTS = 50;
const TAB_SYNC_SOURCE_ID = `tab-${Math.random().toString(36).slice(2, 10)}`;

interface WorkerStoredEventRow {
  id: string;
  type: 'attempt' | 'presentation' | 'completion';
  occurredAt: string;
  payload: Record<string, unknown>;
  cursor?: number;
  receivedAt?: string;
}

interface WorkerEventsPageResponse {
  version: 1;
  events: WorkerStoredEventRow[];
  nextCursor: number;
  hasMore: boolean;
}

interface StoredWorkerSyncState {
  version: 1;
  cursor: number;
  syncedIds: string[];
}

class HttpStatusError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

class NonJsonAuthRedirectError extends Error {
  constructor(message: string) {
    super(message);
  }
}

const syncStatusByProfile = new Map<string, SyncStatusSnapshot>();
const syncStatusListeners = new Set<() => void>();
const inFlightSyncByKey = new Map<string, Promise<StudySyncResult>>();

function notifySyncStatusListeners(): void {
  for (const listener of syncStatusListeners) {
    try {
      listener();
    } catch (_err) {
      // Ignorar errores de suscriptores externos
    }
  }
}

function readPendingSyncMap(): Record<string, number> {
  const storage = getSafeLocalStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(PENDING_SYNC_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && v > 0) {
        out[k] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writePendingSyncMap(next: Record<string, number>): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    if (Object.keys(next).length === 0) {
      storage.removeItem(PENDING_SYNC_STORAGE_KEY);
    } else {
      storage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(next));
    }
  } catch (_err) {
    // Ignorar errores de cuota
  }
}

export function markProfileSyncPending(
  profileId: string = resolveDefaultProfileId(),
  increment = 1
): void {
  const map = readPendingSyncMap();
  const nextCount = Math.max(1, (map[profileId] ?? 0) + Math.max(1, increment));
  map[profileId] = nextCount;
  writePendingSyncMap(map);

  const prev = syncStatusByProfile.get(profileId);
  const browserOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;
  syncStatusByProfile.set(profileId, {
    pending: true,
    pendingCount: nextCount,
    isOfflineOrDegraded: Boolean(prev?.isOfflineOrDegraded || browserOffline),
    fallbackReason: prev?.fallbackReason ?? (browserOffline ? 'network' : null),
    messageEs:
      prev?.messageEs ??
      (browserOffline
        ? 'Sin conexión; cambios guardados en este dispositivo.'
        : 'Cambios pendientes de sincronizar.')
  });
  notifySyncStatusListeners();
}

export function clearProfileSyncPending(
  profileId: string = resolveDefaultProfileId()
): void {
  const map = readPendingSyncMap();
  if (profileId in map) {
    delete map[profileId];
    writePendingSyncMap(map);
  }
  syncStatusByProfile.set(profileId, {
    pending: false,
    pendingCount: 0,
    isOfflineOrDegraded: false,
    fallbackReason: null,
    messageEs: null
  });
  notifySyncStatusListeners();
}

export function hasPendingProfileSync(
  profileId: string = resolveDefaultProfileId()
): boolean {
  const snap = syncStatusByProfile.get(profileId);
  if (snap?.pending) return true;
  const map = readPendingSyncMap();
  return (map[profileId] ?? 0) > 0;
}

export function getSyncStatusSnapshot(
  profileId: string = resolveDefaultProfileId()
): SyncStatusSnapshot {
  const existing = syncStatusByProfile.get(profileId);
  if (existing) return existing;
  const map = readPendingSyncMap();
  const count = map[profileId] ?? 0;
  const browserOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;
  return {
    pending: count > 0,
    pendingCount: count,
    isOfflineOrDegraded: count > 0 && browserOffline,
    fallbackReason: count > 0 && browserOffline ? 'network' : null,
    messageEs:
      count > 0 && browserOffline
        ? 'Sin conexión; cambios guardados en este dispositivo.'
        : null
  };
}

export function subscribeSyncStatus(listener: () => void): () => void {
  syncStatusListeners.add(listener);
  return () => {
    syncStatusListeners.delete(listener);
  };
}

function classifyOfflineFallbackReason(err: unknown): OfflineFallbackReason {
  if (err instanceof HttpStatusError) {
    if (err.status === 401 || err.status === 403) {
      return 'auth_expired';
    }
    if (err.status >= 500) {
      return 'server_error';
    }
  }
  if (err instanceof NonJsonAuthRedirectError) {
    return 'auth_expired';
  }
  return 'network';
}

function estimateUnsyncedLocalCount(
  endpoint: string,
  profileId: string,
  localEvents: readonly StudyLogEvent[]
): number {
  if (localEvents.length === 0) return 0;
  if (isWorkerEventsEndpoint(endpoint)) {
    const stored = readStoredWorkerSyncState(endpoint, profileId);
    if (stored) {
      const syncedSet = new Set(stored.syncedIds);
      const unsynced = localEvents.filter((ev) => !syncedSet.has(ev.id)).length;
      if (unsynced > 0) return unsynced;
    }
  }
  const map = readPendingSyncMap();
  return map[profileId] ?? (isWorkerEventsEndpoint(endpoint) ? localEvents.length : 0);
}

function formatRecordCountEs(count: number): string {
  return `${count} ${count === 1 ? 'registro' : 'registros'}`;
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return (globalThis as { localStorage?: Storage }).localStorage ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

function buildSyncCursorStorageKey(endpoint: string, profileId: string): string {
  return `${SYNC_CURSOR_STORAGE_PREFIX}:${encodeURIComponent(endpoint)}:${encodeURIComponent(profileId)}`;
}

function readStoredWorkerSyncState(
  endpoint: string,
  profileId: string
): StoredWorkerSyncState | null {
  const storage = getSafeLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(buildSyncCursorStorageKey(endpoint, profileId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredWorkerSyncState>;
    if (
      parsed.version !== 1 ||
      typeof parsed.cursor !== 'number' ||
      !Number.isSafeInteger(parsed.cursor) ||
      parsed.cursor < 0 ||
      !Array.isArray(parsed.syncedIds)
    ) {
      return null;
    }
    const syncedIds = parsed.syncedIds.filter((id): id is string => typeof id === 'string');
    return {
      version: 1,
      cursor: parsed.cursor,
      syncedIds
    };
  } catch {
    return null;
  }
}

function writeStoredWorkerSyncState(
  endpoint: string,
  profileId: string,
  state: StoredWorkerSyncState
): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(
      buildSyncCursorStorageKey(endpoint, profileId),
      JSON.stringify(state)
    );
  } catch {
    // Si falla la cuota, evitar dejar un cursor sin su conjunto completo de IDs
    try {
      storage.removeItem(buildSyncCursorStorageKey(endpoint, profileId));
    } catch (_err) {
      // Ignorar errores de almacenamiento restringido
    }
  }
}

function clearStoredWorkerSyncState(endpoint: string, profileId: string): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    storage.removeItem(buildSyncCursorStorageKey(endpoint, profileId));
  } catch (_err) {
    // Ignorar errores de almacenamiento restringido
  }
}

/**
 * Limpia el estado de sincronización (cola pendiente y cursores D1 almacenados)
 * para un perfil. Se invoca al reiniciar el progreso para evitar resincronizar
 * cursores obsoletos.
 */
export function resetProfileSyncState(
  profileId: string = resolveDefaultProfileId(),
  endpointOverride?: string
): void {
  clearProfileSyncPending(profileId);
  const resolvedEndpoint = endpointOverride ?? resolveConfiguredSyncEndpoint();
  if (resolvedEndpoint) {
    clearStoredWorkerSyncState(resolvedEndpoint, profileId);
  }
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    const prefix = `${SYNC_CURSOR_STORAGE_PREFIX}:`;
    const suffix = `:${encodeURIComponent(profileId)}`;
    const keysToDelete: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(prefix) && k.endsWith(suffix)) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      storage.removeItem(k);
    }
  } catch (_err) {
    // Ignorar errores de almacenamiento restringido
  }
}

function isWorkerEventsEndpoint(endpoint: string): boolean {
  try {
    const pathname = new URL(endpoint, 'https://shirube.local').pathname;
    return pathname === '/api/v1/events' || pathname.endsWith('/api/v1/events');
  } catch {
    return endpoint === '/api/v1/events' || endpoint.endsWith('/api/v1/events');
  }
}

function isWorkerEventsPageResponse(value: unknown): value is WorkerEventsPageResponse {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.version === 1 &&
    typeof record.nextCursor === 'number' &&
    Array.isArray(record.events)
  );
}

function toWorkerEventType(kind: StudyLogEvent['kind']): WorkerStoredEventRow['type'] {
  if (kind === 'attempt') return 'attempt';
  if (kind === 'exposure') return 'presentation';
  return 'completion';
}

function isStudyEventPayload(payload: Record<string, unknown>): boolean {
  return (
    payload.kind === 'attempt' ||
    payload.kind === 'exposure' ||
    payload.kind === 'session_lifecycle'
  );
}

function resolvePayloadProfileId(payload: Record<string, unknown>, fallbackProfileId: string): string {
  const raw = typeof payload.profileId === 'string' ? payload.profileId.trim() : '';
  if (!raw || raw === 'default') return fallbackProfileId;
  return raw;
}

/**
 * Resuelve el endpoint de sincronización desde `VITE_SHIRUBE_SYNC_ENDPOINT` o,
 * en ejecución web HTTP/HTTPS, usa `/api/v1/events` por defecto.
 * Si se pasa `envOverride` explícito (p. ej. `''` en pruebas), respeta ese valor literal.
 */
export function resolveConfiguredSyncEndpoint(envOverride?: string): string | null {
  const viteValue =
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env
      ? (import.meta as { env?: Record<string, string | undefined> }).env
          ?.VITE_SHIRUBE_SYNC_ENDPOINT
      : undefined;
  const nodeValue =
    typeof process !== 'undefined' && process.env
      ? process.env.VITE_SHIRUBE_SYNC_ENDPOINT
      : undefined;

  const raw = (envOverride !== undefined ? envOverride : (viteValue ?? nodeValue ?? '')).trim();
  if (raw) {
    return raw;
  }
  if (
    envOverride === undefined &&
    typeof window !== 'undefined' &&
    /^https?:$/u.test(window.location?.protocol ?? '')
  ) {
    return '/api/v1/events';
  }
  return null;
}

/**
 * Emite una señal inmediata a otras pestañas abiertas en el mismo navegador
 * para que recarguen su registro append-only desde IndexedDB.
 */
export function broadcastLocalTabSync(profileId: string = resolveDefaultProfileId()): void {
  const payload = {
    profileId,
    at: new Date().toISOString(),
    sourceId: TAB_SYNC_SOURCE_ID
  };

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    } catch (_err) {
      // Ignorar si el entorno restringe BroadcastChannel
    }
  }

  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_SIGNAL_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignorar errores de cuota
    }
  }
}

/**
 * Suscribe la vista actual a cambios emitidos por otras pestañas del navegador.
 */
export function subscribeToLocalTabSync(
  onSyncSignal: (payload: { profileId: string; at: string }) => void
): () => void {
  let channel: BroadcastChannel | null = null;

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.onmessage = (ev: MessageEvent) => {
        if (
          ev?.data &&
          typeof ev.data.profileId === 'string' &&
          ev.data.sourceId !== TAB_SYNC_SOURCE_ID
        ) {
          onSyncSignal(ev.data as { profileId: string; at: string });
        }
      };
    } catch {
      channel = null;
    }
  }

  const handleStorage = (ev: StorageEvent) => {
    if (ev.key === STORAGE_SIGNAL_KEY && ev.newValue) {
      try {
        const parsed = JSON.parse(ev.newValue) as { profileId?: string; at?: string };
        if (typeof parsed.profileId === 'string') {
          onSyncSignal({
            profileId: parsed.profileId,
            at: parsed.at ?? new Date().toISOString()
          });
        }
      } catch (_err) {
        // Ignorar JSON inválido
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }

  return () => {
    if (channel) {
      try {
        channel.close();
      } catch (_err) {
        // Ignorar
      }
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

/**
 * Sincroniza de forma idempotente y append-only los eventos del perfil activo:
 * 1. Si no hay endpoint configurado (`null`), conserva el historial en el dispositivo.
 * 2. Si hay endpoint (p. ej. `/api/v1/events`), descarga deltas incrementales desde el último
 *    cursor confirmado por `(endpoint, profileId)`, fusiona por `event.id` y envía únicamente
 *    los eventos locales nuevos. Ante reinicio local, protocolo heredado o cursor desfasado,
 *    reintenta automáticamente desde `after=0`. Si falla la red, cae a `offline-fallback`.
 */
export async function synchronizeProfileEvents(options?: {
  profileId?: string;
  endpointOverride?: string;
  fetcher?: typeof fetch;
}): Promise<StudySyncResult> {
  const profileId = options?.profileId || resolveDefaultProfileId();
  const endpoint = resolveConfiguredSyncEndpoint(options?.endpointOverride);
  const lockKey = `${endpoint ?? 'local'}::${profileId}`;

  if (!options?.fetcher) {
    const inFlight = inFlightSyncByKey.get(lockKey);
    if (inFlight) {
      return inFlight;
    }
  }

  const runSync = async (): Promise<StudySyncResult> => {
    const localBefore = await loadAllStudyEvents(profileId);
    const nowIso = new Date().toISOString();

    if (!endpoint) {
      return {
        mode: 'local-only',
        endpoint: null,
        profileId,
        events: localBefore,
        pulledCount: 0,
        pushedCount: 0,
        syncedAt: nowIso,
        pendingSyncCount: 0,
        messageEs: `Guardado en este dispositivo (${formatRecordCountEs(localBefore.length)}).`
      };
    }

    const fetchImpl =
      options?.fetcher ?? (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);

    if (!fetchImpl) {
      return {
        mode: 'local-only',
        endpoint,
        profileId,
        events: localBefore,
        pulledCount: 0,
        pushedCount: 0,
        syncedAt: nowIso,
        pendingSyncCount: 0,
        messageEs: `Guardado en este dispositivo (${formatRecordCountEs(localBefore.length)}).`
      };
    }

    const fetchJson = async (url: string): Promise<unknown> => {
      const res = await fetchImpl(url, {
        method: 'GET',
        credentials: 'same-origin',
        redirect: 'error',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        cache: 'no-store'
      });
      if (!res.ok) {
        throw new HttpStatusError(res.status, `HTTP ${res.status}`);
      }
      if (res.type === 'opaqueredirect' || res.redirected) {
        throw new NonJsonAuthRedirectError('Redirección de autenticación detectada.');
      }
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        if (contentType.includes('text/html')) {
          throw new NonJsonAuthRedirectError('Respuesta HTML de portal de acceso.');
        }
        throw new Error('Respuesta no JSON del endpoint de sincronización.');
      }
      return res.json();
    };

  try {
    const separator = endpoint.includes('?') ? '&' : '?';
    const workerEndpoint = isWorkerEventsEndpoint(endpoint);
    const localIds = new Set(localBefore.map((e) => e.id));
    const defaultProfileId = resolveDefaultProfileId();

    let storedSyncState = workerEndpoint
      ? readStoredWorkerSyncState(endpoint, profileId)
      : null;

    // Fallback seguro si el almacenamiento local del perfil fue limpiado o reiniciado
    if (
      storedSyncState &&
      storedSyncState.syncedIds.some((id) => !localIds.has(id))
    ) {
      clearStoredWorkerSyncState(endpoint, profileId);
      storedSyncState = null;
    }

    const pullWorkerPages = async (
      startAfter: number
    ): Promise<
      | { kind: 'legacy'; payload: unknown }
      | {
          kind: 'worker';
          rows: WorkerStoredEventRow[];
          nextCursor: number;
          staleCursor: boolean;
        }
    > => {
      const firstPayload = await fetchJson(`${endpoint}${separator}after=${startAfter}`);
      if (!isWorkerEventsPageResponse(firstPayload)) {
        return { kind: 'legacy', payload: firstPayload };
      }

      if (
        startAfter > 0 &&
        (firstPayload.nextCursor < startAfter ||
          firstPayload.events.some(
            (row) => typeof row.cursor === 'number' && row.cursor <= startAfter
          ))
      ) {
        return { kind: 'worker', rows: [], nextCursor: 0, staleCursor: true };
      }

      let currentPage = firstPayload;
      const allRows: WorkerStoredEventRow[] = [...currentPage.events];
      while (currentPage.hasMore) {
        const prevCursor = currentPage.nextCursor;
        const nextPayload = await fetchJson(`${endpoint}${separator}after=${prevCursor}`);
        if (!isWorkerEventsPageResponse(nextPayload)) {
          throw new Error('Respuesta paginada inválida del endpoint de sincronización.');
        }
        if (
          nextPayload.nextCursor < prevCursor ||
          nextPayload.events.some(
            (row) => typeof row.cursor === 'number' && row.cursor <= prevCursor
          )
        ) {
          return { kind: 'worker', rows: [], nextCursor: 0, staleCursor: true };
        }
        allRows.push(...nextPayload.events);
        if (nextPayload.nextCursor <= prevCursor || nextPayload.events.length === 0) {
          break;
        }
        currentPage = nextPayload;
      }

      return {
        kind: 'worker',
        rows: allRows,
        nextCursor: currentPage.nextCursor,
        staleCursor: false
      };
    };

    let usesWorkerProtocol = false;
    let legacyPayload: unknown = null;
    let workerRows: WorkerStoredEventRow[] = [];
    let fetchedNextCursor = 0;

    if (workerEndpoint) {
      let requestedAfter = storedSyncState?.cursor ?? 0;
      let pullResult: Awaited<ReturnType<typeof pullWorkerPages>>;
      try {
        pullResult = await pullWorkerPages(requestedAfter);
      } catch (err) {
        if (
          requestedAfter > 0 &&
          err instanceof HttpStatusError &&
          (err.status === 400 || err.status === 410)
        ) {
          clearStoredWorkerSyncState(endpoint, profileId);
          storedSyncState = null;
          requestedAfter = 0;
          pullResult = await pullWorkerPages(0);
        } else {
          throw err;
        }
      }

      if (pullResult.kind === 'worker' && pullResult.staleCursor) {
        clearStoredWorkerSyncState(endpoint, profileId);
        storedSyncState = null;
        requestedAfter = 0;
        pullResult = await pullWorkerPages(0);
        if (pullResult.kind === 'worker' && pullResult.staleCursor) {
          throw new Error('Cursor remoto inconsistente tras reintentar desde cero.');
        }
      }

      if (pullResult.kind === 'worker') {
        usesWorkerProtocol = true;
        workerRows = pullResult.rows;
        fetchedNextCursor = pullResult.nextCursor;
      } else {
        clearStoredWorkerSyncState(endpoint, profileId);
        storedSyncState = null;
        const candidatePayload = pullResult.payload as Partial<ExportedStudyLogPayload>;
        const payloadProfile =
          typeof candidatePayload?.profileId === 'string'
            ? candidatePayload.profileId
            : null;
        if (requestedAfter > 0 || (payloadProfile && payloadProfile !== profileId)) {
          legacyPayload = await fetchJson(
            `${endpoint}${separator}profileId=${encodeURIComponent(profileId)}`
          );
        } else {
          legacyPayload = pullResult.payload;
        }
      }
    } else {
      clearStoredWorkerSyncState(endpoint, profileId);
      storedSyncState = null;
      legacyPayload = await fetchJson(
        `${endpoint}${separator}profileId=${encodeURIComponent(profileId)}`
      );
    }

    let remoteEvents: StudyLogEvent[];
    let remoteIds: Set<string>;
    const knownSyncedIds = new Set<string>(
      usesWorkerProtocol && storedSyncState ? storedSyncState.syncedIds : []
    );

    if (usesWorkerProtocol) {
      remoteIds = new Set(workerRows.map((row) => row.id));
      remoteEvents = [];
      for (const row of workerRows) {
        if (!row || typeof row.id !== 'string' || !row.payload || typeof row.payload !== 'object') {
          continue;
        }
        if (!isStudyEventPayload(row.payload)) {
          continue;
        }
        if (resolvePayloadProfileId(row.payload, profileId) !== profileId) {
          continue;
        }
        const at = typeof row.payload.at === 'string' ? row.payload.at : row.occurredAt;
        remoteEvents.push(
          normalizeStoredStudyEvent(
            {
              ...(row.payload as unknown as StudyLogEvent),
              id: row.id,
              at,
              profileId
            } as StudyLogEvent,
            defaultProfileId
          )
        );
      }
    } else {
      const remotePayload = legacyPayload as Partial<ExportedStudyLogPayload>;
      remoteEvents = Array.isArray(remotePayload?.events)
        ? remotePayload.events.map((ev) =>
            normalizeStoredStudyEvent({ ...ev, profileId }, defaultProfileId)
          )
        : [];
      remoteIds = new Set(remoteEvents.map((e) => e.id));
    }

    const newFromRemote = remoteEvents.filter((e) => !localIds.has(e.id));
    let mergedEvents = localBefore;

    if (newFromRemote.length > 0) {
      mergedEvents = await appendStudyEventsBatch(newFromRemote, profileId);
    }

    const deltaToPush = mergedEvents.filter(
      (e) => !remoteIds.has(e.id) && !knownSyncedIds.has(e.id)
    );

    if (deltaToPush.length > 0) {
      const postBatch = async (body: string) => {
        const postRes = await fetchImpl(endpoint, {
          method: 'POST',
          credentials: 'same-origin',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body,
          cache: 'no-store'
        });
        if (!postRes.ok) {
          throw new HttpStatusError(postRes.status, `HTTP ${postRes.status} al enviar lote`);
        }
        if (postRes.type === 'opaqueredirect' || postRes.redirected) {
          throw new NonJsonAuthRedirectError('Redirección de autenticación al enviar lote.');
        }
      };

      if (usesWorkerProtocol) {
        for (let i = 0; i < deltaToPush.length; i += WORKER_MAX_BATCH_EVENTS) {
          const batch = deltaToPush.slice(i, i + WORKER_MAX_BATCH_EVENTS);
          await postBatch(
            JSON.stringify({
              version: 1,
              events: batch.map((ev) => ({
                id: ev.id,
                type: toWorkerEventType(ev.kind),
                occurredAt: ev.at,
                payload: ev
              }))
            })
          );
          for (const ev of batch) {
            knownSyncedIds.add(ev.id);
          }
          writeStoredWorkerSyncState(endpoint, profileId, {
            version: 1,
            cursor: fetchedNextCursor,
            syncedIds: Array.from(knownSyncedIds)
          });
        }
      } else {
        await postBatch(serializeStudyLogToJson(deltaToPush, profileId));
      }
    }

    if (usesWorkerProtocol) {
      let idsExpanded = false;
      for (const ev of remoteEvents) {
        if (!knownSyncedIds.has(ev.id)) {
          knownSyncedIds.add(ev.id);
          idsExpanded = true;
        }
      }
      if (
        !storedSyncState ||
        storedSyncState.cursor !== fetchedNextCursor ||
        idsExpanded ||
        deltaToPush.length > 0
      ) {
        writeStoredWorkerSyncState(endpoint, profileId, {
          version: 1,
          cursor: fetchedNextCursor,
          syncedIds: Array.from(knownSyncedIds)
        });
      }
    }

    if (newFromRemote.length > 0) {
      broadcastLocalTabSync(profileId);
    }

    clearProfileSyncPending(profileId);

    const messageEs =
      newFromRemote.length === 0 && deltaToPush.length === 0
        ? `Todo al día (${formatRecordCountEs(mergedEvents.length)}).`
        : `Sincronizado (${newFromRemote.length} recibidos, ${deltaToPush.length} enviados).`;

    return {
      mode: 'synced',
      endpoint,
      profileId,
      events: mergedEvents,
      pulledCount: newFromRemote.length,
      pushedCount: deltaToPush.length,
      syncedAt: new Date().toISOString(),
      pendingSyncCount: 0,
      messageEs
    };
  } catch (err) {
    const fallbackReason = classifyOfflineFallbackReason(err);
    const pendingSyncCount = estimateUnsyncedLocalCount(endpoint, profileId, localBefore);
    if (pendingSyncCount > 0) {
      const map = readPendingSyncMap();
      map[profileId] = pendingSyncCount;
      writePendingSyncMap(map);
    }
    const messageEs =
      fallbackReason === 'auth_expired'
        ? `Sesión remota caducada; tu progreso sigue seguro en este dispositivo (${formatRecordCountEs(localBefore.length)}).`
        : `Sin conexión; tu progreso sigue guardado en este dispositivo (${formatRecordCountEs(localBefore.length)}).`;
    syncStatusByProfile.set(profileId, {
      pending: pendingSyncCount > 0,
      pendingCount: pendingSyncCount,
      isOfflineOrDegraded: true,
      fallbackReason,
      messageEs
    });
    notifySyncStatusListeners();

    return {
      mode: 'offline-fallback',
      endpoint,
      profileId,
      events: localBefore,
      pulledCount: 0,
      pushedCount: 0,
      syncedAt: nowIso,
      fallbackReason,
      pendingSyncCount,
      messageEs
    };
  }
  };

  if (options?.fetcher) {
    return runSync();
  }
  const promise = runSync().finally(() => {
    if (inFlightSyncByKey.get(lockKey) === promise) {
      inFlightSyncByKey.delete(lockKey);
    }
  });
  inFlightSyncByKey.set(lockKey, promise);
  return promise;
}

/**
 * Registra reconexión automática (`window.addEventListener('online', ...)`) y degradación
 * offline para re-sincronizar de forma idempotente los eventos pendientes en IndexedDB v3.
 */
export function registerAutoOnlineSync(options: {
  getProfileId: () => string;
  endpointOverride?: string;
  fetcher?: typeof fetch;
  eventTarget?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  onSyncResult?: (res: StudySyncResult) => void;
}): () => void {
  const target =
    options.eventTarget ?? (typeof window !== 'undefined' ? window : null);
  if (!target) {
    return () => {};
  }

  const onOnline = () => {
    const endpoint = resolveConfiguredSyncEndpoint(options.endpointOverride);
    if (!endpoint) return;
    const profileId = options.getProfileId();
    void synchronizeProfileEvents({
      profileId,
      endpointOverride: options.endpointOverride,
      fetcher: options.fetcher
    })
      .then((res) => {
        options.onSyncResult?.(res);
      })
      .catch(() => {
        // `synchronizeProfileEvents` captura internamente y preserva la cola local
      });
  };

  const onOffline = () => {
    const profileId = options.getProfileId();
    const map = readPendingSyncMap();
    const count = map[profileId] ?? 0;
    const prev = syncStatusByProfile.get(profileId);
    syncStatusByProfile.set(profileId, {
      pending: count > 0 || Boolean(prev?.pending),
      pendingCount: Math.max(count, prev?.pendingCount ?? 0),
      isOfflineOrDegraded: true,
      fallbackReason: 'network',
      messageEs: 'Sin conexión; tu progreso se guarda en este dispositivo.'
    });
    notifySyncStatusListeners();
  };

  target.addEventListener('online', onOnline);
  target.addEventListener('offline', onOffline);

  return () => {
    target.removeEventListener('online', onOnline);
    target.removeEventListener('offline', onOffline);
  };
}
