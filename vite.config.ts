import fs from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface StoredSyncEvent {
  id: string;
  profileId: string;
  at: string;
  [key: string]: unknown;
}

const LOCAL_SYNC_FILE = path.resolve(process.cwd(), '.local-sync', 'events.json');

function sortEventsChronologically(events: Iterable<StoredSyncEvent>): StoredSyncEvent[] {
  return Array.from(events).sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

/**
 * Middleware local sin dependencias externas que implementa `/api/v1/me` y `/api/v1/events`
 * según el contrato de `docs/funcionalidades/acceso-y-sincronizacion.md`.
 * Permite sincronizar eventos append-only entre distintos navegadores o dispositivos
 * en la red local durante `npm run dev` y `npm run preview`.
 */
function shirubeLocalSyncPlugin(): Plugin {
  let eventsById: Map<string, StoredSyncEvent> | null = null;
  let sortedEventsCache: StoredSyncEvent[] = [];
  let loadPromise: Promise<void> | null = null;
  let writeChain: Promise<void> = Promise.resolve();
  let writeSeq = 0;

  const ensureLoaded = async (): Promise<void> => {
    if (eventsById !== null) return;
    if (!loadPromise) {
      loadPromise = (async () => {
        const nextMap = new Map<string, StoredSyncEvent>();
        try {
          const raw = await fs.readFile(LOCAL_SYNC_FILE, 'utf8');
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (const ev of parsed) {
              if (ev && typeof ev.id === 'string' && typeof ev.at === 'string') {
                nextMap.set(ev.id, ev as StoredSyncEvent);
              }
            }
          }
        } catch {
          // Archivo inexistente o ilegible: iniciar con almacén vacío
        }
        eventsById = nextMap;
        sortedEventsCache = sortEventsChronologically(nextMap.values());
      })().finally(() => {
        loadPromise = null;
      });
    }
    await loadPromise;
  };

  const persistSnapshot = (snapshot: StoredSyncEvent[]): Promise<void> => {
    const payload = JSON.stringify(snapshot);
    writeChain = writeChain
      .catch(() => {})
      .then(async () => {
        const dir = path.dirname(LOCAL_SYNC_FILE);
        const tmpFile = path.join(dir, `.events.${process.pid}.${++writeSeq}.tmp`);
        try {
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(tmpFile, payload, 'utf8');
          await fs.rename(tmpFile, LOCAL_SYNC_FILE);
        } catch {
          await fs.rm(tmpFile, { force: true }).catch(() => {});
        }
      });
    return writeChain;
  };

  const attachMiddleware = (middlewares: {
    use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
  }) => {
    middlewares.use((req, res, next) => {
      const urlObj = new URL(req.url ?? '/', 'http://localhost:3000');

      if (urlObj.pathname === '/api/v1/me' && req.method === 'GET') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'private, no-store');
        res.end(
          JSON.stringify({
            ok: true,
            mode: 'local-vite-sync',
            protocolVersion: 1,
            defaultProfileId: 'perfil-principal'
          })
        );
        return;
      }

      if (urlObj.pathname === '/api/v1/events') {
        if (req.method === 'GET') {
          const profileId = (urlObj.searchParams.get('profileId') ?? 'perfil-principal').trim();
          void ensureLoaded()
            .then(() => {
              const profileEvents = sortedEventsCache.filter(
                (ev) =>
                  ev.profileId === profileId ||
                  (profileId === 'perfil-principal' &&
                    (!ev.profileId || ev.profileId === 'default'))
              );

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('Cache-Control', 'private, no-store');
              res.end(
                JSON.stringify({
                  format: 'shirube-append-log',
                  schemaVersion: 1,
                  exportedAt: new Date().toISOString(),
                  profileId,
                  eventsCount: profileEvents.length,
                  events: profileEvents
                })
              );
            })
            .catch(() => {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: false, error: 'Error al leer el registro local' }));
            });
          return;
        }

        if (req.method === 'POST') {
          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          req.on('error', () => {
            if (!res.headersSent) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: false, error: 'Error al leer el cuerpo de la petición' }));
            }
          });
          req.on('end', () => {
            void ensureLoaded()
              .then(async () => {
                const rawBody = Buffer.concat(chunks).toString('utf8');
                const parsed = JSON.parse(rawBody) as {
                  profileId?: string;
                  events?: StoredSyncEvent[];
                };
                const targetProfileId = (parsed.profileId ?? 'perfil-principal').trim();
                const incoming = Array.isArray(parsed.events) ? parsed.events : [];
                const storeMap = eventsById!;

                let addedCount = 0;
                let changed = false;
                for (const ev of incoming) {
                  if (ev && typeof ev.id === 'string' && typeof ev.at === 'string') {
                    if (!storeMap.has(ev.id)) {
                      addedCount++;
                    }
                    storeMap.set(ev.id, {
                      ...ev,
                      profileId:
                        !ev.profileId || ev.profileId === 'default'
                          ? targetProfileId
                          : ev.profileId
                    });
                    changed = true;
                  }
                }

                if (changed) {
                  sortedEventsCache = sortEventsChronologically(storeMap.values());
                  await persistSnapshot(sortedEventsCache);
                }

                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.setHeader('Cache-Control', 'private, no-store');
                res.end(
                  JSON.stringify({
                    ok: true,
                    addedCount,
                    totalStored: sortedEventsCache.length
                  })
                );
              })
              .catch(() => {
                if (!res.headersSent) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json; charset=utf-8');
                  res.end(JSON.stringify({ ok: false, error: 'Payload JSON inválido' }));
                }
              });
          });
          return;
        }
      }

      next();
    });
  };

  return {
    name: 'shirube-local-sync-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    }
  };
}

