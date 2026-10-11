import { decodeSnapshot, type Snapshot } from './engine';
import { media, units } from './content';
async function hash(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n => n.toString(16).padStart(2,'0')).join('');
}
const manifest = async () => ({ content:await Promise.all(units.map(async u => ({id:u.id,revision:1,state:u.state,review:u.review,sha256:await hash(u)}))), media:media.map(m => ({id:m.id,sha256:m.sha256,state:m.state,review:m.review})) });
export async function exportBackup(snapshot: Snapshot) {
  const payload = { snapshot:decodeSnapshot(snapshot), manifest:await manifest() };
  return {format:'shirube-local-backup',version:1,exportedAt:new Date().toISOString(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,sha256:await hash(payload),payload};
}
export async function importBackup(value: unknown): Promise<Snapshot> {
  const b = value as Awaited<ReturnType<typeof exportBackup>>;
  if (b?.format !== 'shirube-local-backup' || b.version !== 1 || !b.payload || !b.timeZone || await hash(b.payload) !== b.sha256) throw new Error('Respaldo incompatible o hash incorrecto. No se cambió el guardado.');
  if (JSON.stringify(b.payload.manifest) !== JSON.stringify(await manifest())) throw new Error('El manifiesto de contenido/medios no coincide; se requiere una migración explícita.');
  return decodeSnapshot(b.payload.snapshot);
}
export function download(value: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  const a = document.createElement('a'); a.href=url; a.download=filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
