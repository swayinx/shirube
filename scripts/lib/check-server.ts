import { createServer as createViteServer, type InlineConfig } from 'vite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

let shared;
/** Solo una ronda de checks con entradas inmutables; generadores y perf quedan aislados. */
export async function withSharedCheckServer(run) {
  if (shared) throw new Error('La ronda de checks ya está activa.');
  const cacheDir = await mkdtemp(join(tmpdir(), 'shirube-runtime-checks-'));
  shared = { cacheDir, servers: new Map() };
  try { return await run(); }
  finally {
    const current = shared;
    shared = undefined;
    try { await Promise.all([...current.servers.values()].map(async pending => (await pending).close())); }
    finally { await rm(cacheDir, { recursive: true, force: true }); }
  }
}
export async function createServer(options: InlineConfig = {}) {
  if (!shared || options.plugins?.length) return createViteServer(options);
  const root = resolve(options.root ?? process.cwd());
  if (!shared.servers.has(root)) shared.servers.set(root, createViteServer({
    root, configFile: false, cacheDir: shared.cacheDir, envDir: false,
    logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, watch: null, hmr: false },
  }));
  const server = await shared.servers.get(root);
  // Cerrar una cesión no destruye el servidor que usa la siguiente comprobación.
  return new Proxy(server, { get(target, key) { return key === 'close' ? async () => {} : Reflect.get(target, key); } });
}
