import fs from 'node:fs';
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

function readLocalSyncStore(): StoredSyncEvent[] {
  try {
    if (!fs.existsSync(LOCAL_SYNC_FILE)) return [];
    const raw = fs.readFileSync(LOCAL_SYNC_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSyncStore(events: StoredSyncEvent[]): void {
  try {
    fs.mkdirSync(path.dirname(LOCAL_SYNC_FILE), { recursive: true });
    fs.writeFileSync(LOCAL_SYNC_FILE, JSON.stringify(events, null, 2), 'utf8');
  } catch {
    // Ignore write errors in read-only environments
  }
}

/**
 * Middleware local sin dependencias externas que implementa `/api/v1/me` y `/api/v1/events`
 * según el contrato de `docs/funcionalidades/acceso-y-sincronizacion.md`.
 * Permite sincronizar eventos append-only entre distintos navegadores o dispositivos
 * en la red local durante `npm run dev` y `npm run preview`.
 */
function shirubeLocalSyncPlugin(): Plugin {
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
          const allEvents = readLocalSyncStore();
          const profileEvents = allEvents
            .filter(
              (ev) =>
                ev.profileId === profileId ||
                (profileId === 'perfil-principal' &&
                  (!ev.profileId || ev.profileId === 'default'))
            )
            .sort((a, b) => String(a.at).localeCompare(String(b.at)));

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
          return;
        }

        if (req.method === 'POST') {
          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          req.on('end', () => {
            try {
              const rawBody = Buffer.concat(chunks).toString('utf8');
              const parsed = JSON.parse(rawBody) as {
                profileId?: string;
                events?: StoredSyncEvent[];
              };
              const targetProfileId = (parsed.profileId ?? 'perfil-principal').trim();
              const incoming = Array.isArray(parsed.events) ? parsed.events : [];
              const existing = readLocalSyncStore();
              const byId = new Map<string, StoredSyncEvent>(
                existing.map((ev) => [ev.id, ev])
              );

              let addedCount = 0;
              for (const ev of incoming) {
                if (ev && typeof ev.id === 'string' && typeof ev.at === 'string') {
                  if (!byId.has(ev.id)) {
                    addedCount++;
                  }
                  byId.set(ev.id, {
                    ...ev,
                    profileId:
                      !ev.profileId || ev.profileId === 'default'
                        ? targetProfileId
                        : ev.profileId
                  });
                }
              }

              const merged = Array.from(byId.values()).sort((a, b) =>
                String(a.at).localeCompare(String(b.at))
              );
              writeLocalSyncStore(merged);

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('Cache-Control', 'private, no-store');
              res.end(
                JSON.stringify({
                  ok: true,
                  addedCount,
                  totalStored: merged.length
                })
              );
            } catch {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: false, error: 'Payload JSON inválido' }));
            }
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

export default defineConfig({
  plugins: [react(), tailwindcss(), shirubeLocalSyncPlugin()],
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
