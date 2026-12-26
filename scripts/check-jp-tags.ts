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
    const files: string[] = [];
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

const violations: string[] = [];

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

// Guardia B-01: verificar que el <link> principal de fuentes UI en index.html no incluya Klee+One
try {
  const indexHtml = await readFile('index.html', 'utf8');
  const mainUiLinks = [...indexHtml.matchAll(/<link\b[^>]*fonts\.googleapis\.com[^>]*>/gi)].map(
    (m) => m[0]
  );
  // Excluir el <noscript> de respaldo
  const withoutNoscript = indexHtml.replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');
  const activeUiLinks = [...withoutNoscript.matchAll(/<link\b[^>]*fonts\.googleapis\.com[^>]*>/gi)].map(
    (m) => m[0]
  );
  for (const link of activeUiLinks) {
    if (/Klee\+One/i.test(link)) {
      violations.push(
        `index.html: El <link> estático de fuentes UI no debe incluir Klee+One (evita doble descarga CJK): ${link}`
      );
    }
  }
  if (mainUiLinks.length === 0) {
    violations.push('index.html: No se encontró ningún <link> de fuentes Google Fonts.');
  }
} catch {
  // index.html ausente solo en entornos parciales
}

if (violations.length > 0) {
  console.error('check:jp FALLÓ — Se encontraron caracteres japoneses fuera de <Jp>:');
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  process.exit(1);
}

console.log(`check:jp OK — ${uiFiles.length} archivos visuales verificados sin japonés fuera de <Jp>.`);
