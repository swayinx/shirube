import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import fs from 'node:fs/promises';
import { appendEvents, readEvents, type EventDatabase } from '../worker/events';
import { canonicalJson, limits, parseEventBatch, readEventBatch, type LearningEvent } from '../worker/protocol';
import { handleRequest, type WorkerEnv } from '../worker/index';
import { AccessVerificationError, createAccessVerifier } from '../worker/auth';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';

const event = (id: string, payload = { answer: '日本語', assisted: false }): LearningEvent =>
  ({ id, type: 'attempt', occurredAt: '2026-10-23T14:00:00.000Z', payload });
let mf: Miniflare;
let db: EventDatabase;
beforeAll(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: 'export default { fetch() { return new Response("test"); } }',
    compatibilityDate: '2026-10-23', d1Databases: ['DB'] }));
  const binding = await mf.getD1Database('DB');
  // Run the actual migration in the Workers D1 runtime, including triggers.
  await binding.exec((await fs.readFile('worker/migrations/0001_events.sql', 'utf8')).replace(/--[^\n]*/gu, '').replace(/\n/gu, ' '));
  db = binding;
});
afterAll(async () => { await mf?.dispose(); });

describe('owner-scoped immutable D1 events', () => {
  it('deduplicates canonical payloads and preserves original times and receipt order', async () => {
    const original = event('dedupe');
    await appendEvents(db, 'alice', [original, original]);
    await appendEvents(db, 'alice', [{ ...original, payload: { assisted: false, answer: '日本語' } }]);
    const page = await readEvents(db, 'alice', 0);
    expect(page.events).toHaveLength(1);
    expect(page.events[0]).toMatchObject(original);
    expect(page.events[0].receivedAt).toMatch(/^\d{4}-/u);
    expect((await readEvents(db, 'alice', page.nextCursor)).events).toEqual([]);
  });
  it('isolates owners even when event IDs collide', async () => {
    await appendEvents(db, 'bob', [event('dedupe', { answer: '別人', assisted: true })]);
    expect((await readEvents(db, 'bob', 0)).events.map(e => e.payload.answer)).toEqual(['別人']);
    expect((await readEvents(db, 'alice', 0)).events.map(e => e.payload.answer)).toEqual(['日本語']);
  });
  it('rolls back the entire batch on a conflicting payload, date or type', async () => {
    await appendEvents(db, 'conflict-owner', [event('original')]);
    for (const conflicting of [event('original', { answer: 'changed', assisted: false }),
      { ...event('original'), occurredAt: '2026-10-22T14:00:00.000Z' },
      { ...event('original'), type: 'presentation' as const }]) {
      await expect(appendEvents(db, 'conflict-owner', [event('must-rollback'), conflicting])).rejects.toMatchObject({ status: 409 });
      expect((await readEvents(db, 'conflict-owner', 0)).events.map(e => e.id)).toEqual(['original']);
    }
    await expect(appendEvents(db, 'duplicate-conflict', [event('x'), event('x', { answer: 'other', assisted: true })])).rejects.toMatchObject({ status: 409 });
    expect((await readEvents(db, 'duplicate-conflict', 0)).events).toHaveLength(0);
  });
  it('handles concurrent replay/conflict without overwriting or accepting partial writes', async () => {
    const results = await Promise.allSettled([
      appendEvents(db, 'race', [event('same')]),
      appendEvents(db, 'race', [event('same')]),
      appendEvents(db, 'race', [event('rollback'), event('same', { answer: 'different', assisted: true })]),
    ]);
    // Whichever transaction wins, an incompatible transaction cannot replace it.
    expect(results.some(result => result.status === 'rejected')).toBe(true);
    const rows = (await readEvents(db, 'race', 0)).events;
    expect(rows.filter(row => row.id === 'same')).toHaveLength(1);
    if (rows.find(row => row.id === 'same')?.payload.answer === '日本語') expect(rows).toHaveLength(1);
  });
  it('paginates deltas without loss or duplication across interleaved owners', async () => {
    for (let start = 0; start < limits.pageSize + 3; start += limits.maxBatchEvents) {
      await appendEvents(db, 'paged', Array.from({ length: Math.min(limits.maxBatchEvents, limits.pageSize + 3 - start) }, (_, i) => event(`page-${start + i}`)));
      await appendEvents(db, 'other-owner', [event(`noise-${start}`)]);
    }
    const first = await readEvents(db, 'paged', 0);
    const second = await readEvents(db, 'paged', first.nextCursor);
    expect(first.hasMore).toBe(true);
    expect(first.events).toHaveLength(limits.pageSize);
    expect(second.hasMore).toBe(false);
    expect(second.events).toHaveLength(3);
    expect(new Set([...first.events, ...second.events].map(e => e.id)).size).toBe(limits.pageSize + 3);
  });
});

