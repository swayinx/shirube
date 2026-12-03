import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const OUT_DIR = path.join(ROOT, 'output', 'colab-qa');
fs.mkdirSync(OUT_DIR, { recursive: true });

const STAGES = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function listWavFiles(dir) {
  const result = new Set();
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      for (const sub of listWavFiles(full)) result.add(sub);
    } else if (entry.name.endsWith('.wav')) {
      result.add(path.relative(ROOT, full).replace(/\\/g, '/'));
    }
  }
  return result;
}

function normalizeAuditType(rawType) {
  if (rawType === 'gramática') return 'gramatica';
  return rawType in { kana: 1, palabra: 1, kanji: 1, frase: 1, gramatica: 1 } ? rawType : 'otro';
}

function listBundleAudioEntries(bundlesDir) {
  const entries = new Set();
  if (!fs.existsSync(bundlesDir)) return entries;
  for (const file of fs.readdirSync(bundlesDir)) {
    if (!file.endsWith('.tar')) continue;
    const buf = fs.readFileSync(path.join(bundlesDir, file));
    let offset = 0;
    while (offset + 512 <= buf.length) {
      const hdr = buf.subarray(offset, offset + 512);
      if (hdr.every((b) => b === 0)) break;
      const nameEnd = hdr.indexOf(0);
      const name = hdr.subarray(0, nameEnd === -1 || nameEnd > 100 ? 100 : nameEnd).toString('utf8').trim();
      const sizeRaw = hdr.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim();
      const size = sizeRaw ? Number.parseInt(sizeRaw, 8) : 0;
      if (name) entries.add(`/audio/bundles/${file}::${name.replace(/^\.\//, '')}`);
      offset += 512 + Math.ceil(size / 512) * 512;
    }
  }
  return entries;
}

const itemsDoc = readJson('docs/completitud/items.json');
const bloqueosDoc = readJson('docs/completitud/bloqueos.json');
const manifestDoc = readJson('src/audio/manifest.json');
const wavFilesOnDisk = listWavFiles(path.join(ROOT, 'public', 'audio'));
const bundleEntriesOnDisk = listBundleAudioEntries(path.join(ROOT, 'public', 'audio', 'bundles'));

const items = itemsDoc.items ?? [];
const manifestEntries = manifestDoc.entries ?? {};

const manifestMissingOnDisk = [];
for (const [id, entry] of Object.entries(manifestEntries)) {
  if (entry.file && !wavFilesOnDisk.has(entry.file)) {
    manifestMissingOnDisk.push({ id, file: entry.file });
  }
}

const byStage = {};
for (const s of STAGES) {
  byStage[s] = {
    totalItems: 0,
    byType: { kana: 0, palabra: 0, kanji: 0, frase: 0, gramatica: 0, otro: 0 },
    lessons: new Set(),
    audioAvailable: 0,
    audioMissing: 0,
    glossUnreviewed: 0,
    audioUnreviewed: 0,
    missingAudioSampleIds: [],
  };
}

const lessonsOrderByStage = Object.fromEntries(STAGES.map((s) => [s, []]));
const lessonsSeenByStage = Object.fromEntries(STAGES.map((s) => [s, new Set()]));
const lessonItemsMap = new Map();

for (const item of items) {
  const stage = STAGES.includes(item.stage) ? item.stage : 'Fundamentos';
  const bucket = byStage[stage];
  bucket.totalItems += 1;

  const t = normalizeAuditType(item.type);
  bucket.byType[t] += 1;

  if (item.glossReviewStatus === 'sin revisar') {
    bucket.glossUnreviewed += 1;
  }

  const audioCue = item.uniqueCuesByExercise?.P2;
  const audioId =
    typeof audioCue === 'string' && audioCue.startsWith('audio:')
      ? audioCue.slice('audio:'.length)
      : item.audioAssetId ?? null;
  const manifestEntry = audioId ? manifestEntries[audioId] : null;
  const hasLooseWav = Boolean(manifestEntry?.file && wavFilesOnDisk.has(manifestEntry.file));
  const hasBundledAudio = Boolean(
    manifestEntry?.bundleUrl &&
      manifestEntry?.bundleEntry &&
      bundleEntriesOnDisk.has(`${manifestEntry.bundleUrl}::${manifestEntry.bundleEntry}`)
  );
  const hasAudioOnDisk = hasLooseWav || hasBundledAudio;

  if (hasAudioOnDisk) {
    bucket.audioAvailable += 1;
    if (manifestEntry.reviewStatus === 'sin revisar') {
      bucket.audioUnreviewed += 1;
    }
  } else {
    bucket.audioMissing += 1;
    if (bucket.missingAudioSampleIds.length < 25) {
      bucket.missingAudioSampleIds.push({
        id: item.id,
        jp: item.jp,
        type: item.type,
        audioId: audioId ?? null,
      });
    }
  }

  for (const lessonId of item.lessonIds ?? []) {
    bucket.lessons.add(lessonId);
    if (!lessonsSeenByStage[stage].has(lessonId)) {
      lessonsSeenByStage[stage].add(lessonId);
      lessonsOrderByStage[stage].push(lessonId);
    }
    if (!lessonItemsMap.has(lessonId)) {
      lessonItemsMap.set(lessonId, []);
    }
    lessonItemsMap.get(lessonId).push({
      id: item.id,
      jp: item.jp,
      type: item.type,
      hasAudioOnDisk,
    });
  }
}

// Muestreo estratificado: 15 por nivel (3 inicio, 4 medio, 3 final, 5 aleatorias del resto)
const rng = mulberry32(42);
const sampledByStage = {};

