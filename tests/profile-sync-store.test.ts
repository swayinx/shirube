import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb';
import contract from '../src/learning/profile-contract.json';
import { open, request, complete } from '../src/learning/profile-db';
import { createProfile, readProfileState, saveProfileState } from '../src/learning/profile-store';
import { applyRemotePage, bindProfile, pendingEvents, readSyncBinding, requireOnlineAuth } from '../src/learning/profile-sync-store';
import { sessionEventDelta } from '../src/learning/sync-events';
import { lessons } from '../src/course/catalog-runtime';
import type { Attempt } from '../src/course/session';

const identity = { ownerId: 'a'.repeat(64), email: 'person@example.invalid' };
const lesson = lessons.find(value => value.id === 'demo.vowels')!;
const task = lesson.tasks.find(value => value.mode === 'independent')!;
const attempt: Attempt = { id: 'offline-attempt', at: '2026-10-24T06:00:00.000Z', lessonId: lesson.id,
  taskId: task.id, itemId: task.itemId, objectiveId: task.objectiveId, kind: task.kind, mode: task.mode,
  answer: 'a', outcome: 'correct', assisted: false, correction: false, round: 0 };

beforeEach(() => { globalThis.indexedDB = new IDBFactory(); globalThis.IDBKeyRange = IDBKeyRange; });
async function bound() {
  const profile = await createProfile('QA');
  const state = await bindProfile(profile.id, identity, {importExisting:false});
  return { profile, state };
}

describe('durable profile sync store', () => {
  it('commits session and outbox together and keeps them after reopening', async () => {
    const {profile,state} = await bound();
    const saved = await saveProfileState({...state,session:{...state.session,attempts:[attempt]}},state.revision);
    expect((await readProfileState(profile.id)).session.attempts).toEqual([attempt]);
    const pending = await pendingEvents(profile.id, identity.ownerId);
    expect(pending.count).toBe(1);
    expect(pending.entries[0].event.payload.record).toEqual(attempt);
    await expect(saveProfileState({...saved,session:{...saved.session,attempts:[attempt,{...attempt,id:'other'}]}},state.revision)).rejects.toThrow('Otra pestaña');
    expect((await pendingEvents(profile.id,identity.ownerId)).count).toBe(1);
  });

  it('rolls back the session when the event conflicts', async () => {
    const {profile,state} = await bound();
    const [event] = await sessionEventDelta(profile.id,undefined,{...state.session,attempts:[attempt]},attempt.at);
    const db = await open();
    const tx = db.transaction(contract.stores.syncEvents,'readwrite'), done = complete(tx);
    tx.objectStore(contract.stores.syncEvents).add({key:[identity.ownerId,event.id],ownerId:identity.ownerId,event:{...event,occurredAt:'2026-10-23T00:00:00.000Z'}});
    await done; db.close();
    await expect(saveProfileState({...state,session:{...state.session,attempts:[attempt]}},state.revision)).rejects.toThrow('Conflicto');
    expect((await readProfileState(profile.id)).revision).toBe(state.revision);
    expect((await readProfileState(profile.id)).session.attempts).toEqual([]);
    expect((await pendingEvents(profile.id,identity.ownerId)).count).toBe(0);
  });

  it('requires explicit backed-up import and prevents identity/profile mixing', async () => {
    const profile = await createProfile('Local');
    const initial = await readProfileState(profile.id);
    await saveProfileState({...initial,session:{...initial.session,attempts:[attempt]}},initial.revision);
    await expect(bindProfile(profile.id,identity,{importExisting:false})).rejects.toThrow('copia');
    const linked = await bindProfile(profile.id,identity,{importExisting:true,backupChecksum:'b'.repeat(64)});
    expect((await pendingEvents(profile.id,identity.ownerId)).count).toBe(1);
    expect((await bindProfile(profile.id,identity,{importExisting:true,backupChecksum:'b'.repeat(64)})).revision).toBe(linked.revision);
    const other = await createProfile('Other');
    await expect(bindProfile(other.id,identity,{importExisting:false})).rejects.toThrow('otra vinculación');
    await expect(pendingEvents(profile.id,'c'.repeat(64))).rejects.toThrow('identidad');
  });

  it('aborts queued events too when the state write fails with quota', async () => {
    const {profile,state} = await bound();
    const original = IDBObjectStore.prototype.put;
    const failure = vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this: IDBObjectStore,...args: Parameters<IDBObjectStore['put']>) {
      if(this.name===contract.stores.states)throw new DOMException('Synthetic quota failure','QuotaExceededError');
      return original.apply(this,args);
    });
    try { await expect(saveProfileState({...state,session:{...state.session,attempts:[attempt]}},state.revision)).rejects.toThrow('quota'); }
    finally { failure.mockRestore(); }
    expect((await readProfileState(profile.id)).session.attempts).toEqual([]);
    expect((await pendingEvents(profile.id,identity.ownerId)).count).toBe(0);
  });

  it('atomically merges a remote receipt, confirms a lost POST response and preserves drafts', async () => {
    const {profile,state} = await bound();
    const saved = await saveProfileState({...state,session:{...state.session,answer:'local draft',attempts:[attempt]}},state.revision);
    const pending = await pendingEvents(profile.id,identity.ownerId);
    const receipt = {...pending.entries[0].event,cursor:3,receivedAt:attempt.at};
    const merged = await applyRemotePage(profile.id,identity.ownerId,0,[receipt],3);
    expect(merged.session.attempts).toEqual(saved.session.attempts);
    expect(merged.session.answer).toBe('local draft');
    expect(merged.session.syncAttemptOrder).toEqual([attempt.id]);
    expect((await pendingEvents(profile.id,identity.ownerId)).count).toBe(0);
    expect((await readSyncBinding(profile.id))?.cursor).toBe(3);
    await expect(applyRemotePage(profile.id,identity.ownerId,0,[receipt],3)).rejects.toThrow('cursor cambió');
    expect((await readProfileState(profile.id)).revision).toBe(merged.revision);
  });

  it('persists revoked online authorization without deleting the binding or pending events', async () => {
    const {profile,state} = await bound();
    await saveProfileState({...state,session:{...state.session,attempts:[attempt]}},state.revision);
    await requireOnlineAuth(profile.id,true);
    expect((await readSyncBinding(profile.id))?.requiresOnlineAuth).toBe(true);
    expect((await pendingEvents(profile.id,identity.ownerId)).count).toBe(1);
    await requireOnlineAuth(profile.id,false);
    expect((await readSyncBinding(profile.id))?.requiresOnlineAuth).toBeUndefined();
    expect((await pendingEvents(profile.id,identity.ownerId)).count).toBe(1);
  });

  it('upgrades a version-1 database without losing existing metadata', async () => {
    const first = await new Promise<IDBDatabase>((resolve,reject)=>{
      const opened=indexedDB.open(contract.database,1);
      opened.onupgradeneeded=()=>opened.result.createObjectStore(contract.stores.metadata,{keyPath:'key'});
      opened.onsuccess=()=>resolve(opened.result);opened.onerror=()=>reject(opened.error);
    });
    const tx=first.transaction(contract.stores.metadata,'readwrite'),done=complete(tx);
    tx.objectStore(contract.stores.metadata).put({key:'existing',value:'preserved'});await done;first.close();
    const upgraded=await open();
    expect(upgraded.version).toBe(2);
    expect(await request(upgraded.transaction(contract.stores.metadata).objectStore(contract.stores.metadata).get('existing'))).toEqual({key:'existing',value:'preserved'});
    expect(upgraded.objectStoreNames.contains(contract.stores.syncOutbox)).toBe(true);upgraded.close();
  });
});
