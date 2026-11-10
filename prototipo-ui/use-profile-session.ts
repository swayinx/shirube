import { useCallback, useEffect, useRef, useState } from 'react';
import { freshSession, type Session } from '../src/course/session';
import {
  exportProfileBackupJson,
  importProfileBackupJson
} from '../src/learning/profile-backup';
import profileContract from '../src/learning/profile-contract.json';
import {
  createLearnerProfile,
  listRawRecoverySnapshots,
  loadProfileEnvelope,
  loadProfileRegistry,
  renameLearnerProfile,
  saveProfileSession,
  switchActiveProfile,
  type LearnerProfileMeta,
  type ProfileRegistry,
  type RawRecoverySnapshot,
  type StoredProfileEnvelope
} from '../src/learning/profile-store';

/**
 * Gestiona la sesión activa del estudiante con escritura diferida (debounce de 250 ms)
 * y vaciado síncrono en `beforeunload` para evitar bloquear el hilo principal en cada intento
 * sin perder ningún dato ni romper perfiles previos.
 */
export function useProfileSession() {
  const [registry, setRegistry] = useState<ProfileRegistry>(() => loadProfileRegistry());
  const [envelope, setEnvelope] = useState<StoredProfileEnvelope>(() => {
    const reg = loadProfileRegistry();
    return loadProfileEnvelope(reg.activeProfileId);
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pendingSaveRef = useRef<{
    profileId: string;
    session: Session;
    options?: { allowReset?: boolean };
  } | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingSaveRef.current;
    if (!pending) return;
    pendingSaveRef.current = null;
    saveProfileSession(pending.profileId, pending.session, pending.options);
    setRegistry(loadProfileRegistry());
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (pendingSaveRef.current) {
        const pending = pendingSaveRef.current;
        pendingSaveRef.current = null;
        saveProfileSession(pending.profileId, pending.session, pending.options);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  const activeProfile: LearnerProfileMeta =
    registry.profiles.find((p) => p.id === registry.activeProfileId) ??
    registry.profiles[0];

  const updateSession = useCallback(
    (updater: Session | ((prev: Session) => Session), options?: { allowReset?: boolean }) => {
      setEnvelope((prevEnvelope) => {
        const nextSession =
          typeof updater === 'function' ? updater(prevEnvelope.session) : updater;

        if (options?.allowReset) {
          if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current);
            saveTimerRef.current = null;
          }
          pendingSaveRef.current = null;
          const saved = saveProfileSession(prevEnvelope.profileId, nextSession, options);
          setRegistry(loadProfileRegistry());
          return saved;
        }

        // Actualización optimista inmediata en memoria + persistencia diferida (250 ms)
        pendingSaveRef.current = {
          profileId: prevEnvelope.profileId,
          session: nextSession,
          options
        };
        if (saveTimerRef.current !== null) {
          window.clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = window.setTimeout(() => {
          saveTimerRef.current = null;
          const toFlush = pendingSaveRef.current;
          if (toFlush) {
            pendingSaveRef.current = null;
            saveProfileSession(toFlush.profileId, toFlush.session, toFlush.options);
            setRegistry(loadProfileRegistry());
          }
        }, 250);

        return {
          ...prevEnvelope,
          updatedAt: new Date().toISOString(),
          session: nextSession
        };
      });
    },
    []
  );

  const selectProfile = useCallback(
    (profileId: string) => {
      flushPendingSave();
      setErrorMessage(null);
      const { registry: nextReg, envelope: nextEnv } = switchActiveProfile(profileId);
      setRegistry(nextReg);
      setEnvelope(nextEnv);
      setStatusMessage(`Perfil activo cambiado a ${nextEnv.profileName}.`);
    },
    [flushPendingSave]
  );

  const createProfile = useCallback(
    (name: string) => {
      try {
        flushPendingSave();
        setErrorMessage(null);
        const { registry: nextReg, envelope: nextEnv } = createLearnerProfile(name);
        setRegistry(nextReg);
        setEnvelope(nextEnv);
        setStatusMessage(`Perfil ${nextEnv.profileName} creado y activado.`);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'No se pudo crear el perfil.');
      }
    },
    [flushPendingSave]
  );

  const renameProfile = useCallback(
    (profileId: string, newName: string) => {
      flushPendingSave();
      setErrorMessage(null);
      const nextReg = renameLearnerProfile(profileId, newName);
      setRegistry(nextReg);
      setEnvelope(loadProfileEnvelope(nextReg.activeProfileId));
      setStatusMessage('Nombre del perfil actualizado.');
    },
    [flushPendingSave]
  );

  const resetActiveProfileSession = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingSaveRef.current = null;
    setErrorMessage(null);
    const saved = saveProfileSession(activeProfile.id, freshSession(), { allowReset: true });
    setEnvelope(saved);
    setRegistry(loadProfileRegistry());
    setStatusMessage('Se ha reiniciado la sesión del perfil actual.');
  }, [activeProfile.id]);

  const exportBackup = useCallback((): string => {
    flushPendingSave();
    return exportProfileBackupJson(activeProfile.id);
  }, [activeProfile.id, flushPendingSave]);

  const importBackup = useCallback(
    (rawJson: string) => {
      try {
        flushPendingSave();
        setErrorMessage(null);
        const { envelope: nextEnv, importedAttemptsCount } = importProfileBackupJson(
          rawJson,
          activeProfile.id
        );
        setEnvelope(nextEnv);
        setRegistry(loadProfileRegistry());
        setStatusMessage(
          `Respaldo restaurado correctamente (${importedAttemptsCount} intentos conservados).`
        );
      } catch {
        setErrorMessage('El archivo JSON de respaldo no tiene un formato válido de Shirube.');
      }
    },
    [activeProfile.id, flushPendingSave]
  );

  const recoverySnapshots: RawRecoverySnapshot[] = listRawRecoverySnapshots();

  return {
    registry,
    activeProfile,
    envelope,
    session: envelope.session,
    maxProfiles: profileContract.maxProfiles,
    statusMessage,
    errorMessage,
    recoverySnapshots,
    updateSession,
    selectProfile,
    createProfile,
    renameProfile,
    resetActiveProfileSession,
    exportBackup,
    importBackup
  };
}
