import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import fs from 'node:fs/promises';
import { type EventDatabase, readEvents } from '../worker/events';
import { handleRequest, type WorkerEnv } from '../worker/index';
import { AccessVerificationError } from '../worker/auth';
import { limits } from '../worker/protocol';

const origin = 'https://shirube.test';
const req = (path: string, options?: RequestInit) => new Request(origin + path, options);
const alice = async () => ({ ownerId: 'mock-alice', email: 'alice@example.com', subject: 'alice' });
const bob = async () => ({ ownerId: 'mock-bob', email: 'bob@example.com', subject: 'bob' });

const sampleAttempt = (attemptId: string, completedAt = '2026-12-21T15:00:00.000Z') => ({
  attemptId,
  examId: 'n5-sample',
  level: 'N5',
  runMode: 'strict_exam',
  evaluationMode: 'diagnostic_sample',
  startedAt: '2026-12-21T14:30:00.000Z',
  completedAt,
  scoreTotal: null,
  passed: null,
  report: { totalQuestions: 10, totalCorrect: 7, questionReviews: [] },
  errorTags: { q1: 'A' },
});

let mf: Miniflare;
let db: EventDatabase;
let env: WorkerEnv;

beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: 'export default { fetch() { return new Response("test"); } }',
      compatibilityDate: '2026-10-23',
      d1Databases: ['DB'],
    })
  );
  const binding = await mf.getD1Database('DB');
  const eventsSql = (await fs.readFile('worker/migrations/0001_events.sql', 'utf8'))
    .replace(/--[^\n]*/gu, '')
    .replace(/\n/gu, ' ');
  const mocksSql = (await fs.readFile('worker/migrations/0002_mock_attempts.sql', 'utf8'))
    .replace(/--[^\n]*/gu, '')
    .replace(/\n/gu, ' ');
  await binding.exec(eventsSql);
  await binding.exec(mocksSql);
  db = binding;
  env = {
    DB: db,
    ACCESS_ISSUER: origin,
    ACCESS_AUD: 'test',
    ASSETS: { fetch: async () => new Response('asset') },
  };
});

afterAll(async () => {
  await mf?.dispose();
});

describe('/api/v1/mock-attempts isolation, auth and CRUD', () => {
  it('requires Access auth and denies requests with private no-store headers', async () => {
    const deny = async () => {
      throw new AccessVerificationError(401, 'AUTH_REQUIRED');
    };
    for (const [path, method] of [
      ['/api/v1/mock-attempts', 'GET'],
      ['/api/v1/mock-attempts', 'POST'],
      ['/api/v1/mock-attempts/a1/tags', 'PATCH'],
    ] as const) {
      const res = await handleRequest(req(path, { method }), env, deny);
      expect(res.status).toBe(401);
      expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    }
  });

  it('saves idempotently, lists by owner descending, and updates error tags without touching learning_events', async () => {
    const post = (body: unknown, who = alice) =>
      handleRequest(
        req('/api/v1/mock-attempts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: origin },
          body: JSON.stringify(body),
        }),
        env,
        who
      );

    const first = await post(sampleAttempt('attempt-old', '2026-12-20T10:00:00.000Z'));
    expect(first.status).toBe(200);
    expect(first.headers.get('Cache-Control')).toBe('private, no-store');

    const second = await post(sampleAttempt('attempt-new', '2026-12-21T10:00:00.000Z'));
    expect(second.status).toBe(200);

    // Idempotent duplicate POST
    const dup = await post({
      ...sampleAttempt('attempt-new', '2026-12-21T10:00:00.000Z'),
      errorTags: { q9: 'C' },
    });
    expect(dup.status).toBe(200);

    const listRes = await handleRequest(req('/api/v1/mock-attempts?limit=10'), env, alice);
    expect(listRes.status).toBe(200);
    expect(listRes.headers.get('Cache-Control')).toBe('private, no-store');
    const listData = (await listRes.json()) as {
      attempts: Array<{ attemptId: string; errorTags: Record<string, string> }>;
    };
    expect(listData.attempts.map((a) => a.attemptId)).toEqual(['attempt-new', 'attempt-old']);
    expect(listData.attempts[0].errorTags).toEqual({ q1: 'A' });

    // Owner isolation
    const bobList = (await (
      await handleRequest(req('/api/v1/mock-attempts'), env, bob)
    ).json()) as { attempts: unknown[] };
    expect(bobList.attempts).toEqual([]);

    // Limit parameter works
    const limited = (await (
      await handleRequest(req('/api/v1/mock-attempts?limit=1'), env, alice)
    ).json()) as { attempts: Array<{ attemptId: string }> };
    expect(limited.attempts.map((a) => a.attemptId)).toEqual(['attempt-new']);

    // PATCH tags for owner succeeds
    const patchRes = await handleRequest(
      req('/api/v1/mock-attempts/attempt-new/tags', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ errorTags: { q1: 'A', q2: 'B', q3: 'C' } }),
      }),
      env,
      alice
    );
    expect(patchRes.status).toBe(200);
    expect(await patchRes.json()).toMatchObject({
      attemptId: 'attempt-new',
      errorTags: { q1: 'A', q2: 'B', q3: 'C' },
    });

    // PATCH tags by another owner returns 404
    const bobPatch = await handleRequest(
      req('/api/v1/mock-attempts/attempt-new/tags', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ errorTags: { q1: 'C' } }),
      }),
      env,
      bob
    );
    expect(bobPatch.status).toBe(404);

    // learning_events must remain completely empty
    expect((await readEvents(db, 'mock-alice', 0)).events).toEqual([]);
    expect((await readEvents(db, 'mock-bob', 0)).events).toEqual([]);
  });

  it('rejects invalid Origin, cross-site requests, mismatched owner header, bad payloads and unsupported methods', async () => {
    const foreignOrigin = await handleRequest(
      req('/api/v1/mock-attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test' },
        body: JSON.stringify(sampleAttempt('evil-origin')),
      }),
      env,
      alice
    );
    expect(foreignOrigin.status).toBe(403);

    const crossSite = await handleRequest(
      req('/api/v1/mock-attempts/attempt-new/tags', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site' },
        body: JSON.stringify({ errorTags: { q1: 'A' } }),
      }),
      env,
      alice
    );
    expect(crossSite.status).toBe(403);

    const wrongOwner = await handleRequest(
      req('/api/v1/mock-attempts', {
        method: 'GET',
        headers: { [limits.ownerHeader]: 'mock-bob' },
      }),
      env,
      alice
    );
    expect(wrongOwner.status).toBe(403);

    const badLimit = await handleRequest(req('/api/v1/mock-attempts?limit=101'), env, alice);
    expect(badLimit.status).toBe(400);

    const badTag = await handleRequest(
      req('/api/v1/mock-attempts/attempt-new/tags', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ errorTags: { q1: 'Z' } }),
      }),
      env,
      alice
    );
    expect(badTag.status).toBe(400);

    const ownerInject = await handleRequest(
      req('/api/v1/mock-attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ ...sampleAttempt('inject'), ownerId: 'mock-bob' }),
      }),
      env,
      alice
    );
    expect(ownerInject.status).toBe(400);

    const badMethod = await handleRequest(
      req('/api/v1/mock-attempts', { method: 'DELETE' }),
      env,
      alice
    );
    expect(badMethod.status).toBe(405);
  });
});
