import contract from './profile-contract.json';
const STORE = contract.stores;

export function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(contract.database, contract.databaseVersion);
    let settled = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE.profiles)) db.createObjectStore(STORE.profiles, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(STORE.states)) db.createObjectStore(STORE.states, { keyPath: 'profileId' });
      if (!db.objectStoreNames.contains(STORE.metadata)) db.createObjectStore(STORE.metadata, { keyPath: 'key' });
      if (!db.objectStoreNames.contains(STORE.sources)) db.createObjectStore(STORE.sources, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(STORE.imports)) db.createObjectStore(STORE.imports, { keyPath: 'checksum' });
      if (!db.objectStoreNames.contains(STORE.syncBindings)) db.createObjectStore(STORE.syncBindings, { keyPath: 'profileId' });
      for (const name of [STORE.syncEvents, STORE.syncOutbox]) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'key' });
    };
    request.onsuccess = () => {
      if (settled) { request.result.close(); return; }
      settled = true;
      resolve(request.result);
    };
    request.onerror = () => { if (!settled) { settled = true; reject(request.error ?? new Error('No se pudo abrir el almacenamiento de perfiles.')); } };
    request.onblocked = () => { if (!settled) { settled = true; reject(new Error('Otra pestaña bloquea la apertura del almacenamiento de perfiles.')); } };
  });
}

export function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    value.onsuccess = () => resolve(value.result);
    value.onerror = () => reject(value.error ?? new Error('Falló una lectura del almacenamiento.'));
  });
}

export function complete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('No se confirmó la transacción.'));
  });
}

