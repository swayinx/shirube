/* Private Shirube shell/runtime cache. API responses and credentials never enter Cache API. */
const PREFIX = 'shirube-';
const META_CACHE = 'shirube-meta-v1';
const META_URL = new URL('/__shirube__/last-owner', self.location.origin).href;
const READY_PATH = '/__shirube__/shell-ready';
const MANIFEST_PATH = '/offline-manifest.json';
const OWNER_RE = /^[a-f0-9]{64}$/u;
const shellJobs = new Map();
let identityTransition = Promise.resolve();
let identityGeneration = 0;
let observationSequence = 0;

const shellName = (owner, version) => `${PREFIX}shell-v1-${owner}-${version}`;
const runtimeName = (owner, version) => `${PREFIX}runtime-v1-${owner}-${version}`;
const sameOrigin = (url) => url.origin === self.location.origin;
const notify = async (state, messageEs) => {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clients) client.postMessage({ type: 'shirube:offline-status', state, messageEs });
};

async function readOwner() {
  const response = await (await caches.open(META_CACHE)).match(META_URL);
  if (!response) return null;
  try {
    const value = await response.json();
    return OWNER_RE.test(value.ownerId) && Number.isSafeInteger(value.version) ? value : null;
  } catch { return null; }
}

async function purgeShirubeCaches() {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX)) await caches.delete(name);
}

function serializeIdentity(operation) {
  const transition = identityTransition.then(operation);
  identityTransition = transition.catch(() => {});
  return transition;
}

function rememberIdentity(identity, sequence) {
  return serializeIdentity(async () => {
    if (sequence !== observationSequence) return null;
    const previous = await readOwner();
    if (sequence !== observationSequence) return null;
    if (previous && previous.ownerId !== identity.ownerId) {
      identityGeneration++;
      await purgeShirubeCaches();
      await notify('identity-changed', 'La cuenta cambió; se borró la caché privada anterior.');
    }
    await (await caches.open(META_CACHE)).put(META_URL, Response.json({
      ...identity,
      artifactVersion: previous?.ownerId === identity.ownerId ? previous.artifactVersion : null,
    }));
    return await readOwner();
  });
}

function validIdentityResponse(response) {
  if (!response || response.status !== 200 || response.redirected || response.type === 'opaqueredirect') return null;
  if (!(response.headers.get('content-type') || '').toLowerCase().includes('application/json')) return null;
  return response.clone().json().then(value => {
    if (!value || !OWNER_RE.test(value.ownerId) || !Number.isSafeInteger(value.version) || value.version < 1) return null;
    return { ownerId: value.ownerId, version: value.version };
  }).catch(() => null);
}

async function observeMe(request) {
  const sequence = ++observationSequence;
  const generation = identityGeneration;
  let response;
  try {
    const url = new URL('/api/v1/me', self.location.origin);
    response = await fetch(new Request(url, { method: 'GET', credentials: 'same-origin', redirect: 'manual', headers: { Accept: 'application/json', 'X-Requested-With':'XMLHttpRequest' } }));
  } catch { return { identity: null, networkError: true }; }
  if (response.status === 401 || response.status === 403 || response.status >= 300 && response.status < 400) {
    if (sequence === observationSequence) await serializeIdentity(async () => {
      if (sequence !== observationSequence) return;
      identityGeneration++;
      await purgeShirubeCaches();
      await notify('identity-changed', 'La sesión terminó o no está autorizada; se borró la caché privada.');
    });
    return { identity: null, response };
  }
  const identity = await validIdentityResponse(response);
  if (!identity) return { identity: null, response };
  let remembered = await rememberIdentity(identity, sequence);
  // Parallel asset checks may finish after another check of the same account.
  // Reuse only the current identical owner, never an observation across logout/change.
  if (!remembered && generation === identityGeneration) {
    const current = await readOwner();
    if (generation === identityGeneration && current?.ownerId === identity.ownerId) remembered = current;
  }
  return { identity: remembered, response };
}

