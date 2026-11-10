import { catalogVersion } from '../course/catalog';
import { decodeSession } from '../course/session';
import {
  loadProfileEnvelope,
  loadProfileRegistry,
  saveProfileSession,
  type StoredProfileEnvelope
} from './profile-store';

export interface ProfileBackupBundle {
  schema: 'shirube.profile-backup.v2';
  exportedAt: string;
  catalogVersion: string;
  envelope: StoredProfileEnvelope;
}

export function exportProfileBackupJson(profileId?: string): string {
  const registry = loadProfileRegistry();
  const targetId = profileId ?? registry.activeProfileId;
  const envelope = loadProfileEnvelope(targetId);

  const bundle: ProfileBackupBundle = {
    schema: 'shirube.profile-backup.v2',
    exportedAt: new Date().toISOString(),
    catalogVersion,
    envelope
  };

  return JSON.stringify(bundle, null, 2);
}

export function importProfileBackupJson(
  rawJson: string,
  targetProfileId?: string
): {
  envelope: StoredProfileEnvelope;
  importedAttemptsCount: number;
} {
  const parsed = JSON.parse(rawJson) as Partial<ProfileBackupBundle> & Partial<StoredProfileEnvelope>;
  const rawSession = parsed.envelope?.session ?? parsed.session ?? parsed;
  const decoded = decodeSession(rawSession);

  const registry = loadProfileRegistry();
  const profileId = targetProfileId ?? registry.activeProfileId;
  const current = loadProfileEnvelope(profileId);

  // Merge attempts and presentations without losing history
  const attemptMap = new Map(current.session.attempts.map((a) => [a.id, a]));
  for (const att of decoded.attempts) {
    attemptMap.set(att.id, att);
  }

  const presentationMap = new Map(current.session.presentations.map((p) => [p.id, p]));
  for (const pres of decoded.presentations) {
    presentationMap.set(pres.id, pres);
  }

  const completedLessonIds = Array.from(
    new Set([...current.session.completedLessonIds, ...decoded.completedLessonIds])
  );

  const mergedSession = {
    ...decoded,
    attempts: Array.from(attemptMap.values()),
    presentations: Array.from(presentationMap.values()),
    completedLessonIds,
    checkpoints: {
      ...current.session.checkpoints,
      ...decoded.checkpoints
    }
  };

  const saved = saveProfileSession(profileId, mergedSession, { allowReset: true });
  return {
    envelope: saved,
    importedAttemptsCount: saved.session.attempts.length
  };
}
