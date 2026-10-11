import { decodeSnapshot, type Snapshot } from './engine';
const DB = 'shirube-local-p1';
function open(): Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open(DB,1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Otra pestaña bloquea la apertura del guardado.'));
  });
}
export async function readRaw(): Promise<unknown> {
  const db = await open();
  try {
    return await new Promise((resolve,reject) => {
      const request = db.transaction('state').objectStore('state').get('pilot');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}
export async function load(): Promise<Snapshot | null> {
  const raw = await readRaw();
  return raw === undefined ? null : decodeSnapshot(raw);
}
export async function save(next: Snapshot, expectedRevision: number): Promise<Snapshot> {
  decodeSnapshot(next);
  const db = await open();
  try {
    return await new Promise((resolve,reject) => {
      // ponytail: snapshot atómico para piloto pequeño; pasar a eventos indexados al crecer el historial.
      const tx = db.transaction('state','readwrite');
      const store = tx.objectStore('state');
      const request = store.get('pilot');
      let error: Error | null = null;
      const committed = { ...next, revision:expectedRevision+1 };
      request.onsuccess = () => {
        try {
        const previous = request.result;
        if (previous !== undefined && decodeSnapshot(previous).revision !== expectedRevision) {
          error = new Error('Otra pestaña cambió el guardado. Recarga antes de continuar.'); tx.abort(); return;
        }
        store.put(committed,'pilot');
        } catch (cause) { error = cause instanceof Error ? cause : new Error(String(cause)); tx.abort(); }
      };
      tx.oncomplete = () => resolve(committed);
      tx.onabort = tx.onerror = () => reject(error ?? tx.error ?? new Error('No se pudo guardar. Tu avance no se confirmó.'));
    });
  } finally { db.close(); }
}
