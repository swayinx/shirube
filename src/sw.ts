/* Private Shirube shell/runtime cache. API responses and credentials never enter Cache API. */

interface SwOwnerIdentity {
  ownerId: string;
  version: number;
  artifactVersion?: string | null;
}

interface SwManifestFile {
  path: string;
  bytes: number;
  sha256: string;
}

interface SwManifest {
  schema: 1;
  version: string;
  files: SwManifestFile[];
}

interface SwObserveResult {
  identity: SwOwnerIdentity | null;
  networkError?: boolean;
  response?: Response;
}

interface SwMessageData {
  type?: string;
}

const sw = self as unknown as ServiceWorkerGlobalScope;

const PREFIX = 'shirube-';
const META_CACHE = 'shirube-meta-v1';
const META_URL = new URL('/__shirube__/last-owner', sw.location.origin).href;
const READY_PATH = '/__shirube__/shell-ready';
const MANIFEST_PATH = '/offline-manifest.json';
const OWNER_RE = /^[a-f0-9]{64}$/u;
const shellJobs = new Map<string, Promise<SwOwnerIdentity | null>>();
let identityTransition: Promise<unknown> = Promise.resolve();
let identityGeneration = 0;
let observationSequence = 0;

const shellName = (owner: string, version: string): string => `${PREFIX}shell-v1-${owner}-${version}`;
const runtimeName = (owner: string, version: string): string => `${PREFIX}runtime-v1-${owner}-${version}`;
const sameOrigin = (url: URL): boolean => url.origin === sw.location.origin;

const notify = async (state: string, messageEs: string): Promise<void> => {
  const clients = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage({ type: 'shirube:offline-status', state, messageEs });
  }
};

async function readOwner(): Promise<SwOwnerIdentity | null> {
  const response = await (await caches.open(META_CACHE)).match(META_URL);
  if (!response) return null;
  try {
    const value = (await response.json()) as Partial<SwOwnerIdentity> | null;
    if (
      value &&
      typeof value.ownerId === 'string' &&
      OWNER_RE.test(value.ownerId) &&
      typeof value.version === 'number' &&
      Number.isSafeInteger(value.version)
    ) {
      return {
        ownerId: value.ownerId,
        version: value.version,
        artifactVersion: typeof value.artifactVersion === 'string' ? value.artifactVersion : null,
      };
    }
    return null;
  } catch (_err) {
    // Metadata corrupta o ilegible: se trata como ausencia de propietario validado.
    return null;
  }
}

async function purgeShirubeCaches(): Promise<void> {
  for (const name of await caches.keys()) {
    if (name.startsWith(PREFIX)) await caches.delete(name);
  }
}

function serializeIdentity<T>(operation: () => Promise<T>): Promise<T> {
  const transition = identityTransition.then(operation);
  identityTransition = transition.catch(() => {});
  return transition;
}

function rememberIdentity(identity: SwOwnerIdentity, sequence: number): Promise<SwOwnerIdentity | null> {
  return serializeIdentity(async () => {
    if (sequence !== observationSequence) return null;
    const previous = await readOwner();
    if (sequence !== observationSequence) return null;
    if (previous && previous.ownerId !== identity.ownerId) {
      identityGeneration++;
      await purgeShirubeCaches();
      await notify('identity-changed', 'La cuenta cambió; se borró la caché privada anterior.');
    }
    await (await caches.open(META_CACHE)).put(
      META_URL,
      Response.json({
        ...identity,
        artifactVersion: previous?.ownerId === identity.ownerId ? (previous.artifactVersion ?? null) : null,
      })
    );
    return await readOwner();
  });
}

function validIdentityResponse(response: Response): Promise<SwOwnerIdentity | null> | null {
  if (!response || response.status !== 200 || response.redirected || response.type === 'opaqueredirect') return null;
  if (!(response.headers.get('content-type') || '').toLowerCase().includes('application/json')) return null;
  return response
    .clone()
    .json()
    .then((value: unknown): SwOwnerIdentity | null => {
      const candidate = value as Partial<SwOwnerIdentity> | null;
      if (
        !candidate ||
        typeof candidate.ownerId !== 'string' ||
        !OWNER_RE.test(candidate.ownerId) ||
        typeof candidate.version !== 'number' ||
        !Number.isSafeInteger(candidate.version) ||
        candidate.version < 1
      ) {
        return null;
      }
      return { ownerId: candidate.ownerId, version: candidate.version };
    })
    .catch(() => null);
}

