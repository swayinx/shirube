import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash, webcrypto } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';

const owner = 'a'.repeat(64);
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const shellFiles = [
  { path: 'index.html', bytes: 18, sha256: digest('<html>shell</html>') },
  { path: 'assets/main.js', bytes: 8, sha256: digest('app-code') },
];
const version = digest(JSON.stringify(shellFiles));

async function harness(options: { me?: () => Response | Promise<Response>; failPath?: string; quota?: boolean; manifest?: { files: typeof shellFiles; version: string }; beforeAsset?: (path: string) => Promise<void> } = {}) {
  const listeners = new Map<string, (event: any) => void>();
  const stores = new Map<string, Map<string, Response>>();
  const messages: unknown[] = [];
  const requests: string[] = [];
  const key = (value: string | Request) => typeof value === 'string' ? value : value.url;
  const caches = {
    async open(name: string) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name)!;
      return {
        async put(url: string | Request, response: Response) {
          if (options.quota && name.startsWith('shirube-runtime-')) throw new Error('QuotaExceededError');
          if (response.status !== 200) throw new TypeError('Cache only accepts 200');
          store.set(key(url), response.clone());
        },
        async match(url: string | Request) { return store.get(key(url))?.clone(); },
        async keys() { return [...store.keys()].map(url => new Request(url)); },
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name: string) { return stores.delete(name); },
  };
  const fetcher = async (input: RequestInfo | URL) => {
    const request = input instanceof Request ? input : new Request(input);
    requests.push(request.url);
    const url = new URL(request.url);
    if (options.failPath === url.pathname) throw new TypeError('offline');
    if (url.pathname === '/api/v1/me') return options.me ? options.me() : Response.json({ ownerId: owner, version: 1 });
    if (url.pathname === '/offline-manifest.json') {
      const current = options.manifest || { files: shellFiles, version };
      return Response.json({ schema: 1, ...current });
    }
    if (options.beforeAsset) await options.beforeAsset(url.pathname);
    if (/^\/assets\/[^/]+\.js$/u.test(url.pathname)) return new Response('app-code', { headers: { 'Content-Type': 'text/javascript', 'Content-Length': '8' } });
    if (url.pathname === '/course-audio/sample.ogg') return new Response('0123456789', { headers: { 'Content-Type': 'audio/ogg', 'Content-Length': '10' } });
    return new Response('<html>shell</html>', { headers: { 'Content-Type': 'text/html' } });
  };
  const self = {
    location: { origin: 'https://shirube.example' },
    clients: { async matchAll() { return [{ postMessage: (value: unknown) => messages.push(value) }]; }, async claim() {} },
    addEventListener(type: string, handler: (event: any) => void) { listeners.set(type, handler); },
  };
  const swSource = await readFile(new URL('../src/sw.ts', import.meta.url), 'utf8');
  vm.runInNewContext(stripTypeScriptTypes(swSource, { mode: 'strip' }), {
    self, caches, fetch: fetcher, Request, Response, Headers, URL, Date, Number, RegExp, String, crypto: webcrypto, TextEncoder,
  });
  const dispatch = async (type: string, event: any) => listeners.get(type)?.(event);
  const request = (url: string, init?: RequestInit) => {
    const req = new Request(`https://shirube.example${url}`, init?.mode === 'navigate' ? undefined : init);
    if (init?.mode === 'navigate') Object.defineProperty(req, 'mode', { value: 'navigate' });
    return req;
  };
  const fetchEvent = async (req: Request) => {
    let result: Promise<Response> | Response | undefined;
    const background: Promise<unknown>[] = [];
    await dispatch('fetch', { request: req, respondWith(value: Promise<Response> | Response) { result = value; },waitUntil(value:Promise<unknown>){background.push(value);} });
    await Promise.all(background);
    return result ? await result : undefined;
  };
  return { caches, dispatch, fetchEvent, messages, request, requests, stores };
}

