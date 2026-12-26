import profileContract from './profile-contract.json';
import { catalogVersion } from '../course/catalog';
import { decodeSession, freshSession, type Session } from '../course/session';

export interface LearnerProfileMeta {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  catalogVersion: string;
}

export interface ProfileRegistry {
  version: number;
  activeProfileId: string;
  profiles: LearnerProfileMeta[];
  migratedFromLegacy: boolean;
}

export interface StoredProfileEnvelope {
  contractVersion: number;
  profileId: string;
  profileName: string;
  revision: number;
  catalogVersion: string;
  savedAt: string;
  session: Session;
}

export interface RawRecoverySnapshot {
  capturedAt: string;
  sourceKey: string;
  reason: string;
  rawPayload: string;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function profileSessionStorageKey(profileId: string): string {
  return `${profileContract.profileKeyPrefix}${profileId}`;
}

export function captureRawRecovery(sourceKey: string, rawPayload: string, reason: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const existingRaw = storage.getItem(profileContract.rawRecoveryStorageKey);
    const list: RawRecoverySnapshot[] = existingRaw ? JSON.parse(existingRaw) : [];
    list.unshift({
      capturedAt: new Date().toISOString(),
      sourceKey,
      reason,
      rawPayload
    });
    storage.setItem(profileContract.rawRecoveryStorageKey, JSON.stringify(list.slice(0, 10)));
  } catch (_err) {
    // Ignore storage quota issues during recovery snapshot
  }
}

export function listRawRecoverySnapshots(): RawRecoverySnapshot[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(profileContract.rawRecoveryStorageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Resuelve el ID del perfil por defecto:
 * 1. Si `VITE_SHIRUBE_DEFAULT_PROFILE` está definida y no está vacía (y no es el placeholder 'default'), la usa.
 * 2. En caso contrario (variable opcional omitida o vacía), usa `profileContract.defaultProfileId` ("perfil-principal").
 */
export function resolveDefaultProfileId(envOverride?: string): string {
  const viteValue =
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env
      ? (import.meta as { env?: Record<string, string | undefined> }).env
          ?.VITE_SHIRUBE_DEFAULT_PROFILE
      : undefined;
  const nodeValue =
    typeof process !== 'undefined' && process.env
      ? process.env.VITE_SHIRUBE_DEFAULT_PROFILE
      : undefined;
  const raw = (envOverride ?? viteValue ?? nodeValue ?? '').trim();
  if (!raw || raw === 'default') {
    return profileContract.defaultProfileId;
  }
  return raw;
}

function createDefaultRegistry(): ProfileRegistry {
  const now = new Date().toISOString();
  const defaultId = resolveDefaultProfileId();
  return {
    version: profileContract.contractVersion,
    activeProfileId: defaultId,
    migratedFromLegacy: false,
    profiles: [
      {
        id: defaultId,
        name: profileContract.defaultProfileName,
        createdAt: now,
        updatedAt: now,
        revision: 1,
        catalogVersion
      }
    ]
  };
}

export function loadProfileRegistry(): ProfileRegistry {
  const storage = getStorage();
  if (!storage) return createDefaultRegistry();

  let rawRegistry: string | null = null;
  try {
    rawRegistry = storage.getItem(profileContract.registryStorageKey);
    if (rawRegistry) {
      const parsed = JSON.parse(rawRegistry) as Partial<ProfileRegistry>;
      if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        const activeId =
          typeof parsed.activeProfileId === 'string' &&
          parsed.profiles.some((p) => p.id === parsed.activeProfileId)
            ? parsed.activeProfileId
            : parsed.profiles[0].id;
        return {
          version: profileContract.contractVersion,
          activeProfileId: activeId,
          migratedFromLegacy: Boolean(parsed.migratedFromLegacy),
          profiles: parsed.profiles.slice(0, profileContract.maxProfiles)
        };
      }
    }
  } catch {
    if (rawRegistry) {
      captureRawRecovery(
        profileContract.registryStorageKey,
        rawRegistry,
        'Corrupción en registro de perfiles'
      );
    }
  }

  const registry = createDefaultRegistry();
  let legacyRaw: string | null = null;
  try {
    legacyRaw = storage.getItem(profileContract.legacyStorageKey);
  } catch {
    legacyRaw = null;
  }
  if (legacyRaw) {
    try {
      const parsedLegacy = JSON.parse(legacyRaw);
      const migratedSession = decodeSession(parsedLegacy);
      const now = new Date().toISOString();
      const envelope: StoredProfileEnvelope = {
        contractVersion: profileContract.contractVersion,
        profileId: registry.activeProfileId,
        profileName: registry.profiles[0].name,
        revision: 1,
        catalogVersion,
        savedAt: now,
        session: migratedSession
      };
      storage.setItem(profileSessionStorageKey(registry.activeProfileId), JSON.stringify(envelope));
      registry.migratedFromLegacy = true;
    } catch {
      captureRawRecovery(profileContract.legacyStorageKey, legacyRaw, 'Fallo al migrar sesión v1');
    }
  }

  saveProfileRegistry(registry);
  return registry;
}

export function saveProfileRegistry(registry: ProfileRegistry): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(profileContract.registryStorageKey, JSON.stringify(registry));
  } catch (_err) {
    // Ignore storage write error
  }
}

