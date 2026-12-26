import contract from './profile-contract.json';
import { open, request, complete } from './profile-db';
import { decodeState, readProfileState, type ProfileState } from './profile-store';
import { limits, type LearningEvent } from '../../worker/protocol';
import { mergeReceivedEvents, sameEventValue, sessionEventDelta, SyncConflictError, type ReceivedEvent } from './sync-events';

const STORE = contract.stores;
export type SyncIdentity = { ownerId: string; email: string };
export type SyncBinding = SyncIdentity & { profileId: string; cursor: number; lastSyncAt?: string; requiresOnlineAuth?: true };
export type OutboxEntry = { key: [string, string]; profileId: string; ownerId: string; event: LearningEvent };
type StoredEvent = { key: [string, string]; ownerId: string; event: LearningEvent; cursor?: number };
const scope = (id: string) => IDBKeyRange.bound([id], [id, '\uffff']);

export async function readSyncBinding(profileId: string): Promise<SyncBinding | undefined> {
  const db = await open();
  try { return await request(db.transaction(STORE.syncBindings).objectStore(STORE.syncBindings).get(profileId)); }
  finally { db.close(); }
}

/** Persists revocation state without touching the profile, cursor, or outbox. */
export async function requireOnlineAuth(profileId: string, required: boolean): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction(STORE.syncBindings, 'readwrite');
    const done = complete(tx); void done.catch(() => undefined);
    const store = tx.objectStore(STORE.syncBindings);
    const binding = await request(store.get(profileId)) as SyncBinding | undefined;
    if (binding) {
      if (required) store.put({ ...binding, requiresOnlineAuth: true });
      else { const verified = { ...binding }; delete verified.requiresOnlineAuth; store.put(verified); }
    }
    await done;
  } finally { db.close(); }
}

/** Queue insertion shares the caller's profile transaction. No network or async hashing here. */
export async function queueEvents(tx: IDBTransaction, binding: SyncBinding, events: LearningEvent[]) {
  const stored = tx.objectStore(STORE.syncEvents), outbox = tx.objectStore(STORE.syncOutbox);
  for (const event of events) {
    const key: [string, string] = [binding.ownerId, event.id];
    const previous = await request(stored.get(key)) as StoredEvent | undefined;
    if (previous) {
      if (!sameEventValue(previous.event, event)) throw new SyncConflictError(`Conflicto de evento local: ${event.id}`);
      continue;
    }
    stored.add({ key, ownerId: binding.ownerId, event } satisfies StoredEvent);
    outbox.add({ key: [binding.profileId, event.id], profileId: binding.profileId, ownerId: binding.ownerId, event } satisfies OutboxEntry);
  }
}

/** Existing history is imported only after the user downloads its explicit backup. */
export async function bindProfile(profileId: string, identity: SyncIdentity, options: { importExisting: boolean; backupChecksum?: string }): Promise<ProfileState> {
  if (!/^[a-f0-9]{64}$/u.test(identity.ownerId) || !identity.email) throw new TypeError('Invalid verified identity');
  const previous = await readProfileState(profileId);
  const hasHistory = previous.session.attempts.length || previous.session.presentations?.length || previous.session.completed.length;
  if (hasHistory && (!options.importExisting || !/^[a-f0-9]{64}$/u.test(options.backupChecksum ?? ''))) throw new Error('Descarga una copia de este perfil y elige importarlo antes de vincularlo.');
  const now = new Date().toISOString();
  const events = await sessionEventDelta(profileId, undefined, previous.session, now);
  const db = await open();
  try {
    const tx = db.transaction([STORE.states, STORE.profiles, STORE.syncBindings, STORE.syncEvents, STORE.syncOutbox], 'readwrite');
    const done = complete(tx); void done.catch(() => undefined);
    try {
      const states = tx.objectStore(STORE.states), bindings = tx.objectStore(STORE.syncBindings);
      const [current, profile, allBindings] = await Promise.all([request(states.get(profileId)), request(tx.objectStore(STORE.profiles).get(profileId)), request(bindings.getAll())]) as [ProfileState, { archivedAt?: string }, SyncBinding[]];
      if (!profile || profile.archivedAt || !current || current.revision !== previous.revision) throw new Error('El perfil cambió; vuelve a comprobarlo antes de vincular.');
      const existing = allBindings.find(binding => binding.profileId === profileId);
      if (existing?.ownerId === identity.ownerId) { await done; return decodeState(current, profileId); }
      if (existing || allBindings.some(binding => binding.ownerId === identity.ownerId)) throw new Error('La cuenta o el perfil ya tiene otra vinculación. Selecciona su perfil; no se mezclaron datos.');
      const binding: SyncBinding = { ...identity, profileId, cursor: 0 };
      bindings.add(binding);
      await queueEvents(tx, binding, events);
      const next = { ...current, revision: current.revision + 1, updatedAt: now };
      states.put(next);
      await done;
      return decodeState(next, profileId);
    } catch (error) { try { tx.abort(); } catch (_err) { /* already aborted */ } throw error; }
  } finally { db.close(); }
}

