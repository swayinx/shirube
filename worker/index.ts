import { AccessVerificationError, createAccessVerifier, type AccessIdentity } from './auth';
import accessPolicy from './access-policy.json' with { type: 'json' };
import mediaIndex from './media-index.generated.json' with { type: 'json' };
import { appendEvents, readEvents, type EventDatabase } from './events';
import {
  listMockAttempts,
  parseMockListLimit,
  readMockAttemptPayload,
  readMockTagsPayload,
  saveMockAttempt,
  updateMockAttemptTags,
} from './mock-attempts';
import { ApiError, limits, readEventBatch } from './protocol';

export interface WorkerEnv {
  DB: EventDatabase;
  ASSETS: { fetch(request: Request): Promise<Response> };
  ACCESS_ISSUER: string;
  ACCESS_AUD: string;
}
const HASHED_ASSET_PATTERN = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(?:js|css|svg|woff2?|png|webp|json)$/u;
const HASHED_APACK_PATTERN = /^\/audio\/packs\/(?:.+\/)?[^/]+[.-][a-fA-F0-9]{8,}\.apack$/u;

const withSecurityHeaders = (response: Response, cacheControl: string) => {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', cacheControl);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};
const noStore = (response: Response) => withSecurityHeaders(response, 'private, no-store');

function staticAssetCacheControl(url: URL, status: number): string {
  if (status !== 200 && status !== 206) {
    return 'private, no-store';
  }
  const { pathname } = url;
  if (HASHED_ASSET_PATTERN.test(pathname)) {
    return 'private, max-age=31536000, immutable';
  }
  if (pathname.startsWith('/strokes/')) {
    return 'private, max-age=31536000, immutable';
  }
  if (pathname.startsWith('/audio/packs/')) {
    return url.searchParams.has('v') || HASHED_APACK_PATTERN.test(pathname)
      ? 'private, max-age=31536000, immutable'
      : 'private, max-age=86400';
  }
  if (pathname.startsWith('/audio/') || pathname.startsWith('/course-audio/')) {
    return url.searchParams.has('v')
      ? 'private, max-age=31536000, immutable'
      : 'private, max-age=86400';
  }
  return 'private, no-store';
}
const verifiers = new WeakMap<WorkerEnv, ReturnType<typeof createAccessVerifier>>();
async function authenticate(request: Request, env: WorkerEnv) {
  let verifier = verifiers.get(env);
  if (!verifier) {
    verifier = createAccessVerifier({ issuer: env.ACCESS_ISSUER, audience: env.ACCESS_AUD, allowedEmails: accessPolicy.allowedEmails });
    verifiers.set(env, verifier);
  }
  return verifier(request);
}
const mediaPaths = new Set<string>(mediaIndex.resources.map(resource => resource.path));
/** Dependency injection is local test plumbing; the deployed entry always uses JWT verification. */
export async function handleRequest(request: Request, env: WorkerEnv,
  verify: (request: Request, env: WorkerEnv) => Promise<AccessIdentity> = authenticate): Promise<Response> {
  try {
    const identity = await verify(request, env);
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/v1/me' && request.method === 'GET' && !url.search)
        return noStore(Response.json({ version: limits.version, ownerId: identity.ownerId, email: identity.email }));
      const expectedOwner = request.headers.get(limits.ownerHeader);
      const assertOwner = () => {
        if (expectedOwner !== null && expectedOwner !== identity.ownerId) throw new ApiError(403, 'IDENTITY_CHANGED');
      };
      const assertSameOrigin = () => {
        const origin = request.headers.get('Origin');
        if (origin && origin !== url.origin || request.headers.get('Sec-Fetch-Site') === 'cross-site')
          throw new ApiError(403, 'ORIGIN_FORBIDDEN');
      };
      if (url.pathname === '/api/v1/mock-attempts') {
        assertOwner();
        if (request.method === 'GET') {
          return noStore(Response.json(await listMockAttempts(env.DB, identity.ownerId, parseMockListLimit(url))));
        }
        if (request.method === 'POST' && !url.search) {
          assertSameOrigin();
          return noStore(Response.json(await saveMockAttempt(env.DB, identity.ownerId, await readMockAttemptPayload(request))));
        }
        throw new ApiError(405, 'METHOD_NOT_ALLOWED');
      }
      const mockTagsMatch = /^\/api\/v1\/mock-attempts\/([^/]+)\/tags$/u.exec(url.pathname);
      if (mockTagsMatch) {
        assertOwner();
        if (request.method === 'PATCH' && !url.search) {
          assertSameOrigin();
          let attemptId: string;
          try { attemptId = decodeURIComponent(mockTagsMatch[1]); } catch { throw new ApiError(400, 'INVALID_ATTEMPT_ID'); }
          return noStore(Response.json(await updateMockAttemptTags(env.DB, identity.ownerId, attemptId, await readMockTagsPayload(request))));
        }
        throw new ApiError(405, 'METHOD_NOT_ALLOWED');
      }
      if (url.pathname !== '/api/v1/events') throw new ApiError(404, 'NOT_FOUND');
      assertOwner();
      if (request.method === 'GET') {
        if ([...url.searchParams.keys()].some(key => key !== 'after') || url.searchParams.getAll('after').length > 1)
          throw new ApiError(400, 'INVALID_CURSOR');
        const value = url.searchParams.get('after') ?? '0';
        const after = Number(value);
        if (!/^\d+$/u.test(value) || !Number.isSafeInteger(after)) throw new ApiError(400, 'INVALID_CURSOR');
        return noStore(Response.json(await readEvents(env.DB, identity.ownerId, after)));
      }
      if (request.method === 'POST' && !url.search) {
        assertSameOrigin();
        return noStore(Response.json(await appendEvents(env.DB, identity.ownerId, await readEventBatch(request))));
      }
      throw new ApiError(405, 'METHOD_NOT_ALLOWED');
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') throw new ApiError(405, 'METHOD_NOT_ALLOWED');
    if (url.pathname.startsWith('/course-audio/') && !mediaPaths.has(url.pathname)) throw new ApiError(404, 'NOT_FOUND');
    const assetResponse = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetResponse, staticAssetCacheControl(url, assetResponse.status));
  } catch (error) {
    if (error instanceof AccessVerificationError || error instanceof ApiError)
      return noStore(Response.json({ error: error.code }, { status: error.status }));
    return noStore(Response.json({ error: 'SERVICE_UNAVAILABLE' }, { status: 503 }));
  }
}
export default { fetch: (request: Request, env: WorkerEnv) => handleRequest(request, env) };
