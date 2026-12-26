#!/usr/bin/env node
/**
 * Reclasifica las entradas de síntesis local (VOICEVOX) en src/audio/manifest.json
 * para que nunca figuren como 'voz-verificada' ni 'revisado-fuente' sin revisión auditiva real.
 * Uso: node scripts/reclassify-tts-manifest.ts [--check]
 */
import fs from 'node:fs';
import path from 'node:path';

const MANIFEST_PATH = path.resolve(process.cwd(), 'src/audio/manifest.json');
const checkOnly = process.argv.includes('--check');

const raw = fs.readFileSync(MANIFEST_PATH, 'utf8');
const manifest = JSON.parse(raw);

let changedCount = 0;
let ttsCount = 0;
const entries = manifest.entries ?? {};

for (const rawEntry of Object.values(entries)) {
  if (!rawEntry || typeof rawEntry !== 'object') continue;
  const entry = rawEntry as Record<string, any>;
  const descriptor = `${entry.license ?? ''} ${entry.generatorNote ?? ''}`;
  const isLocalTts = /VOICEVOX|TTS|sintesis/i.test(descriptor);
  if (!isLocalTts) continue;

  ttsCount += 1;
  if (entry.origin !== 'sintesis-local' || entry.reviewStatus !== 'sin revisar') {
    changedCount += 1;
    if (!checkOnly) {
      entry.origin = 'sintesis-local';
      entry.reviewStatus = 'sin revisar';
    }
  }
}

if (checkOnly) {
  if (changedCount > 0) {
    console.error(
      `[reclassify-tts-manifest] ERROR: ${changedCount}/${ttsCount} clips TTS siguen marcados como revisados/verificados.`
    );
    process.exit(1);
  }
  console.log(
    `[reclassify-tts-manifest] OK: ${ttsCount} clips TTS clasificados honestamente como sintesis-local / sin revisar.`
  );
  process.exit(0);
}

if (changedCount > 0) {
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}
console.log(
  `[reclassify-tts-manifest] Actualizadas ${changedCount}/${ttsCount} entradas TTS a origin="sintesis-local", reviewStatus="sin revisar".`
);
