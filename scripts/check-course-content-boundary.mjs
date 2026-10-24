import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entry = resolve(root, 'prototipo-ui/start.tsx');
const eagerContent = /(?:^|\/)src\/course\/(?:f12-particles-batch(?:\.json|\.ts|\.runtime\.json|\.teaching\.json)|f12-particles-teaching\.ts|lesson-payloads\/(?!catalog-index\.json$|index\.json$)[^/]+\.json)$/u;
const importPattern = /(?:^|\n)\s*(?:import\s+(?!type\b)(?:[^'";]*?\s+from\s+)?|export\s+(?!type\b)[^'";]*?\s+from\s+)['"]([^'"]+)['"]/gu;
const dynamicPattern = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)|\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/gu;
const visited = new Set();
const chain = new Map([[entry, [entry]]]);
const queue = [entry];
const violations = [];

function resolveImport(from, specifier) {
  if (!specifier.startsWith('.')) return undefined;
  const base = resolve(dirname(from), specifier);
  for (const candidate of [base, ...['.ts', '.tsx', '.js', '.jsx', '.json'].map(ext => `${base}${ext}`), ...['index.ts', 'index.tsx'].map(name => resolve(base, name))]) {
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

while (queue.length) {
  const file = queue.shift();
  if (visited.has(file)) continue;
  visited.add(file);
  const source = await readFile(file, 'utf8');
  if (eagerContent.test(file.slice(root.length + 1).replaceAll('\\', '/'))) violations.push(chain.get(file));
  if (file === resolve(root, 'src/course/catalog.ts')) violations.push(chain.get(file));
  const relative = file.slice(root.length + 1).replaceAll('\\', '/');
  if (relative !== 'src/course/catalog.ts' && /(?:^|\n)\s*(?:import\s+(?!type\b)[^;\n]+?\sfrom\s*|export\s+\*\s+from\s*)['"](?:\.\/catalog|\.\.\/src\/course\/catalog)(?:\.ts)?['"]/mu.test(source)) {
    violations.push([...chain.get(file), `${file} [runtime import of source catalog; use generated catalog-runtime]`]);
  }
  if (/import\.meta\.glob/u.test(source) && /lesson-payloads\//u.test(source)
    && !(relative === 'src/course/lesson-payload-contract.ts' && /import\.meta\.glob<\{ default: LessonPayload \}>\(\['\.\/lesson-payloads\/\*\.json'/u.test(source) && !/eager:\s*true/u.test(source) && ['index.json','catalog-index.json','unit-requirements.json','review.all-introduced.json'].every(name=>source.includes(`!./lesson-payloads/${name}`)))) {
    violations.push([...chain.get(file), `${file} [unapproved payload glob]`]);
  }
  for (const match of source.matchAll(dynamicPattern)) {
    const specifier = match[1] ?? match[2];
    if (/f12-particles-(?:batch|teaching)|lesson-payloads\//u.test(specifier)) {
      if (relative === 'src/course/lesson-payload-contract.ts' && specifier === './lesson-payloads/*.json') continue;
      violations.push([...chain.get(file), `${file} [dynamic/require: ${specifier}]`]);
    }
    const dependency = resolveImport(file, specifier);
    if (dependency && !visited.has(dependency)) {
      chain.set(dependency, [...chain.get(file), dependency]);
      queue.push(dependency);
    }
  }
  for (const match of source.matchAll(importPattern)) {
    const dependency = resolveImport(file, match[1]);
    if (!dependency || visited.has(dependency)) continue;
    chain.set(dependency, [...chain.get(file), dependency]);
    queue.push(dependency);
  }
}

if (violations.length) {
  console.error('Frontera de contenido vulnerada: catálogo fuente, F12 eager o carga dinámica no permitida:');
  for (const path of violations) console.error(`  ${path.map(file => file.slice(root.length + 1)).join(' -> ')}`);
  process.exitCode = 1;
} else {
  console.log(`Frontera de contenido: Inicio no importa contenido F12 eager (${visited.size} módulos fuente inspeccionados).`);
}
