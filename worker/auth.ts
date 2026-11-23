import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { JWTVerifyGetKey } from 'jose';
import accessPolicy from './access-policy.json' with { type: 'json' };

export interface AccessVerifierConfig {
  issuer: string;
  audience: string;
  allowedEmails: readonly string[];
}

export interface AccessIdentity {
  ownerId: string;
  email: string;
  subject: string;
}

export type AccessErrorCode =
  | 'AUTH_REQUIRED'
  | 'AUTH_INVALID'
  | 'AUTH_FORBIDDEN'
  | 'AUTH_UNAVAILABLE'
  | 'AUTH_CONFIGURATION_INVALID';

export class AccessVerificationError extends Error {
  constructor(
    readonly status: 401 | 403 | 503,
    readonly code: AccessErrorCode,
  ) {
    super(code);
    this.name = 'AccessVerificationError';
  }
}

const configurationError = () => new AccessVerificationError(503, 'AUTH_CONFIGURATION_INVALID');
const invalidToken = () => new AccessVerificationError(401, 'AUTH_INVALID');
const normalizeEmail = (email: string) => email.trim().toLowerCase();

function validEmail(value: unknown): value is string {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function issuerUrl(issuer: string): URL {
  let url: URL;
  try {
    url = new URL(issuer);
  } catch {
    throw configurationError();
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || (url.pathname !== '/' && url.pathname !== '')) {
    throw configurationError();
  }
  return url;
}

function validateConfig(config: AccessVerifierConfig): { issuer: string; audience: string; allowedEmails: Set<string> } {
  if (!config || typeof config.issuer !== 'string' || typeof config.audience !== 'string' || !config.audience.trim()) {
    throw configurationError();
  }
  issuerUrl(config.issuer);
  const issuer = config.issuer.replace(/\/$/, '');
  if (!issuer || !Array.isArray(config.allowedEmails) || config.allowedEmails.length === 0 || config.allowedEmails.length > accessPolicy.maxIdentities) {
    throw configurationError();
  }
  if (!Number.isInteger(accessPolicy.maxIdentities) || accessPolicy.maxIdentities < 1 || accessPolicy.maxIdentities > 5 ||
    !Array.isArray(accessPolicy.algorithms) || accessPolicy.algorithms.length === 0 || accessPolicy.algorithms.some(algorithm => algorithm !== 'RS256')) {
    throw configurationError();
  }

  const emails = config.allowedEmails.map(email => {
    if (!validEmail(email)) throw configurationError();
    return normalizeEmail(email);
  });
  const allowedEmails = new Set(emails);
  if (allowedEmails.size !== emails.length) throw configurationError();
  return { issuer, audience: config.audience.trim(), allowedEmails };
}

function keyServiceUnavailable(error: unknown): boolean {
  return error instanceof TypeError || (typeof error === 'object' && error !== null && 'code' in error &&
    (error.code === 'ERR_JWKS_TIMEOUT' || error.code === 'ERR_JWKS_INVALID'));
}

const textEncoder = new TextEncoder();

async function ownerId(issuer: string, subject: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(`${issuer}\0${subject}`));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function createAccessVerifier(
  config: AccessVerifierConfig,
  optionalKeyResolverForTests?: JWTVerifyGetKey,
): (request: Request) => Promise<AccessIdentity> {
  const { issuer, audience, allowedEmails } = validateConfig(config);
  const keyResolver = optionalKeyResolverForTests ?? createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));

  return async (request: Request): Promise<AccessIdentity> => {
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token) throw new AccessVerificationError(401, 'AUTH_REQUIRED');

    let payload;
    try {
      ({ payload } = await jwtVerify(token, keyResolver, {
        algorithms: accessPolicy.algorithms,
        audience,
        issuer,
        requiredClaims: ['exp', 'iss', 'aud', 'sub'],
      }));
    } catch (error) {
      if (keyServiceUnavailable(error)) throw new AccessVerificationError(503, 'AUTH_UNAVAILABLE');
      throw invalidToken();
    }

    if (typeof payload.sub !== 'string' || !payload.sub || !validEmail(payload.email)) throw invalidToken();
    const email = normalizeEmail(payload.email);
    if (!allowedEmails.has(email)) throw new AccessVerificationError(403, 'AUTH_FORBIDDEN');
    return { ownerId: await ownerId(issuer, payload.sub), email, subject: payload.sub };
  };
}
