import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const contractRaw = await readFile('src/theme-contract.json', 'utf8');
const contract = JSON.parse(contractRaw);
const themeFiles = (await readdir('src/themes')).filter(f => f.endsWith('.json'));

if (themeFiles.length !== 2) {
  throw new Error(
    `DESIGN.md exige exactamente 2 temas (claro y oscuro) en src/themes/*.json; se encontraron ${themeFiles.length}.`
  );
}

const schemes = new Set();

for (const file of themeFiles) {
  const theme = JSON.parse(await readFile(path.join('src/themes', file), 'utf8'));
  if (!theme.id || !theme.name || !['light', 'dark'].includes(theme.scheme)) {
    throw new Error(`Esquema inválido en src/themes/${file}`);
  }
  schemes.add(theme.scheme);
  for (const key of contract.colorKeys) {
    if (typeof theme.colors?.[key] !== 'string' || !theme.colors[key].startsWith('#')) {
      throw new Error(`Falta token de color ${key} en src/themes/${file}`);
    }
  }
}

if (!schemes.has('light') || !schemes.has('dark')) {
  throw new Error('Debe existir exactamente un tema light y un tema dark en src/themes/*.json');
}

async function scanAuthoredFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const normalized = full.split(path.sep).join('/');
    if (
      normalized === 'src/themes' ||
      normalized === 'src/generated' ||
      normalized === 'prototipo-ui/vendor' ||
      normalized === 'prototipo-ui/assets'
    ) {
      continue;
    }
    if (entry.isDirectory()) {
      results.push(...(await scanAuthoredFiles(full)));
    } else if (/\.(css|ts|tsx|js|jsx|json|html)$/.test(entry.name)) {
      results.push(normalized);
    }
  }
  return results;
}

const files = [
  ...(await scanAuthoredFiles('src')),
  ...(await scanAuthoredFiles('prototipo-ui')),
];

const hexLiteralPattern = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;
const rawColorFnPattern = /\b(?:rgb|rgba|hsl|hsla)\s*\(/i;

for (const file of files) {
  const content = await readFile(file, 'utf8');
  if (file.endsWith('.css') || file.endsWith('.tsx') || file.endsWith('.ts')) {
    const stripped = content.replace(/#[a-zA-Z0-9_-]+/g, match => {
      if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(match)) {
        return match;
      }
      return '';
    });
    if (hexLiteralPattern.test(stripped) || rawColorFnPattern.test(content)) {
      throw new Error(`Literal de color detectado fuera de src/themes/ en ${file}`);
    }
  }
}

console.log(`check:themes OK — ${themeFiles.length} temas validados (claro y oscuro), ${files.length} archivos verificados.`);