export function loadProfileEnvelope(profileId: string): StoredProfileEnvelope {
  const storage = getStorage();
  const registry = loadProfileRegistry();
  const meta =
    registry.profiles.find((p) => p.id === profileId) ??
    registry.profiles[0] ?? {
      id: profileId,
      name: profileContract.defaultProfileName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      revision: 1,
      catalogVersion
    };

  if (!storage) {
    return {
      contractVersion: profileContract.contractVersion,
      profileId: meta.id,
      profileName: meta.name,
      revision: meta.revision,
      catalogVersion,
      savedAt: meta.updatedAt,
      session: freshSession()
    };
  }

  const key = profileSessionStorageKey(meta.id);
  const raw = storage.getItem(key);
  if (!raw) {
    const initial: StoredProfileEnvelope = {
      contractVersion: profileContract.contractVersion,
      profileId: meta.id,
      profileName: meta.name,
      revision: meta.revision,
      catalogVersion,
      savedAt: new Date().toISOString(),
      session: freshSession()
    };
    storage.setItem(key, JSON.stringify(initial));
    return initial;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredProfileEnvelope>;
    const decoded = decodeSession(parsed.session ?? parsed);
    return {
      contractVersion: profileContract.contractVersion,
      profileId: meta.id,
      profileName: typeof parsed.profileName === 'string' ? parsed.profileName : meta.name,
      revision: typeof parsed.revision === 'number' ? parsed.revision : meta.revision,
      catalogVersion: typeof parsed.catalogVersion === 'string' ? parsed.catalogVersion : catalogVersion,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : meta.updatedAt,
      session: decoded
    };
  } catch {
    captureRawRecovery(key, raw, 'JSON inválido en sobre de perfil');
    return {
      contractVersion: profileContract.contractVersion,
      profileId: meta.id,
      profileName: meta.name,
      revision: meta.revision,
      catalogVersion,
      savedAt: new Date().toISOString(),
      session: freshSession()
    };
  }
}

