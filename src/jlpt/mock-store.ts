import type { JlptLevel } from './exam-schema';
import type {
  JlptEvaluationMode,
  JlptExamRunMode,
  JlptExamScoreReport,
  JlptQuestionReview
} from './exam-scoring';

export const MOCK_DB_NAME = 'shirube_jlpt_mocks_v1';
export const MOCK_DB_VERSION = 1;
export const MOCK_ATTEMPTS_STORE = 'attempts';
export const MOCK_API_BASE = '/api/v1/mock-attempts';

export type MockErrorTag = 'A' | 'B' | 'C';
export type MockErrorTagsMap = Record<string, MockErrorTag>;

export interface StoredMockAttempt {
  attemptId: string;
  examId: string;
  level: JlptLevel;
  runMode: JlptExamRunMode;
  evaluationMode: JlptEvaluationMode;
  startedAt: string;
  completedAt: string;
  scoreTotal: number | null;
  passed: boolean | null;
  report: JlptExamScoreReport;
  errorTags: MockErrorTagsMap;
  optInReviewIds?: string[];
  syncedAt?: string;
}

export interface MockStoreOptions {
  fetcher?: typeof fetch;
  endpointOverride?: string;
  syncRemote?: boolean;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openMockDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB no disponible en este entorno.'));
  }
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(MOCK_DB_NAME, MOCK_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MOCK_ATTEMPTS_STORE)) {
        const store = db.createObjectStore(MOCK_ATTEMPTS_STORE, { keyPath: 'attemptId' });
        store.createIndex('completedAt', 'completedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('No se pudo abrir la base local de simulacros.'));
    };
  });
  return dbPromise;
}

export function resetMockStoreDbForTests(): void {
  if (!dbPromise) return;
  const current = dbPromise;
  dbPromise = null;
  void current.then((db) => db.close()).catch(() => {});
}

export function createMockAttemptId(examId: string): string {
  const safeExam = examId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64) || 'jlpt';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `mock-${safeExam}-${rand}`;
}

function resolveMockEndpoint(endpointOverride?: string): string | null {
  if (endpointOverride !== undefined) {
    const trimmed = endpointOverride.trim();
    return trimmed || null;
  }
  if (
    typeof window !== 'undefined' &&
    /^https?:$/u.test(window.location?.protocol ?? '')
  ) {
    return MOCK_API_BASE;
  }
  return null;
}

function resolveFetcher(options?: MockStoreOptions): typeof fetch | null {
  if (options?.fetcher) return options.fetcher;
  if (typeof fetch !== 'undefined') return fetch.bind(globalThis);
  return null;
}

function sortByCompletedDesc(list: StoredMockAttempt[]): StoredMockAttempt[] {
  return [...list].sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
}

function toWorkerAttemptPayload(attempt: StoredMockAttempt) {
  return {
    attemptId: attempt.attemptId,
    examId: attempt.examId,
    level: attempt.level,
    runMode: attempt.runMode,
    evaluationMode: attempt.evaluationMode,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt,
    scoreTotal: attempt.scoreTotal,
    passed: attempt.passed,
    report: attempt.report,
    errorTags: attempt.errorTags
  };
}

function idbPutAttempt(attempt: StoredMockAttempt): Promise<void> {
  return openMockDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(MOCK_ATTEMPTS_STORE, 'readwrite');
        tx.objectStore(MOCK_ATTEMPTS_STORE).put(attempt);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Error al guardar el simulacro localmente.'));
      })
  );
}

function idbGetAttempt(attemptId: string): Promise<StoredMockAttempt | undefined> {
  return openMockDb().then(
    (db) =>
      new Promise<StoredMockAttempt | undefined>((resolve, reject) => {
        const tx = db.transaction(MOCK_ATTEMPTS_STORE, 'readonly');
        const req = tx.objectStore(MOCK_ATTEMPTS_STORE).get(attemptId);
        req.onsuccess = () => resolve(req.result as StoredMockAttempt | undefined);
        req.onerror = () => reject(req.error ?? new Error('Error al leer el simulacro local.'));
      })
  );
}

