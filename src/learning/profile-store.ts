import contract from './profile-contract.json';
import { catalogVersion } from '../course/catalog-runtime';
import { attemptListExtends, decodeSession, freshSession, snapshotAttemptList, type Session } from '../course/session';

export type Profile = { id: string; name: string; createdAt: string; archivedAt?: string };
export type ProfileState = { schemaVersion: 1; profileId: string; revision: number; catalogVersion: string; updatedAt: string; session: Session };
export type ProfileSource = { id: string; profileId: string; kind: 'legacy-local-storage' | 'pilot-indexeddb'; key: string; capturedAt: string; status: 'migrated' | 'invalid-pending' | 'pending-correspondence' | 'absent' | 'unavailable'; raw?: string; detail?: string };

const DB = contract.database;
const STORE = contract.stores;
const ACTIVE = contract.keys.activeProfile;
const LEGACY = contract.legacy;
const latestSavedAttempts = new Map<string, { revision: number; attempts: Session['attempts'] }>();

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    let settled = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE.profiles)) db.createObjectStore(STORE.profiles, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(STORE.states)) db.createObjectStore(STORE.states, { keyPath: 'profileId' });
      if (!db.objectStoreNames.contains(STORE.metadata)) db.createObjectStore(STORE.metadata, { keyPath: 'key' });
      if (!db.objectStoreNames.contains(STORE.sources)) db.createObjectStore(STORE.sources, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(STORE.imports)) db.createObjectStore(STORE.imports, { keyPath: 'checksum' });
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

function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    value.onsuccess = () => resolve(value.result);
    value.onerror = () => reject(value.error ?? new Error('Falló una lectura del almacenamiento.'));
  });
}

function complete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('No se confirmó la transacción.'));
  });
}

function cleanName(value: string): string {
  if (typeof value !== 'string') throw new TypeError('El nombre del perfil debe ser texto.');
  const name = value.trim();
  if (name.length < contract.nameLength.min || name.length > contract.nameLength.max) throw new RangeError(`El nombre debe tener entre ${contract.nameLength.min} y ${contract.nameLength.max} caracteres.`);
  return name;
}

function newProfile(name = contract.defaultProfileName): Profile {
  return { id: crypto.randomUUID(), name, createdAt: new Date().toISOString() };
}

function newState(profileId: string, session: Session = freshSession()): ProfileState {
  return { schemaVersion: 1, profileId, revision: 0, catalogVersion, updatedAt: new Date().toISOString(), session };
}

function sameValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) || Array.isArray(right)) return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((value, index) => sameValue(value, right[index]));
  const leftRecord = left as Record<string, unknown>, rightRecord = right as Record<string, unknown>;
  const leftKeys = Object.keys(leftRecord).sort(), rightKeys = Object.keys(rightRecord).sort();
  return leftKeys.length === rightKeys.length && leftKeys.every((key, index) => key === rightKeys[index] && sameValue(leftRecord[key], rightRecord[key]));
}

function snapshotAttempts(state: ProfileState): ProfileState {
  return {...state,session:{...state.session,attempts:snapshotAttemptList(state.session.attempts),...(state.session.presentations===undefined?{}:{presentations:structuredClone(state.session.presentations)})}};
}

function preservesAttempts(previous: Session, next: Session): boolean {
  const lineage = attemptListExtends(previous.attempts, next.attempts);
  if (lineage !== undefined) return lineage;
  return next.attempts.length >= previous.attempts.length && previous.attempts.every((attempt, index) => attempt === next.attempts[index] || sameValue(attempt, next.attempts[index]));
}

function preservesPresentations(previous: Session, next: Session): boolean {
  const confirmed = previous.presentations ?? [], candidate = next.presentations ?? [];
  return candidate.length >= confirmed.length && confirmed.every((presentation, index) => sameValue(presentation, candidate[index]));
}

function decodeState(value: unknown, profileId?: string): ProfileState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('El guardado de perfil no es válido.');
  const state = value as ProfileState;
  if (state.schemaVersion !== contract.schemaVersion || typeof state.profileId !== 'string' || (profileId !== undefined && state.profileId !== profileId) ||
      !Number.isSafeInteger(state.revision) || state.revision < 0 || state.catalogVersion !== catalogVersion ||
      typeof state.updatedAt !== 'string' || !Number.isFinite(Date.parse(state.updatedAt)) ||
      new TextEncoder().encode(JSON.stringify(state.session)).byteLength > contract.maxSessionBytes) throw new TypeError('El guardado de perfil no cumple el contrato o requiere una migración explícita de catálogo.');
  decodeSession(state.session);
  return state;
}

