import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTVerifyGetKey } from 'jose';
import { AccessVerificationError, createAccessVerifier } from '../worker/auth';

const issuer = 'https://shirube.cloudflareaccess.com';
const audience = 'shirube-app-aud';
const allowedEmail = 'capazape@unsa.edu.pe';
const timestamp = Math.floor(Date.parse('2030-01-01T00:00:00Z') / 1000);

let signingKey: CryptoKey;
let resolver: JWTVerifyGetKey;

beforeAll(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(timestamp * 1000));
  const pair = await generateKeyPair('RS256');
  signingKey = pair.privateKey;
  const publicJwk = await exportJWK(pair.publicKey);
  resolver = createLocalJWKSet({ keys: [{ ...publicJwk, kid: 'access-test-key', alg: 'RS256', use: 'sig' }] });
});

beforeEach(() => {
  vi.setSystemTime(new Date(timestamp * 1000));
});

const config = (overrides: Partial<{ issuer: string; audience: string; allowedEmails: string[] }> = {}) => ({
  issuer,
  audience,
  allowedEmails: [allowedEmail],
  ...overrides,
});

async function token(
  claims: Record<string, unknown> = {},
  options: { key?: CryptoKey; algorithm?: string; kid?: string } = {},
): Promise<string> {
  const { key = signingKey, algorithm = 'RS256', kid = 'access-test-key' } = options;
  const payload = {
    iss: issuer,
    aud: audience,
    sub: 'subject-1',
    email: allowedEmail,
    iat: timestamp,
    exp: timestamp + 300,
    ...claims,
  };
  return new SignJWT(payload)
    .setProtectedHeader({ alg: algorithm, kid })
    .sign(key);
}

function request(jwt?: string, headers: Record<string, string> = {}): Request {
  return new Request('https://shirube.example/api/v1/me', {
    headers: { ...(jwt ? { 'Cf-Access-Jwt-Assertion': jwt } : {}), ...headers },
  });
}

async function expectAuthError(promise: Promise<unknown>, status: number, code: string): Promise<void> {
  await expect(promise).rejects.toMatchObject({ status, code });
}

describe('createAccessVerifier', () => {
  it('verifica RS256 y devuelve identidad autorizada normalizada', async () => {
    const identity = await createAccessVerifier(config(), resolver)(request(await token({ email: ` ${allowedEmail.toUpperCase()} ` })));
    expect(identity).toEqual({
      ownerId: expect.stringMatching(/^[a-f0-9]{64}$/),
      email: allowedEmail,
      subject: 'subject-1',
    });
  });

  it('rechaza el token ausente e ignora un header email falso', async () => {
    const verify = createAccessVerifier(config(), resolver);
    await expectAuthError(verify(request(undefined, { 'Cf-Access-Authenticated-User-Email': allowedEmail })), 401, 'AUTH_REQUIRED');
  });

  it('rechaza una identidad revocada y un sexto correo fuera de la allowlist', async () => {
    const verify = createAccessVerifier(config(), resolver);
    await expectAuthError(verify(request(await token({ email: 'revoked@example.com' }))), 403, 'AUTH_FORBIDDEN');
    const fiveAllowed = ['one@example.com', 'two@example.com', 'three@example.com', 'four@example.com', allowedEmail];
    const verifyAtLimit = createAccessVerifier(config({ allowedEmails: fiveAllowed }), resolver);
    await expectAuthError(verifyAtLimit(request(await token({ email: 'sixth@example.com' }))), 403, 'AUTH_FORBIDDEN');
  });

  it('falla cerrada ante más de cinco o correos duplicados en configuración', () => {
    const six = Array.from({ length: 6 }, (_, index) => `person${index}@example.com`);
    expect(() => createAccessVerifier(config({ allowedEmails: six }), resolver)).toThrowError(AccessVerificationError);
    expect(() => createAccessVerifier(config({ allowedEmails: [allowedEmail, ` ${allowedEmail.toUpperCase()} `] }), resolver)).toThrowError(AccessVerificationError);
  });

  it.each([
    ['audience', { aud: 'another-app' }],
    ['issuer', { iss: 'https://attacker.example' }],
    ['expired token', { exp: timestamp - 1 }],
    ['not-before token', { nbf: timestamp + 1 }],
  ])('rechaza %s', async (_label, claims) => {
    await expectAuthError(createAccessVerifier(config(), resolver)(request(await token(claims))), 401, 'AUTH_INVALID');
  });

  it('rechaza firma inválida aunque el encabezado declare el algoritmo permitido', async () => {
    const otherPair = await generateKeyPair('RS256');
    const wrongSignature = await token({}, { key: otherPair.privateKey });
    await expectAuthError(createAccessVerifier(config(), resolver)(request(wrongSignature)), 401, 'AUTH_INVALID');
  });

  it('rechaza claves desconocidas en el JWKS local', async () => {
    const anotherPair = await generateKeyPair('RS256');
    const anotherJwk = await exportJWK(anotherPair.publicKey);
    const otherResolver = createLocalJWKSet({ keys: [{ ...anotherJwk, kid: 'different-key', alg: 'RS256', use: 'sig' }] });
    const jwt = await token();
    await expectAuthError(createAccessVerifier(config(), otherResolver)(request(jwt)), 401, 'AUTH_INVALID');
  });

  it('rechaza algoritmos que no están en la política RS256', async () => {
    const { privateKey } = await generateKeyPair('PS256');
    const wrongAlgorithm = await token({}, { key: privateKey, algorithm: 'PS256' });
    await expectAuthError(createAccessVerifier(config(), resolver)(request(wrongAlgorithm)), 401, 'AUTH_INVALID');
  });

  it('devuelve 503 genérico cuando no se puede consultar JWKS', async () => {
    const unavailable: JWTVerifyGetKey = async () => { throw new TypeError('red inaccesible'); };
    const jwt = await token();
    const verify = createAccessVerifier(config(), unavailable);
    await expectAuthError(verify(request(jwt)), 503, 'AUTH_UNAVAILABLE');
    await expect(verify(request(jwt))).rejects.not.toThrow(jwt);
  });

  it('requiere exp y los claims de identidad/email', async () => {
    const noExp = await token({ exp: undefined });
    const noSubject = await token({ sub: undefined });
    const noEmail = await token({ email: undefined });
    await expectAuthError(createAccessVerifier(config(), resolver)(request(noExp)), 401, 'AUTH_INVALID');
    await expectAuthError(createAccessVerifier(config(), resolver)(request(noSubject)), 401, 'AUTH_INVALID');
    await expectAuthError(createAccessVerifier(config(), resolver)(request(noEmail)), 401, 'AUTH_INVALID');
  });

  it('mantiene el propietario entre JWT renovados y lo separa por sujeto', async () => {
    const verify = createAccessVerifier(config(), resolver);
    const first = await verify(request(await token()));
    const renewed = await verify(request(await token({ iat: timestamp + 20, exp: timestamp + 600 })));
    const otherSubject = await verify(request(await token({ sub: 'subject-2' })));
    expect(renewed.ownerId).toBe(first.ownerId);
    expect(otherSubject.ownerId).not.toBe(first.ownerId);
  });
});