function idbGetAllAttempts(): Promise<StoredMockAttempt[]> {
  return openMockDb().then(
    (db) =>
      new Promise<StoredMockAttempt[]>((resolve, reject) => {
        const tx = db.transaction(MOCK_ATTEMPTS_STORE, 'readonly');
        const req = tx.objectStore(MOCK_ATTEMPTS_STORE).getAll();
        req.onsuccess = () => resolve((req.result as StoredMockAttempt[]) ?? []);
        req.onerror = () => reject(req.error ?? new Error('Error al listar simulacros locales.'));
      })
  );
}

function normalizeRemoteAttempt(raw: unknown): StoredMockAttempt | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const rec = raw as Record<string, unknown>;
  if (
    typeof rec.attemptId !== 'string' ||
    typeof rec.examId !== 'string' ||
    typeof rec.level !== 'string' ||
    typeof rec.runMode !== 'string' ||
    typeof rec.evaluationMode !== 'string' ||
    typeof rec.startedAt !== 'string' ||
    typeof rec.completedAt !== 'string' ||
    typeof rec.report !== 'object' ||
    rec.report === null
  ) {
    return null;
  }
  const errorTags: MockErrorTagsMap = {};
  if (typeof rec.errorTags === 'object' && rec.errorTags !== null) {
    for (const [k, v] of Object.entries(rec.errorTags as Record<string, unknown>)) {
      if (v === 'A' || v === 'B' || v === 'C') {
        errorTags[k] = v;
      }
    }
  }
  return {
    attemptId: rec.attemptId,
    examId: rec.examId,
    level: rec.level as JlptLevel,
    runMode: rec.runMode as JlptExamRunMode,
    evaluationMode: rec.evaluationMode as JlptEvaluationMode,
    startedAt: rec.startedAt,
    completedAt: rec.completedAt,
    scoreTotal: typeof rec.scoreTotal === 'number' ? rec.scoreTotal : null,
    passed: typeof rec.passed === 'boolean' ? rec.passed : null,
    report: rec.report as JlptExamScoreReport,
    errorTags,
    syncedAt: new Date().toISOString()
  };
}

/**
 * Persiste un intento finalizado en IndexedDB dedicado (`shirube_jlpt_mocks_v1`)
 * y lo envía oportunistamente a `POST /api/v1/mock-attempts` sin fallar offline.
 * Nunca escribe en `learning_events` ni en `shirube_event_log_db_v1`.
 */
export async function saveMockAttempt(
  attempt: StoredMockAttempt,
  options?: MockStoreOptions
): Promise<StoredMockAttempt> {
  const normalized: StoredMockAttempt = {
    ...attempt,
    errorTags: { ...attempt.errorTags },
    optInReviewIds: attempt.optInReviewIds ? [...attempt.optInReviewIds] : undefined
  };
  await idbPutAttempt(normalized);

  if (options?.syncRemote === false) return normalized;
  const endpoint = resolveMockEndpoint(options?.endpointOverride);
  const fetcher = resolveFetcher(options);
  if (!endpoint || !fetcher) return normalized;

  try {
    const res = await fetcher(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify(toWorkerAttemptPayload(normalized)),
      cache: 'no-store'
    });
    if (res.ok) {
      const synced: StoredMockAttempt = { ...normalized, syncedAt: new Date().toISOString() };
      await idbPutAttempt(synced);
      return synced;
    }
  } catch (_err) {
    // Offline o error transitorio: el intento ya quedó guardado en IndexedDB.
  }
  return normalized;
}

/**
 * Lista los intentos guardados localmente en orden `completedAt DESC`.
 * Si `syncRemote` no es `false`, fusiona oportunistamente con `GET /api/v1/mock-attempts`.
 */