function decodeProfile(value: unknown): Profile {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('El registro de perfil no es válido.');
  const profile = value as Profile;
  if (typeof profile.id !== 'string' || !/^[0-9a-f-]{36}$/iu.test(profile.id) || typeof profile.name !== 'string' || cleanName(profile.name) !== profile.name ||
      typeof profile.createdAt !== 'string' || !Number.isFinite(Date.parse(profile.createdAt)) ||
      (profile.archivedAt !== undefined && (typeof profile.archivedAt !== 'string' || !Number.isFinite(Date.parse(profile.archivedAt)) || new Date(profile.archivedAt).toISOString() !== profile.archivedAt))) throw new TypeError('El registro de perfil no cumple el contrato.');
  return profile;
}

function makeSource(profileId: string, kind: ProfileSource['kind'], key: string, status: ProfileSource['status'], raw?: string, detail?: string): ProfileSource {
  return { id: `${profileId}:${kind}`, profileId, kind, key, capturedAt: new Date().toISOString(), status, ...(raw !== undefined ? { raw } : {}), ...(detail ? { detail } : {}) };
}

function decodeSource(value: unknown, profileId: string): ProfileSource {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('La fuente legacy guardada no es válida.');
  const source = value as ProfileSource;
  const key = source.kind === contract.sourceKinds.legacyLocalStorage ? LEGACY.localStorageKey :
    source.kind === contract.sourceKinds.pilotIndexedDb ? `${LEGACY.pilotDatabase}/${LEGACY.pilotStore}/${LEGACY.pilotKey}` : '';
  const statuses = contract.sourceStatuses as string[];
  if (!key || source.profileId !== profileId || source.id !== `${profileId}:${source.kind}` || source.key !== key ||
      typeof source.capturedAt !== 'string' || !Number.isFinite(Date.parse(source.capturedAt)) || !statuses.includes(source.status) ||
      ((source.status === 'migrated' || source.status === 'invalid-pending' || source.status === 'pending-correspondence') !== (typeof source.raw === 'string')) ||
      (source.status === 'unavailable' && (typeof source.detail !== 'string' || !source.detail)) ||
      (source.kind === contract.sourceKinds.pilotIndexedDb && source.status !== 'pending-correspondence' && source.status !== 'absent' && source.status !== 'unavailable') ||
      (source.kind === contract.sourceKinds.legacyLocalStorage && source.status === 'pending-correspondence')) throw new TypeError('La fuente legacy guardada no cumple el contrato.');
  return source;
}

function readLegacyRaw(): { status: 'migrated' | 'invalid-pending' | 'absent' | 'unavailable'; raw?: string; session?: Session; detail?: string } {
  let raw: string | null;
  try { raw = localStorage.getItem(LEGACY.localStorageKey); }
  catch (error) { return { status: 'unavailable', detail: error instanceof Error ? error.message : String(error) }; }
  if (raw === null) return { status: 'absent' };
  try { return { status: 'migrated', raw, session: decodeSession(JSON.parse(raw)) }; }
  catch (error) { return { status: 'invalid-pending', raw, detail: error instanceof Error ? error.message : String(error) }; }
}

async function readPilotRaw(): Promise<{ status: 'pending-correspondence' | 'absent' | 'unavailable'; raw?: string; detail?: string }> {
  let oldVersion: number | undefined;
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open(LEGACY.pilotDatabase);
      let settled = false;
      r.onupgradeneeded = event => {
        oldVersion = (event as IDBVersionChangeEvent).oldVersion;
        r.transaction?.abort();
      };
      r.onsuccess = () => { if (settled) { r.result.close(); return; } settled = true; resolve(r.result); };
      r.onerror = () => { if (!settled) { settled = true; reject(r.error); } };
      r.onblocked = () => { if (!settled) { settled = true; reject(new Error('Otra pestaña bloquea la lectura de la base legacy.')); } };
    });
    try {
      if (!db.objectStoreNames.contains(LEGACY.pilotStore)) return { status: 'unavailable', detail: 'La base existe, pero no contiene el store state esperado.' };
      const value = await request(db.transaction(LEGACY.pilotStore).objectStore(LEGACY.pilotStore).get(LEGACY.pilotKey));
      return value === undefined ? { status: 'absent' } : { status: 'pending-correspondence', raw: JSON.stringify(value) };
    } finally { db.close(); }
  } catch (error) {
    if (oldVersion === 0) return { status: 'absent', detail: 'La base no existía cuando se inició el sondeo; se canceló su creación y no se borró ninguna base.' };
    return { status: 'unavailable', detail: error instanceof Error ? error.message : String(error) };
  }
}