describe('offline service worker', () => {
  it('forwards Cloudflare endpoints and clears offline access on direct logout', async () => {
    const h = await harness();
    let installation: Promise<void> | undefined;
    await h.dispatch('install',{waitUntil(value:Promise<void>){installation=value;}});
    await installation;
    assert.ok((await h.caches.keys()).length);
    assert.equal(await h.fetchEvent(h.request('/cdn-cgi/access/login')),undefined);
    assert.equal(await h.fetchEvent(h.request('/cdn-cgi/access/logout')),undefined);
    assert.deepEqual(await h.caches.keys(),[]);
  });
  it('instala el shell autenticado, cachea un recurso usado y los sirve offline; falla explícitamente si no se descargó', async () => {
    const h = await harness();
    let install: Promise<void> | undefined;
    await h.dispatch('install', { waitUntil(value: Promise<void>) { install = value; } });
    await install;
    const shell = await h.fetchEvent(h.request('/index.html'));
    assert.match(await shell!.text(), /shell/u);
    const media = await h.fetchEvent(h.request('/course-audio/sample.ogg'));
    assert.equal(media!.status, 200);
    const offline = await harness({ failPath: '/api/v1/me' });
    for (const [name, entries] of h.stores) offline.stores.set(name, entries);
    const cached = await offline.fetchEvent(offline.request('/assets/main.js'));
    assert.equal(await cached!.text(), 'app-code');
    const missing = await offline.fetchEvent(offline.request('/lesson/not-downloaded.json'));
    assert.equal(missing!.status, 503);
    assert.match(await missing!.text(), /no descargado/u);
  });

  it('cachea todos los chunks pedidos en paralelo con la misma identidad', async () => {
    const h = await harness();
    let install: Promise<void> | undefined;
    await h.dispatch('install', { waitUntil(value: Promise<void>) { install = value; } });
    await install;
    const paths = ['/assets/practice.js', '/assets/input.js', '/assets/audio.js'];
    await Promise.all(paths.map(value => h.fetchEvent(h.request(value))));
    const offline = await harness({ failPath: '/api/v1/me' });
    for (const [name, entries] of h.stores) offline.stores.set(name, entries);
    for (const value of paths) {
      const cached = await offline.fetchEvent(offline.request(value));
      assert.equal(cached!.status, 200, `El chunk usado ${value} debe estar disponible offline`);
      assert.equal(await cached!.text(), 'app-code');
    }
  });

  it('no intercepta ni guarda APIs y purga el namespace al observar 401', async () => {
    const h = await harness();
    const apiResponse = await h.fetchEvent(h.request('/api/v1/events'));
    assert.equal(apiResponse, undefined);
    assert.deepEqual(h.requests, []);
    const denied = await harness({ me: () => Response.json({ error: 'UNAUTHORIZED' }, { status: 401 }) });
    let result: Promise<Response> | undefined;
    await denied.dispatch('fetch', { request: denied.request('/api/v1/me'), respondWith(value: Promise<Response>) { result = value; } });
    assert.equal((await result!).status, 401);
    assert.deepEqual((await denied.caches.keys()).filter(name => name.startsWith('shirube-')), []);

    const logout = await harness();
    const meta = await logout.caches.open('shirube-meta-v1');
    await meta.put('https://shirube.example/__shirube__/last-owner', Response.json({ ownerId: owner, version: 1 }));
    let cleared: Promise<void> | undefined;
    await logout.dispatch('message', { data: { type: 'shirube:logout' }, waitUntil(value: Promise<void>) { cleared = value; } });
    await cleared;
    assert.deepEqual((await logout.caches.keys()).filter(name => name.startsWith('shirube-')), []);
  });

  it('purga la cuenta anterior y prepara una caché independiente para el owner verificado nuevo', async () => {
    const first = await harness();
    let install: Promise<void> | undefined;
    await first.dispatch('install', { waitUntil(value: Promise<void>) { install = value; } });
    await install;
    const otherOwner = 'd'.repeat(64);
    const switched = await harness({ me: () => Response.json({ ownerId: otherOwner, version: 1 }) });
    for (const [name, entries] of first.stores) switched.stores.set(name, entries);
    const response = await switched.fetchEvent(switched.request('/index.html'));
    assert.equal(response!.status, 200);
    const names = await switched.caches.keys();
    assert.equal(names.some(name => name.includes(owner)), false);
    assert.ok(names.some(name => name.includes(otherOwner)));
  });

  it('ignora una respuesta /me antigua que termina después de la identidad más reciente', async () => {
    let resolveA!: (response: Response) => void;
    let resolveB!: (response: Response) => void;
    let calls = 0;
    const h = await harness({ me: () => new Promise(resolve => { if (calls++ === 0) resolveA = resolve; else resolveB = resolve; }) });
    const first = h.fetchEvent(h.request('/api/v1/me'));
    const second = h.fetchEvent(h.request('/api/v1/me'));
    resolveB(Response.json({ ownerId: 'b'.repeat(64), version: 1 }));
    await second;
    resolveA(Response.json({ ownerId: owner, version: 1 }));
    await first;
    const metadata = await (await h.caches.open('shirube-meta-v1')).match('https://shirube.example/__shirube__/last-owner');
    assert.equal((await metadata!.json()).ownerId, 'b'.repeat(64));
    assert.equal((await h.caches.keys()).some(name => name.includes(owner)), false);
  });

  it('detecta manifiesto nuevo al navegar online y solo cambia la versión tras completar el shell', async () => {
    const newerFiles = [{ path: 'index.html', bytes: 18, sha256: digest('<html>shell</html>') }];
    const newer = { files: newerFiles, version: digest(JSON.stringify(newerFiles)) };
    const h = await harness({ manifest: newer });
    const oldVersion = 'c'.repeat(64);
    const meta = await h.caches.open('shirube-meta-v1');
    await meta.put('https://shirube.example/__shirube__/last-owner', Response.json({ ownerId: owner, version: 1, artifactVersion: oldVersion }));
    const old = await h.caches.open(`shirube-shell-v1-${owner}-${oldVersion}`);
    await old.put('https://shirube.example/__shirube__/shell-ready', Response.json({ ownerId: owner, version: oldVersion }));
    await old.put('https://shirube.example/index.html', new Response('<html>old shell</html>', { headers: { 'Content-Type': 'text/html' } }));

    const response = await h.fetchEvent(h.request('/index.html', { mode: 'navigate' }));
    assert.equal(await response!.text(), '<html>shell</html>');
    assert.equal((await (await meta.match('https://shirube.example/__shirube__/last-owner'))!.json()).artifactVersion, newer.version);
    assert.ok((await h.caches.keys()).includes(`shirube-shell-v1-${owner}-${newer.version}`));
    assert.ok((await h.caches.keys()).includes(`shirube-shell-v1-${owner}-${oldVersion}`));
  });

  it('conserva la versión completa anterior si falla la descarga de la nueva', async () => {
    const h = await harness({ failPath: '/assets/main.js' });
    const oldName = `shirube-shell-v1-${owner}-${'c'.repeat(64)}`;
    const oldCache = await h.caches.open(oldName);
    await oldCache.put('https://shirube.example/__shirube__/shell-ready', Response.json({ ownerId: owner, version: 'c'.repeat(64) }));
    let install: Promise<void> | undefined;
    await h.dispatch('install', { waitUntil(value: Promise<void>) { install = value; } });
    assert.ok(install, 'install must register its completion promise');
    await assert.rejects(install);
    assert.ok((await h.caches.keys()).includes(oldName));
    assert.equal((await h.caches.keys()).some(name => name.startsWith('shirube-install-')), false);
  });

  it('actualiza una versión online sin mezclarla y conserva el shell anterior si falla', async () => {
    const newerFiles = [{ path: 'index.html', bytes: 17, sha256: digest('<html>new shell</html>') }];
    const newer = { files: newerFiles, version: digest(JSON.stringify(newerFiles)) };
    const h = await harness({ failPath: '/index.html', manifest: newer });
    const oldVersion = 'c'.repeat(64);
    const meta = await h.caches.open('shirube-meta-v1');
    await meta.put('https://shirube.example/__shirube__/last-owner', Response.json({ ownerId: owner, version: 1, artifactVersion: oldVersion }));
    const old = await h.caches.open(`shirube-shell-v1-${owner}-${oldVersion}`);
    await old.put('https://shirube.example/__shirube__/shell-ready', Response.json({ ownerId: owner, version: oldVersion }));
    await old.put('https://shirube.example/index.html', new Response('<html>old shell</html>', { headers: { 'Content-Type': 'text/html' } }));

    const response = await h.fetchEvent(h.request('/index.html', { mode: 'navigate' }));
    assert.equal(await response!.text(), '<html>old shell</html>');
    assert.equal((await (await meta.match('https://shirube.example/__shirube__/last-owner'))!.json()).artifactVersion, oldVersion);
    assert.ok((await h.caches.keys()).includes(`shirube-shell-v1-${owner}-${oldVersion}`));
  });

  it('no reinstala una instalación pendiente después del logout', async () => {
    let releaseAsset!: () => void;
    const assetGate = new Promise<void>(resolve => { releaseAsset = resolve; });
    let pending: Promise<void> | undefined;
    const h = await harness({ me: () => Response.json({ ownerId: owner, version: 1 }), beforeAsset: path => path === '/index.html' ? assetGate : Promise.resolve() });
    await h.dispatch('install', { waitUntil(value: Promise<void>) { pending = value; } });
    for (let i = 0; i < 10 && !h.requests.includes('https://shirube.example/index.html'); i++) await new Promise(resolve => setTimeout(resolve, 0));
    let cleared: Promise<void> | undefined;
    await h.dispatch('message', { data: { type: 'shirube:logout' }, waitUntil(value: Promise<void>) { cleared = value; } });
    await cleared;
    releaseAsset();
    assert.ok(pending, 'install must register its completion promise');
    await assert.rejects(pending);
    assert.deepEqual((await h.caches.keys()).filter(name => name.startsWith('shirube-')), []);
  });

  it('sirve rangos completos y sufijos, rechaza rangos inválidos y comunica cuotas agotadas', async () => {
    const h = await harness();
    let install: Promise<void> | undefined;
    await h.dispatch('install', { waitUntil(value: Promise<void>) { install = value; } });
    await install;
    const full = await h.fetchEvent(h.request('/course-audio/sample.ogg'));
    assert.equal(full!.status, 200);
    const range = await h.fetchEvent(h.request('/course-audio/sample.ogg', { headers: { Range: 'bytes=2-5' } }));
    assert.equal(range!.status, 206);
    assert.equal(range!.headers.get('Content-Range'), 'bytes 2-5/10');
    assert.equal(await range!.text(), '2345');
    const suffix = await h.fetchEvent(h.request('/course-audio/sample.ogg', { headers: { Range: 'bytes=-3' } }));
    assert.equal(await suffix!.text(), '789');
    const invalid = await h.fetchEvent(h.request('/course-audio/sample.ogg', { headers: { Range: 'bytes=99-' } }));
    assert.equal(invalid!.status, 416);
    const fullQuota = await harness({ quota: true });
    let quotaInstall: Promise<void> | undefined;
    await fullQuota.dispatch('install', { waitUntil(value: Promise<void>) { quotaInstall = value; } });
    await quotaInstall;
    const response = await fullQuota.fetchEvent(fullQuota.request('/course-audio/sample.ogg'));
    assert.equal(response!.status, 200);
    assert.ok(fullQuota.messages.some((message: any) => message.state === 'error'));

    const firstRange = await harness();
    let mediaInstall: Promise<void> | undefined;
    await firstRange.dispatch('install', { waitUntil(value: Promise<void>) { mediaInstall = value; } });
    await mediaInstall;
    const uncachedRange = await firstRange.fetchEvent(firstRange.request('/course-audio/sample.ogg', { headers: { Range: 'bytes=1-2' } }));
    assert.equal(uncachedRange!.status, 206);
    assert.equal(await uncachedRange!.text(), '12');
    assert.ok(firstRange.stores.get(`shirube-runtime-v1-${owner}-${version}`)?.has('https://shirube.example/course-audio/sample.ogg'));
  });
});