describe('transport boundary', () => {
  it('rejects owner injection, unsupported versions/types, empty or oversized batches', () => {
    const valid = { version: 1, events: [event('valid')] };
    expect(parseEventBatch(valid)).toEqual(valid.events);
    for (const value of [{ ...valid, ownerId: 'bob' }, { ...valid, version: 2 },
      { ...valid, events: [{ ...event('x'), ownerId: 'bob' }] },
      { ...valid, events: [{ ...event('x'), type: 'unknown' }] },
      { ...valid, events: [{ ...event('x'), occurredAt: 'yesterday' }] },
      { ...valid, events: [] }, { ...valid, events: Array(limits.maxBatchEvents + 1).fill(event('x')) },
      { ...valid, events: [event('large', { answer: '日'.repeat(limits.maxPayloadBytes), assisted: false })] }])
      expect(() => parseEventBatch(value)).toThrow();
  });
  it('bounds streamed bodies without trusting Content-Length and rejects malformed UTF8/JSON', async () => {
    const request = (body: BodyInit, contentType = 'application/json') => new Request('https://shirube.test/api/v1/events', { method: 'POST', headers: { 'Content-Type': contentType }, body });
    await expect(readEventBatch(request(JSON.stringify({ version: 1, events: [event('stream')] })))).resolves.toHaveLength(1);
    await expect(readEventBatch(request(' '.repeat(limits.maxBodyBytes + 1)))).rejects.toMatchObject({ status: 413 });
    await expect(readEventBatch(request(new Uint8Array([0xff])))).rejects.toMatchObject({ status: 400 });
    await expect(readEventBatch(request('{'))).rejects.toMatchObject({ status: 400 });
    await expect(readEventBatch(request('{}', 'text/plain'))).rejects.toMatchObject({ status: 415 });
  });
  it('canonicalizes recursively while preserving array order and rejecting invalid/deep data', () => {
    expect(canonicalJson({ z: [2, 1], a: { y: false, x: null } })).toBe('{"a":{"x":null,"y":false},"z":[2,1]}');
    expect(() => canonicalJson({ x: undefined })).toThrow();
    let deep: unknown = null;
    for (let i = 0; i < limits.maxJsonDepth + 2; i++) deep = [deep];
    expect(() => canonicalJson(deep)).toThrow();
  });
});