async function observeMe(_request?: Request): Promise<SwObserveResult> {
  const sequence = ++observationSequence;
  const generation = identityGeneration;
  let response: Response;
  try {
    const url = new URL('/api/v1/me', sw.location.origin);
    response = await fetch(
      new Request(url, {
        method: 'GET',
        credentials: 'same-origin',
        redirect: 'manual',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      })
    );
  } catch (_err) {
    // Error de red al consultar identidad: se señaliza explícitamente al llamador para fallback offline.
    return { identity: null, networkError: true };
  }
  if (response.status === 401 || response.status === 403 || (response.status >= 300 && response.status < 400)) {
    if (sequence === observationSequence) {
      await serializeIdentity(async () => {
        if (sequence !== observationSequence) return;
        identityGeneration++;
        await purgeShirubeCaches();
        await notify('identity-changed', 'La sesión terminó o no está autorizada; se borró la caché privada.');
      });
    }
    return { identity: null, response };
  }
  const identityPromise = validIdentityResponse(response);
  const identity = identityPromise ? await identityPromise : null;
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

async function manifestForInstall(): Promise<SwManifest> {
  const response = await fetch(
    new Request(new URL(MANIFEST_PATH, sw.location.origin), { credentials: 'same-origin', redirect: 'manual' })
  );
  if (
    response.status !== 200 ||
    response.redirected ||
    !(response.headers.get('content-type') || '').toLowerCase().includes('json')
  ) {
    throw new Error('No se pudo leer el manifiesto offline.');
  }
  const manifest = (await response.json()) as Partial<SwManifest> | null;
  if (
    !manifest ||
    manifest.schema !== 1 ||
    typeof manifest.version !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(manifest.version) ||
    !Array.isArray(manifest.files) ||
    !manifest.files.length
  ) {
    throw new Error('El manifiesto offline no es válido.');
  }
  for (const file of manifest.files) {
    if (
      typeof file?.path !== 'string' ||
      file.path.startsWith('/') ||
      file.path.includes('\\') ||
      file.path.includes('?') ||
      file.path.includes('#')
    ) {
      throw new Error('El manifiesto contiene una ruta inválida.');
    }
    try {
      for (const segment of file.path.split('/')) {
        const decoded = decodeURIComponent(segment);
        if (decoded === '.' || decoded === '..' || decoded.includes('/') || decoded.includes('\\')) {
          throw new Error('invalid segment');
        }
      }
    } catch (_err) {
      throw new Error('El manifiesto contiene una ruta inválida.');
    }
    if (!Number.isSafeInteger(file.bytes) || file.bytes < 0 || !/^[a-f0-9]{64}$/u.test(file.sha256)) {
      throw new Error('El manifiesto no contiene integridad verificable para todos los archivos.');
    }
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(manifest.files)));
  const computed = [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
  if (computed !== manifest.version) throw new Error('La versión del manifiesto no coincide con sus archivos.');
  return manifest as SwManifest;
}

async function verifiedAsset(response: Response, file: SwManifestFile): Promise<Response> {
  const body = await response.arrayBuffer();
  if (body.byteLength !== file.bytes) throw new Error(`Tamaño inesperado en ${file.path}.`);
  const digest = await crypto.subtle.digest('SHA-256', body);
  const actual = [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
  if (actual !== file.sha256) throw new Error(`Hash inesperado en ${file.path}.`);
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
}

async function installShell(
  identity: SwOwnerIdentity,
  manifest: SwManifest,
  generation: number = identityGeneration
): Promise<void> {
  const finalName = shellName(identity.ownerId, manifest.version);
  const stageName = `${PREFIX}install-${identity.ownerId}-${manifest.version}-${Date.now()}`;
  const stage = await caches.open(stageName);
  try {
    for (const file of manifest.files) {
      const url = new URL(file.path, sw.location.origin);
      if (!sameOrigin(url)) throw new Error('Ruta fuera del origen.');
      const response = await fetch(new Request(url, { credentials: 'same-origin', redirect: 'manual' }));
      if (
        response.status !== 200 ||
        response.redirected ||
        response.type === 'opaqueredirect' ||
        response.headers.has('Set-Cookie') ||
        ((response.headers.get('content-type') || '').toLowerCase().includes('text/html') &&
          /\.(?:js|css|json|woff2?|ogg|opus|m4a|mp3|wav|apack)$/iu.test(url.pathname))
      ) {
        throw new Error(`No se pudo descargar ${file.path}.`);
      }
      await stage.put(url.href, await verifiedAsset(response, file));
    }
    await serializeIdentity(async () => {
      if (generation !== identityGeneration) throw new Error('La identidad cambió durante la descarga offline.');
      const metadata = await readOwner();
      if (metadata?.ownerId !== identity.ownerId) {
        throw new Error('La identidad cambió durante la descarga offline.');
      }
      const ready = new URL(READY_PATH, sw.location.origin);
      const target = await caches.open(finalName);
      for (const request of await stage.keys()) {
        const stagedResponse = await stage.match(request);
        if (stagedResponse) await target.put(request, stagedResponse);
      }
      await target.put(ready.href, Response.json({ ownerId: identity.ownerId, version: manifest.version }));
      await (await caches.open(META_CACHE)).put(
        META_URL,
        Response.json({ ...metadata, artifactVersion: manifest.version })
      );
    });
    await caches.delete(stageName);
  } catch (error) {
    await caches.delete(stageName);
    // A previous valid cache with the same name is retained unless this attempt created it.
    if (!(await (await caches.open(finalName)).match(new URL(READY_PATH, sw.location.origin).href))) {
      await caches.delete(finalName);
    }
    throw error;
  }
}

async function prepareOwnerShell(
  identity: SwOwnerIdentity,
  checkVersion: boolean = false
): Promise<SwOwnerIdentity | null> {
  const jobKey = identity.ownerId;
  const existing = shellJobs.get(jobKey);
  if (existing) return existing;
  const job = (async (): Promise<SwOwnerIdentity | null> => {
    if (!checkVersion && identity.artifactVersion) return identity;
    const generation = identityGeneration;
    const manifest = await manifestForInstall();
    if (generation !== identityGeneration) throw new Error('La identidad cambió durante la descarga offline.');
    if (identity.artifactVersion !== manifest.version) await installShell(identity, manifest, generation);
    return await readOwner();
  })();
  shellJobs.set(jobKey, job);
  try {
    return await job;
  } finally {
    shellJobs.delete(jobKey);
  }
}

sw.addEventListener('install', (event: ExtendableEvent) =>
  event.waitUntil(
    (async () => {
      try {
        const checked = await observeMe();
        if (!checked.identity) throw new Error('Se necesita una sesión autorizada para preparar la caché offline.');
        const manifest = await manifestForInstall();
        await installShell(checked.identity, manifest, identityGeneration);
        await notify('ready', 'La app quedó descargada para esta cuenta y esta versión.');
      } catch (_err) {
        await notify(
          'error',
          'No se pudo completar la caché privada (sesión, red o cuota). La versión anterior se conserva.'
        );
        throw new Error('Offline shell installation failed.');
      }
    })()
  )
);

sw.addEventListener('activate', (event: ExtendableEvent) =>
  event.waitUntil(
    (async () => {
      const owner = await readOwner();
      if (owner) {
        if (!owner.artifactVersion) {
          await sw.clients.claim();
          return;
        }
        const current = shellName(owner.ownerId, owner.artifactVersion);
        const ready = await (await caches.open(current)).match(new URL(READY_PATH, sw.location.origin).href);
        if (ready) {
          for (const name of await caches.keys()) {
            if (
              (name.startsWith(`${PREFIX}shell-v1-${owner.ownerId}-`) && name !== current) ||
              (name.startsWith(`${PREFIX}runtime-v1-${owner.ownerId}-`) &&
                name !== runtimeName(owner.ownerId, owner.artifactVersion))
            ) {
              await caches.delete(name);
            }
          }
          await notify('ready', 'La app descargada está lista sin conexión.');
        }
      }
      await sw.clients.claim();
    })()
  )
);

async function rangeResponse(response: Response, rangeHeader: string | null): Promise<Response> {
  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/u.exec(rangeHeader || '');
  if (!match || (!match[1] && !match[2])) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  let start: number;
  let end: number;
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (suffix <= 0) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : size - 1;
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  end = Math.min(end, size - 1);
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

function cacheableRuntime(request: Request, response: Response): boolean {
  if (
    request.method !== 'GET' ||
    !sameOrigin(new URL(request.url)) ||
    response.status !== 200 ||
    response.redirected ||
    request.headers.has('Authorization') ||
    response.headers.has('Set-Cookie') ||
    (response.headers.get('content-type') || '').toLowerCase().includes('text/html')
  ) {
    return false;
  }
  if (request.destination && ['script', 'style', 'image', 'font', 'audio', 'video'].includes(request.destination)) {
    return true;
  }
  return /\.(?:json|js|css|svg|png|webp|woff2?|ogg|opus|m4a|mp3|wav|apack)$/iu.test(new URL(request.url).pathname);
}

async function handlePrivateAsset(request: Request): Promise<Response> {
  const checked = await observeMe();
  if (!checked.identity) {
    if (!checked.networkError) return fetch(request);
    const previous = await readOwner();
    if (!previous) {
      await notify('offline', 'Sin conexión y sin una sesión offline previamente validada.');
      return new Response('Inicia sesión con conexión y descarga la app o la lección.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    await notify('offline', 'Sin conexión: se usa el contenido previamente descargado para la última cuenta validada.');
    return serveFromCache(request, previous);
  }
  let identity: SwOwnerIdentity | null = checked.identity;
  const isNavigation = request.mode === 'navigate' || request.destination === 'document';
  if (!identity.artifactVersion || isNavigation) {
    try {
      identity = await prepareOwnerShell(identity, isNavigation);
    } catch (_err) {
      await notify('error', 'No se pudo completar la descarga privada; el contenido puede requerir conexión.');
      if (checked.identity.artifactVersion) return serveFromCache(request, checked.identity);
      return fetch(request);
    }
  }
  if (!identity) return fetch(request);
  return serveFromCache(request, identity, true);
}

async function serveFromCache(request: Request, identity: SwOwnerIdentity, online: boolean = false): Promise<Response> {
  const url = new URL(request.url);
  const version = identity.artifactVersion;
  if (!version) {
    return new Response('La app aún no tiene una versión offline completa.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const shell = await caches.open(shellName(identity.ownerId, version));
  const ready = await shell.match(new URL(READY_PATH, sw.location.origin).href);
  if (!ready) {
    await notify('cache-miss', 'Esta versión de la app aún no se descargó completamente.');
    return online
      ? fetch(request)
      : new Response('Esta app o lección no se descargó para uso sin conexión.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
  }
  let cached = await shell.match(url.href);
  const isNavigation = request.mode === 'navigate' || request.destination === 'document';
  if (!cached && isNavigation) cached = await shell.match(new URL('/index.html', sw.location.origin).href);
  const runtime = await caches.open(runtimeName(identity.ownerId, version));
  if (!cached) cached = await runtime.match(url.href);
  if (cached) {
    await notify(
      online ? 'ready' : 'offline',
      online ? 'Cuenta verificada; contenido local disponible.' : 'Contenido previamente descargado disponible sin conexión.'
    );
    if (request.headers.has('Range')) return rangeResponse(cached, request.headers.get('Range'));
    return cached;
  }
  if (!online) {
    await notify('cache-miss', 'Esta lección o este recurso no se descargó antes del corte.');
    return new Response(
      isNavigation
        ? 'Esta lección no está disponible sin conexión. Vuelve a la app cuando tengas conexión.'
        : 'Recurso no descargado para uso sin conexión.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
  if (request.headers.has('Range') && /\.(?:ogg|opus|m4a|mp3|wav)$/iu.test(url.pathname)) {
    const headers = new Headers(request.headers);
    const range = headers.get('Range');
    headers.delete('Range');
    const fullRequest = new Request(request, { headers });
    const fullResponse = await fetch(fullRequest);
    if (fullResponse.status === 200 && !fullResponse.redirected) {
      if (cacheableRuntime(fullRequest, fullResponse)) {
        try {
          await runtime.put(url.href, fullResponse.clone());
        } catch (_err) {
          await notify('error', 'No se pudo guardar este audio; puede requerir conexión para volver a abrirlo.');
        }
      }
      return rangeResponse(fullResponse, range);
    }
    return fetch(request);
  }
  const response = await fetch(request);
  if (cacheableRuntime(request, response)) {
    try {
      await runtime.put(url.href, response.clone());
    } catch (_err) {
      await notify('error', 'No se pudo guardar este recurso; puede requerir conexión para volver a abrirlo.');
    }
  }
  return response;
}

function revokeOfflineAccess(): Promise<void> {
  identityGeneration++;
  observationSequence++;
  return serializeIdentity(async () => {
    await purgeShirubeCaches();
    await notify('identity-changed', 'Se borró la caché privada al cerrar sesión.');
  });
}

sw.addEventListener('message', (event: ExtendableMessageEvent) => {
  const data = event.data as SwMessageData | null | undefined;
  if (data?.type === 'shirube:logout') event.waitUntil(revokeOfflineAccess());
});

sw.addEventListener('fetch', (event: FetchEvent) => {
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
    if (url.pathname === '/api/v1/me' && !url.search) {
      event.respondWith(
        (async () => {
          const result = await observeMe(request);
          if (result.response) return result.response;
          return fetch(request);
        })()
      );
    }
    return;
  }
  event.respondWith(handlePrivateAsset(request));
});
