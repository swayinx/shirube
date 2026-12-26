import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import 'fake-indexeddb/auto';

globalThis.crypto ??= webcrypto as unknown as Crypto;
const entries = new Map<string, string>();
globalThis.localStorage = {
  get length() { return entries.size; },
  clear: () => { entries.clear(); },
  key: (index: number) => [...entries.keys()][index] ?? null,
  getItem: (key: string) => entries.has(key) ? (entries.get(key) ?? null) : null,
  setItem: (key: string, value: string) => { entries.set(key, String(value)); },
  removeItem: (key: string) => { entries.delete(key); },
};
const root = fileURLToPath(new URL('..', import.meta.url));
const cacheDir = await mkdtemp(join(tmpdir(), 'shirube-check-profiles-'));
const server = await createServer({ configFile: false, root, cacheDir, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const realDeleteDatabase = indexedDB.deleteDatabase.bind(indexedDB);
const clearDb = name => new Promise((resolve, reject) => { const r = realDeleteDatabase(name); r.onsuccess = resolve; r.onerror = () => reject(r.error); });
const putPilot = value => new Promise<void>((resolve, reject) => {
  const r = indexedDB.open('shirube-local-p1', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('state');
  r.onerror = () => reject(r.error);
  r.onsuccess = () => { const db = r.result, tx = db.transaction('state', 'readwrite'); tx.objectStore('state').put(value, 'pilot'); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error); };
});
const profileCount = async store => (await store.bootstrap()).profiles.length;
const putCorruptState = (profileId, value) => new Promise<void>((resolve, reject) => { const r = indexedDB.open('shirube-profiles-v1'); r.onerror = () => reject(r.error); r.onsuccess = () => { const db = r.result, tx = db.transaction('states', 'readwrite'); tx.objectStore('states').put({ profileId, ...value }); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error); }; });
try {
  const store = await server.ssrLoadModule('/src/learning/profile-store.ts');
  const backups = await server.ssrLoadModule('/src/learning/profile-backup.ts');
  const sessionModule = await server.ssrLoadModule('/src/course/session.ts');
  const course = await server.ssrLoadModule('/src/course/catalog.ts');
  const runtime = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  await clearDb('shirube-profiles-v1'); await clearDb('shirube-local-p1');
  let productionDeleteCalls = 0;
  indexedDB.deleteDatabase = (...args) => { productionDeleteCalls++; return realDeleteDatabase(...args); };
  const legacy = { ...sessionModule.freshSession(), started: true }; delete legacy.presentations;
  const rawLegacy = JSON.stringify(legacy);
  localStorage.setItem('shirube.ui.beginner.v1', rawLegacy);
  await putPilot({ revision: 9, events: [{ id: 'pilot-only', at: '2025-01-02T03:04:05.000Z' }] });
  const first = await store.bootstrap();
  assert.deepEqual(first.state.session, legacy);
  assert.equal(Object.hasOwn(first.state.session, 'presentations'), false);
  assert.equal(localStorage.getItem('shirube.ui.beginner.v1'), rawLegacy);
  assert.equal(first.state.session.attempts.length, 0);
  const legacyBackup = await backups.exportProfileBackup(first.activeProfileId);
  const legacyRestored = await backups.restoreProfileBackup(legacyBackup);
  assert.equal(Object.hasOwn(legacyRestored.state.session, 'presentations'), false);
  const legacyUpdate = await store.saveProfileState({ ...first.state, session: { ...first.state.session, started: true } }, 0);
  assert.equal(Object.hasOwn(legacyUpdate.session, 'presentations'), false);
  localStorage.setItem('shirube.ui.beginner.v1', '{changed-after-migration');
  assert.deepEqual((await store.bootstrap()).notices, []);
  const sources = await store.listProfileSources(first.activeProfileId);
  assert.equal(sources.find(s => s.kind === 'legacy-local-storage').raw, rawLegacy);
  assert.equal(sources.find(s => s.kind === 'pilot-indexeddb').status, 'pending-correspondence');
  const other = await store.createProfile('Otra persona');
  const clean = await store.readProfileState(other.id);
  assert.equal(clean.session.started, false);
  const vowelLesson = course.lessons.find(lesson => lesson.id === 'demo.vowels');
  const vowelTask = vowelLesson.tasks.find(task => task.itemId === 'kana.a' && task.kind === 'reading' && task.mode === 'independent');
  const vowelAttempt = sessionModule.recordAnswer({ ...sessionModule.freshSession(), lessonIndex: runtime.lessonIndexById.get(vowelLesson.id), phase: 'practice', taskIndex: vowelLesson.tasks.indexOf(vowelTask), answer: 'a' }).attempts.at(-1);
  const mismatchedSession = { ...sessionModule.freshSession(), attempts: [{ ...vowelAttempt, objectiveId: 'obj.word.ie.written-form-production' }] };
  assert.throws(() => sessionModule.decodeSession(mismatchedSession), /Invalid demo state/);
  await assert.rejects(store.saveProfileState({ ...clean, session: mismatchedSession }, clean.revision), /Invalid demo state/);
  await assert.rejects(backups.encodeProfileBackup(await store.readProfile(other.id), { ...clean, session: mismatchedSession }), /Invalid demo state/);
  assert.equal((await store.readProfileState(other.id)).revision, clean.revision);
  const task = course.lessons[0].tasks[0];
  const event = { id: 'event-1', at: '2026-10-15T12:00:00.000Z', lessonId: course.lessons[0].id, taskId: task.id, itemId: task.itemId, kind: task.kind, mode: task.mode, answer: 'a', outcome: 'correct', assisted: true, correction: false, round: 0, extra: { x: 1 } };
  const presented = sessionModule.beginLessonPractice(clean.session);
  assert.equal(presented.presentations.length, 1);
  presented.presentations[0].extra = { x: 1 };
  const saved = await store.saveProfileState({ ...clean, session: { ...presented, attempts: [event] } }, 0);
  assert.equal(saved.revision, 1);
  assert.equal(Object.hasOwn(saved.session.attempts[0], 'objectiveId'), false);
  presented.presentations[0].extra.x = 2;
  assert.equal(saved.session.presentations[0].extra.x, 1);
  const event2 = { ...event, id: 'event-2', at: '2026-10-15T12:00:01.000Z', extra: { x: 1 } };
  event.extra.x = 2;
  assert.equal(Object.isFrozen(event), false);
  assert.equal(Object.isFrozen(event.extra), false);
  await assert.rejects(store.saveProfileState({ ...saved, session: { ...saved.session, attempts: [event, event2] } }, 1), /no puede borrar/);
  const nextLessonIndex = course.lessons.findIndex(lesson => lesson.id !== course.lessons[0].id && !lesson.review);
  const secondPresented = sessionModule.beginLessonPractice({ ...saved.session, phase: 'intro', lessonIndex: nextLessonIndex, taskIndex: 0, feedback: null });
  const appended = await store.saveProfileState({ ...saved, session: { ...secondPresented, attempts: [saved.session.attempts[0], event2], taskIndex: 1 } }, 1);
  assert.equal(appended.revision, 2);
  assert.equal(appended.session.attempts[0].extra.x, 1);
  assert.equal(appended.session.presentations.length, 2);
  await assert.rejects(store.saveProfileState({ ...appended, session: { ...appended.session, attempts: [event] } }, 2), /no puede borrar/);
  await assert.rejects(store.saveProfileState({ ...appended, session: { ...appended.session, attempts: [{ ...event, answer: 'mutado' }, event2] } }, 2), /no puede borrar/);
  await assert.rejects(store.saveProfileState({ ...appended, session: { ...appended.session, presentations: appended.session.presentations.slice(0, 1) } }, 2), /no puede borrar/);
  await assert.rejects(store.saveProfileState({ ...appended, session: { ...appended.session, presentations: appended.session.presentations.map((item, index) => index ? item : { ...item, at: '2000-01-01T00:00:00.000Z' }) } }, 2), /no puede borrar/);
  const presentationsKept = await store.saveProfileState({ ...appended, session: { ...appended.session, taskIndex: 2 } }, 2);
  assert.deepEqual(presentationsKept.session.presentations, appended.session.presentations);
  await assert.rejects(store.saveProfileState({ ...clean, session: { ...clean.session, started: false } }, 0), /Otra pestaña cambió/);
  const persistedOther = await store.readProfileState(other.id);
  assert.equal(persistedOther.revision, 3); assert.deepEqual(persistedOther.session.attempts, [saved.session.attempts[0], event2]);
  assert.deepEqual(persistedOther.session.presentations, appended.session.presentations);

  const immutableBase = await store.readProfileState(first.activeProfileId);
  const firstPractice = { ...sessionModule.freshSession(), started: true, lessonIndex: runtime.lessonIndexById.get(vowelLesson.id), phase: 'practice', taskIndex: vowelLesson.tasks.indexOf(vowelTask), answer: 'a' };
  const firstConfirmed = await store.saveProfileState({ ...immutableBase, session: sessionModule.recordAnswer(firstPractice) }, immutableBase.revision);
  assert.ok(Object.isFrozen(firstConfirmed.session.attempts) && Object.isFrozen(firstConfirmed.session.attempts[0]));
  assert.throws(() => { firstConfirmed.session.attempts[0].answer = 'prefijo confirmado alterado'; }, TypeError);
  assert.equal(firstConfirmed.session.attempts[0].answer, 'a');
  let nextPractice = sessionModule.nextTask(firstConfirmed.session);
  nextPractice = sessionModule.recordAnswer({ ...nextPractice, answer: 'respuesta' });
  if (nextPractice.pendingLatin === undefined) delete nextPractice.pendingLatin;
  assert.equal(sessionModule.attemptListExtends(firstConfirmed.session.attempts, nextPractice.attempts), true);
  await assert.rejects(store.saveProfileState({ ...firstConfirmed, session: nextPractice }, firstConfirmed.revision - 1), /Otra pestaña cambió/);
  assert.equal((await store.readProfileState(first.activeProfileId)).revision, firstConfirmed.revision);
  const secondConfirmed = await store.saveProfileState({ ...firstConfirmed, session: nextPractice }, firstConfirmed.revision);
  assert.equal(secondConfirmed.revision, firstConfirmed.revision + 1);
  assert.equal(secondConfirmed.session.attempts[0].answer, 'a');

  assert.equal((await store.readProfileState(first.activeProfileId)).session.started, true);
  const firstCheckpoint=sessionModule.openLesson({...persistedOther.session,answer:'いk',pendingLatin:{start:1,text:'k'},helpUsed:true,correctionUsed:true},'demo.k-row');
  const explanationProgress=sessionModule.advanceTeaching(firstCheckpoint);
  let checkpointSession=sessionModule.openLesson(explanationProgress,course.lessons[nextLessonIndex].id);
  const reviewBank=course.lessons.find(lesson=>lesson.reviewForUnitId);
  const reviewTasks=reviewBank.tasks.slice(0,2).map(task=>task.id).reverse();
  const reviewProgress=sessionModule.beginLessonPractice(sessionModule.openLesson(checkpointSession,reviewBank.id,{reviewTaskIds:reviewTasks}));
  checkpointSession=sessionModule.openLesson({...reviewProgress,answer:'a',helpUsed:true},course.lessons[nextLessonIndex].id);
  await store.saveProfileState({...persistedOther,session:checkpointSession},persistedOther.revision);
  const committedState = await store.readProfileState(other.id);
  const profileInfo = await store.readProfile(other.id);
  const draftState = { ...committedState, session: { ...committedState.session, taskIndex: 1 } };
  const draftBackup = JSON.parse(await backups.encodeProfileBackup(profileInfo, draftState, { origin: 'draft', committedRevision: committedState.revision }));
  assert.equal(draftBackup.payload.snapshotStatus.origin, 'draft');
  assert.equal(draftBackup.payload.snapshotStatus.committedRevision, committedState.revision);
  await assert.rejects(backups.encodeProfileBackup(profileInfo, draftState, { origin: 'committed' }), /no coincide con el guardado confirmado/);
  const backup = await backups.exportProfileBackup(other.id);
  const restored = await backups.restoreProfileBackup(backup);
  const again = await backups.restoreProfileBackup(backup);
  assert.equal(restored.unchanged, false); assert.equal(again.unchanged, true); assert.equal(again.profile.id, restored.profile.id);
  assert.equal(Object.hasOwn(restored.state.session.attempts[0], 'objectiveId'), false);
  assert.deepEqual(restored.state.session.attempts, committedState.session.attempts);
  assert.deepEqual(restored.state.session.presentations, committedState.session.presentations);
  assert.deepEqual(restored.state.session.pausedActivities,committedState.session.pausedActivities);
  const reviewRestored=sessionModule.openLesson(restored.state.session,reviewBank.id);
  assert.deepEqual(reviewRestored.reviewTaskIds,reviewTasks);
  assert.deepEqual(sessionModule.activeLesson(reviewRestored).tasks.map(task=>task.id),reviewTasks);
  assert.equal(reviewRestored.answer,'a');assert.equal(reviewRestored.helpUsed,true);
  const resumedCheckpoint=sessionModule.openLesson(restored.state.session,course.lessons[nextLessonIndex].id);
  assert.equal(resumedCheckpoint.answer,'いk');assert.deepEqual(resumedCheckpoint.pendingLatin,{start:1,text:'k'});
  assert.equal(resumedCheckpoint.helpUsed,true);assert.equal(resumedCheckpoint.correctionUsed,true);
  const explanationRestored=sessionModule.openLesson(restored.state.session,'demo.k-row');
  assert.equal(explanationRestored.introStepId,explanationProgress.introStepId);
  assert.deepEqual(explanationRestored.viewedTeachingStepIds,explanationProgress.viewedTeachingStepIds);
  const countBeforeBad = await profileCount(store);
  const tampered = JSON.parse(backup); tampered.payload.profile.name = 'Cambio';
  await assert.rejects(backups.restoreProfileBackup(JSON.stringify(tampered)), /checksum SHA-256/);
  assert.equal(await profileCount(store), countBeforeBad);
  await store.createProfile('Tres');
  await assert.rejects(store.createProfile('Cuatro'), /hasta 5 perfiles/);
  assert.equal(await profileCount(store), 5);
  const archivedBefore = await store.readProfileState(first.activeProfileId);
  const sourcesBeforeArchive = JSON.stringify(await store.listProfileSources(first.activeProfileId));
  const archivedProfile = await store.archiveProfile(first.activeProfileId, archivedBefore.revision);
  assert(Number.isFinite(Date.parse(archivedProfile.archivedAt)));
  const archivedBootstrap = await store.bootstrap();
  assert(archivedBootstrap.archivedProfiles.some(profile => profile.id === first.activeProfileId));
  assert(!archivedBootstrap.profiles.some(profile => profile.id === first.activeProfileId));
  assert.notEqual(archivedBootstrap.activeProfileId, first.activeProfileId);
  const archivedState = await store.readProfileState(first.activeProfileId);
  assert.equal(archivedState.revision, archivedBefore.revision + 1);
  assert.deepEqual(archivedState.session, archivedBefore.session);
  assert.equal(JSON.stringify(await store.listProfileSources(first.activeProfileId)), sourcesBeforeArchive);
  const archivedRescue = JSON.parse(await store.exportRawRecovery());
  const rawStores = archivedRescue.sources.profileDatabase.stores;
  assert.deepEqual(rawStores.states.entries.find(entry => entry.key === first.activeProfileId).value.session, archivedBefore.session);
  assert.equal(JSON.stringify(rawStores.sources.entries.filter(entry => entry.value.profileId === first.activeProfileId).map(entry => entry.value).sort((a, b) => a.id.localeCompare(b.id))), sourcesBeforeArchive);
  await assert.rejects(store.selectProfile(first.activeProfileId), /archivado/);
  await assert.rejects(store.saveProfileState({ ...archivedState, session: { ...archivedState.session } }, archivedState.revision), /archivado/);
  await assert.rejects(store.unarchiveProfile(first.activeProfileId, archivedBefore.revision), /Otra pestaña cambió/);
  await store.createProfile('Cuatro');
  await assert.rejects(store.unarchiveProfile(first.activeProfileId, archivedState.revision), /hasta 5 perfiles activos/);
  const legacyRestoreState = await store.readProfileState(legacyRestored.profile.id);
  await store.archiveProfile(legacyRestored.profile.id, legacyRestoreState.revision);
  const archivedBackup = await backups.exportProfileBackup(first.activeProfileId);
  const archivedRestored = await backups.restoreProfileBackup(archivedBackup);
  assert.equal(archivedRestored.profile.archivedAt, undefined, 'un backup archivado se restaura como perfil activo nuevo');
  assert.deepEqual(archivedRestored.state.session, archivedBefore.session);
  assert.equal((await store.bootstrap()).profiles.length, 5);
  const importedState = await store.readProfileState(archivedRestored.profile.id);
  await store.archiveProfile(archivedRestored.profile.id, importedState.revision);
  const onceAgain = await backups.restoreProfileBackup(archivedBackup);
  assert.equal(onceAgain.profile.id, archivedRestored.profile.id);
  assert.equal(onceAgain.profile.archivedAt, undefined, 'la importación idempotente reactiva su destino archivado');
  assert.deepEqual(onceAgain.state.session, archivedRestored.state.session);
  await assert.rejects(store.unarchiveProfile(first.activeProfileId, (await store.readProfileState(first.activeProfileId)).revision), /hasta 5 perfiles activos/);
  assert.equal(store.profileLimits.maxSessionBytes, 32 * 1024 * 1024);
  assert.equal(store.profileLimits.maxBackupBytes, 64 * 1024 * 1024);
  const largeBase = await store.readProfileState(other.id);
  const largePrefix = largeBase.session.attempts;
  const largeAttempts = Array.from({ length: 20_000 }, (_, index) => ({
    ...event,
    id: `large-profile-attempt-${String(index).padStart(5, '0')}`,
    at: '2026-10-20T12:00:00.000Z',
  }));
  const {
    pendingLatin: _pendingLatin, introStepId: _introStepId, viewedTeachingStepIds: _viewedTeachingStepIds,
    reviewTaskIds: _reviewTaskIds, ...largeBaseSession
  } = largeBase.session;
  const largeSession = {
    ...largeBaseSession,
    started: true, lessonIndex: 0, phase: 'intro', taskIndex: 0, answer: '',
    feedback: null,
    attempts: [...largePrefix, ...largeAttempts],
  };
  const largeBytes = new TextEncoder().encode(JSON.stringify(largeSession)).byteLength;
  assert(largeBytes < store.profileLimits.maxSessionBytes, `20.000 intentos deben caber sin truncarse (${largeBytes} B).`);
  const largeSaved = await store.saveProfileState({ ...largeBase, session: largeSession }, largeBase.revision);
  const largeRestored = await store.readProfileState(other.id);
  assert.equal(largeRestored.session.attempts.length, largePrefix.length + 20_000);
  assert.deepEqual(largeRestored.session, largeSession, 'IndexedDB restaura intacto el estado completo de 20.000 intentos.');
  assert.equal(largeSaved.revision, largeBase.revision + 1);
  const largeBackup = await backups.exportProfileBackup(other.id);
  assert(new TextEncoder().encode(largeBackup).byteLength < store.profileLimits.maxBackupBytes);
  const backupSlot = (await store.bootstrap()).profiles.find(profile => profile.id !== other.id);
  assert(backupSlot, 'Se conserva espacio para comprobar la restauración del backup grande.');
  const backupSlotState = await store.readProfileState(backupSlot.id);
  await store.archiveProfile(backupSlot.id, backupSlotState.revision);
  const largeBackupRestored = await backups.restoreProfileBackup(largeBackup);
  assert.equal(largeBackupRestored.state.session.attempts.length, largePrefix.length + 20_000);
  assert.deepEqual(largeBackupRestored.state.session, largeSession, 'El backup transporta y restaura todos los eventos sin truncarlos.');
  await clearDb('shirube-profiles-v1'); await clearDb('shirube-local-p1');
  const databasesMethod = indexedDB.databases; indexedDB.databases = undefined as unknown as typeof indexedDB.databases;
  const invalidRaw = '{ "version": 999, no-valid-json';
  localStorage.setItem('shirube.ui.beginner.v1', invalidRaw);
  const beforeProbe = await store.exportRawRecovery();
  assert.equal(JSON.parse(beforeProbe).sources.pilotDatabase.status, 'absent');
  assert(!(await databasesMethod.call(indexedDB)).some(db => db.name === 'shirube-local-p1'));
  const realOpen = indexedDB.open.bind(indexedDB);
  let racedCreation = false;
  indexedDB.open = (name, ...args) => {
    const request = realOpen(name, ...args);
    if (name === 'shirube-local-p1' && args.length === 0 && !racedCreation) {
      request.addEventListener('error', () => {
        setTimeout(() => {
          if (!racedCreation) { racedCreation = true; void putPilot({ revision: 77, events: [{ id: 'raced-pilot' }] }); }
        }, 0);
      });
    }
    return request;
  };
  const invalid = await store.bootstrap();
  await new Promise(resolve => setTimeout(resolve, 10));
  indexedDB.open = realOpen;
  assert.equal(invalid.state.session.attempts.length, 0);
  assert.equal(localStorage.getItem('shirube.ui.beginner.v1'), invalidRaw);
  assert.equal((await store.listProfileSources(invalid.activeProfileId)).find(s => s.kind === 'legacy-local-storage').raw, invalidRaw);
  assert(invalid.notices.some(n => n.includes('texto exacto quedó archivado')));
  const pilotArchive = (await store.listProfileSources(invalid.activeProfileId)).find(s => s.kind === 'pilot-indexeddb');
  assert.equal(pilotArchive.status, 'absent');
  assert(pilotArchive.detail.includes('cuando se inició el sondeo'));
  assert(racedCreation, 'el fixture debe crear el piloto desde otra conexión tras abortar el sondeo');
  assert.equal((await new Promise((resolve, reject) => {
    const r = realOpen('shirube-local-p1'); r.onerror = () => reject(r.error); r.onsuccess = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('state')) { db.close(); resolve(undefined); return; }
      const tx = db.transaction('state'); const get = tx.objectStore('state').get('pilot');
      get.onsuccess = () => { const value = get.result; db.close(); resolve(value?.events?.[0]?.id); };
      get.onerror = () => { db.close(); reject(get.error); };
    };
  })), 'raced-pilot');
  indexedDB.databases = databasesMethod;
  const rawCorruption = { broken: 'fixture-corruption', data: [1, 'kept'] };
  await putCorruptState(invalid.activeProfileId, rawCorruption);
  indexedDB.databases = undefined as unknown as typeof indexedDB.databases;
  const recovery = JSON.parse(await store.exportRawRecovery());
  indexedDB.databases = databasesMethod;
  const statesCapture = recovery.sources.profileDatabase.stores.states.entries.find(entry => entry.key === invalid.activeProfileId);
  assert.deepEqual(statesCapture.value, { profileId: invalid.activeProfileId, ...rawCorruption });
  assert.equal(recovery.validated, false); assert.equal(recovery.automaticRestore, false);
  assert.equal(recovery.sources.legacyUiLocalStorage.raw, invalidRaw);
  assert.equal(recovery.sources.pilotDatabase.status, 'captured');
  assert.equal(recovery.sources.pilotDatabase.stores.state.entries.find(entry => entry.key === 'pilot').value.events[0].id, 'raced-pilot');
  assert.equal(productionDeleteCalls, 0, 'el código productivo no debe llamar deleteDatabase');
  console.log('OK: migración exacta de sesión legacy sin presentations, backup roundtrip con/sin presentaciones y 20.000 intentos, checkpoints/buffer/ayudas, append-only, piloto race preservado sin borrado productivo, aislamiento, conflicto, checksum, límite 5 y rescate raw.');
} finally { await server.close(); await rm(cacheDir, { recursive: true, force: true }); }
