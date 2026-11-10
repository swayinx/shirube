#!/usr/bin/env node
/**
 * Verifica que ningún archivo de la capa visual (`src/ui/` y `src/screens/`)
 * contenga caracteres japoneses (Hiragana, Katakana o Kanji CJK) fuera del componente <Jp>.
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const JP_CHAR_REGEX = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf]/;

async function collectTsxFiles(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...(await collectTsxFiles(fullPath)));
      } else if (entry.name.endsWith('.tsx')) {
        files.push(fullPath.split(path.sep).join('/'));
      }
    }
    return files;
  } catch {
    return [];
  }
}

const uiFiles = [
  ...(await collectTsxFiles('src/ui')),
  ...(await collectTsxFiles('src/screens'))
];

const violations = [];

for (const file of uiFiles) {
  const raw = await readFile(file, 'utf8');
  // Quitamos comentarios de bloque y de línea
  const withoutComments = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  // Quitamos el interior de cualquier bloque <Jp ...>...</Jp>
  const strippedJp = withoutComments.replace(/<Jp\b[^>]*>[\s\S]*?<\/Jp>/g, '');

  const lines = strippedJp.split('\n');
  lines.forEach((line, index) => {
    if (JP_CHAR_REGEX.test(line)) {
      violations.push(`${file}:${index + 1}: Carácter japonés fuera de <Jp>: ${line.trim()}`);
    }
  });
}

if (violations.length > 0) {
  console.error('check:jp FALLÓ — Se encontraron caracteres japoneses fuera de <Jp>:');
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  process.exit(1);
}

console.log(`check:jp OK — ${uiFiles.length} archivos visuales verificados sin japonés fuera de <Jp>.`);