async function manifestForInstall() {
  const response = await fetch(new Request(new URL(MANIFEST_PATH, self.location.origin), { credentials: 'same-origin', redirect: 'manual' }));
  if (response.status !== 200 || response.redirected || !(response.headers.get('content-type') || '').toLowerCase().includes('json'))
    throw new Error('No se pudo leer el manifiesto offline.');
  const manifest = await response.json();
  if (manifest?.schema !== 1 || !/^[a-f0-9]{64}$/u.test(manifest.version) || !Array.isArray(manifest.files) || !manifest.files.length)
    throw new Error('El manifiesto offline no es válido.');
  for (const file of manifest.files) {
    if (typeof file?.path !== 'string' || file.path.startsWith('/') || file.path.includes('\\') || file.path.includes('?') || file.path.includes('#'))
      throw new Error('El manifiesto contiene una ruta inválida.');
    try {
      for (const segment of file.path.split('/')) {
        const decoded = decodeURIComponent(segment);
        if (decoded === '.' || decoded === '..' || decoded.includes('/') || decoded.includes('\\')) throw new Error();
      }
    } catch { throw new Error('El manifiesto contiene una ruta inválida.'); }
    if (!Number.isSafeInteger(file.bytes) || file.bytes < 0 || !/^[a-f0-9]{64}$/u.test(file.sha256))
      throw new Error('El manifiesto no contiene integridad verificable para todos los archivos.');
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(manifest.files)));
  const computed = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
  if (computed !== manifest.version) throw new Error('La versión del manifiesto no coincide con sus archivos.');
  return manifest;
}

async function verifiedAsset(response, file) {
  const body = await response.arrayBuffer();
  if (body.byteLength !== file.bytes) throw new Error(`Tamaño inesperado en ${file.path}.`);
  const digest = await crypto.subtle.digest('SHA-256', body);
  const actual = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
  if (actual !== file.sha256) throw new Error(`Hash inesperado en ${file.path}.`);
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
}

async function installShell(identity, manifest, generation = identityGeneration) {
  const finalName = shellName(identity.ownerId, manifest.version);
  const stageName = `${PREFIX}install-${identity.ownerId}-${manifest.version}-${Date.now()}`;
  const stage = await caches.open(stageName);
  try {
    for (const file of manifest.files) {
      const url = new URL(file.path, self.location.origin);
      if (!sameOrigin(url)) throw new Error('Ruta fuera del origen.');
      const response = await fetch(new Request(url, { credentials: 'same-origin', redirect: 'manual' }));
      if (response.status !== 200 || response.redirected || response.type === 'opaqueredirect' ||
          response.headers.has('Set-Cookie') ||
          (response.headers.get('content-type') || '').toLowerCase().includes('text/html') && /\.(?:js|css|json|woff2?|ogg|opus|m4a|mp3|wav|apack)$/iu.test(url.pathname))
        throw new Error(`No se pudo descargar ${file.path}.`);
      await stage.put(url.href, await verifiedAsset(response, file));
    }
    await serializeIdentity(async () => {
      if (generation !== identityGeneration) throw new Error('La identidad cambió durante la descarga offline.');
      const metadata = await readOwner();
      if (metadata?.ownerId !== identity.ownerId)
        throw new Error('La identidad cambió durante la descarga offline.');
      const ready = new URL(READY_PATH, self.location.origin);
      const target = await caches.open(finalName);
      for (const request of await stage.keys()) await target.put(request, await stage.match(request));
      await target.put(ready.href, Response.json({ ownerId: identity.ownerId, version: manifest.version }));
      await (await caches.open(META_CACHE)).put(META_URL, Response.json({ ...metadata, artifactVersion: manifest.version }));
    });
    await caches.delete(stageName);
  } catch (error) {
    await caches.delete(stageName);
    // A previous valid cache with the same name is retained unless this attempt created it.
    if (!(await (await caches.open(finalName)).match(new URL(READY_PATH, self.location.origin).href))) await caches.delete(finalName);
    throw error;
  }
}

