import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const directoryIndex=process.argv.indexOf('--dir');
const directory=directoryIndex<0?'dist/ui':process.argv[directoryIndex+1];
if(!directory)throw new TypeError('--dir requires the built application directory');
const manifest = JSON.parse(await readFile(`${directory}/.vite/manifest.json`,'utf8'));
const files = new Set();
function visit(key) { const entry=manifest[key]; if(!entry||files.has(entry.file)) return; files.add(entry.file); (entry.css||[]).forEach(f=>files.add(f)); (entry.imports||[]).forEach(visit); }
Object.entries(manifest).filter(([,v]) => (v as Record<string, any>)?.isEntry).forEach(([key]) => visit(key));
let initial = 0;
for(const file of files) initial += gzipSync(await readFile(`${directory}/${file}`)).byteLength;
const budgetKiB = 200;
const budgetBytes = budgetKiB * 1024;
const marginBytes = budgetBytes - initial;
assert(initial <= budgetBytes, `Entrada demasiado grande: ${initial} bytes gzip (${(initial/1024).toFixed(1)} KiB); excede el límite de ${budgetBytes} bytes por ${-marginBytes} bytes.`);
console.log(`CSS y JavaScript iniciales: ${initial} bytes gzip (${(initial/1024).toFixed(1)} KiB) / ${budgetBytes} bytes; margen ${marginBytes} bytes. No incluye ilustraciones ni medios.`);

// Check emitted parts too: a bundler may otherwise merge valid source shards.
const courseManifest = JSON.parse(await readFile('src/course/level-shards/manifest.json', 'utf8'));
const parts = Object.values(courseManifest.shardFilesByLevel ?? Object.fromEntries(courseManifest.levels.map(level => [level, [`${level}.json`]]))).flat();
let largestPart = 0;
for (const part of parts as string[]) {
  const name = `course-${part.replace(/\.json$/u, '')}`;
  const chunk = (Object.values(manifest) as Array<Record<string, any>>).find(entry => entry.name === name);
  assert.ok(chunk, `Falta la parte compilada ${name}; no agrupar niveles en un único chunk.`);
  const size = gzipSync(await readFile(`${directory}/${chunk.file}`)).byteLength;
  assert.ok(size <= 153600, `Parte compilada ${name}: ${size} B gzip excede 153600 B.`);
  largestPart = Math.max(largestPart, size);
}
const bootstrap = Object.keys(manifest).find(key => /(?:^|\/)inicio-cero\.tsx$/u.test(key));
assert.ok(bootstrap, 'Falta el bootstrap curricular en el manifiesto.');
visit(bootstrap);
let startup = 0;
for (const file of files) startup += gzipSync(await readFile(`${directory}/${file}`)).byteLength;
assert.ok(startup <= 1.2 * 1024 * 1024, `Arranque compilado: ${startup} B gzip excede 1,2 MiB.`);
console.log(`Curso compilado: ${parts.length} partes, mayor ${largestPart} B gzip; arranque completo CSS/JS ${startup} B gzip / 1,2 MiB.`);