/** Creates the first isolated profile and conservatively imports only the UI session key. */
export async function bootstrap(): Promise<{ profiles: Profile[]; archivedProfiles: Profile[]; activeProfileId: string; state: ProfileState; notices: string[] }> {
  const hadProfiles = await (async () => {
    const db = await open();
    try { return await request(db.transaction(STORE.profiles).objectStore(STORE.profiles).count()) > 0; }
    finally { db.close(); }
  })();
  const legacy = hadProfiles ? null : readLegacyRaw();
  const pilot = hadProfiles ? null : await readPilotRaw();
  const profile = newProfile();
  const notices: string[] = [];
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states, STORE.metadata, STORE.sources], 'readwrite');
    const done = complete(tx);
    void done.catch(() => undefined);
    const profiles = tx.objectStore(STORE.profiles);
    const states = tx.objectStore(STORE.states);
    const metadata = tx.objectStore(STORE.metadata);
    const sources = tx.objectStore(STORE.sources);
    const [all, selected] = await Promise.all([request(profiles.getAll()), request(metadata.get(ACTIVE))]);
    let actualProfiles = (all as unknown[]).map(decodeProfile);
    let archivedProfiles = actualProfiles.filter(item => item.archivedAt !== undefined);
    actualProfiles = actualProfiles.filter(item => item.archivedAt === undefined);
    let activeProfileId = (selected as { value?: string } | undefined)?.value;
    if (actualProfiles.length === 0) {
      const migration = legacy ?? { status: 'absent' as const };
      const pilotCapture = pilot ?? { status: 'absent' as const };
      profiles.add(profile);
      const state = newState(profile.id, migration.status === 'migrated' ? migration.session : freshSession());
      states.add(state);
      sources.add(makeSource(profile.id, contract.sourceKinds.legacyLocalStorage as ProfileSource['kind'], LEGACY.localStorageKey, migration.status, migration.raw, migration.detail));
      sources.add(makeSource(profile.id, contract.sourceKinds.pilotIndexedDb as ProfileSource['kind'], `${LEGACY.pilotDatabase}/${LEGACY.pilotStore}/${LEGACY.pilotKey}`, pilotCapture.status, pilotCapture.raw, pilotCapture.detail));
      activeProfileId = profile.id;
      metadata.put({ key: ACTIVE, value: activeProfileId });
      actualProfiles = [profile];
    } else {
      const selectedExists = actualProfiles.some(item => item.id === activeProfileId);
      if (!selectedExists) {
        if (!actualProfiles.length) { tx.abort(); throw new Error('No hay perfiles activos; restaura uno antes de continuar.'); }
        activeProfileId = actualProfiles[0].id;
      }
      const stateValue = await request(states.get(activeProfileId!));
      const state = decodeState(stateValue, activeProfileId);
      if (!selectedExists) metadata.put({ key: ACTIVE, value: activeProfileId });
      await done;
      return { profiles: actualProfiles, archivedProfiles, activeProfileId: activeProfileId!, state, notices };
    }
    await done;
    if (legacy) {
      if (legacy.status === 'migrated') notices.push('Se importó el guardado anterior de la UI; se conserva la clave original.');
      if (legacy.status === 'invalid-pending') notices.push('El guardado anterior de la UI no pasó la validación; su texto exacto quedó archivado y no se importó.');
      if (legacy.status === 'unavailable') notices.push(`No se pudo leer la clave legacy de la UI; no se afirma que esté ausente. ${legacy.detail ?? ''}`.trim());
    }
    if (pilot) {
      if (pilot.status === 'pending-correspondence') notices.push('El registro del piloto quedó archivado como fuente pendiente de correspondencia, separado de los intentos de este perfil.');
      if (pilot.status === 'unavailable') notices.push(`No se pudo leer el guardado del piloto; no se afirma que esté ausente. ${pilot.detail ?? ''}`.trim());
    }
    return { profiles: actualProfiles, archivedProfiles, activeProfileId: activeProfileId!, state: await readProfileState(activeProfileId!), notices };
  } catch (error) { throw error; }
  finally { db.close(); }
}