async function prepareOwnerShell(identity, checkVersion = false) {
  const jobKey = identity.ownerId;
  if (shellJobs.has(jobKey)) return shellJobs.get(jobKey);
  const job = (async () => {
    if (!checkVersion && identity.artifactVersion) return identity;
    const generation = identityGeneration;
    const manifest = await manifestForInstall();
    if (generation !== identityGeneration) throw new Error('La identidad cambió durante la descarga offline.');
    if (identity.artifactVersion !== manifest.version) await installShell(identity, manifest, generation);
    return await readOwner();
  })();
  shellJobs.set(jobKey, job);
  try { return await job; } finally { shellJobs.delete(jobKey); }
}

self.addEventListener('install', event => event.waitUntil((async () => {
  try {
    const checked = await observeMe();
    if (!checked.identity) throw new Error('Se necesita una sesión autorizada para preparar la caché offline.');
    const manifest = await manifestForInstall();
    await installShell(checked.identity, manifest, identityGeneration);
    await notify('ready', 'La app quedó descargada para esta cuenta y esta versión.');
  } catch {
    await notify('error', 'No se pudo completar la caché privada (sesión, red o cuota). La versión anterior se conserva.');
    throw new Error('Offline shell installation failed.');
  }
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const owner = await readOwner();
  if (owner) {
    if (!owner.artifactVersion) { await self.clients.claim(); return; }
    const current = shellName(owner.ownerId, owner.artifactVersion);
    const ready = await (await caches.open(current)).match(new URL(READY_PATH, self.location.origin).href);
    if (ready) {
      for (const name of await caches.keys())
        if ((name.startsWith(`${PREFIX}shell-v1-${owner.ownerId}-`) && name !== current) ||
            (name.startsWith(`${PREFIX}runtime-v1-${owner.ownerId}-`) && name !== runtimeName(owner.ownerId, owner.artifactVersion)))
          await caches.delete(name);
      await notify('ready', 'La app descargada está lista sin conexión.');
    }
  }
  await self.clients.claim();
})()));

async function rangeResponse(response, rangeHeader) {
  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/u.exec(rangeHeader || '');
  if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  let start, end;
  if (!match[1]) { const suffix = Number(match[2]); if (suffix <= 0) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } }); start = Math.max(0, size - suffix); end = size - 1; }
  else { start = Number(match[1]); end = match[2] ? Number(match[2]) : size - 1; }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  end = Math.min(end, size - 1);
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

function cacheableRuntime(request, response) {
  if (request.method !== 'GET' || !sameOrigin(new URL(request.url)) || response.status !== 200 || response.redirected ||
      request.headers.has('Authorization') || response.headers.has('Set-Cookie') ||
      (response.headers.get('content-type') || '').toLowerCase().includes('text/html')) return false;
  if (request.destination && ['script', 'style', 'image', 'font', 'audio', 'video'].includes(request.destination)) return true;
  return /\.(?:json|js|css|svg|png|webp|woff2?|ogg|opus|m4a|mp3|wav|apack)$/iu.test(new URL(request.url).pathname);
}