/**
 * Sirve `src/sw.ts` en `/sw.js` durante `vite dev` eliminando tipos sin inyectar HMR.
 * En `vite build`, Rollup compila `src/sw.ts` directamente a `dist/sw.js`.
 */
function shirubeServiceWorkerPlugin(): Plugin {
  const swSourcePath = path.resolve(process.cwd(), 'src', 'sw.ts');
  return {
    name: 'shirube-service-worker',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlObj = new URL(req.url ?? '/', 'http://localhost:3000');
        if (urlObj.pathname === '/sw.js' && (req.method === 'GET' || req.method === 'HEAD')) {
          void fs
            .readFile(swSourcePath, 'utf8')
            .then((source) => {
              const code = stripTypeScriptTypes(source, { mode: 'strip' });
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.setHeader('Service-Worker-Allowed', '/');
              res.end(req.method === 'HEAD' ? undefined : code);
            })
            .catch((err) => {
              server.config.logger.error(`Error compilando /sw.js desde src/sw.ts: ${String(err)}`);
              res.statusCode = 500;
              res.end('Error al compilar el Service Worker');
            });
          return;
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), shirubeLocalSyncPlugin(), shirubeServiceWorkerPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(process.cwd(), 'index.html'),
        sw: path.resolve(process.cwd(), 'src/sw.ts')
      },
      output: {
        entryFileNames(chunkInfo) {
          return chunkInfo.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js';
        },
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (normalized.includes('/node_modules/ts-fsrs/')) {
            return 'vendor-fsrs';
          }
          if (normalized.includes('/node_modules/wanakana/')) {
            return 'vendor-wanakana';
          }
          if (normalized.includes('/src/generated/stage-shards/')) {
            const match = normalized.match(
              /\/stage-shards\/(catalog|audio|accepted-meanings)-(Fundamentos|N5|N4|N3|N2|N1)\.json$/
            );
            if (match) {
              return `shard-${match[1]}-${match[2]!.toLowerCase()}`;
            }
            if (
              normalized.endsWith('/stage-shards/catalog-index.json') ||
              normalized.endsWith('/stage-shards/audio-meta.json')
            ) {
              return 'stage-index';
            }
          }
          if (normalized.endsWith('/src/course/real-frequency-data.json')) {
            return 'shard-frequency-corpus';
          }
          const jlptMatch = normalized.match(/\/src\/jlpt\/exams\/(n[1-5])-sample\.json$/);
          if (jlptMatch) {
            return `shard-jlpt-${jlptMatch[1]}`;
          }
          return undefined;
        }
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true
  },
  preview: {
    host: '0.0.0.0',
    port: 3000
  }
});
