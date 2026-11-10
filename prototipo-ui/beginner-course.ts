export * from '../src/course/catalog';
export * from '../src/course/session';

import { decodeSession, freshSession, type Session } from '../src/course/session';
import { loadProfileEnvelope, loadProfileRegistry } from '../src/learning/profile-store';

export const storageKey = 'shirube.ui.beginner.v1';

export function loadSession(): Session {
  try {
    const registry = loadProfileRegistry();
    const envelope = loadProfileEnvelope(registry.activeProfileId);
    return envelope.session;
  } catch {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        try {
          return decodeSession(JSON.parse(raw));
        } catch {
          return freshSession();
        }
      }
    }
    return freshSession();
  }
}