export async function createProfile(name: string): Promise<Profile> {
  const profile = newProfile(cleanName(name));
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states], 'readwrite');
    const done = complete(tx);
    void done.catch(() => undefined);
    const profiles = tx.objectStore(STORE.profiles);
    const all = (await request(profiles.getAll()) as unknown[]).map(decodeProfile);
    all.forEach(decodeProfile);
    if (all.filter(item => item.archivedAt === undefined).length >= contract.maxProfiles) { tx.abort(); throw new RangeError(`Se permiten hasta ${contract.maxProfiles} perfiles activos.`); }
    profiles.add(profile);
    tx.objectStore(STORE.states).add(newState(profile.id));
    await done;
    return profile;
  } finally { db.close(); }
}

export async function selectProfile(id: string): Promise<ProfileState> {
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states, STORE.metadata], 'readwrite');
    const done = complete(tx);
    void done.catch(() => undefined);
    const profileValue = await request(tx.objectStore(STORE.profiles).get(id));
    if (!profileValue) { tx.abort(); throw new Error('No existe ese perfil.'); }
    decodeProfile(profileValue);
    if ((profileValue as Profile).archivedAt !== undefined) { tx.abort(); throw new Error('El perfil está archivado; restáuralo antes de seleccionarlo.'); }
    const state = decodeState(await request(tx.objectStore(STORE.states).get(id)), id);
    tx.objectStore(STORE.metadata).put({ key: ACTIVE, value: id });
    await done;
    return state;
  } finally { db.close(); }
}

/** Archives a profile without deleting its state or captured sources. */
export async function archiveProfile(id: string, expectedRevision: number): Promise<Profile> {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) throw new TypeError('La revisión esperada no es válida.');
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states, STORE.metadata], 'readwrite');
    const done = complete(tx); void done.catch(() => undefined);
    const profilesStore = tx.objectStore(STORE.profiles), states = tx.objectStore(STORE.states), metadata = tx.objectStore(STORE.metadata);
    const [allValue, profileValue, stateValue, selectedValue] = await Promise.all([
      request(profilesStore.getAll()), request(profilesStore.get(id)), request(states.get(id)), request(metadata.get(ACTIVE)),
    ]);
    if (!profileValue || !stateValue) { tx.abort(); throw new Error('No existe ese perfil o su estado.'); }
    const profile = decodeProfile(profileValue), state = decodeState(stateValue, id);
    const all = (allValue as unknown[]).map(decodeProfile);
    if (profile.archivedAt !== undefined) { tx.abort(); throw new Error('El perfil ya está archivado.'); }
    if (state.revision !== expectedRevision) { tx.abort(); throw new Error('Otra pestaña cambió este perfil. Recarga antes de continuar.'); }
    const active = all.filter(item => item.archivedAt === undefined);
    if (active.length <= 1) { tx.abort(); throw new Error('Debe quedar al menos un perfil activo.'); }
    const archived = { ...profile, archivedAt: new Date().toISOString() };
    profilesStore.put(archived);
    states.put({ ...state, revision: expectedRevision + 1, updatedAt: new Date().toISOString() });
    if ((selectedValue as { value?: string } | undefined)?.value === id) {
      const next = active.find(item => item.id !== id)!;
      metadata.put({ key: ACTIVE, value: next.id });
    }
    await done;
    return archived;
  } finally { db.close(); }
}

/** Reactivates an archived profile if an active slot is available. */
export async function unarchiveProfile(id: string, expectedRevision: number): Promise<Profile> {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) throw new TypeError('La revisión esperada no es válida.');
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states], 'readwrite');
    const done = complete(tx); void done.catch(() => undefined);
    const profilesStore = tx.objectStore(STORE.profiles), states = tx.objectStore(STORE.states);
    const [allValue, profileValue, stateValue] = await Promise.all([
      request(profilesStore.getAll()), request(profilesStore.get(id)), request(states.get(id)),
    ]);
    if (!profileValue || !stateValue) { tx.abort(); throw new Error('No existe ese perfil o su estado.'); }
    const profile = decodeProfile(profileValue), state = decodeState(stateValue, id);
    const all = (allValue as unknown[]).map(decodeProfile);
    if (profile.archivedAt === undefined) { tx.abort(); throw new Error('El perfil ya está activo.'); }
    if (state.revision !== expectedRevision) { tx.abort(); throw new Error('Otra pestaña cambió este perfil. Recarga antes de continuar.'); }
    if (all.filter(item => item.archivedAt === undefined).length >= contract.maxProfiles) { tx.abort(); throw new RangeError(`Se permiten hasta ${contract.maxProfiles} perfiles activos.`); }
    const { archivedAt: _archivedAt, ...active } = profile;
    profilesStore.put(active);
    states.put({ ...state, revision: expectedRevision + 1, updatedAt: new Date().toISOString() });
    await done;
    return active;
  } finally { db.close(); }
}

