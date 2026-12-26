import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/course/media-catalog.json'), 'utf8'));
const resources = catalog.resources.filter(resource => resource.status === 'available' && resource.file?.startsWith('public/course-audio/'))
  .map(resource => ({ id: resource.id, path: resource.file.slice('public'.length), mimeType: resource.mimeType }))
  .sort((a, b) => a.path.localeCompare(b.path, 'en'));
const target = path.join(root, 'worker/media-index.generated.json');
const expected = JSON.stringify({ schema: 1, resources }, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8') !== expected) throw new Error('Worker media index is stale');
} else fs.writeFileSync(target, expected);
console.log(`Worker media index: ${resources.length} authenticated paths`);
