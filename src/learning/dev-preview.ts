import type { StageId } from '../course/catalog';

const VALID_STAGES: readonly StageId[] = [
  'Fundamentos',
  'N5',
  'N4',
  'N3',
  'N2',
  'N1'
];

export const DEV_PREVIEW_STORAGE_KEY = 'shirube:dev-preview';

export interface DevPreviewParams {
  stage?: StageId;
  lesson?: string;
}

/**
 * Indica si la aplicación se está ejecutando en un origen local (`localhost` o `127.0.0.1`).
 */
export function isLocalhostOrigin(): boolean {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  }
  return false;
}

/**
 * Activa o desactiva la preferencia de vista previa local en `sessionStorage`.
 */
export function setLocalDevPreview(enabled: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (enabled && isLocalhostOrigin()) {
      window.sessionStorage.setItem(DEV_PREVIEW_STORAGE_KEY, '1');
    } else {
      window.sessionStorage.removeItem(DEV_PREVIEW_STORAGE_KEY);
    }
  } catch (_err) {
    // sessionStorage puede no estar disponible en entornos restringidos
  }
}

/**
 * Habilita la vista previa local únicamente en `localhost`/`127.0.0.1` cuando
 * la URL incluye `?dev=1`, `?stage=` o `?lesson=`, o cuando está activa en `sessionStorage`.
 */
export function isLocalDevPreviewEnabled(search?: string): boolean {
  if (!isLocalhostOrigin()) {
    return false;
  }

  try {
    if (
      typeof window !== 'undefined' &&
      window.sessionStorage?.getItem(DEV_PREVIEW_STORAGE_KEY) === '1'
    ) {
      return true;
    }
  } catch (_err) {
    // sessionStorage no disponible
  }

  const rawSearch =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  if (!rawSearch) {
    return false;
  }

  const params = new URLSearchParams(rawSearch);
  if (params.get('dev') === '1') {
    return true;
  }
  const stage = params.get('stage')?.trim();
  if (stage && stage.length > 0) {
    return true;
  }
  const lesson = params.get('lesson')?.trim();
  if (lesson && lesson.length > 0) {
    return true;
  }

  return false;
}

/**
 * Lee los parámetros `?stage=` y `?lesson=` desde `window.location.search`
 * (o desde una cadena de consulta explícita para pruebas).
 */
export function readDevPreviewParams(search?: string): DevPreviewParams {
  const rawSearch =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  if (!rawSearch) {
    return {};
  }

  const params = new URLSearchParams(rawSearch);
  const rawStage = params.get('stage')?.trim();
  const rawLesson = params.get('lesson')?.trim();

  const matchedStage = rawStage
    ? VALID_STAGES.find((s) => s.toLowerCase() === rawStage.toLowerCase())
    : undefined;

  return {
    stage: matchedStage,
    lesson: rawLesson && rawLesson.length > 0 ? rawLesson : undefined
  };
}

/**
 * Habilita la caja de depuración de audio (`dev-audio-debug`) únicamente en
 * modo preview local cuando la URL incluye explícitamente `?debugAudio=1`.
 */
export function isDevAudioDebugEnabled(search?: string): boolean {
  if (!isLocalDevPreviewEnabled(search)) {
    return false;
  }
  const rawSearch =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (!rawSearch) {
    return false;
  }
  return new URLSearchParams(rawSearch).get('debugAudio') === '1';
}