export async function pendingEvents(profileId: string, ownerId: string): Promise<{ entries: OutboxEntry[]; count: number }> {
  const db = await open();
  try {
    const tx = db.transaction([STORE.syncBindings, STORE.syncOutbox]);
    const binding = await request(tx.objectStore(STORE.syncBindings).get(profileId)) as SyncBinding | undefined;
    if (binding?.ownerId !== ownerId) throw new Error('La identidad no corresponde a este perfil.');
    const outbox = tx.objectStore(STORE.syncOutbox), range = scope(profileId);
    const [entries, count] = await Promise.all([request(outbox.getAll(range, limits.maxBatchEvents)), request(outbox.count(range))]);
    return { entries, count };
  } finally { db.close(); }
}

export async function acknowledgeEvents(profileId: string, ownerId: string, acknowledged: OutboxEntry[]): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction([STORE.syncBindings, STORE.syncOutbox], 'readwrite');
    const done = complete(tx); void done.catch(() => undefined);
    try {
      const binding = await request(tx.objectStore(STORE.syncBindings).get(profileId)) as SyncBinding | undefined;
      if (binding?.ownerId !== ownerId) throw new Error('La identidad cambió antes de confirmar el envío.');
      const outbox = tx.objectStore(STORE.syncOutbox);
      for (const entry of acknowledged) {
        const current = await request(outbox.get(entry.key)) as OutboxEntry | undefined;
        if (current && (current.ownerId !== ownerId || !sameEventValue(current.event, entry.event))) throw new SyncConflictError('La confirmación no corresponde al evento pendiente.');
        outbox.delete(entry.key);
      }
      await done;
    } catch (error) { try { tx.abort(); } catch (_err) { /* already aborted */ } throw error; }
  } finally { db.close(); }
}

/** Page cursor, received events and merged Session commit together, or none do. */
export async function applyRemotePage(profileId: string, ownerId: string, after: number, events: ReceivedEvent[], nextCursor: number): Promise<ProfileState> {
  const previous = await readProfileState(profileId);
  if (events.length > limits.pageSize || !Number.isSafeInteger(nextCursor) || nextCursor < after ||
      (events.length ? events[0].cursor <= after || events.at(-1)!.cursor !== nextCursor : nextCursor !== after)) throw new TypeError('Invalid remote page cursor');
  const session = await mergeReceivedEvents(previous.session, events);
  const db = await open();
  try {
    const tx = db.transaction([STORE.states, STORE.syncBindings, STORE.syncEvents, STORE.syncOutbox], 'readwrite');
    const done = complete(tx); void done.catch(() => undefined);
    try {
      const states = tx.objectStore(STORE.states), bindings = tx.objectStore(STORE.syncBindings);
      const [current, binding] = await Promise.all([request(states.get(profileId)), request(bindings.get(profileId))]) as [ProfileState, SyncBinding | undefined];
      if (binding?.ownerId !== ownerId || binding.cursor !== after || current?.revision !== previous.revision) throw new Error('El perfil o cursor cambió durante la sincronización; reintenta.');
      const store = tx.objectStore(STORE.syncEvents), outbox = tx.objectStore(STORE.syncOutbox);
      for (const event of events) {
        const wire: LearningEvent = { id: event.id, type: event.type, occurredAt: event.occurredAt, payload: event.payload };
        const key: [string, string] = [ownerId, event.id];
        const existing = await request(store.get(key)) as StoredEvent | undefined;
        if (existing && !sameEventValue(existing.event, wire)) throw new SyncConflictError(`Conflicto remoto: ${event.id}`);
        store.put({ key, ownerId, event: wire, cursor: event.cursor } satisfies StoredEvent);
        outbox.delete([profileId, event.id]);
      }
      const now = new Date().toISOString();
      const next = { ...current, session, revision: current.revision + 1, updatedAt: now };
      states.put(next); bindings.put({ ...binding, cursor: nextCursor, lastSyncAt: now });
      await done;
      return decodeState(next, profileId);
    } catch (error) { try { tx.abort(); } catch (_err) { /* already aborted */ } throw error; }
  } finally { db.close(); }
}