export async function readProfileState(id: string): Promise<ProfileState> {
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states]);
    const [profileValue, stateValue] = await Promise.all([request(tx.objectStore(STORE.profiles).get(id)), request(tx.objectStore(STORE.states).get(id))]);
    if (!profileValue || !stateValue) throw new Error('No existe ese perfil o su estado.');
    decodeProfile(profileValue);
    const state = decodeState(stateValue, id);
    return state;
  } finally { db.close(); }
}

export async function isProfileStateCommitted(state: ProfileState): Promise<boolean> {
  try { return sameValue(await readProfileState(state.profileId), state); }
  catch { return false; }
}

export async function readProfile(id: string): Promise<Profile> {
  const db = await open();
  try {
    const tx = db.transaction(STORE.profiles);
    const profile = await request(tx.objectStore(STORE.profiles).get(id));
    if (!profile) throw new Error('No existe ese perfil.');
    return decodeProfile(profile);
  } finally { db.close(); }
}

export async function saveProfileState(next: ProfileState, expectedRevision: number): Promise<ProfileState> {
  // Capture mutable/external input before the first await. Trusted session appends
  // already carry frozen arrays, so their O(1) lineage path stays intact.
  const candidate = snapshotAttempts(decodeState(next, next?.profileId));
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) throw new TypeError('La revisión esperada no es válida.');
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states], 'readwrite');
    const done = complete(tx);
    void done.catch(() => undefined);
    const states = tx.objectStore(STORE.states);
    const [profile, currentValue] = await Promise.all([
      request(tx.objectStore(STORE.profiles).get(candidate.profileId)), request(states.get(candidate.profileId)),
    ]);
    if (!profile || !currentValue) { tx.abort(); throw new Error('No existe ese perfil o su estado.'); }
    const decodedProfile = decodeProfile(profile);
    if (decodedProfile.archivedAt !== undefined) { tx.abort(); throw new Error('El perfil está archivado; no se puede guardar en él.'); }
    const current = decodeState(currentValue, candidate.profileId);
    if (current.revision !== expectedRevision) { tx.abort(); throw new Error('Otra pestaña cambió este perfil. Recarga antes de continuar.'); }
    const savedAttempts = latestSavedAttempts.get(candidate.profileId);
    const previousSession = savedAttempts?.revision === current.revision ? { ...current.session, attempts: savedAttempts.attempts } : current.session;
    if (!preservesAttempts(previousSession, candidate.session) || !preservesPresentations(current.session, candidate.session)) {
      tx.abort(); throw new Error('El guardado no puede borrar, reordenar ni modificar intentos o presentaciones ya confirmados.');
    }
    const committed = { ...candidate, revision: expectedRevision + 1, updatedAt: new Date().toISOString() };
    states.put(committed);
    await done;
    latestSavedAttempts.set(candidate.profileId, { revision: committed.revision, attempts: committed.session.attempts });
    return committed;
  } finally { db.close(); }
}

export async function renameProfile(id: string, name: string): Promise<Profile> {
  const label = cleanName(name);
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states], 'readwrite');
    const done = complete(tx);
    void done.catch(() => undefined);
    const store = tx.objectStore(STORE.profiles);
    const profileValue = await request(store.get(id));
    if (!profileValue) { tx.abort(); throw new Error('No existe ese perfil.'); }
    const profile = decodeProfile(profileValue);
    decodeState(await request(tx.objectStore(STORE.states).get(id)), id);
    const renamed = { ...profile, name: label };
    store.put(renamed);
    await done;
    return renamed;
  } finally { db.close(); }
}

