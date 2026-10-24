import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { freshSession, type Session } from '../src/course/session';
import * as store from '../src/learning/profile-store';
import { encodeProfileBackup, exportProfileBackup, restoreProfileBackup } from '../src/learning/profile-backup';
import { readSyncBinding, pendingEvents, bindProfile, requireOnlineAuth, type SyncIdentity, type SyncBinding } from '../src/learning/profile-sync-store';
import { SyncHttpError, synchronizeProfile, verifiedSyncIdentity } from '../src/learning/sync-client';
import { clearOfflineCacheOnLogout, registerOfflineCache, subscribeOfflineCacheStatus, type OfflineWorkerMessage } from '../src/learning/offline-cache';

const message = (cause: unknown) => cause instanceof Error ? cause.message : String(cause);
const networkFailure = (cause: unknown) => cause instanceof TypeError && /failed to fetch|network|conexi[oó]n|load failed|offline/iu.test(cause.message);
const offlineFailure = networkFailure;
export type SyncUiState = 'local' | 'pending' | 'syncing' | 'synced' | 'offline' | 'error' | 'auth-required';

export function downloadText(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Una cola por pestaña. La identidad validada nunca se infiere de datos locales. */
export function useProfileSession() {
  const [session, displaySession] = useState(freshSession);
  const [profiles, setProfiles] = useState<store.Profile[]>([]);
  const [archivedProfiles, setArchivedProfiles] = useState<store.Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<store.Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [identityChecking, setIdentityChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notices, setNotices] = useState<string[]>([]);
  const [identity, setIdentity] = useState<SyncIdentity | null>(null);
  const [binding, setBinding] = useState<SyncBinding | null>(null);
  const [profileBindings, setProfileBindings] = useState<Record<string, SyncBinding | undefined>>({});
  const [syncState, setSyncState] = useState<SyncUiState>('local');
  const [syncMessage, setSyncMessage] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [offlineMessage, setOfflineMessage] = useState('');
  const current = useRef(session);
  const persisted = useRef<store.ProfileState | null>(null);
  const profile = useRef<store.Profile | null>(null);
  const pending = useRef<Session | null>(null);
  const drain = useRef<Promise<void> | null>(null);
  const failed = useRef(false);
  const busy = useRef(true);
  const mounted = useRef(false);
  const bootSequence = useRef(0);
  const syncSequence = useRef(0);
  const syncBusy = useRef(false);
  const backupConfirmation = useRef<{ profileId: string; revision: number; checksum: string } | null>(null);
  const authBlocked = useRef(false);
  const cacheClearRequested = useRef(false);

  function adopt(state: store.ProfileState, selected: store.Profile) {
    persisted.current = state;
    profile.current = selected;
    current.current = state.session;
    pending.current = null;
    failed.current = false;
    displaySession(state.session);
    setActiveProfile(selected);
    setError('');
  }

  async function lockForIdentity(cause: unknown, verified?: SyncIdentity) {
    const mismatch = cause instanceof SyncHttpError && cause.code === 'PROFILE_IDENTITY_MISMATCH';
    authBlocked.current = true;
    setIdentityChecking(false);
    if (verified) setIdentity(verified);
    else if (!mismatch) setIdentity(null);
    setSyncState('auth-required');
    setSyncMessage(cause instanceof SyncHttpError && cause.status === 403
      ? 'La cuenta actual no corresponde a este perfil. El aprendizaje permanece guardado en este navegador.'
      : 'Se necesita volver a validar el acceso. El aprendizaje permanece guardado en este navegador.');
    if (profile.current) await requireOnlineAuth(profile.current.id, true);
    if (!cacheClearRequested.current && !mismatch) {
      cacheClearRequested.current = true;
      void clearOfflineCacheOnLogout();
    }
  }

  async function validateBinding(selected: store.Profile): Promise<SyncBinding | undefined> {
    const linked = await readSyncBinding(selected.id);
    if (!linked) {
      authBlocked.current = false;
      setIdentity(null);
      setBinding(null);
      setSyncState('local');
      setSyncMessage('Guardado localmente en este navegador.');
      return undefined;
    }
    try {
      const verified = await verifiedSyncIdentity();
      if (verified.ownerId !== linked.ownerId) {
        const cause = new SyncHttpError(403, 'PROFILE_IDENTITY_MISMATCH');
        await requireOnlineAuth(selected.id, true);
        await lockForIdentity(cause, verified);
        throw cause;
      }
      await requireOnlineAuth(selected.id, false);
      cacheClearRequested.current = false;
      setIdentity(verified);
      setBinding(linked);
      authBlocked.current = false;
      setSyncMessage(`${linked.email} está validado para este perfil.`);
      const outbox = await pendingEvents(selected.id, verified.ownerId);
      setPendingCount(outbox.count);
      setSyncState(outbox.count ? 'pending' : linked.lastSyncAt ? 'synced' : 'pending');
      return linked;
    } catch (cause) {
      if (cause instanceof SyncHttpError && [401, 403].includes(cause.status)) {
        await lockForIdentity(cause);
        throw cause;
      }
      if (offlineFailure(cause) && !linked.requiresOnlineAuth) {
        setIdentity(null);
        setBinding(linked);
        setPendingCount((await pendingEvents(selected.id, linked.ownerId)).count);
        setSyncState('offline');
        setSyncMessage('Sin conexión. Mostramos el aprendizaje guardado anteriormente en este perfil.');
        return linked;
      }
      authBlocked.current = true;
      setIdentity(null);
      setSyncState(cause instanceof SyncHttpError ? 'error' : 'auth-required');
      setSyncMessage(offlineFailure(cause) && linked.requiresOnlineAuth ? 'Se necesita conexión para volver a validar el acceso a este perfil.' : message(cause));
      return linked;
    }
  }

  async function refreshProfileBindings(items: store.Profile[]) {
    const entries = await Promise.all(items.map(async item => [item.id, await readSyncBinding(item.id)] as const));
    setProfileBindings(Object.fromEntries(entries));
  }

  function adoptLoaded(loaded: Awaited<ReturnType<typeof store.bootstrap>>) {
    const selected = loaded.profiles.find(p => p.id === loaded.activeProfileId);
    if (!selected) throw new Error('El perfil activo no está disponible.');
    adopt(loaded.state, selected);
    setProfiles(loaded.profiles);
    setArchivedProfiles(loaded.archivedProfiles);
    setNotices(loaded.notices);
    return selected;
  }

  const boot = useCallback(async () => {
    const sequence = ++bootSequence.current;
    busy.current = true;
    authBlocked.current = false;
    setIdentityChecking(true);
    setLoading(true);
    setIdentity(null);
    try {
      const loaded = await store.bootstrap();
      if (!mounted.current || sequence !== bootSequence.current) return;
      const selected = adoptLoaded(loaded);
      await refreshProfileBindings([...loaded.profiles,...loaded.archivedProfiles]);
      if (sequence !== bootSequence.current) return;
      try { await validateBinding(selected); }
      catch (cause) { if (!(cause instanceof SyncHttpError && [401, 403].includes(cause.status))) throw cause; }
    } catch (cause) {
      if (mounted.current && sequence === bootSequence.current) {
        failed.current = true;
        setError(message(cause));
      }
    } finally {
      if (sequence === bootSequence.current) {
        busy.current = false;
        setIdentityChecking(false);
        if (mounted.current) setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void boot();
    const preventLoss = (event: BeforeUnloadEvent) => {
      if (pending.current || drain.current || (failed.current && persisted.current)) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    const unsubscribe = subscribeOfflineCacheStatus((event: OfflineWorkerMessage) => {
      setOfflineMessage(event.messageEs);
      if (event.state === 'identity-changed') void lockForIdentity(new SyncHttpError(403, event.state));
      else if (event.state === 'error') { setSyncState('error'); setSyncMessage(event.messageEs); }
      else if (event.state === 'offline') setSyncState(currentState => currentState === 'auth-required' ? currentState : 'offline');
    });
    if (import.meta.env.PROD) void registerOfflineCache();
    window.addEventListener('beforeunload', preventLoss);
    return () => {
      mounted.current = false;
      bootSequence.current++;
      syncSequence.current++;
      unsubscribe();
      window.removeEventListener('beforeunload', preventLoss);
    };
  }, [boot]);

  function startDrain() {
    if (drain.current || failed.current || !persisted.current) return;
    setSaving(true);
    drain.current = (async () => {
      while (pending.current && !failed.current && persisted.current) {
        const next = pending.current;
        pending.current = null;
        const previous = persisted.current;
        try {
          persisted.current = await store.saveProfileState({ ...previous, session: next }, previous.revision);
          if (binding) {
            const queued = await pendingEvents(binding.profileId, binding.ownerId);
            setPendingCount(queued.count);
            setSyncState('pending');
          }
        } catch (cause) {
          failed.current = true;
          if (mounted.current) setError(`${message(cause)} Conservamos tus cambios en esta pestaña. Descarga una copia antes de recargar.`);
        }
      }
    })().finally(() => {
      drain.current = null;
      if (mounted.current) setSaving(false);
    });
  }

  const setSession: Dispatch<SetStateAction<Session>> = update => {
    if (busy.current || failed.current || authBlocked.current || !persisted.current) return;
    const next = typeof update === 'function' ? update(current.current) : update;
    if (next === current.current) return;
    current.current = next;
    pending.current = next;
    displaySession(next);
    startDrain();
  };

  async function flush() {
    while (drain.current) await drain.current;
    if (failed.current) throw new Error('El guardado no está confirmado. Descarga una copia antes de recargar.');
  }

  async function switchProfile(id: string) {
    if (busy.current) return;
    busy.current = true; setLoading(true); setIdentityChecking(true);
    try {
      await flush();
      const selected = profiles.find(item => item.id === id);
      if (!selected) throw new Error('No encontramos ese perfil.');
      const nextBinding = await readSyncBinding(id);
      if (nextBinding) {
        const verified = await verifiedSyncIdentity();
        if (verified.ownerId !== nextBinding.ownerId) {
          const mismatch = new SyncHttpError(403, 'PROFILE_IDENTITY_MISMATCH');
          await lockForIdentity(mismatch, verified);
          throw mismatch;
        }
        setIdentity(verified); setBinding(nextBinding); authBlocked.current = false;
        cacheClearRequested.current = false;
      } else { setIdentity(null); setBinding(null); authBlocked.current = false; }
      adopt(await store.selectProfile(id), selected);
      setNotices([]);
      await validateBinding(selected);
    } catch (cause) {
      if (cause instanceof SyncHttpError && [401, 403].includes(cause.status)) await lockForIdentity(cause);
      throw cause;
    } finally { busy.current = false; setIdentityChecking(false); setLoading(false); }
  }

  async function addProfile(name: string) {
    if (busy.current) return;
    busy.current = true; setLoading(true);
    try {
      await flush();
      const added = await store.createProfile(name);
      const state = await store.selectProfile(added.id);
      setProfiles(previous => [...previous, added]);
      adopt(state, added); setNotices([]); setBinding(null); setIdentity(null); authBlocked.current = false;
      setSyncState('local'); setSyncMessage('Perfil nuevo vacío. Puedes vincularlo a la cuenta validada.');
      await refreshProfileBindings([...profiles,added,...archivedProfiles]);
    } finally { busy.current = false; setLoading(false); }
  }

  async function renameActiveProfile(name: string) {
    if (busy.current || !profile.current) return;
    const renamed = await store.renameProfile(profile.current.id, name);
    profile.current = renamed; setActiveProfile(renamed);
    setProfiles(previous => previous.map(p => p.id === renamed.id ? renamed : p));
  }

  async function archiveActiveProfile() {
    if (busy.current || !profile.current || !persisted.current) return;
    busy.current = true; setLoading(true); setIdentityChecking(true); let committed = false;
    try {
      await flush(); await store.archiveProfile(profile.current.id, persisted.current.revision); committed = true;
      const loaded = await store.bootstrap(); const selected = adoptLoaded(loaded);
      await refreshProfileBindings([...loaded.profiles,...loaded.archivedProfiles]); await validateBinding(selected);
    } catch (cause) {
      if (committed && !(cause instanceof SyncHttpError && [401,403].includes(cause.status))) { failed.current = true; setError('El perfil se archivó, pero no pudimos abrir el siguiente. Descarga una copia de esta pestaña y vuelve a cargar los perfiles.'); }
      throw cause;
    } finally { busy.current = false; setIdentityChecking(false); setLoading(false); }
  }

  async function archiveProfileById(id: string) {
    if (busy.current || !safeProfiles.some(item => item.id === id)) return;
    busy.current = true; setLoading(true); setIdentityChecking(true);
    try {
      await flush();
      const state = await store.readProfileState(id);
      await store.archiveProfile(id, state.revision);
      const loaded = await store.bootstrap();
      const selected = adoptLoaded(loaded);
      await refreshProfileBindings([...loaded.profiles,...loaded.archivedProfiles]); await validateBinding(selected);
    } finally { busy.current = false; setIdentityChecking(false); setLoading(false); }
  }

  async function restoreArchivedProfile(id: string) {
    if (busy.current) return;
    busy.current = true; setLoading(true); setIdentityChecking(true);
    try {
      await flush();
      if (!archivedProfiles.some(p => p.id === id)) throw new Error('No encontramos ese perfil archivado.');
      const selected = archivedProfiles.find(item=>item.id===id)!;
      await validateBinding(selected);
      if(authBlocked.current)throw new Error('El perfil no corresponde al acceso validado.');
      const state = await store.readProfileState(id), restored = await store.unarchiveProfile(id, state.revision);
      const selectedState = await store.selectProfile(id); adopt(selectedState, restored);
      const loaded = await store.bootstrap(); setProfiles(loaded.profiles); setArchivedProfiles(loaded.archivedProfiles);
      await refreshProfileBindings([...loaded.profiles,...loaded.archivedProfiles]); await validateBinding(restored);
    } finally { busy.current = false; setIdentityChecking(false); setLoading(false); }
  }

  async function exportArchivedBackup(id: string) {
    if (!archivedProfiles.some(p => p.id === id)) throw new Error('No encontramos ese perfil archivado.');
    downloadText(await exportProfileBackup(id), `shirube-${id}.json`);
  }

  async function exportBackup() {
    if (drain.current) await drain.current;
    if (!profile.current || !persisted.current) throw new Error('No hay un perfil abierto para exportar.');
    const snapshot = { ...persisted.current, session: current.current };
    let text: string;
    try { text = await encodeProfileBackup(profile.current, snapshot, { origin: failed.current ? 'draft' : 'committed', committedRevision: persisted.current.revision }); }
    catch { text = await encodeProfileBackup(profile.current, snapshot, { origin: 'draft', committedRevision: persisted.current.revision }); setNotices(['La copia contiene los cambios de esta pestaña como borrador; el guardado no pudo confirmarse.']); }
    downloadText(text, `shirube-${profile.current.id}.json`);
  }

  async function prepareSyncImportBackup() {
    await flush();
    if (!profile.current) throw new Error('No hay un perfil abierto para exportar.');
    const text = await exportProfileBackup(profile.current.id);
    const revision = persisted.current?.revision;
    if (revision === undefined) throw new Error('No se pudo confirmar la revisión de esta copia.');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    const checksum = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
    downloadText(text, `shirube-${profile.current.id}.json`);
    backupConfirmation.current = { profileId: profile.current.id, revision, checksum };
    return checksum;
  }

  async function linkCurrentProfile(importExisting: boolean) {
    if (!profile.current || busy.current) return;
    busy.current = true; setLoading(true); setIdentityChecking(true);
    try {
      await flush();
      const verified = await verifiedSyncIdentity();
      const backup = backupConfirmation.current;
      if (importExisting && (backup?.profileId !== profile.current.id || backup.revision !== persisted.current?.revision))
        throw new Error('El perfil cambió después de descargar la copia. Descárgala de nuevo para confirmar el historial actual.');
      const backupChecksum = importExisting && backup?.profileId === profile.current.id ? backup.checksum : undefined;
      const state = await bindProfile(profile.current.id, verified, { importExisting, backupChecksum });
      adopt(state, profile.current); setIdentity(verified);
      const linked = await readSyncBinding(profile.current.id); setBinding(linked ?? null);
      setProfileBindings(previous => ({ ...previous, [profile.current!.id]: linked }));
      backupConfirmation.current = null; authBlocked.current = false;
      setSyncState('pending'); setSyncMessage('Perfil vinculado. Sincroniza para confirmar el envío de cambios pendientes.');
      setPendingCount((await pendingEvents(profile.current.id, verified.ownerId)).count);
    } catch (cause) {
      if (cause instanceof SyncHttpError && [401, 403].includes(cause.status)) await lockForIdentity(cause);
      setSyncState(cause instanceof SyncHttpError && [401, 403].includes(cause.status) ? 'auth-required' : 'error');
      setSyncMessage(message(cause)); throw cause;
    } finally { busy.current = false; setIdentityChecking(false); setLoading(false); }
  }

  async function syncNow() {
    if (!profile.current || busy.current || syncBusy.current || authBlocked.current) return;
    const selectedId = profile.current.id;
    syncBusy.current = true; busy.current = true; setLoading(true);
    setIdentityChecking(true);
    const run = ++syncSequence.current;
    setSyncState('syncing'); setSyncMessage('Sincronizando el perfil…');
    try {
      await flush();
      const state = await synchronizeProfile(selectedId, { onProgress: count => {
        if (run === syncSequence.current) { setPendingCount(count); setSyncMessage(`Sincronizando · ${count} cambios pendientes por confirmar.`); }
      } });
      if (run !== syncSequence.current || profile.current?.id !== selectedId) return;
      adopt(state, profile.current!);
      const linked = await readSyncBinding(selectedId); setBinding(linked ?? null);
      const remaining = linked ? await pendingEvents(selectedId, linked.ownerId) : { count: 0, entries: [] };
      setPendingCount(remaining.count);
      setSyncState(remaining.count ? 'pending' : 'synced');
      setSyncMessage(remaining.count ? `${remaining.count} cambios siguen pendientes de confirmación.` : `Sincronización completada${identity?.email ? ` para ${identity.email}` : ''}.`);
    } catch (cause) {
      if (run === syncSequence.current && profile.current?.id === selectedId) {
        if (cause instanceof SyncHttpError && [401, 403].includes(cause.status)) await lockForIdentity(cause);
        else if (offlineFailure(cause)) { setSyncState('offline'); setSyncMessage('Sin conexión. Los cambios siguen guardados localmente y pendientes de envío.'); }
        else { setSyncState('error'); setSyncMessage(message(cause)); }
      }
    } finally {
      if (run === syncSequence.current) { syncBusy.current = false; busy.current = false; setIdentityChecking(false); if (mounted.current) setLoading(false); }
    }
  }

  async function recheckAccess() {
    authBlocked.current = true;
    setIdentityChecking(true);
    setSyncState('auth-required'); setSyncMessage('Volviendo a comprobar el acceso…');
    try {
      const verified = await verifiedSyncIdentity();
      if (binding && verified.ownerId !== binding.ownerId) {
        const mismatch = new SyncHttpError(403, 'PROFILE_IDENTITY_MISMATCH');
        await lockForIdentity(mismatch, verified);
        throw mismatch;
      }
      setIdentity(verified); authBlocked.current = false;
      if (profile.current) await validateBinding(profile.current);
      else setSyncState('local');
    } catch (cause) { await lockForIdentity(cause); }
    finally { setIdentityChecking(false); }
  }

  async function reloadAccess() {
    authBlocked.current = true;
    syncSequence.current++;
    setSyncState('auth-required'); setSyncMessage('Recargando la comprobación de acceso…');
    location.reload();
  }

  async function logoutAccess() {
    if (busy.current || !profile.current) return;
    busy.current = true; authBlocked.current = true; setLoading(true); setIdentityChecking(true);
    setSyncState('auth-required'); setSyncMessage('Cerrando la sesión de acceso. Tu aprendizaje local se conserva.');
    try {
      let backupDownloaded = false;
      try { await flush(); }
      catch { await exportBackup(); backupDownloaded = true; }
      const linked = await readSyncBinding(profile.current.id);
      if (linked && !backupDownloaded && (await pendingEvents(profile.current.id, linked.ownerId)).count) await exportBackup();
      await requireOnlineAuth(profile.current.id, true);
      cacheClearRequested.current = true;
      await clearOfflineCacheOnLogout();
      location.assign('/cdn-cgi/access/logout');
    } catch (cause) {
      setError(`No se pudo cerrar el acceso: ${message(cause)}. Tu aprendizaje sigue guardado en este navegador.`);
      busy.current = false; setLoading(false); setIdentityChecking(false);
    }
  }

  async function importBackup(text: string) {
    if (busy.current) return;
    busy.current = true; setLoading(true); setIdentityChecking(true);
    try {
      await flush(); const restored = await restoreProfileBackup(text);
      const state = await store.selectProfile(restored.profile.id), loaded = await store.bootstrap();
      setProfiles(loaded.profiles); setArchivedProfiles(loaded.archivedProfiles); adopt(state, restored.profile);
      setNotices([restored.unchanged ? 'Esta copia ya estaba restaurada. No se duplicaron los intentos.' : 'Copia restaurada. Se conservaron los otros perfiles.']);
      await refreshProfileBindings([...loaded.profiles,...loaded.archivedProfiles]); await validateBinding(restored.profile);
    } finally { busy.current = false; setIdentityChecking(false); setLoading(false); }
  }

  async function rescueOriginals() { downloadText(await store.exportRawRecovery(), 'shirube-originales-sin-validar.json'); }

  const profileIsSafe = (item:store.Profile) => {
    if(!Object.hasOwn(profileBindings,item.id))return false;
    const owner = profileBindings[item.id]?.ownerId;
    return !owner || (identity !== null && owner === identity.ownerId)
      || (!authBlocked.current && syncState==='offline' && item.id===activeProfile?.id);
  };
  const safeProfiles = profiles.filter(profileIsSafe);
  const safeArchivedProfiles = archivedProfiles.filter(profileIsSafe);

  return { session, setSession, profiles, safeProfiles, archivedProfiles:safeArchivedProfiles, activeProfile, loading, saving, error, notices,
    blocked: failed.current || authBlocked.current, boot, switchProfile, addProfile, renameActiveProfile, archiveActiveProfile, archiveProfileById,
    restoreArchivedProfile, exportArchivedBackup, exportBackup, prepareSyncImportBackup, linkCurrentProfile, importBackup, rescueOriginals,
    identity, binding, syncState, syncMessage, pendingCount, offlineMessage, syncNow, recheckAccess, reloadAccess, logoutAccess, identityChecking, authBlocked: authBlocked.current };
}
