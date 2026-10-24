import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const directoryIndex=process.argv.indexOf('--dir');
const directory=directoryIndex<0?'dist/ui':process.argv[directoryIndex+1];
if(!directory)throw new TypeError('--dir requires the built application directory');
const manifest = JSON.parse(await readFile(`${directory}/.vite/manifest.json`,'utf8'));
const files = new Set();
function visit(key) { const entry=manifest[key]; if(!entry||files.has(entry.file)) return; files.add(entry.file); (entry.css||[]).forEach(f=>files.add(f)); (entry.imports||[]).forEach(visit); }
Object.entries(manifest).filter(([,v])=>v.isEntry).forEach(([key])=>visit(key));
let initial = 0;
for(const file of files) initial += gzipSync(await readFile(`${directory}/${file}`)).byteLength;
const budgetKiB = 200;
const budgetBytes = budgetKiB * 1024;
const marginBytes = budgetBytes - initial;
assert(initial <= budgetBytes, `Entrada demasiado grande: ${initial} bytes gzip (${(initial/1024).toFixed(1)} KiB); excede el límite de ${budgetBytes} bytes por ${-marginBytes} bytes.`);
console.log(`CSS y JavaScript iniciales: ${initial} bytes gzip (${(initial/1024).toFixed(1)} KiB) / ${budgetBytes} bytes; margen ${marginBytes} bytes. No incluye ilustraciones ni medios.`);