describe('authenticated API and assets', () => {
  const origin = 'https://shirube.test';
  const req = (path: string, options?: RequestInit) => new Request(origin + path, options);
  const identity = async () => ({ ownerId: 'router-alice', email: 'alice@example.com', subject: 'subject' });
  const env = (): WorkerEnv => ({ DB: db, ACCESS_ISSUER: origin, ACCESS_AUD: 'test',
    ASSETS: { fetch: async () => new Response('asset', { headers: { 'Cache-Control': 'public, max-age=3600' } }) } });
  it('denies all routes before touching storage/assets when login fails', async () => {
    const unavailableEnv = { ...env(), DB: undefined, ASSETS: undefined } as unknown as WorkerEnv;
    for (const path of ['/', '/index.html', '/assets/app.js', '/course-audio/n4/unknown.ogg', '/api/v1/me', '/api/v1/events']) {
      const response = await handleRequest(req(path), unavailableEnv, async () => { throw new AccessVerificationError(401, 'AUTH_REQUIRED'); });
      expect(response.status).toBe(401);
      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    }
    expect((await handleRequest(req('/'), env())).status).toBe(401);
  });
  it('accepts a genuinely signed JWT and rejects the same identity after revocation', async () => {
    const pair = await generateKeyPair('RS256');
    const jwk = await exportJWK(pair.publicKey);
    const resolver = createLocalJWKSet({ keys: [{ ...jwk, kid: 'integration', alg: 'RS256' }] });
    const config = { issuer: origin, audience: 'integration', allowedEmails: ['alice@example.com'] };
    const token = await new SignJWT({ email: 'alice@example.com' }).setProtectedHeader({ alg: 'RS256', kid: 'integration' })
      .setSubject('alice').setIssuer(origin).setAudience('integration').setExpirationTime('5m').sign(pair.privateKey);
    const request = req('/api/v1/me', { headers: { 'Cf-Access-Jwt-Assertion': token } });
    const response = await handleRequest(request, env(), createAccessVerifier(config, resolver));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ version: 1, email: 'alice@example.com' });
    const revoked = createAccessVerifier({ ...config, allowedEmails: ['bob@example.com'] }, resolver);
    expect((await handleRequest(request, env(), revoked)).status).toBe(403);
  });
  it('roundtrips only the authenticated owner and exposes explicit conflict', async () => {
    const post = (events: LearningEvent[]) => req('/api/v1/events', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ version: 1, events }) });
    expect((await handleRequest(post([event('router')]), env(), identity)).status).toBe(200);
    expect((await handleRequest(post([event('router', { answer: 'changed', assisted: false })]), env(), identity)).status).toBe(409);
    const page = await (await handleRequest(req('/api/v1/events?after=0'), env(), identity)).json();
    expect(page.events.map((e: LearningEvent) => e.id)).toEqual(['router']);
    const bob = async () => ({ ownerId: 'router-bob', email: 'bob@example.com', subject: 'bob' });
    expect((await (await handleRequest(req('/api/v1/events'), env(), bob)).json()).events).toEqual([]);
    for (const query of ['?ownerId=bob', '?after=-1', '?after=1.1', '?after=0&after=1', '?after=9007199254740992'])
      expect((await handleRequest(req('/api/v1/events' + query), env(), identity)).status).toBe(400);
    const foreign = post([event('cross-site')]);
    foreign.headers.set('Origin', 'https://other.test');
    expect((await handleRequest(foreign, env(), identity)).status).toBe(403);
  });
  it('protects assets, prevents public caching and rejects unknown media/methods/routes', async () => {
    const asset = await handleRequest(req('/assets/app.js'), env(), identity);
    expect(await asset.text()).toBe('asset');
    expect(asset.headers.get('Cache-Control')).toBe('private, no-store');
    expect((await handleRequest(req('/course-audio/unknown.ogg'), env(), identity)).status).toBe(404);
    expect((await handleRequest(req('/api/v2/events'), env(), identity)).status).toBe(404);
    expect((await handleRequest(req('/assets/app.js', { method: 'POST' }), env(), identity)).status).toBe(405);
    expect((await handleRequest(req('/api/v1/events', { method: 'DELETE' }), env(), identity)).status).toBe(405);
    const hashedPack = await handleRequest(req('/audio/packs/fundamentos.opus.a1b2c3d4e5f6.apack'), env(), identity);
    expect(hashedPack.headers.get('Cache-Control')).toBe('private, max-age=31536000, immutable');
    const versionedPack = await handleRequest(req('/audio/packs/fundamentos.apack?v=deadbeef'), env(), identity);
    expect(versionedPack.headers.get('Cache-Control')).toBe('private, max-age=31536000, immutable');
    const unhashedPack = await handleRequest(req('/audio/packs/fundamentos.apack'), env(), identity);
    expect(unhashedPack.headers.get('Cache-Control')).toBe('private, max-age=86400');
  });
  it('rejects a changed account between identity lookup and event transfer', async () => {
    const headers = { [limits.ownerHeader]:'router-bob', 'Content-Type':'application/json' };
    for (const request of [req('/api/v1/events',{headers}),req('/api/v1/events',{
      method:'POST',headers,body:JSON.stringify({version:1,events:[event('must-not-cross-accounts')]}),
    })]) {
      const response=await handleRequest(request,env(),identity);
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({error:'IDENTITY_CHANGED'});
    }
    expect((await readEvents(db,'router-alice',0)).events.some(value=>value.id==='must-not-cross-accounts')).toBe(false);
  });
});
