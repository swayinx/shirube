import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { freshSession, type Session } from '../src/course/session';
import * as store from '../src/learning/profile-store';
import { encodeProfileBackup, exportProfileBackup, restoreProfileBackup } from '../src/learning/profile-backup';

const message = (cause: unknown) => cause instanceof Error ? cause.message : String(cause);

export function downloadText(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Una cola por pestaña. Conserva la última edición y agrupa las que llegan durante una escritura. */
export function useProfileSession() {
  const [session, displaySession] = useState(freshSession);
  const [profiles, setProfiles] = useState<store.Profile[]>([]);
  const [archivedProfiles, setArchivedProfiles] = useState<store.Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<store.Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notices, setNotices] = useState<string[]>([]);
  const current = useRef(session);
  const persisted = useRef<store.ProfileState | null>(null);
  const profile = useRef<store.Profile | null>(null);
  const pending = useRef<Session | null>(null);
  const drain = useRef<Promise<void> | null>(null);
  const failed = useRef(false);
  const busy = useRef(true);
  const mounted = useRef(false);
  const bootSequence = useRef(0);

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

  function adoptLoaded(loaded: Awaited<ReturnType<typeof store.bootstrap>>) {
    const selected = loaded.profiles.find(p => p.id === loaded.activeProfileId);
    if (!selected) throw new Error('El perfil activo no está disponible.');
    adopt(loaded.state, selected);
    setProfiles(loaded.profiles);
    setArchivedProfiles(loaded.archivedProfiles);
    setNotices(loaded.notices);
  }

  const boot = useCallback(async () => {
    const sequence=++bootSequence.current;
    busy.current = true;
    setLoading(true);
    try {
      const loaded = await store.bootstrap();
      if (!mounted.current || sequence!==bootSequence.current) return;
      adoptLoaded(loaded);
    } catch (cause) {
      if (mounted.current && sequence===bootSequence.current) {
        failed.current = true;
        setError(message(cause));
      }
    } finally {
      if(sequence===bootSequence.current){
        busy.current = false;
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
    window.addEventListener('beforeunload', preventLoss);
    return () => {
      mounted.current = false;
      bootSequence.current++;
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
        } catch (cause) {
          failed.current = true;
          // El borrador vigente sigue en current; no se reemplaza con el último commit.
          if (mounted.current) setError(`${message(cause)} Conservamos tus cambios en esta pestaña. Descarga una copia antes de recargar.`);
        }
      }
    })().finally(() => {
      drain.current = null;
      if (mounted.current) setSaving(false);
    });
  }

  const setSession: Dispatch<SetStateAction<Session>> = update => {
    if (busy.current || failed.current || !persisted.current) return;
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
    busy.current = true;
    setLoading(true);
    try {
      await flush();
      const selected = profiles.find(p => p.id === id);
      if (!selected) throw new Error('No encontramos ese perfil.');
      adopt(await store.selectProfile(id), selected);
      setNotices([]);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function addProfile(name: string) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      await flush();
      const added = await store.createProfile(name);
      const state = await store.selectProfile(added.id);
      setProfiles(previous => [...previous, added]);
      adopt(state, added);
      setNotices([]);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function renameActiveProfile(name: string) {
    if (busy.current) return;
    if (!profile.current) return;
    const renamed = await store.renameProfile(profile.current.id, name);
    profile.current = renamed;
    setActiveProfile(renamed);
    setProfiles(previous => previous.map(p => p.id === renamed.id ? renamed : p));
  }

  async function archiveActiveProfile() {
    if (busy.current || !profile.current || !persisted.current) return;
    busy.current = true;
    setLoading(true);
    let committed = false;
    try {
      await flush();
      await store.archiveProfile(profile.current.id, persisted.current.revision);
      committed = true;
      adoptLoaded(await store.bootstrap());
    } catch (cause) {
      if (committed) {
        failed.current = true;
        setError('El perfil se archivó, pero no pudimos abrir el siguiente. Descarga una copia de esta pestaña y vuelve a cargar los perfiles.');
      }
      throw cause;
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function restoreArchivedProfile(id: string) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      await flush();
      if (!archivedProfiles.some(p => p.id === id)) throw new Error('No encontramos ese perfil archivado.');
      const state = await store.readProfileState(id);
      const restored = await store.unarchiveProfile(id, state.revision);
      adopt(await store.selectProfile(id), restored);
      adoptLoaded(await store.bootstrap());
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function exportArchivedBackup(id: string) {
    if (!archivedProfiles.some(p => p.id === id)) throw new Error('No encontramos ese perfil archivado.');
    downloadText(await exportProfileBackup(id), `shirube-${id}.json`);
  }

  async function exportBackup() {
    // Espera escrituras sanas; ante un fallo exporta también el borrador vigente.
    if (drain.current) await drain.current;
    if (!profile.current || !persisted.current) throw new Error('No hay un perfil abierto para exportar.');
    const snapshot={ ...persisted.current, session: current.current };
    let text: string;
    try {
      text = await encodeProfileBackup(profile.current, snapshot,
        { origin: failed.current ? 'draft' : 'committed', committedRevision: persisted.current.revision });
    } catch {
      text = await encodeProfileBackup(profile.current, snapshot, { origin: 'draft', committedRevision: persisted.current.revision });
      setNotices(['La copia contiene los cambios de esta pestaña como borrador; el guardado no pudo confirmarse.']);
    }
    downloadText(text, `shirube-${profile.current.id}.json`);
  }

  async function importBackup(text: string) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      await flush();
      const restored = await restoreProfileBackup(text);
      const state = await store.selectProfile(restored.profile.id);
      const loaded = await store.bootstrap();
      setProfiles(loaded.profiles);
      setArchivedProfiles(loaded.archivedProfiles);
      adopt(state, restored.profile);
      setNotices([restored.unchanged ? 'Esta copia ya estaba restaurada. No se duplicaron los intentos.' : 'Copia restaurada. Se conservaron los otros perfiles.']);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  async function rescueOriginals() {
    downloadText(await store.exportRawRecovery(), 'shirube-originales-sin-validar.json');
  }

  return { session, setSession, profiles, archivedProfiles, activeProfile, loading, saving, error, notices,
    blocked: failed.current, boot, switchProfile, addProfile, renameActiveProfile, archiveActiveProfile,
    restoreArchivedProfile, exportArchivedBackup, exportBackup, importBackup, rescueOriginals };
}
