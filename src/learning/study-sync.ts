import { resolveDefaultProfileId } from './profile-store';
import {
  ExportedStudyLogPayload,
  importStudyLogFromJson,
  loadAllStudyEvents,
  normalizeStoredStudyEvent,
  serializeStudyLogToJson,
  STUDY_LOG_SCHEMA_VERSION,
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

/**
 * Resuelve el endpoint de sincronización desde `VITE_SHIRUBE_SYNC_ENDPOINT`.
 * - Es completamente opcional: si no está definido o está vacío, devuelve `null`
 *   y la aplicación opera en modo local (`IndexedDB` + `BroadcastChannel` entre pestañas)
 *   sin realizar peticiones HTTP ni inventar URLs externas.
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
  if (!raw) {
    return null;
  }
  return raw;
}

/**
 * Emite una señal inmediata a otras pestañas abiertas en el mismo navegador
 * para que recarguen su registro append-only desde IndexedDB.
 */
export function broadcastLocalTabSync(profileId: string = resolveDefaultProfileId()): void {
  const payload = {
    profileId,
    at: new Date().toISOString()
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

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_SIGNAL_KEY, JSON.stringify(payload));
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
        if (ev?.data && typeof ev.data.profileId === 'string') {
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
 * 1. Si `VITE_SHIRUBE_SYNC_ENDPOINT` no está configurada (`null`), sincroniza entre pestañas
 *    locales y consolida `IndexedDB` sin errores ni peticiones externas.
 * 2. Si `VITE_SHIRUBE_SYNC_ENDPOINT` está configurada (p. ej. `/api/v1/events`), descarga
 *    los eventos remotos del perfil, los fusiona por `event.id` en `IndexedDB` y envía
 *    únicamente los eventos locales nuevos (`delta`). Si el servidor no está disponible,
 *    cae limpiamente a modo local (`offline-fallback`) conservando todos los datos.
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
    broadcastLocalTabSync(profileId);
    return {
      mode: 'local-only',
      endpoint: null,
      profileId,
      events: localBefore,
      pulledCount: 0,
      pushedCount: 0,
      syncedAt: nowIso,
      messageEs: `Modo local activo (${localBefore.length} eventos en IndexedDB + sincronización entre pestañas).`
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
      messageEs: 'Entorno sin API fetch; datos conservados en almacenamiento local.'
    };
  }

  try {
    const separator = endpoint.includes('?') ? '&' : '?';
    const getUrl = `${endpoint}${separator}profileId=${encodeURIComponent(profileId)}`;
    const getRes = await fetchImpl(getUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      cache: 'no-store'
    });

    if (!getRes.ok) {
      throw new Error(`HTTP ${getRes.status}`);
    }

    const contentType = getRes.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('Respuesta no JSON del endpoint de sincronización.');
    }

    const remotePayload = (await getRes.json()) as Partial<ExportedStudyLogPayload>;
    const remoteEvents: StudyLogEvent[] = Array.isArray(remotePayload.events)
      ? remotePayload.events.map((ev) =>
          normalizeStoredStudyEvent({ ...ev, profileId })
        )
      : [];

    const localIds = new Set(localBefore.map((e) => e.id));
    const remoteIds = new Set(remoteEvents.map((e) => e.id));

    const newFromRemote = remoteEvents.filter((e) => !localIds.has(e.id));
    let mergedEvents = localBefore;

    if (newFromRemote.length > 0) {
      const importJson = serializeStudyLogToJson(newFromRemote, profileId);
      mergedEvents = await importStudyLogFromJson(importJson, profileId);
    }

    const deltaToPush = mergedEvents.filter((e) => !remoteIds.has(e.id));
    if (deltaToPush.length > 0) {
      const postBody = serializeStudyLogToJson(deltaToPush, profileId);
      const postRes = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: postBody,
        cache: 'no-store'
      });

      if (!postRes.ok) {
        throw new Error(`HTTP ${postRes.status} al enviar lote`);
      }
    }

    broadcastLocalTabSync(profileId);
    return {
      mode: 'synced',
      endpoint,
      profileId,
      events: mergedEvents,
      pulledCount: newFromRemote.length,
      pushedCount: deltaToPush.length,
      syncedAt: new Date().toISOString(),
      messageEs: `Sincronizado con ${endpoint} (${newFromRemote.length} recibidos, ${deltaToPush.length} enviados, ${mergedEvents.length} en total).`
    };
  } catch {
    broadcastLocalTabSync(profileId);
    return {
      mode: 'offline-fallback',
      endpoint,
      profileId,
      events: localBefore,
      pulledCount: 0,
      pushedCount: 0,
      syncedAt: nowIso,
      messageEs: `Sin conexión con ${endpoint}; tus ${localBefore.length} eventos siguen seguros en IndexedDB local.`
    };
  }
}
