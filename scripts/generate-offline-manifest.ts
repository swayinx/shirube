import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const rootArg = process.argv.find((value, index) => process.argv[index - 1] === '--root');
const root = path.resolve(rootArg || path.join(repo, 'dist/ui'));
const manifestPath = path.join(root, '.vite/manifest.json');
const target = path.join(root, 'offline-manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const keys = Object.keys(manifest);
const bootstrap = keys.filter(key => /(?:^|\/)inicio-cero\.tsx$/u.test(key));
if (bootstrap.length !== 1) throw new Error(`Se esperaba un bootstrap inicio-cero.tsx, encontrados: ${bootstrap.length}.`);
const htmlEntries = keys.filter(key => manifest[key]?.isEntry && /\.html$/iu.test(key));
if (htmlEntries.length !== 1) throw new Error(`Se esperaba una entrada HTML, encontradas: ${htmlEntries.length}.`);

const included = new Map();
const visited = new Set();
const visit = key => {
  if (visited.has(key)) return;
  visited.add(key);
  const entry = manifest[key];
  if (!entry) throw new Error(`Import estático no definido en manifest: ${key}`);
  for (const file of [entry.file, ...(entry.isEntry && /\.html$/iu.test(key) ? [key] : []), ...(entry.css || [])]) {
    let invalidPath = typeof file !== 'string' || file.startsWith('/') || file.includes('\\') || file.includes('?') || file.includes('#');
    if (!invalidPath) try {
      invalidPath = file.split('/').some(segment => {
        const decoded = decodeURIComponent(segment);
        return decoded === '.' || decoded === '..' || decoded.includes('/') || decoded.includes('\\');
      });
    } catch { invalidPath = true; }
    if (invalidPath)
      throw new Error(`Ruta insegura en manifest: ${file}`);
    included.set(file, true);
  }
  for (const imported of entry.imports || []) visit(imported);
};
visit(htmlEntries[0]);
visit(bootstrap[0]);

const files: Array<{ path: string; bytes: number; sha256: string }> = [];
for (const file of [...included.keys()].sort()) {
  const bytes = await readFile(path.join(root, file));
  files.push({ path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
}
const version = createHash('sha256').update(JSON.stringify(files)).digest('hex');
const output = `${JSON.stringify({ schema: 1, version, files }, null, 2)}\n`;
if (check) {
  if (await readFile(target, 'utf8').catch(() => '') !== output) throw new Error('offline-manifest.json está ausente u obsoleto.');
} else await writeFile(target, output);
console.log(`Offline manifest ${check ? 'vigente' : 'generado'}: ${files.length} archivos, versión ${version}.`);
