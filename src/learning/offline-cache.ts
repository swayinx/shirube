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
