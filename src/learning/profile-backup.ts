import contract from './profile-contract.json';
import { catalogVersion } from '../course/catalog-runtime';
import { decodeSession } from '../course/session';
import { commitRestoredProfile, isProfileStateCommitted, listProfileSources, readProfile, readProfileState, type Profile, type ProfileSource, type ProfileState } from './profile-store';

type BackupPayload = { profile: Profile; state: ProfileState; sources: ProfileSource[]; sourcesAvailable: boolean; snapshotStatus: { origin: 'committed' | 'draft'; revision: number; committedRevision: number | null } };
type Backup = { format: string; version: number; exportedAt: string; checksum: string; payload: BackupPayload };
export type ProfileBackupOptions = { origin: 'committed' | 'draft'; committedRevision?: number | null };

async function checksum(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function checkedProfile(value: unknown): Profile {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('El perfil del respaldo no es válido.');
  const profile = value as Profile;
  const name = typeof profile.name === 'string' ? profile.name.trim() : '';
  if (typeof profile.id !== 'string' || !/^[0-9a-f-]{36}$/iu.test(profile.id) || name.length < contract.nameLength.min || name.length > contract.nameLength.max || profile.name !== name ||
      typeof profile.createdAt !== 'string' || !Number.isFinite(Date.parse(profile.createdAt)) ||
      (profile.archivedAt !== undefined && (typeof profile.archivedAt !== 'string' || !Number.isFinite(Date.parse(profile.archivedAt)) || new Date(profile.archivedAt).toISOString() !== profile.archivedAt))) throw new TypeError('El perfil del respaldo no cumple el contrato.');
  return { ...profile, name };
}

function checkedState(value: unknown, profileId: string): ProfileState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('El estado del respaldo no es válido.');
  const state = value as ProfileState;
  if (state.schemaVersion !== contract.schemaVersion || state.profileId !== profileId || !Number.isSafeInteger(state.revision) || state.revision < 0 ||
      typeof state.catalogVersion !== 'string' || !state.catalogVersion || typeof state.updatedAt !== 'string' || !Number.isFinite(Date.parse(state.updatedAt))) {
    throw new TypeError('El estado del respaldo no cumple el contrato.');
  }
  decodeSession(state.session);
  if (new TextEncoder().encode(JSON.stringify(state.session)).byteLength > contract.maxSessionBytes) throw new RangeError('La sesión supera el límite permitido.');
  return state;
}

function checkedSources(value: unknown, profileId: string): ProfileSource[] {
  if (!Array.isArray(value) || value.length > 2) throw new TypeError('Las fuentes legacy del respaldo no son válidas.');
  const kinds = new Set<string>();
  return value.map(entry => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new TypeError('Fuente legacy inválida.');
    const source = entry as ProfileSource;
    const expectedKey = source.kind === contract.sourceKinds.legacyLocalStorage ? contract.legacy.localStorageKey :
      source.kind === contract.sourceKinds.pilotIndexedDb ? `${contract.legacy.pilotDatabase}/${contract.legacy.pilotStore}/${contract.legacy.pilotKey}` : '';
    const hasRaw = typeof source.raw === 'string';
    if (!expectedKey || source.id !== `${profileId}:${source.kind}` || source.profileId !== profileId || source.key !== expectedKey ||
        typeof source.capturedAt !== 'string' || !Number.isFinite(Date.parse(source.capturedAt)) ||
        !(contract.sourceStatuses as string[]).includes(source.status) ||
        ((source.status === 'migrated' || source.status === 'invalid-pending' || source.status === 'pending-correspondence') !== hasRaw) ||
        (source.status === 'unavailable' && (typeof source.detail !== 'string' || !source.detail)) ||
        (source.kind === contract.sourceKinds.pilotIndexedDb && source.status !== 'pending-correspondence' && source.status !== 'absent' && source.status !== 'unavailable') ||
        (source.kind === contract.sourceKinds.legacyLocalStorage && source.status === 'pending-correspondence') || kinds.has(source.kind)) throw new TypeError('Fuente legacy inválida.');
    kinds.add(source.kind);
    return source;
  });
}