for (const stage of STAGES) {
  const all = lessonsOrderByStage[stage];
  const n = all.length;
  const selected = [];
  const used = new Set();

  const pickIndex = (idx, band) => {
    if (idx >= 0 && idx < n && !used.has(all[idx])) {
      used.add(all[idx]);
      selected.push({ lessonId: all[idx], indexInStage: idx, totalInStage: n, band });
    }
  };

  // 3 del inicio
  for (let i = 0; i < Math.min(3, n); i++) pickIndex(i, 'inicio');

  // 4 del tercio medio
  const midStart = Math.floor(n / 3);
  const midEnd = Math.max(midStart + 1, Math.floor((2 * n) / 3));
  const midPool = [];
  for (let i = midStart; i < midEnd; i++) {
    if (!used.has(all[i])) midPool.push(i);
  }
  for (let k = 0; k < 4 && midPool.length > 0; k++) {
    const r = Math.floor(rng() * midPool.length);
    const idx = midPool.splice(r, 1)[0];
    pickIndex(idx, 'medio');
  }

  // 3 del final
  for (let i = Math.max(0, n - 3); i < n; i++) pickIndex(i, 'final');

  // 5 aleatorias del resto (hasta llegar a 15 o agotar)
  const restPool = [];
  for (let i = 0; i < n; i++) {
    if (!used.has(all[i])) restPool.push(i);
  }
  while (selected.length < Math.min(15, n) && restPool.length > 0) {
    const r = Math.floor(rng() * restPool.length);
    const idx = restPool.splice(r, 1)[0];
    pickIndex(idx, 'aleatoria');
  }

  sampledByStage[stage] = selected.map((entry) => {
    const lItems = lessonItemsMap.get(entry.lessonId) ?? [];
    return {
      ...entry,
      itemCount: lItems.length,
      audioCount: lItems.filter((x) => x.hasAudioOnDisk).length,
      sampleItems: lItems.slice(0, 3).map((x) => x.jp),
    };
  });
}

const stageSummary = {};
let totalLessonsCounted = 0;
for (const s of STAGES) {
  const b = byStage[s];
  totalLessonsCounted += b.lessons.size;
  stageSummary[s] = {
    totalItems: b.totalItems,
    lessonsCount: b.lessons.size,
    byType: b.byType,
    audioAvailable: b.audioAvailable,
    audioMissing: b.audioMissing,
    audioCoveragePct: b.totalItems ? Number(((b.audioAvailable / b.totalItems) * 100).toFixed(1)) : 0,
    glossUnreviewed: b.glossUnreviewed,
    audioUnreviewed: b.audioUnreviewed,
    missingAudioSampleIds: b.missingAudioSampleIds,
  };
}

const auditOut = {
  generatedAt: new Date().toISOString(),
  totals: {
    itemsInCatalog: items.length,
    lessonsInCatalog: totalLessonsCounted,
    readyLessonsReported: itemsDoc.totalReadyLessons,
    wavFilesOnDisk: wavFilesOnDisk.size,
    manifestEntries: Object.keys(manifestEntries).length,
    manifestMissingOnDisk: manifestMissingOnDisk.length,
  },
  stages: stageSummary,
  blockersSummary: bloqueosDoc.summary ?? bloqueosDoc,
};

fs.writeFileSync(path.join(OUT_DIR, 'local-audit.json'), JSON.stringify(auditOut, null, 2));
fs.writeFileSync(
  path.join(OUT_DIR, 'sampled-lessons.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      seed: 42,
      targetPerStage: 15,
      totalSampled: Object.values(sampledByStage).reduce((a, b) => a + b.length, 0),
      stages: sampledByStage,
    },
    null,
    2
  )
);

const mdLines = [
  '# Auditoría Determinista Local — Shirube',
  '',
  `- Generado: \`${auditOut.generatedAt}\``,
  `- Ítems totales en catálogo: **${auditOut.totals.itemsInCatalog}**`,
  `- Lecciones \`ready\`: **${auditOut.totals.lessonsInCatalog}** (reportadas: ${auditOut.totals.readyLessonsReported})`,
  `- WAV en disco (\`public/audio/\`): **${auditOut.totals.wavFilesOnDisk}** | Entradas manifest: **${auditOut.totals.manifestEntries}** | Faltantes en disco: **${auditOut.totals.manifestMissingOnDisk}**`,
  '',
  '## Distribución por nivel (explicación del desbalance N5 vs. N1)',
  '',
  '| Nivel | Lecciones | Ítems | Kana | Palabras | Kanji | Frases | Gramática | Audio WAV (%) | Glosas sin revisar |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
];

for (const s of STAGES) {
  const st = stageSummary[s];
  mdLines.push(
    `| **${s}** | ${st.lessonsCount} | ${st.totalItems} | ${st.byType.kana} | ${st.byType.palabra} | ${st.byType.kanji} | ${st.byType.frase} | ${st.byType.gramatica} | ${st.audioAvailable}/${st.totalItems} (${st.audioCoveragePct}%) | ${st.glossUnreviewed} |`
  );
}

mdLines.push(
  '',
  '## Muestreo estratificado generado (`sampled-lessons.json`)',
  '',
  `Total de lecciones seleccionadas para QA paralelo (6 niveles × 15): **${Object.values(sampledByStage).reduce((a, b) => a + b.length, 0)}**`
);

fs.writeFileSync(path.join(OUT_DIR, 'local-audit.md'), mdLines.join('\n') + '\n');
console.log(JSON.stringify(auditOut.totals, null, 2));
console.log('Muestreo total:', Object.values(sampledByStage).reduce((a, b) => a + b.length, 0));
