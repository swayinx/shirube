import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  allCatalogLessons,
  didacticUnits,
  items,
  lessons,
  loadCourseDialogues,
  loadCourseReadingCases,
} from '../src/course/catalog.ts';

const [COURSE_DIALOGUES, COURSE_READING_CASES] = await Promise.all([
  loadCourseDialogues(),
  loadCourseReadingCases(),
]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const STAGES = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];
const KANJI_RE = /[\u3400-\u4DBF\u4E00-\u9FFF]/gu;
const KANA_RE = /[\u3041-\u3096\u30A1-\u30FA\u30FC]/gu;

function readJson(relPath) {
  const fullPath = path.join(ROOT, relPath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function pct(num, den) {
  if (den <= 0) return 0;
  return Math.round((num / den) * 1000) / 10;
}

function fmtRatio(num, den) {
  if (den === 0) return '0/0 (—)';
  return `${num}/${den} (${pct(num, den)}%)`;
}

/**
 * Parsea nombres de entradas de un archivo .tar POSIX/ustar sin dependencias externas.
 */
function listTarEntries(tarPath) {
  const entries = new Set();
  const buf = fs.readFileSync(tarPath);
  let offset = 0;
  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    const isEmpty = header.every((b) => b === 0);
    if (isEmpty) break;

    const nameRaw = header.subarray(0, 100).toString('utf8').replace(/\0.*$/, '');
    const prefixRaw = header.subarray(345, 500).toString('utf8').replace(/\0.*$/, '');
    const sizeOctal = header.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim();
    const size = sizeOctal ? Number.parseInt(sizeOctal, 8) : 0;
    const typeFlag = String.fromCharCode(header[156] || 0);

    const fullName = (prefixRaw ? `${prefixRaw}/${nameRaw}` : nameRaw).replace(/^\.\//, '');
    if (fullName && typeFlag !== '5' && !Number.isNaN(size)) {
      entries.add(fullName);
    }

    const blocks = Math.ceil((Number.isNaN(size) ? 0 : size) / 512);
    offset += 512 + blocks * 512;
  }
  return entries;
}

function main() {
  // 1. Audio manifest + archivos reales WAV en public/audio/ + bundles .tar en public/audio/bundles/
  const audioManifest = readJson('src/audio/manifest.json');
  const audioDir = path.join(ROOT, 'public/audio');
  const wavFilesOnDisk = new Set(
    fs.existsSync(audioDir)
      ? fs
          .readdirSync(audioDir)
          .filter((f) => f.toLowerCase().endsWith('.wav'))
          .map((f) => `public/audio/${f}`)
      : [],
  );

  const bundlesDir = path.join(ROOT, 'public/audio/bundles');
  const tarFiles = fs.existsSync(bundlesDir)
    ? fs.readdirSync(bundlesDir).filter((f) => f.toLowerCase().endsWith('.tar'))
    : [];
  const tarEntriesByBundle = new Map();
  let totalBundleEntries = 0;
  for (const tarFile of tarFiles) {
    const entries = listTarEntries(path.join(bundlesDir, tarFile));
    tarEntriesByBundle.set(`/audio/bundles/${tarFile}`, entries);
    tarEntriesByBundle.set(`public/audio/bundles/${tarFile}`, entries);
    totalBundleEntries += entries.size;
  }

  const isManifestEntryOnDisk = (entryKey) => {
    const entry = audioManifest.entries[entryKey];
    if (!entry) return false;
    if (entry.file) {
      const normalized = entry.file.replace(/^\//, '');
      if (wavFilesOnDisk.has(normalized) || fs.existsSync(path.join(ROOT, normalized))) {
        return true;
      }
    }
    if (entry.bundleUrl && entry.bundleEntry) {
      const bundleEntries =
        tarEntriesByBundle.get(entry.bundleUrl) ??
        tarEntriesByBundle.get(`public${entry.bundleUrl.startsWith('/') ? '' : '/'}${entry.bundleUrl}`);
      if (bundleEntries) {
        const cleanEntry = entry.bundleEntry.replace(/^\.\//, '');
        if (bundleEntries.has(cleanEntry)) return true;
      }
    }
    return false;
  };

  // 2. Prosodia
  const prosodyIndex = readJson('src/audio/prosody-index.json');
  const prosodyKeys = new Set(Object.keys(prosodyIndex.entries));

  // 3. Trazos KanjiVG (public/strokes/) y Keisei (public/strokes/keisei.json)
  const strokesDir = path.join(ROOT, 'public/strokes');
  const kanjiVgGlyphs = new Set();
  const strokeShardFiles = fs.existsSync(strokesDir)
    ? fs
        .readdirSync(strokesDir)
        .filter((f) => f.endsWith('.json') && f !== 'index.json' && f !== 'keisei.json')
    : [];
  for (const shardFile of strokeShardFiles) {
    const shard = JSON.parse(fs.readFileSync(path.join(strokesDir, shardFile), 'utf8'));
    for (const ch of Object.keys(shard)) {
      kanjiVgGlyphs.add(ch);
    }
  }
  const keisei = readJson('public/strokes/keisei.json');
  const keiseiGlyphs = new Set(Object.keys(keisei.entries));

  // 4. Portadas en cover-plan.json + SVGs reales en prototipo-ui/assets/course-covers/
  const coverPlan = readJson('src/course/cover-plan.json');
  const coversDir = path.join(ROOT, 'prototipo-ui/assets/course-covers');
  const svgCoversOnDisk = new Set(
    fs.existsSync(coversDir)
      ? fs
          .readdirSync(coversDir)
          .filter((f) => f.toLowerCase().endsWith('.svg'))
          .map((f) => f.replace(/\.svg$/i, ''))
      : [],
  );

  // Mapas para inferir el nivel de cada portada en cover-plan.json
  const itemStageById = new Map();
  for (const item of items) {
    if (item.stage) itemStageById.set(item.id, item.stage);
  }
  const lessonById = new Map(allCatalogLessons.map((l) => [l.id, l]));
  const lessonByCover = new Map();
  for (const l of allCatalogLessons) {
    if (l.coverId) lessonByCover.set(l.coverId, l.stage);
  }
  const unitByCover = new Map();
  const partByCover = new Map();
  for (const u of didacticUnits) {
    if (u.coverId) unitByCover.set(u.coverId, u.stage);
    for (const p of u.parts) {
      if (p.coverId) partByCover.set(p.coverId, u.stage);
    }
  }

  const inferCoverStage = (c) => {
    const byLessonCover = lessonByCover.get(c.id);
    if (byLessonCover) return byLessonCover;
    const byUnitCover = unitByCover.get(c.id);
    if (byUnitCover) return byUnitCover;
    const byPartCover = partByCover.get(c.id);
    if (byPartCover) return byPartCover;
    const byTargetLesson = lessonById.get(c.targetId);
    if (byTargetLesson) return byTargetLesson.stage;

    for (const rawId of [...(c.kanaItemIds ?? []), ...(c.wordItemIds ?? [])]) {
      const direct = itemStageById.get(rawId) ?? itemStageById.get(rawId.replace(/\./g, '-'));
      if (direct) return direct;
    }

    const token = `${c.id} ${c.targetId}`.toLowerCase();
    if (/(?:^|[._-])n5/.test(token)) return 'N5';
    if (/(?:^|[._-])n4/.test(token)) return 'N4';
    if (/(?:^|[._-])n3/.test(token)) return 'N3';
    if (/(?:^|[._-])n2/.test(token)) return 'N2';
    if (/(?:^|[._-])n1/.test(token)) return 'N1';
    if (/fund|hiragana|katakana|yoon|vowels|demo\.|f0[0-9]|f1[0-9]|f20/.test(token)) {
      return 'Fundamentos';
    }
    return 'Unassigned';
  };

  // Construir métricas por nivel
  const stageRows = STAGES.map((stage) => {
    const stageLessonsReady = lessons.filter((l) => l.stage === stage);
    const stageLessonsAll = allCatalogLessons.filter((l) => l.stage === stage);
    const stageItems = items.filter((i) => i.stage === stage);
    const stageDialogues = COURSE_DIALOGUES.filter((d) => d.stage === stage);
    const stageReadingCases = COURSE_READING_CASES.filter((c) => c.stage === stage);

    let itemsWithManifestEntry = 0;
    let itemsWithAudioOnDisk = 0;
    let itemsWithProsody = 0;

    const uniqueKanji = new Set<string>();
    const uniqueKana = new Set<string>();

    for (const item of stageItems) {
      const audioKey = item.audioAssetId?.trim() || item.id;
      if (audioManifest.entries[audioKey]) {
        itemsWithManifestEntry++;
        if (isManifestEntryOnDisk(audioKey)) {
          itemsWithAudioOnDisk++;
        }
      }
      if (prosodyKeys.has(audioKey) || prosodyKeys.has(item.id)) {
        itemsWithProsody++;
      }

      const texts = [
        item.jp,
        item.kanjiExposure?.char,
        ...(item.writingForms?.map((w) => w.formJp) ?? []),
      ].filter((t): t is string => Boolean(t));

      for (const text of texts) {
        for (const ch of text.match(KANJI_RE) ?? []) uniqueKanji.add(ch);
        for (const ch of text.match(KANA_RE) ?? []) uniqueKana.add(ch);
      }
    }

    let kanjiVgCovered = 0;
    let keiseiCovered = 0;
    for (const k of uniqueKanji) {
      if (kanjiVgGlyphs.has(k)) kanjiVgCovered++;
      if (keiseiGlyphs.has(k)) keiseiCovered++;
    }

    let kanaVgCovered = 0;
    for (const k of uniqueKana) {
      if (kanjiVgGlyphs.has(k)) kanaVgCovered++;
    }

    const stageCovers = coverPlan.covers.filter((c) => inferCoverStage(c) === stage);
    const stageCoversSelected = stageCovers.filter((c) => c.status === 'selected');
    const stageCoversSvgOnDisk = stageCovers.filter(
      (c) => svgCoversOnDisk.has(c.id) || svgCoversOnDisk.has(c.targetId),
    );

    const lessonCoverIds = new Set(
      stageLessonsReady.map((l) => l.coverId).filter(Boolean),
    );
    const lessonCoversOnDisk = [...lessonCoverIds].filter((id) => svgCoversOnDisk.has(id)).length;

    return {
      stage,
      lessonsReady: stageLessonsReady.length,
      lessonsTotal: stageLessonsAll.length,
      itemsTotal: stageItems.length,
      dialogues: stageDialogues.length,
      readingCases: stageReadingCases.length,
      audio: {
        itemsWithManifestEntry,
        itemsWithAudioOnDisk,
        coveragePct: pct(itemsWithAudioOnDisk, stageItems.length),
      },
      prosody: {
        itemsWithProsody,
        coveragePct: pct(itemsWithProsody, stageItems.length),
      },
      strokes: {
        kanjiTotal: uniqueKanji.size,
        kanjiVgCovered,
        kanjiVgPct: pct(kanjiVgCovered, uniqueKanji.size),
        keiseiCovered,
        keiseiPct: pct(keiseiCovered, uniqueKanji.size),
        kanaTotal: uniqueKana.size,
        kanaVgCovered,
        kanaVgPct: pct(kanaVgCovered, uniqueKana.size),
      },
      covers: {
        coverPlanTotal: stageCovers.length,
        coverPlanSelected: stageCoversSelected.length,
        coverPlanSvgOnDisk: stageCoversSvgOnDisk.length,
        coverPlanSvgPct: pct(stageCoversSvgOnDisk.length, stageCovers.length),
        lessonUniqueCovers: lessonCoverIds.size,
        lessonCoversSvgOnDisk: lessonCoversOnDisk,
      },
    };
  });

  // Totales globales
  const totalUniqueKanji = new Set<string>();
  const totalUniqueKana = new Set();
  for (const item of items) {
    const texts = [
      item.jp,
      item.kanjiExposure?.char,
      ...(item.writingForms?.map((w) => w.formJp) ?? []),
    ].filter((t): t is string => Boolean(t));
    for (const text of texts) {
      for (const ch of text.match(KANJI_RE) ?? []) totalUniqueKanji.add(ch);
      for (const ch of text.match(KANA_RE) ?? []) totalUniqueKana.add(ch);
    }
  }
  const totalKanjiVgCovered = [...totalUniqueKanji].filter((k) => kanjiVgGlyphs.has(k)).length;
  const totalKeiseiCovered = [...totalUniqueKanji].filter((k) => keiseiGlyphs.has(k)).length;
  const totalKanaVgCovered = [...totalUniqueKana].filter((k) => kanjiVgGlyphs.has(k)).length;

  const totals = {
    lessonsReady: stageRows.reduce((s, r) => s + r.lessonsReady, 0),
    lessonsTotal: stageRows.reduce((s, r) => s + r.lessonsTotal, 0),
    itemsTotal: stageRows.reduce((s, r) => s + r.itemsTotal, 0),
    dialogues: stageRows.reduce((s, r) => s + r.dialogues, 0),
    readingCases: stageRows.reduce((s, r) => s + r.readingCases, 0),
    audioItemsOnDisk: stageRows.reduce((s, r) => s + r.audio.itemsWithAudioOnDisk, 0),
    prosodyItems: stageRows.reduce((s, r) => s + r.prosody.itemsWithProsody, 0),
    kanjiTotal: totalUniqueKanji.size,
    kanjiVgCovered: totalKanjiVgCovered,
    keiseiCovered: totalKeiseiCovered,
    kanaTotal: totalUniqueKana.size,
    kanaVgCovered: totalKanaVgCovered,
    coverPlanTotal: coverPlan.covers.length,
    coverPlanSelected: coverPlan.covers.filter((c) => c.status === 'selected').length,
    coverPlanSvgOnDisk: coverPlan.covers.filter(
      (c) => svgCoversOnDisk.has(c.id) || svgCoversOnDisk.has(c.targetId),
    ).length,
    svgFilesOnDisk: svgCoversOnDisk.size,
  };

  const report = {
    generatedAt: new Date().toISOString(),
    sources: {
      catalogItems: items.length,
      catalogLessonsReady: lessons.length,
      catalogDialogues: COURSE_DIALOGUES.length,
      catalogReadingCases: COURSE_READING_CASES.length,
      audioManifestEntries: Object.keys(audioManifest.entries).length,
      audioWavFilesOnDisk: wavFilesOnDisk.size,
      audioTarBundlesOnDisk: tarFiles.length,
      audioTarBundleEntries: totalBundleEntries,
      prosodyIndexEntries: prosodyKeys.size,
      kanjiVgShardsOnDisk: strokeShardFiles.length,
      kanjiVgGlyphsOnDisk: kanjiVgGlyphs.size,
      keiseiEntriesOnDisk: keiseiGlyphs.size,
      coverPlanEntries: coverPlan.covers.length,
      coverSvgsOnDisk: svgCoversOnDisk.size,
    },
    levels: stageRows,
    totals,
  };

  const outDir = path.join(ROOT, 'output/verification');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'completeness-matrix.json');
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  // Imprimir tabla Markdown limpia
  const headers = [
    'Nivel',
    'Lecciones ready',
    'Ítems',
    'Diálogos',
    'Casos lectura',
    'Audio real (disco)',
    'Prosodia',
    'KanjiVG (kanji)',
    'Keisei (kanji)',
    'Portadas (plan→SVG)',
  ];
  const sep = headers.map(() => '---');
  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...stageRows.map((r) =>
      `| ${[
        r.stage,
        `${r.lessonsReady}/${r.lessonsTotal}`,
        String(r.itemsTotal),
        String(r.dialogues),
        String(r.readingCases),
        fmtRatio(r.audio.itemsWithAudioOnDisk, r.itemsTotal),
        fmtRatio(r.prosody.itemsWithProsody, r.itemsTotal),
        fmtRatio(r.strokes.kanjiVgCovered, r.strokes.kanjiTotal),
        fmtRatio(r.strokes.keiseiCovered, r.strokes.kanjiTotal),
        fmtRatio(r.covers.coverPlanSvgOnDisk, r.covers.coverPlanTotal),
      ].join(' | ')} |`,
    ),
    `| ${[
      '**Total**',
      `**${totals.lessonsReady}/${totals.lessonsTotal}**`,
      `**${totals.itemsTotal}**`,
      `**${totals.dialogues}**`,
      `**${totals.readingCases}**`,
      `**${fmtRatio(totals.audioItemsOnDisk, totals.itemsTotal)}**`,
      `**${fmtRatio(totals.prosodyItems, totals.itemsTotal)}**`,
      `**${fmtRatio(totals.kanjiVgCovered, totals.kanjiTotal)}**`,
      `**${fmtRatio(totals.keiseiCovered, totals.kanjiTotal)}**`,
      `**${fmtRatio(totals.coverPlanSvgOnDisk, totals.coverPlanTotal)}**`,
    ].join(' | ')} |`,
  ];

  console.log('\n# Matriz de completitud real en disco (Shirube)\n');
  console.log(lines.join('\n'));
  console.log(
    `\nRecursos en disco: ${wavFilesOnDisk.size} WAV en public/audio/ · ${tarFiles.length} bundles .tar (${totalBundleEntries} entradas) · ${kanjiVgGlyphs.size} glifos KanjiVG · ${keiseiGlyphs.size} entradas Keisei · ${svgCoversOnDisk.size} SVGs en prototipo-ui/assets/course-covers/`,
  );
  console.log(`JSON escrito en: ${path.relative(ROOT, outPath)}\n`);
}

main();