export function saveProfileSession(
  profileId: string,
  nextSession: Session,
  options?: { allowReset?: boolean }
): StoredProfileEnvelope {
  const storage = getStorage();
  const registry = loadProfileRegistry();
  const currentEnvelope = loadProfileEnvelope(profileId);
  const now = new Date().toISOString();

  // Append-only protection unless explicit reset
  let mergedAttempts = nextSession.attempts;
  if (!options?.allowReset && currentEnvelope.session.attempts.length > nextSession.attempts.length) {
    const existingIds = new Set(nextSession.attempts.map((a) => a.id));
    mergedAttempts = [
      ...currentEnvelope.session.attempts.filter((a) => !existingIds.has(a.id)),
      ...nextSession.attempts
    ];
  }

  const nextRevision = currentEnvelope.revision + 1;
  const updatedSession: Session = {
    ...nextSession,
    attempts: mergedAttempts,
    updatedAt: now
  };

  const nextEnvelope: StoredProfileEnvelope = {
    contractVersion: profileContract.contractVersion,
    profileId,
    profileName: currentEnvelope.profileName,
    revision: nextRevision,
    catalogVersion,
    savedAt: now,
    session: updatedSession
  };

  if (storage) {
    try {
      storage.setItem(profileSessionStorageKey(profileId), JSON.stringify(nextEnvelope));
    } catch (_err) {
      // Ignore quota errors
    }
  }

  const nextProfiles = registry.profiles.map((p) =>
    p.id === profileId
      ? {
          ...p,
          updatedAt: now,
          revision: nextRevision,
          catalogVersion
        }
      : p
  );

  saveProfileRegistry({
    ...registry,
    profiles: nextProfiles
  });

  return nextEnvelope;
}

export function createLearnerProfile(name: string): {
  registry: ProfileRegistry;
  envelope: StoredProfileEnvelope;
} {
  const registry = loadProfileRegistry();
  const cleanName = name.trim() || `Estudiante ${registry.profiles.length + 1}`;
  if (registry.profiles.length >= profileContract.maxProfiles) {
    throw new Error(`El límite privado de la aplicación es de ${profileContract.maxProfiles} perfiles.`);
  }

  const now = new Date().toISOString();
  const newId = `perfil-${Date.now().toString(36)}`;
  const meta: LearnerProfileMeta = {
    id: newId,
    name: cleanName,
    createdAt: now,
    updatedAt: now,
    revision: 1,
    catalogVersion
  };

  const envelope: StoredProfileEnvelope = {
    contractVersion: profileContract.contractVersion,
    profileId: newId,
    profileName: cleanName,
    revision: 1,
    catalogVersion,
    savedAt: now,
    session: freshSession()
  };

  const storage = getStorage();
  if (storage) {
    storage.setItem(profileSessionStorageKey(newId), JSON.stringify(envelope));
  }

  const nextRegistry: ProfileRegistry = {
    ...registry,
    activeProfileId: newId,
    profiles: [...registry.profiles, meta]
  };
  saveProfileRegistry(nextRegistry);

  return { registry: nextRegistry, envelope };
}

export function switchActiveProfile(profileId: string): {
  registry: ProfileRegistry;
  envelope: StoredProfileEnvelope;
} {
  const registry = loadProfileRegistry();
  const target = registry.profiles.find((p) => p.id === profileId) ?? registry.profiles[0];
  const nextRegistry: ProfileRegistry = {
    ...registry,
    activeProfileId: target.id
  };
  saveProfileRegistry(nextRegistry);
  const envelope = loadProfileEnvelope(target.id);
  return { registry: nextRegistry, envelope };
}

export function renameLearnerProfile(profileId: string, newName: string): ProfileRegistry {
  const registry = loadProfileRegistry();
  const cleanName = newName.trim();
  if (!cleanName) return registry;

  const now = new Date().toISOString();
  const nextRegistry: ProfileRegistry = {
    ...registry,
    profiles: registry.profiles.map((p) =>
      p.id === profileId ? { ...p, name: cleanName, updatedAt: now } : p
    )
  };
  saveProfileRegistry(nextRegistry);

  const envelope = loadProfileEnvelope(profileId);
  const storage = getStorage();
  if (storage) {
    storage.setItem(
      profileSessionStorageKey(profileId),
      JSON.stringify({ ...envelope, profileName: cleanName })
    );
  }
  return nextRegistry;
}
