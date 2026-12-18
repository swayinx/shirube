#!/usr/bin/env node
/**
 * Genera aristas FIRe tipadas (word -> constituent kanji) desde src/generated/completeness-batches.json
 * estrictamente aisladas a modalidad 'reading' (nunca cruza hacia 'listening', 'typing' o 'writing').
 * Uso: node scripts/build-fire-edges.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const COMP_PATH = path.join(ROOT, 'src/generated/completeness-batches.json');
const OUT_PATH = path.join(ROOT, 'src/course/fire-edges.generated.json');
const checkOnly = process.argv.includes('--check');

const comp = JSON.parse(fs.readFileSync(COMP_PATH, 'utf8'));
const items = comp.items ?? [];

// Map single kanji char -> item id(s)
const kanjiItemByChar = new Map();
for (const it of items) {
  if (it.kind === 'kanji' && typeof it.jp === 'string' && Array.from(it.jp).length === 1) {
    kanjiItemByChar.set(it.jp, it.id);
  }
}

const edges = [];
const seen = new Set();
const KANJI_RE = /[\u4e00-\u9faf\u3400-\u4dbf]/;

for (const it of items) {
  if (it.kind !== 'word' && it.kind !== 'phrase') continue;
  const surface = it.jp ?? '';
  const chars = Array.from(surface).filter((ch) => KANJI_RE.test(ch));
  if (chars.length === 0) continue;
  const isOpaque = Boolean(it.ateji || it.opaqueCompound || it.irregularReading);
  const weight = chars.length === 1 ? 0.8 : Number((1 / chars.length).toFixed(3));
  for (const ch of chars) {
    const targetId = kanjiItemByChar.get(ch);
    if (!targetId || targetId === it.id) continue;
    const edgeKey = `${it.id}->${targetId}:reading`;
    if (seen.has(edgeKey)) continue;
    seen.add(edgeKey);
    edges.push({
      fromId: it.id,
      toId: targetId,
      modality: 'reading',
      weight,
      ...(isOpaque ? { opaqueCompound: true } : {})
    });
  }
}

const payload = {
  schema: 'shirube.fire-edges.v1',
  edgeCount: edges.length,
  modalities: ['reading'],
  edges
};
const serialized = `${JSON.stringify(payload)}\n`;

if (checkOnly) {
  if (!fs.existsSync(OUT_PATH)) {
    console.error('[build-fire-edges] ERROR: falta src/course/fire-edges.generated.json');
    process.exit(1);
  }
  const existing = fs.readFileSync(OUT_PATH, 'utf8');
  if (existing !== serialized) {
    console.error('[build-fire-edges] ERROR: aristas FIRe desactualizadas. Ejecuta node scripts/build-fire-edges.mjs');
    process.exit(1);
  }
  console.log(`[build-fire-edges] OK: ${edges.length} aristas tipadas (solo modalidad reading).`);
  process.exit(0);
}

fs.writeFileSync(OUT_PATH, serialized, 'utf8');
console.log(`[build-fire-edges] Generadas ${edges.length} aristas FIRe en src/course/fire-edges.generated.json.`);