/** Encodes an explicit in-memory snapshot, so callers can back it up even when a save failed. */
export async function encodeProfileBackup(profile: Profile, state: ProfileState, options: ProfileBackupOptions = { origin: 'draft' }): Promise<string> {
  const checked = checkedState(state, profile.id);
  if (checked.catalogVersion !== catalogVersion) throw new Error('La sesión pertenece a otra versión del catálogo; no se generó el respaldo.');
  const origin = options.origin;
  const committedRevision = options.committedRevision === undefined ? (origin === 'committed' ? checked.revision : null) : options.committedRevision;
  if ((origin !== 'draft' && origin !== 'committed') ||
      (committedRevision !== null && (!Number.isSafeInteger(committedRevision) || committedRevision < 0 || committedRevision > checked.revision)) ||
      (origin === 'committed' && committedRevision !== checked.revision)) throw new TypeError('El origen/revisión del snapshot no cumple el contrato.');
  if (origin === 'committed' && !(await isProfileStateCommitted(checked))) throw new Error('El snapshot no coincide con el guardado confirmado en IndexedDB; expórtalo como borrador.');
  let sources: ProfileSource[] = [];
  let sourcesAvailable = false;
  try { sources = await listProfileSources(profile.id); sourcesAvailable = true; } catch { /* Memory snapshot remains exportable if storage is unavailable. */ }
  const payload: BackupPayload = { profile: checkedProfile(profile), state: checked, sources, sourcesAvailable, snapshotStatus: { origin, revision: checked.revision, committedRevision } };
  const backup: Backup = { format: contract.format, version: contract.backupVersion, exportedAt: new Date().toISOString(), checksum: await checksum(payload), payload };
  const text = JSON.stringify(backup, null, 2);
  if (new TextEncoder().encode(text).byteLength > contract.maxBackupBytes) throw new RangeError('El respaldo supera el límite permitido.');
  return text;
}

export async function exportProfileBackup(profileId: string): Promise<string> {
  const [state, profile] = await Promise.all([readProfileState(profileId), readProfile(profileId)]);
  return encodeProfileBackup(profile, state, { origin: 'committed', committedRevision: state.revision });
}

export async function restoreProfileBackup(text: string): Promise<{ profile: Profile; state: ProfileState; unchanged: boolean }> {
  if (typeof text !== 'string' || new TextEncoder().encode(text).byteLength > contract.maxBackupBytes) throw new RangeError('El archivo supera el límite permitido.');
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new TypeError('El archivo no contiene JSON válido.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('El formato del respaldo no es válido.');
  const backup = value as Backup;
  if (backup.format !== contract.format || backup.version !== contract.backupVersion || typeof backup.exportedAt !== 'string' ||
      !Number.isFinite(Date.parse(backup.exportedAt)) || !/^[0-9a-f]{64}$/u.test(backup.checksum) || !backup.payload ||
      await checksum(backup.payload) !== backup.checksum) throw new Error('Respaldo incompatible o checksum SHA-256 incorrecto; no se cambió ningún perfil.');
  const oldProfile = checkedProfile(backup.payload.profile);
  const oldState = checkedState(backup.payload.state, oldProfile.id);
  if (oldState.catalogVersion !== catalogVersion) throw new Error('La versión del catálogo no coincide; no se restauró el respaldo.');
  const sources = checkedSources(backup.payload.sources, oldProfile.id);
  if (typeof backup.payload.sourcesAvailable !== 'boolean') throw new TypeError('El manifiesto de fuentes del respaldo no es válido.');
  if (!backup.payload.sourcesAvailable && sources.length) throw new TypeError('El respaldo declara fuentes no disponibles, pero incluye registros de origen.');
  const snapshotStatus = backup.payload.snapshotStatus;
  if (!snapshotStatus || !['draft', 'committed'].includes(snapshotStatus.origin) || snapshotStatus.revision !== oldState.revision ||
      (snapshotStatus.committedRevision !== null && (!Number.isSafeInteger(snapshotStatus.committedRevision) || snapshotStatus.committedRevision < 0 || snapshotStatus.committedRevision > oldState.revision)) ||
      (snapshotStatus.origin === 'committed' && snapshotStatus.committedRevision !== oldState.revision)) throw new TypeError('El marcador de revisión del respaldo no cumple el contrato.');

  const suffix = contract.restoredProfileSuffix;
  const name = `${oldProfile.name.slice(0, contract.nameLength.max - suffix.length)}${suffix}`;
  const profile: Profile = { id: crypto.randomUUID(), name, createdAt: new Date().toISOString() };
  const state: ProfileState = { ...oldState, profileId: profile.id };
  return commitRestoredProfile(backup.checksum, profile, state, sources);
}