export async function listProfileSources(profileId: string): Promise<ProfileSource[]> {
  const db = await open();
  try {
    const tx = db.transaction(STORE.sources);
    const sources = await request(tx.objectStore(STORE.sources).getAll()) as unknown[];
    return sources.filter(item => (item as ProfileSource).profileId === profileId).map(item => decodeSource(item, profileId));
  } finally { db.close(); }
}

/** Internal atomic restore primitive used by profile-backup; never changes active selection. */
export async function commitRestoredProfile(checksum: string, profile: Profile, state: ProfileState, sources: ProfileSource[]): Promise<{ profile: Profile; state: ProfileState; unchanged: boolean }> {
  const checkedProfile = decodeProfile(profile);
  const checked = decodeState(state, checkedProfile.id);
  const db = await open();
  try {
    const tx = db.transaction([STORE.profiles, STORE.states, STORE.sources, STORE.imports], 'readwrite');
    const done = complete(tx);
    void done.catch(() => undefined);
    const imports = tx.objectStore(STORE.imports);
    const existing = await request(imports.get(checksum)) as { profileId?: string } | undefined;
    if (existing?.profileId) {
      const profiles = tx.objectStore(STORE.profiles);
      const states = tx.objectStore(STORE.states);
      const [savedProfile, savedState, allValue] = await Promise.all([
        request(profiles.get(existing.profileId)), request(states.get(existing.profileId)), request(profiles.getAll()),
      ]);
      if (!savedProfile || !savedState) throw new Error('El registro de importación apunta a un perfil ausente.');
      const saved = decodeProfile(savedProfile), latest = decodeState(savedState, existing.profileId);
      if (saved.archivedAt !== undefined) {
        const all = (allValue as unknown[]).map(decodeProfile);
        if (all.filter(item => item.archivedAt === undefined).length >= contract.maxProfiles) { tx.abort(); throw new RangeError(`No se puede reactivar el respaldo: ya hay ${contract.maxProfiles} perfiles activos.`); }
        const { archivedAt: _archivedAt, ...active } = saved;
        profiles.put(active);
        const reactivated = { ...latest, revision: latest.revision + 1, updatedAt: new Date().toISOString() };
        states.put(reactivated);
        await done;
        return { profile: active, state: reactivated, unchanged: true };
      }
      await done;
      return { profile: saved, state: latest, unchanged: true };
    }
    const profiles = tx.objectStore(STORE.profiles);
    const all = (await request(profiles.getAll()) as unknown[]).map(decodeProfile);
    if (all.filter(item => item.archivedAt === undefined).length >= contract.maxProfiles) { tx.abort(); throw new RangeError(`Se permiten hasta ${contract.maxProfiles} perfiles activos.`); }
    profiles.add(checkedProfile);
    tx.objectStore(STORE.states).add(checked);
    for (const item of sources) tx.objectStore(STORE.sources).add({ ...item, id: `${checkedProfile.id}:${item.kind}`, profileId: checkedProfile.id });
    imports.add({ checksum, profileId: checkedProfile.id });
    await done;
    return { profile: checkedProfile, state: checked, unchanged: false };
  } finally { db.close(); }
}

type RecoverySource = { status: 'captured' | 'partial' | 'absent' | 'error'; database?: string; version?: number; objectStores?: string[]; stores?: Record<string, unknown>; missingStores?: string[]; errors?: string[]; key?: string; raw?: string; detail?: string };

function openExistingDatabase(name: string): Promise<{ db?: IDBDatabase }> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    let settled = false, oldVersion: number | undefined;
    request.onupgradeneeded = event => {
      oldVersion = (event as IDBVersionChangeEvent).oldVersion;
      request.transaction?.abort();
    };
    request.onsuccess = () => {
      if (settled) { request.result.close(); return; }
      settled = true;
      resolve({ db: request.result });
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(Object.assign(new Error(request.error?.message ?? `No se pudo abrir ${name}.`), { oldVersion }));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(Object.assign(new Error(`Otra pestaña bloquea la lectura de ${name}.`), { oldVersion }));
    };
  });
}

