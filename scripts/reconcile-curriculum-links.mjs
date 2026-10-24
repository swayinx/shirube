import fs from 'node:fs/promises';
import { reconcileDispositionLinks } from './lib/curriculum-disposition-links.mjs';
const root = new URL('../', import.meta.url);
const target = new URL('src/content/curriculum-disposition.json', root);
if (process.argv.slice(2).some(arg => arg !== '--write')) throw new Error('Uso: node scripts/reconcile-curriculum-links.mjs [--write]');
const [disposition, artifact] = await Promise.all([target, new URL('src/course/content-batches.generated.json', root)].map(async file => JSON.parse(await fs.readFile(file, 'utf8'))));
const result = reconcileDispositionLinks(disposition, artifact);
if (process.argv.includes('--write')) await fs.writeFile(target, JSON.stringify(result.disposition, null, 2) + '\n');
console.log(JSON.stringify({ mode: process.argv.includes('--write') ? 'written' : 'proposal', scope: 'links to partial selections; no complete chapter or semantic approval', changes: result.changes }, null, 2));
