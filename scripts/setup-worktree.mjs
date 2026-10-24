import { spawnSync } from 'node:child_process';
import { readFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--media-from')) throw new Error('Uso: npm run setup:worktree [-- --media-from <checkout>]');
const git = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: root, encoding: 'utf8' });
const mediaRoot = args[1] ? resolve(args[1]) : git.status === 0 ? dirname(git.stdout.trim()) : root;
const run = (command, params) => {
  const result = spawnSync(command, params, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
};
run(process.execPath, [fileURLToPath(new URL('update-continuation.mjs', import.meta.url)), '--install']);
run('npm', ['ci']);
const manifest = JSON.parse(await readFile(new URL('../src/course/media-catalog.json', import.meta.url), 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
let copied = 0, checked = 0;
for (const media of manifest.resources) {
  if (media.kind !== 'audio' || media.status !== 'available') continue;
  if (!media.file || !/^[a-f0-9]{64}$/.test(media.sha256 ?? '')) throw new Error(`${media.id}: archivo/hash requerido`);
  const destination = resolve(root, media.file);
  if (!destination.startsWith(root)) throw new Error(`${media.id}: ruta fuera del proyecto`);
  let bytes;
  try { bytes = await readFile(destination); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (!bytes || digest(bytes) !== media.sha256) {
    const source = resolve(mediaRoot, media.file);
    if (source === destination) throw new Error(`${media.id}: audio ausente o hash inválido; usar --media-from <checkout con medios verificados>`);
    const original = await readFile(source);
    if (digest(original) !== media.sha256) throw new Error(`${media.id}: hash incorrecto en origen`);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(source, destination);
    if (digest(await readFile(destination)) !== media.sha256) throw new Error(`${media.id}: hash incorrecto tras copiar`);
    copied++;
  }
  checked++;
}
console.log(`Medios: ${checked} audios verificados, ${copied} copiados; pronunciación sin cambio.`);
// El resto de derivados viaja en el commit base; no regenerarlo sin cambiar entradas.
run(process.execPath, [fileURLToPath(new URL('curriculum.mjs', import.meta.url))]);