async function captureDatabase(name: string, expectedStores?: string[]): Promise<RecoverySource> {
  let opened: { db?: IDBDatabase };
  try { opened = await openExistingDatabase(name); }
  catch (error) {
    const oldVersion = error && typeof error === 'object' && 'oldVersion' in error ? (error as { oldVersion?: number }).oldVersion : undefined;
    if (oldVersion === 0) return { status: 'absent', database: name, detail: 'No existía cuando se inició el sondeo; el upgrade inicial se canceló. La observación no garantiza que otra pestaña no la cree después.' };
    return { status: 'error', database: name, errors: [error instanceof Error ? error.message : String(error)] };
  }
  if (!opened.db) return { status: 'error', database: name, errors: ['La apertura no devolvió una conexión.'] };
  const db = opened.db;
  try {
    const objectStores = Array.from(db.objectStoreNames);
    const missingStores = (expectedStores ?? []).filter(storeName => !objectStores.includes(storeName));
    const errors = missingStores.map(storeName => `Falta el object store requerido: ${storeName}.`);
    if (!objectStores.length) return { status: 'partial', database: name, version: db.version, objectStores, stores: {}, missingStores, errors: [...errors, 'La base no contiene object stores.'] };
    const tx = db.transaction(objectStores, 'readonly');
    const done = complete(tx);
    void done.catch(() => undefined);
    const stores: Record<string, unknown> = {};
    const reads = objectStores.map(storeName => new Promise<void>((resolve, reject) => {
      const objectStore = tx.objectStore(storeName);
      const entries: Array<{ key: IDBValidKey; value: unknown }> = [];
      const request = objectStore.openCursor();
      request.onerror = () => reject(request.error ?? new Error(`Falló la lectura de ${name}/${storeName}.`));
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          stores[storeName] = { keyPath: objectStore.keyPath, autoIncrement: objectStore.autoIncrement, entries };
          resolve();
          return;
        }
        entries.push({ key: cursor.primaryKey, value: cursor.value });
        cursor.continue();
      };
    }));
    await Promise.all([...reads, done]);
    const snapshot = { status: errors.length ? 'partial' as const : 'captured' as const, database: name, version: db.version, objectStores, stores, ...(missingStores.length ? { missingStores } : {}), ...(errors.length ? { errors } : {}) };
    try {
      const serialized = JSON.stringify(snapshot);
      if (serialized === undefined) throw new TypeError('JSON devolvió undefined.');
    } catch (error) {
      return { status: 'error', database: name, version: db.version, objectStores, errors: [`Los registros se leyeron, pero no se pueden representar en un archivo JSON sin transformación: ${error instanceof Error ? error.message : String(error)}`] };
    }
    return snapshot;
  } catch (error) {
    return { status: 'error', database: name, version: db.version, objectStores: Array.from(db.objectStoreNames), errors: [error instanceof Error ? error.message : String(error)] };
  } finally { db.close(); }
}

/** Exports a non-importable raw recovery archive. Nothing is validated, migrated, normalized, or deleted. */
export async function exportRawRecovery(): Promise<string> {
  const capturedAt = new Date().toISOString();
  let legacy: RecoverySource;
  try {
    const raw = localStorage.getItem(LEGACY.localStorageKey);
    legacy = raw === null ? { status: 'absent', key: LEGACY.localStorageKey } : { status: 'captured', key: LEGACY.localStorageKey, raw };
  } catch (error) {
    legacy = { status: 'error', key: LEGACY.localStorageKey, errors: [error instanceof Error ? error.message : String(error)] };
  }
  const profileDatabase = await captureDatabase(DB, Object.values(STORE));
  const pilotDatabase = await captureDatabase(LEGACY.pilotDatabase);
  const packet = {
    format: contract.rawRecoveryFormat,
    version: contract.rawRecoveryVersion,
    capturedAt,
    validated: false,
    automaticRestore: false,
    note: 'Rescate bruto para conservación e inspección. No es un respaldo importable ni se debe restaurar automáticamente.',
    sources: { legacyUiLocalStorage: legacy, profileDatabase, pilotDatabase },
  };
  let text: string;
  try { text = JSON.stringify(packet, null, 2); }
  catch (error) { throw new Error(`No se pudo serializar el paquete bruto; no se modificó ningún origen. ${error instanceof Error ? error.message : String(error)}`); }
  const bytes = new TextEncoder().encode(text).byteLength;
  if (bytes > contract.maxRecoveryBytes) throw new RangeError(`El paquete de rescate ocuparía ${bytes} bytes y supera el límite de ${contract.maxRecoveryBytes}; no se truncaron ni modificaron los datos originales.`);
  return text;
}

export const profileLimits = { maxProfiles: contract.maxProfiles, nameLength: contract.nameLength, maxSessionBytes: contract.maxSessionBytes, maxBackupBytes: contract.maxBackupBytes };
