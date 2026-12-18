import {
  MANUAL_REVIEW_NOTICE_ES,
  OUTPUT_RUBRICS,
  buildOutputExportJson,
  buildOutputExportMarkdown,
  getOutputRubricBand,
  type OutputBand,
  type OutputSubmission
} from './output-export';

const DB_NAME = 'shirube_output_portfolio_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'submissions';

export interface StoredOutputSubmission extends OutputSubmission {
  /** Audio local guardado en IndexedDB (opcional; no se envía a ningún servidor). */
  audioBlob?: Blob | null;
}

const memoryFallback = new Map<string, StoredOutputSubmission>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openPortfolioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_submitted_at', 'submittedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir el portafolio local.'));
  });
}

function sortNewestFirst(items: StoredOutputSubmission[]): StoredOutputSubmission[] {
  return [...items].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export async function saveOutputSubmission(
  submission: StoredOutputSubmission
): Promise<StoredOutputSubmission> {
  memoryFallback.set(submission.id, submission);
  if (!hasIndexedDb()) return submission;

  const db = await openPortfolioDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(submission);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('No se pudo guardar la entrega.'));
      tx.onabort = () => reject(tx.error ?? new Error('Transacción abortada.'));
    });
  } finally {
    db.close();
  }
  return submission;
}

export async function loadOutputSubmissions(
  band?: OutputBand
): Promise<StoredOutputSubmission[]> {
  const filterByBand = (rows: StoredOutputSubmission[]) =>
    sortNewestFirst(band ? rows.filter((r) => r.prompt.band === band) : rows);

  if (!hasIndexedDb()) {
    return filterByBand(Array.from(memoryFallback.values()));
  }

  const db = await openPortfolioDb();
  try {
    const rows = await new Promise<StoredOutputSubmission[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredOutputSubmission[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('No se pudo leer el portafolio.'));
    });
    for (const row of rows) memoryFallback.set(row.id, row);
    return filterByBand(rows);
  } catch {
    return filterByBand(Array.from(memoryFallback.values()));
  } finally {
    db.close();
  }
}

export async function deleteOutputSubmission(id: string): Promise<void> {
  memoryFallback.delete(id);
  if (!hasIndexedDb()) return;

  const db = await openPortfolioDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('No se pudo eliminar la entrega.'));
      tx.onabort = () => reject(tx.error ?? new Error('Eliminación abortada.'));
    });
  } finally {
    db.close();
  }
}

export function buildPortfolioExportJson(
  submissions: readonly OutputSubmission[]
): string {
  const ordered = [...submissions].sort((a, b) =>
    b.submittedAt.localeCompare(a.submittedAt)
  );
  return JSON.stringify(
    {
      format: 'shirube-output-portfolio',
      schemaVersion: OUTPUT_RUBRICS.schemaVersion,
      exportedAt: new Date().toISOString(),
      reviewNotice: MANUAL_REVIEW_NOTICE_ES,
      automaticScoring: false,
      mutatesProgress: false,
      count: ordered.length,
      entries: ordered.map((sub) =>
        JSON.parse(buildOutputExportJson(sub, getOutputRubricBand(sub.prompt.band)))
      )
    },
    null,
    2
  );
}

export function buildPortfolioExportMarkdown(
  submissions: readonly OutputSubmission[]
): string {
  const ordered = [...submissions].sort((a, b) =>
    b.submittedAt.localeCompare(a.submittedAt)
  );
  const header = [
    '# Portafolio de producción guiada — Shirube',
    '',
    `> **Aviso:** ${MANUAL_REVIEW_NOTICE_ES}.`,
    `> Total de entregas: ${ordered.length}.`,
    ''
  ].join('\n');

  if (ordered.length === 0) {
    return `${header}\n*(Sin entregas guardadas.)*\n`;
  }

  const sections = ordered.map((sub) =>
    buildOutputExportMarkdown(sub, getOutputRubricBand(sub.prompt.band))
  );
  return `${header}\n---\n\n${sections.join('\n\n---\n\n')}\n`;
}

export function clearOutputPortfolioMemoryFallback(): void {
  memoryFallback.clear();
}