async function handlePrivateAsset(request) {
  const checked = await observeMe();
  if (!checked.identity) {
    if (!checked.networkError) return fetch(request);
    const previous = await readOwner();
    if (!previous) { await notify('offline', 'Sin conexión y sin una sesión offline previamente validada.'); return new Response('Inicia sesión con conexión y descarga la app o la lección.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
    await notify('offline', 'Sin conexión: se usa el contenido previamente descargado para la última cuenta validada.');
    return serveFromCache(request, previous);
  }
  let identity = checked.identity;
  const isNavigation = request.mode === 'navigate' || request.destination === 'document';
  if (!identity.artifactVersion || isNavigation) {
    try { identity = await prepareOwnerShell(identity, isNavigation); }
    catch {
      await notify('error', 'No se pudo completar la descarga privada; el contenido puede requerir conexión.');
      if (checked.identity.artifactVersion) return serveFromCache(request, checked.identity);
      return fetch(request);
    }
  }
  return serveFromCache(request, identity, true);
}

async function serveFromCache(request, identity, online = false) {
  const url = new URL(request.url);
  const version = identity.artifactVersion;
  if (!version) return new Response('La app aún no tiene una versión offline completa.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const shell = await caches.open(shellName(identity.ownerId, version));
  const ready = await shell.match(new URL(READY_PATH, self.location.origin).href);
  if (!ready) { await notify('cache-miss', 'Esta versión de la app aún no se descargó completamente.'); return online ? fetch(request) : new Response('Esta app o lección no se descargó para uso sin conexión.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  let cached = await shell.match(url.href);
  const isNavigation = request.mode === 'navigate' || request.destination === 'document';
  if (!cached && isNavigation) cached = await shell.match(new URL('/index.html', self.location.origin).href);
  const runtime = await caches.open(runtimeName(identity.ownerId, version));
  if (!cached) cached = await runtime.match(url.href);
  if (cached) {
    await notify(online ? 'ready' : 'offline', online ? 'Cuenta verificada; contenido local disponible.' : 'Contenido previamente descargado disponible sin conexión.');
    if (request.headers.has('Range')) return rangeResponse(cached, request.headers.get('Range'));
    return cached;
  }
  if (!online) {
    await notify('cache-miss', 'Esta lección o este recurso no se descargó antes del corte.');
    return new Response(isNavigation ? 'Esta lección no está disponible sin conexión. Vuelve a la app cuando tengas conexión.' : 'Recurso no descargado para uso sin conexión.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  if (request.headers.has('Range') && /\.(?:ogg|opus|m4a|mp3|wav)$/iu.test(url.pathname)) {
    const headers = new Headers(request.headers);
    const range = headers.get('Range');
    headers.delete('Range');
    const fullRequest = new Request(request, { headers });
    const fullResponse = await fetch(fullRequest);
    if (fullResponse.status === 200 && !fullResponse.redirected) {
      if (cacheableRuntime(fullRequest, fullResponse)) {
        try { await runtime.put(url.href, fullResponse.clone()); }
        catch { await notify('error', 'No se pudo guardar este audio; puede requerir conexión para volver a abrirlo.'); }
      }
      return rangeResponse(fullResponse, range);
    }
    return fetch(request);
  }
  const response = await fetch(request);
  if (cacheableRuntime(request, response)) {
    try { await runtime.put(url.href, response.clone()); }
    catch { await notify('error', 'No se pudo guardar este recurso; puede requerir conexión para volver a abrirlo.'); }
  }
  return response;
}

function revokeOfflineAccess() {
  identityGeneration++;
  observationSequence++;
  return serializeIdentity(async () => {
    await purgeShirubeCaches();
    await notify('identity-changed', 'Se borró la caché privada al cerrar sesión.');
  });
}
self.addEventListener('message', event => {
  if (event.data?.type === 'shirube:logout') event.waitUntil(revokeOfflineAccess());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (!sameOrigin(url) || request.method !== 'GET') return;
  if (url.pathname === '/cdn-cgi/access/logout') {
    event.waitUntil(revokeOfflineAccess());
    return; // Cloudflare must handle the real logout navigation, never the cached shell.
  }
  if (url.pathname.startsWith('/cdn-cgi/')) return;
  if (url.pathname === '/sw.js' || url.pathname === MANIFEST_PATH || url.pathname.startsWith('/__shirube__/')) return;
  if (url.pathname.startsWith('/api/')) {
    // APIs are always network-only. /me is observed solely to validate identity and purge caches.
    if (url.pathname === '/api/v1/me' && !url.search) event.respondWith((async () => {
      const result = await observeMe(request);
      if (result.response) return result.response;
      return fetch(request);
    })());
    return;
  }
  event.respondWith(handlePrivateAsset(request));
});