export async function listMockAttempts(
  options?: MockStoreOptions
): Promise<StoredMockAttempt[]> {
  const local = await idbGetAllAttempts();
  const byId = new Map<string, StoredMockAttempt>(local.map((item) => [item.attemptId, item]));

  if (options?.syncRemote !== false) {
    const endpoint = resolveMockEndpoint(options?.endpointOverride);
    const fetcher = resolveFetcher(options);
    if (endpoint && fetcher) {
      try {
        const res = await fetcher(endpoint, {
          method: 'GET',
          credentials: 'same-origin',
          headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
          },
          cache: 'no-store'
        });
        if (res.ok && (res.headers.get('content-type') ?? '').includes('application/json')) {
          const data = (await res.json()) as { attempts?: unknown[] };
          if (Array.isArray(data.attempts)) {
            for (const raw of data.attempts) {
              const remote = normalizeRemoteAttempt(raw);
              if (!remote) continue;
              const existing = byId.get(remote.attemptId);
              if (!existing) {
                byId.set(remote.attemptId, remote);
                await idbPutAttempt(remote);
              } else if (!existing.syncedAt) {
                const merged: StoredMockAttempt = {
                  ...remote,
                  errorTags:
                    Object.keys(existing.errorTags).length > 0
                      ? existing.errorTags
                      : remote.errorTags,
                  optInReviewIds: existing.optInReviewIds,
                  syncedAt: remote.syncedAt
                };
                byId.set(remote.attemptId, merged);
                await idbPutAttempt(merged);
              }
            }
          }
        }
      } catch (_err) {
        // Offline o sin sesión: devolver los intentos locales.
      }
    }
  }

  return sortByCompletedDesc(Array.from(byId.values()));
}

/**
 * Actualiza manualmente la etiqueta Tipo A/B/C de una pregunta en IndexedDB y
 * sincroniza oportunistamente con `PATCH /api/v1/mock-attempts/:attemptId/tags`.
 */
export async function updateMockErrorTag(
  attemptId: string,
  questionId: string,
  tag: MockErrorTag | null,
  options?: MockStoreOptions
): Promise<StoredMockAttempt | null> {
  const existing = await idbGetAttempt(attemptId);
  if (!existing) return null;

  const nextTags: MockErrorTagsMap = { ...existing.errorTags };
  if (tag === null) {
    delete nextTags[questionId];
  } else {
    nextTags[questionId] = tag;
  }

  let nextOptIn = existing.optInReviewIds ? [...existing.optInReviewIds] : undefined;
  if (nextOptIn && tag !== 'A') {
    nextOptIn = nextOptIn.filter((id) => id !== questionId);
  }

  const updated: StoredMockAttempt = {
    ...existing,
    errorTags: nextTags,
    optInReviewIds: nextOptIn
  };
  await idbPutAttempt(updated);

  if (options?.syncRemote === false) return updated;
  const endpoint = resolveMockEndpoint(options?.endpointOverride);
  const fetcher = resolveFetcher(options);
  if (!endpoint || !fetcher) return updated;

  try {
    await fetcher(`${endpoint}/${encodeURIComponent(attemptId)}/tags`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify({ errorTags: nextTags }),
      cache: 'no-store'
    });
  } catch (_err) {
    // Offline: la etiqueta ya quedó persistida localmente.
  }
  return updated;
}

/**
 * Actualiza la selección manual opt-in de preguntas Tipo A marcadas para revisar después.
 * No escribe nunca en `learning_events`.
 */
export async function updateMockOptInReviewIds(
  attemptId: string,
  questionIds: string[]
): Promise<StoredMockAttempt | null> {
  const existing = await idbGetAttempt(attemptId);
  if (!existing) return null;
  const allowed = Array.from(new Set(questionIds)).filter((id) => existing.errorTags[id] === 'A');
  const updated: StoredMockAttempt = {
    ...existing,
    optInReviewIds: allowed
  };
  await idbPutAttempt(updated);
  return updated;
}

/**
 * Devuelve únicamente las preguntas etiquetadas manualmente como Tipo A
 * (y filtradas por selección opt-in explícita si se proporciona o existe en el intento).
 * Es una función pura: nunca escribe en `learning_events` ni modifica el FSRS.
 */
export function getOptInReviewQueueFromMock(
  attempt: StoredMockAttempt,
  selectedIds?: readonly string[]
): JlptQuestionReview[] {
  const filterSet =
    selectedIds !== undefined
      ? new Set(selectedIds)
      : attempt.optInReviewIds !== undefined
        ? new Set(attempt.optInReviewIds)
        : null;

  return attempt.report.questionReviews.filter((rev) => {
    if (attempt.errorTags[rev.questionId] !== 'A') return false;
    if (filterSet !== null) return filterSet.has(rev.questionId);
    return true;
  });
}