it('genera un hash de artefacto con imports estáticos/css y excluye imports dinámicos', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'shirube-offline-'));
  try {
    await mkdir(path.join(root, '.vite'), { recursive: true });
    await mkdir(path.join(root, 'assets'), { recursive: true });
    const files = ['index.html', 'assets/main.js', 'assets/main.css', 'assets/bootstrap.js', 'assets/course.js', 'assets/dynamic.js'];
    for (const file of files) await writeFile(path.join(root, file), file);
    await writeFile(path.join(root, '.vite/manifest.json'), JSON.stringify({
      'index.html': { file: 'assets/main.js', isEntry: true, imports: ['src/main.tsx'], css: ['assets/main.css'] },
      'src/main.tsx': { file: 'assets/main.js', imports: ['prototipo-ui/inicio-cero.tsx'], dynamicImports: ['assets/dynamic.js'] },
      'prototipo-ui/inicio-cero.tsx': { file: 'assets/bootstrap.js', imports: ['assets/course.ts'] },
      'assets/course.ts': { file: 'assets/course.js' },
      'assets/dynamic.js': { file: 'assets/dynamic.js' },
    }));
    execFileSync(process.execPath, ['scripts/generate-offline-manifest.ts', '--root', root], { cwd: process.cwd() });
    const generated = JSON.parse(await readFile(path.join(root, 'offline-manifest.json'), 'utf8'));
    assert.equal(generated.schema, 1);
    assert.match(generated.version, /^[a-f0-9]{64}$/u);
    assert.deepEqual(generated.files.map((file: { path: string }) => file.path), [
      'assets/bootstrap.js', 'assets/course.js', 'assets/main.css', 'assets/main.js', 'index.html',
    ]);
    assert.doesNotThrow(() => execFileSync(process.execPath, ['scripts/generate-offline-manifest.ts', '--root', root, '--check'], { cwd: process.cwd() }));
  } finally { await rm(root, { recursive: true, force: true }); }
});
