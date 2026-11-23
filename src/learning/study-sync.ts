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

export interface StudySyncResult {
  mode: StudySyncMode;
  endpoint: string | null;
  profileId: string;
  events: StudyLogEvent[];
  pulledCount: number;
  pushedCount: number;
  syncedAt: string;
  messageEs: string;
}

const BROADCAST_CHANNEL_NAME = 'shirube.study-sync.v1';
const STORAGE_SIGNAL_KEY = 'shirube.study-sync.signal.v1';
const SYNC_CURSOR_STORAGE_PREFIX = 'shirube.study-sync.cursor.v1';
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
    } catch {
      // Ignorar errores de almacenamiento restringido
    }
  }
}

function clearStoredWorkerSyncState(endpoint: string, profileId: string): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    storage.removeItem(buildSyncCursorStorageKey(endpoint, profileId));
  } catch {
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
    } catch {
      // Ignorar si el entorno restringe BroadcastChannel
    }
  }

  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_SIGNAL_KEY, JSON.stringify(payload));
    } catch {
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
      } catch {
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
      } catch {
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
      messageEs: `Guardado en este dispositivo (${formatRecordCountEs(localBefore.length)}).`
    };
  }

  const fetchJson = async (url: string): Promise<unknown> => {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      cache: 'no-store'
    });
    if (!res.ok) {
      throw new HttpStatusError(res.status, `HTTP ${res.status}`);
    }
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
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
      messageEs
    };
  } catch {
    return {
      mode: 'offline-fallback',
      endpoint,
      profileId,
      events: localBefore,
      pulledCount: 0,
      pushedCount: 0,
      syncedAt: nowIso,
      messageEs: `Sin conexión; tu progreso sigue guardado en este dispositivo (${formatRecordCountEs(localBefore.length)}).`
    };
  }
}
