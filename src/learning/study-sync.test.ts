import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import {
  appendStudyEvent,
  clearAllStudyEvents,
  loadAllStudyEvents,
  STUDY_LOG_SCHEMA_VERSION
} from './study-event-log';
import {
  clearProfileSyncPending,
  getSyncStatusSnapshot,
  hasPendingProfileSync,
  markProfileSyncPending,
  registerAutoOnlineSync,
  synchronizeProfileEvents,
  type StudySyncResult
} from './study-sync';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
}

function createFakeEventTarget() {
  const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();
  return {
    addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(listener);
    },
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      listeners.get(type)?.delete(listener);
    },
    dispatch(type: string) {
      for (const listener of listeners.get(type) ?? []) {
        if (typeof listener === 'function') {
          listener(new Event(type));
        } else {
          listener.handleEvent(new Event(type));
        }
      }
    }
  };
}

function createMockWorkerBackend() {
  const rows: Array<{
    id: string;
    type: 'attempt' | 'presentation' | 'completion';
    occurredAt: string;
    payload: Record<string, unknown>;
    cursor: number;
  }> = [];
  const seenIds = new Set<string>();
  let nextCursor = 0;

  const fetcher: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init?.method ?? 'GET').toUpperCase();

    if (method === 'GET') {
      const parsed = new URL(url, 'https://shirube.local');
      const after = Number(parsed.searchParams.get('after') ?? '0');
      const pageRows = rows.filter((row) => row.cursor > after);
      return new Response(
        JSON.stringify({
          version: 1,
          events: pageRows,
          nextCursor,
          hasMore: false
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' }
        }
      );
    }

    if (method === 'POST') {
      const parsed = JSON.parse(String(init?.body ?? '{}')) as {
        events?: Array<{
          id: string;
          type: 'attempt' | 'presentation' | 'completion';
          occurredAt: string;
          payload: Record<string, unknown>;
        }>;
      };
      for (const ev of parsed.events ?? []) {
        if (!seenIds.has(ev.id)) {
          seenIds.add(ev.id);
          nextCursor += 1;
          rows.push({ ...ev, cursor: nextCursor });
        }
      }
      return new Response(JSON.stringify({ version: 1, accepted: parsed.events?.length ?? 0 }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }

    return new Response('Method Not Allowed', { status: 405 });
  };

  return { rows, fetcher };
}

function setupIsolatedBrowserEnv() {
  const prevIdb = globalThis.indexedDB;
  const prevIdbKeyRange = globalThis.IDBKeyRange;
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;

  (globalThis as unknown as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
  (globalThis as unknown as { IDBKeyRange: typeof IDBKeyRange }).IDBKeyRange = IDBKeyRange;
  (globalThis as unknown as { localStorage: Storage }).localStorage = createMemoryStorage();

  return () => {
    (globalThis as unknown as { indexedDB: IDBFactory | undefined }).indexedDB = prevIdb;
    (globalThis as unknown as { IDBKeyRange: typeof IDBKeyRange | undefined }).IDBKeyRange =
      prevIdbKeyRange;
    (globalThis as unknown as { localStorage: Storage | undefined }).localStorage = prevStorage;
  };
}

test('resiliencia offline: caída de red conserva eventos en IndexedDB v3 y reconexión online sincroniza de forma idempotente', async () => {
  const restoreEnv = setupIsolatedBrowserEnv();
  const profileId = 'profile-offline-resilience';
  const endpoint = '/api/v1/events';

  try {
    await clearAllStudyEvents(profileId);
    clearProfileSyncPending(profileId);

    // 1. Registrar 2 eventos locales mientras no hay red
    await appendStudyEvent({
      id: 'evt-offline-1',
      kind: 'exposure',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId,
      itemId: 'a',
      pieceType: 'kana',
      lessonId: 'lesson-f01-vocales',
      phase: 'teaching',
      at: '2026-12-20T10:00:00.000Z'
    });
    markProfileSyncPending(profileId, 1);

    await appendStudyEvent({
      id: 'evt-offline-2',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId,
      itemId: 'a',
      pieceType: 'kana',
      lessonId: 'lesson-f01-vocales',
      phase: 'practice',
      exerciseType: 'P3',
      rawGiven: 'あ',
      normalizedGiven: 'あ',
      expected: 'あ',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      at: '2026-12-20T10:00:15.000Z'
    });
    markProfileSyncPending(profileId, 1);

    // 2. Fallo de red (`TypeError: Failed to fetch`)
    const networkFailFetcher: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    const offlineResult = await synchronizeProfileEvents({
      profileId,
      endpointOverride: endpoint,
      fetcher: networkFailFetcher
    });

    assert.equal(offlineResult.mode, 'offline-fallback');
    assert.equal(offlineResult.fallbackReason, 'network');
    assert.equal(offlineResult.pendingSyncCount, 2);
    assert.equal(hasPendingProfileSync(profileId), true);

    const statusOffline = getSyncStatusSnapshot(profileId);
    assert.equal(statusOffline.pending, true);
    assert.equal(statusOffline.isOfflineOrDegraded, true);
    assert.equal(statusOffline.fallbackReason, 'network');

    // Los eventos siguen intactos en IndexedDB v3
    const storedLocal = await loadAllStudyEvents(profileId);
    assert.equal(storedLocal.length, 2);

    // 3. Reconexión automática al disparar `online`
    const backend = createMockWorkerBackend();
    const target = createFakeEventTarget();
    let resolveOnlineSync: ((res: StudySyncResult) => void) | null = null;
    const onlineSyncPromise = new Promise<StudySyncResult>((resolve) => {
      resolveOnlineSync = resolve;
    });

    const unregister = registerAutoOnlineSync({
      getProfileId: () => profileId,
      endpointOverride: endpoint,
      fetcher: backend.fetcher,
      eventTarget: target,
      onSyncResult: (res) => resolveOnlineSync?.(res)
    });

    target.dispatch('online');
    const reconnectResult = await onlineSyncPromise;
    unregister();

    assert.equal(reconnectResult.mode, 'synced');
    assert.equal(reconnectResult.pushedCount, 2);
    assert.equal(reconnectResult.pulledCount, 0);
    assert.equal(reconnectResult.pendingSyncCount, 0);
    assert.equal(hasPendingProfileSync(profileId), false);
    assert.equal(backend.rows.length, 2);

    // 4. Segunda sincronización es 100 % idempotente (sin duplicados)
    const secondSync = await synchronizeProfileEvents({
      profileId,
      endpointOverride: endpoint,
      fetcher: backend.fetcher
    });
    assert.equal(secondSync.mode, 'synced');
    assert.equal(secondSync.pushedCount, 0);
    assert.equal(secondSync.pulledCount, 0);
    assert.equal(backend.rows.length, 2);
    assert.equal((await loadAllStudyEvents(profileId)).length, 2);
  } finally {
    clearProfileSyncPending(profileId);
    restoreEnv();
  }
});

test('resiliencia offline: expiración de sesión Cloudflare Access (401, 403 o HTML) marca auth_expired sin perder eventos locales', async () => {
  const restoreEnv = setupIsolatedBrowserEnv();
  const profileId = 'profile-auth-expired';
  const endpoint = '/api/v1/events';

  try {
    await clearAllStudyEvents(profileId);
    clearProfileSyncPending(profileId);

    await appendStudyEvent({
      id: 'evt-auth-1',
      kind: 'exposure',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId,
      itemId: 'i',
      pieceType: 'kana',
      lessonId: 'lesson-f01-vocales',
      phase: 'teaching',
      at: '2026-12-20T10:05:00.000Z'
    });
    markProfileSyncPending(profileId, 1);

    // Caso 401
    const res401 = await synchronizeProfileEvents({
      profileId,
      endpointOverride: endpoint,
      fetcher: async () => new Response('Unauthorized', { status: 401 })
    });
    assert.equal(res401.mode, 'offline-fallback');
    assert.equal(res401.fallbackReason, 'auth_expired');
    assert.equal(res401.pendingSyncCount, 1);
    assert.equal(getSyncStatusSnapshot(profileId).fallbackReason, 'auth_expired');

    // Caso 403
    const res403 = await synchronizeProfileEvents({
      profileId,
      endpointOverride: endpoint,
      fetcher: async () => new Response('Forbidden', { status: 403 })
    });
    assert.equal(res403.mode, 'offline-fallback');
    assert.equal(res403.fallbackReason, 'auth_expired');

    // Caso portal HTML de Cloudflare Access (200 text/html)
    const resHtml = await synchronizeProfileEvents({
      profileId,
      endpointOverride: endpoint,
      fetcher: async () =>
        new Response('<!doctype html><html><body>Cloudflare Access</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' }
        })
    });
    assert.equal(resHtml.mode, 'offline-fallback');
    assert.equal(resHtml.fallbackReason, 'auth_expired');

    // El evento local sigue intacto en IndexedDB v3
    const stored = await loadAllStudyEvents(profileId);
    assert.equal(stored.length, 1);
    assert.equal(stored[0].id, 'evt-auth-1');
  } finally {
    clearProfileSyncPending(profileId);
    restoreEnv();
  }
});
