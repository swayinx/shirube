#!/usr/bin/env node
/**
 * Auditoría técnica de calidad de la aplicación compilada (`dist/`) y activos estáticos (`public/`).
 *
 * Verifica:
 * 1. Presupuesto de chunks gzip en `dist/assets/` (`index` <= 204.8 kB, `StrokeOrderPreview` <= 15 kB, CSS <= 20 kB).
 * 2. Integridad de `public/audio/bundles/*.tar` (`.mp3` válidos, 0 `.m4a` huérfanos, total estático < 20,000 de Cloudflare Free).
 * 3. Integridad de `public/strokes/` (33 shards + `keisei.json` + `index.json`).
 * 4. Reglas UI (`scripts/check-ui-rules.ts`: 0 emojis, 0 gradientes/glows, 0 taglines en menú).
 * 5. Reporte resumido en `output/verification/app-quality-audit.json`.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = process.cwd();
const DIST_DIR = resolveArg('--dist', 'dist');
const REPORT_PATH = path.join(ROOT, 'output/verification/app-quality-audit.json');

const CHUNK_BUDGETS = [
  { key: 'index', label: 'index JS', pattern: /^index-[A-Za-z0-9_-]+\.js$/, maxGzipBytes: 204800 },
  {
    key: 'StrokeOrderPreview',
    label: 'StrokeOrderPreview JS',
    pattern: /^StrokeOrderPreview-[A-Za-z0-9_-]+\.js$/,
    maxGzipBytes: 15000,
  },
  { key: 'css', label: 'CSS', pattern: /^index-[A-Za-z0-9_-]+\.css$/, maxGzipBytes: 20000 },
];

const CLOUDFLARE_FREE_MAX_FILES = 20000;
const EXPECTED_STROKE_SHARDS = [
  'kana.json',
  ...Array.from({ length: 32 }, (_, i) => `kanji-${i.toString(16).padStart(2, '0')}.json`),
];

function resolveArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  const value = idx >= 0 ? process.argv[idx + 1] : fallback;
  return path.resolve(ROOT, value || fallback);
}

function walkFiles(dir) {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(abs));
    } else if (entry.isFile()) {
      out.push(abs);
    }
  }
  return out;
}

function isValidMp3Header(buf) {
  if (buf.length < 4) return false;
  // ID3v2 tag
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;
  // MPEG audio frame sync (11 bits set)
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;
  return false;
}

function parseTarEntries(tarPath) {
  const buf = fs.readFileSync(tarPath);
  const entries: Array<Record<string, any>> = [];
  let offset = 0;

  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;

    const nameRaw = header.subarray(0, 100).toString('utf8').replace(/\0.*$/, '');
    const sizeOctal = header.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim();
    const typeFlag = String.fromCharCode(header[156] || 0);
    const size = sizeOctal ? Number.parseInt(sizeOctal, 8) : 0;

    offset += 512;
    if (!Number.isFinite(size) || size < 0 || offset + size > buf.length) {
      throw new Error(`Entrada tar corrupta en ${path.basename(tarPath)} (offset ${offset - 512})`);
    }

    const data = buf.subarray(offset, offset + size);
    const isRegularFile = typeFlag === '0' || typeFlag === '\0';
    if (isRegularFile && nameRaw) {
      entries.push({ name: nameRaw, size, validMp3: isValidMp3Header(data) });
    }

    const padded = Math.ceil(size / 512) * 512;
    offset += padded;
  }

  return entries;
}

function checkChunkBudgets() {
  const assetsDir = path.join(DIST_DIR, 'assets');
  const failures: string[] = [];
  const results: Record<string, any> = {};

  if (!fs.existsSync(assetsDir)) {
    failures.push(`No existe ${path.relative(ROOT, assetsDir)}; ejecuta \`npm run build:ui\` primero.`);
    return { passed: false, results, failures };
  }

  const assetFiles = fs.readdirSync(assetsDir);

  for (const budget of CHUNK_BUDGETS) {
    const matches = assetFiles.filter((f) => budget.pattern.test(f));
    if (matches.length === 0) {
      failures.push(`Chunk faltante en dist/assets/: ${budget.label}`);
      results[budget.key] = { found: false, passed: false };
      continue;
    }

    let totalRaw = 0;
    let totalGzip = 0;
    const files = matches.map((file) => {
      const raw = fs.readFileSync(path.join(assetsDir, file));
      const gz = gzipSync(raw);
      totalRaw += raw.byteLength;
      totalGzip += gz.byteLength;
      return { file, rawBytes: raw.byteLength, gzipBytes: gz.byteLength };
    });

    const passed = totalGzip <= budget.maxGzipBytes;
    if (!passed) {
      failures.push(
        `Chunk ${budget.label} (${matches.join(', ')}) pesa ${(totalGzip / 1000).toFixed(2)} kB gzip (${totalGzip} B) y excede ${(budget.maxGzipBytes / 1000).toFixed(1)} kB (${budget.maxGzipBytes} B)`
      );
    }

    results[budget.key] = {
      found: true,
      passed,
      files,
      rawBytes: totalRaw,
      gzipBytes: totalGzip,
      gzipKB: Number((totalGzip / 1000).toFixed(2)),
      maxGzipBytes: budget.maxGzipBytes,
      maxGzipKB: Number((budget.maxGzipBytes / 1000).toFixed(1)),
    };
  }

  return { passed: failures.length === 0, results, failures };
}

function checkAudioBundlesAndStaticCount() {
  const bundlesDir = path.join(ROOT, 'public/audio/bundles');
  const failures: string[] = [];
  const bundles: Record<string, any> = {};

  if (!fs.existsSync(bundlesDir)) {
    failures.push('No existe public/audio/bundles/');
  } else {
    const tarFiles = fs.readdirSync(bundlesDir).filter((f) => f.endsWith('.tar')).sort();
    if (tarFiles.length === 0) {
      failures.push('No se encontraron archivos .tar en public/audio/bundles/');
    }

    for (const tarName of tarFiles) {
      const tarPath = path.join(bundlesDir, tarName);
      const entries = parseTarEntries(tarPath);
      const nonMp3 = entries.filter((e) => !e.name.toLowerCase().endsWith('.mp3'));
      const invalidMp3 = entries.filter((e) => e.name.toLowerCase().endsWith('.mp3') && !e.validMp3);
      const m4aInside = entries.filter((e) => e.name.toLowerCase().endsWith('.m4a'));

      if (entries.length === 0) failures.push(`${tarName}: archivo tar vacío`);
      if (nonMp3.length > 0) failures.push(`${tarName}: ${nonMp3.length} entradas no-.mp3`);
      if (invalidMp3.length > 0) failures.push(`${tarName}: ${invalidMp3.length} .mp3 con cabecera inválida`);
      if (m4aInside.length > 0) failures.push(`${tarName}: ${m4aInside.length} archivos .m4a dentro del bundle`);

      bundles[tarName] = {
        fileCount: entries.length,
        validMp3Count: entries.filter((e) => e.name.toLowerCase().endsWith('.mp3') && e.validMp3).length,
        nonMp3Count: nonMp3.length,
        invalidMp3Count: invalidMp3.length,
        passed: entries.length > 0 && nonMp3.length === 0 && invalidMp3.length === 0,
      };
    }
  }

  const publicFiles = walkFiles(path.join(ROOT, 'public'));
  const distFiles = walkFiles(DIST_DIR);
  const orphanM4a = [...publicFiles, ...distFiles]
    .filter((f) => f.toLowerCase().endsWith('.m4a'))
    .map((f) => path.relative(ROOT, f));

  if (orphanM4a.length > 0) {
    failures.push(`Se encontraron ${orphanM4a.length} archivos .m4a huérfanos: ${orphanM4a.slice(0, 5).join(', ')}`);
  }

  const totalStaticFiles = distFiles.length;
  if (totalStaticFiles >= CLOUDFLARE_FREE_MAX_FILES) {
    failures.push(`Total de archivos estáticos en dist/ (${totalStaticFiles}) alcanza el tope Cloudflare Free (${CLOUDFLARE_FREE_MAX_FILES})`);
  }

  return {
    passed: failures.length === 0,
    bundles,
    orphanM4aCount: orphanM4a.length,
    orphanM4a,
    publicFileCount: publicFiles.length,
    distFileCount: totalStaticFiles,
    cloudflareFreeLimit: CLOUDFLARE_FREE_MAX_FILES,
    failures,
  };
}

function checkStrokesIntegrity() {
  const strokesDir = path.join(ROOT, 'public/strokes');
  const failures: string[] = [];

  if (!fs.existsSync(strokesDir)) {
    failures.push('No existe public/strokes/');
    return { passed: false, shardCount: 0, keiseiValid: false, failures };
  }

  const indexPath = path.join(strokesDir, 'index.json');
  const keiseiPath = path.join(strokesDir, 'keisei.json');

  let indexData: Record<string, any> | null = null;
  if (!fs.existsSync(indexPath)) {
    failures.push('Falta public/strokes/index.json');
  } else {
    try {
      indexData = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    } catch (err) {
      failures.push(`public/strokes/index.json inválido: ${err.message}`);
    }
  }

  let keiseiValid = false;
  let keiseiKeys = 0;
  if (!fs.existsSync(keiseiPath)) {
    failures.push('Falta public/strokes/keisei.json');
  } else {
    try {
      const keiseiData = JSON.parse(fs.readFileSync(keiseiPath, 'utf8'));
      keiseiKeys = Array.isArray(keiseiData) ? keiseiData.length : Object.keys(keiseiData || {}).length;
      keiseiValid = keiseiKeys > 0;
      if (!keiseiValid) failures.push('public/strokes/keisei.json está vacío');
    } catch (err) {
      failures.push(`public/strokes/keisei.json inválido: ${err.message}`);
    }
  }

  let verifiedShards = 0;
  for (const shardName of EXPECTED_STROKE_SHARDS) {
    const shardPath = path.join(strokesDir, shardName);
    if (!fs.existsSync(shardPath)) {
      failures.push(`Falta shard de trazos: public/strokes/${shardName}`);
      continue;
    }

    const buf = fs.readFileSync(shardPath);
    const meta = indexData?.shards?.[shardName];
    if (meta) {
      if (buf.byteLength !== meta.bytes) {
        failures.push(`${shardName}: tamaño ${buf.byteLength} B != index.json (${meta.bytes} B)`);
        continue;
      }
      const sha256 = createHash('sha256').update(buf).digest('hex');
      if (sha256 !== meta.sha256) {
        failures.push(`${shardName}: sha256 no coincide con index.json`);
        continue;
      }
    }

    try {
      JSON.parse(buf.toString('utf8'));
    } catch (err) {
      failures.push(`${shardName}: JSON inválido (${err.message})`);
      continue;
    }

    verifiedShards++;
  }

  return {
    passed: failures.length === 0,
    expectedShards: EXPECTED_STROKE_SHARDS.length,
    verifiedShards,
    totalGlyphs: indexData?.totalGlyphs ?? null,
    keiseiValid,
    keiseiKeys,
    failures,
  };
}

function checkUiRules() {
  const scriptPath = path.join(ROOT, 'scripts/check-ui-rules.ts');
  try {
    const output = execFileSync(process.execPath, [scriptPath], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    return { passed: true, output, failures: [] };
  } catch (err) {
    const output = `${err.stdout || ''}\n${err.stderr || ''}`.trim();
    return { passed: false, output, failures: [output || 'check-ui-rules.ts falló'] };
  }
}

const chunkBudgets = checkChunkBudgets();
const audioAndStatic = checkAudioBundlesAndStaticCount();
const strokes = checkStrokesIntegrity();
const uiRules = checkUiRules();

const allFailures = [
  ...chunkBudgets.failures,
  ...audioAndStatic.failures,
  ...strokes.failures,
  ...uiRules.failures,
];

const report = {
  schema: 'shirube.app-quality-audit.v1',
  timestamp: new Date().toISOString(),
  distDir: path.relative(ROOT, DIST_DIR) || '.',
  passed: allFailures.length === 0,
  summary: {
    chunkBudgets: chunkBudgets.passed,
    audioBundlesAndStatic: audioAndStatic.passed,
    strokesIntegrity: strokes.passed,
    uiRules: uiRules.passed,
    failureCount: allFailures.length,
  },
  checks: {
    chunkBudgets: chunkBudgets.results,
    audioAndStatic: {
      bundles: audioAndStatic.bundles,
      orphanM4aCount: audioAndStatic.orphanM4aCount,
      publicFileCount: audioAndStatic.publicFileCount,
      distFileCount: audioAndStatic.distFileCount,
      cloudflareFreeLimit: audioAndStatic.cloudflareFreeLimit,
    },
    strokes: {
      expectedShards: strokes.expectedShards,
      verifiedShards: strokes.verifiedShards,
      totalGlyphs: strokes.totalGlyphs,
      keiseiValid: strokes.keiseiValid,
      keiseiKeys: strokes.keiseiKeys,
    },
    uiRules: {
      passed: uiRules.passed,
      output: uiRules.output,
    },
  },
  failures: allFailures,
};

fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

console.log(`Reporte escrito en ${path.relative(ROOT, REPORT_PATH)}`);
console.log(
  `Resumen: chunks=${chunkBudgets.passed ? 'OK' : 'FAIL'}, audio/tar=${audioAndStatic.passed ? 'OK' : 'FAIL'}, strokes=${strokes.passed ? 'OK' : 'FAIL'}, ui=${uiRules.passed ? 'OK' : 'FAIL'}`
);

if (!report.passed) {
  console.error('Fallos detectados:');
  for (const f of allFailures) console.error(`  - ${f}`);
  process.exit(1);
}
