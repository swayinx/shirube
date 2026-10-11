import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json','utf8'));
const files = new Set();
function visit(key) { const entry=manifest[key]; if(!entry||files.has(entry.file)) return; files.add(entry.file); (entry.css||[]).forEach(f=>files.add(f)); (entry.imports||[]).forEach(visit); }
Object.entries(manifest).filter(([,v])=>v.isEntry).forEach(([key])=>visit(key));
let initial = 0;
for(const file of files) initial += gzipSync(await readFile(`dist/${file}`)).byteLength;
assert(initial <= 200*1024, `Entrada demasiado grande: ${(initial/1024).toFixed(1)} KiB gzip > 200 KiB`);
console.log(`Presupuesto inicial: ${(initial/1024).toFixed(1)} KiB gzip / 200 KiB. Los capítulos y vistas secundarias se cargan a demanda.`);
