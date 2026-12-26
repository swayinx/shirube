#!/usr/bin/env node
/**
 * scripts/build-stage-shards.ts
 *
 * Divide los datos pesados de catálogo, léxico promovido, significados aceptados
 * y manifiesto de audio en shards ligeros por nivel (`Fundamentos`, `N5`–`N1`)
 * dentro de `src/generated/stage-shards/`, además de un índice mínimo de arranque
 * (`catalog-index.json` y `audio-meta.json`).
 */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ALL_STAGES = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

const STAGE_SET = new Set(ALL_STAGES);
const LEVEL_TOKEN_RE = /(?:^|[._-])(n[1-5])(?:[._-]|$)/i;
const KANJI_RE = /[\u4e00-\u9faf\u3400-\u4dbf]/;
const PITCH_MINIMAL_PAIR_IDS = [
  'word-1171900',
  'fund-f10-ame-caramelo',
  'fund-f12-hashi-puente',
  'fund-f12-hashi-palillos',
  'fund-f10-kaki-ostra',
  'kanji-freq-1745',
  'word-1194500',
  'kanji-freq-1632',
  'fund-f12-kami-papel',
  'kanji-freq-0347',
  'word-ima',
  'fund-f10-ima-salon'
];

function normalizeStage(rawStage) {
  if (rawStage && STAGE_SET.has(rawStage)) return rawStage;
  return 'Fundamentos';
}

function inferStageFromId(id) {
  const m = String(id).match(LEVEL_TOKEN_RE);
  if (m && m[1]) {
    return m[1].toUpperCase();
  }
  return 'Fundamentos';
}

function extractKanjiChars(str: string | undefined, targetSet: Set<string>) {
  if (!str) return;
  for (const ch of Array.from(str)) {
    if (KANJI_RE.test(ch)) {
      targetSet.add(ch);
    }
  }
}

export async function buildStageShards(options: { rootDir?: string } = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const outDir = path.join(rootDir, 'src', 'generated', 'stage-shards');
  await mkdir(outDir, { recursive: true });

  const [compRaw, promoRaw, acceptedRaw, audioRaw, freqRaw, prosodyRaw] = await Promise.all([
    readFile(path.join(rootDir, 'src/generated/completeness-batches.json'), 'utf8'),
    readFile(path.join(rootDir, 'src/content/promoted-lexicon.generated.json'), 'utf8'),
    readFile(path.join(rootDir, 'src/content/accepted-meanings.generated.json'), 'utf8'),
    readFile(path.join(rootDir, 'src/audio/manifest.json'), 'utf8'),
    readFile(path.join(rootDir, 'src/course/real-frequency-data.json'), 'utf8'),
    readFile(path.join(rootDir, 'src/audio/prosody-index.json'), 'utf8')
  ]);

  const comp = JSON.parse(compRaw);
  const promo = JSON.parse(promoRaw);
  const accepted = JSON.parse(acceptedRaw);
  const audio = JSON.parse(audioRaw);
  const freqData = JSON.parse(freqRaw);
  const prosodyData = JSON.parse(prosodyRaw);

  // Preparar cubetas vacías por nivel
  const catalogByStage: Record<string, { stage: string; completenessItems: Record<string, unknown>[]; promotedItems: Record<string, unknown>[]; completenessLessons: Record<string, unknown>[]; promotedLessons: Record<string, unknown>[] }> = Object.fromEntries(
    ALL_STAGES.map((stage) => [
      stage,
      {
        stage,
        completenessItems: [],
        promotedItems: [],
        completenessLessons: [],
        promotedLessons: []
      }
    ])
  );
  const itemIdsByStage: Record<string, string[]> = Object.fromEntries(ALL_STAGES.map((s) => [s, []]));
  const lessonIdsByStage: Record<string, string[]> = Object.fromEntries(ALL_STAGES.map((s) => [s, []]));
  const acceptedByStage: Record<string, { stage: string; entries: Record<string, unknown> }> = Object.fromEntries(
    ALL_STAGES.map((stage) => [stage, { stage, entries: {} }])
  );
  const audioByStage: Record<string, { stage: string; entries: Record<string, unknown> }> = Object.fromEntries(
    ALL_STAGES.map((stage) => [stage, { stage, entries: {} }])
  );

  // Mapas para resolver nivel exacto de ítems y activos de audio
  const itemStageMap = new Map<string, string>();
  const audioStageMap = new Map<string, string>();
  const allGeneratedItemsById = new Map<string, Record<string, unknown>>();

  for (const item of comp.items) {
    const stage = normalizeStage(item.stage);
    catalogByStage[stage].completenessItems.push(item);
    itemIdsByStage[stage].push(item.id);
    itemStageMap.set(item.id, stage);
    allGeneratedItemsById.set(item.id, item);
    if (item.audioAssetId) {
      audioStageMap.set(item.audioAssetId, stage);
    }
    audioStageMap.set(item.id, stage);
  }

  for (const item of promo.items) {
    const stage = normalizeStage(item.stage);
    catalogByStage[stage].promotedItems.push(item);
    itemIdsByStage[stage].push(item.id);
    itemStageMap.set(item.id, stage);
    allGeneratedItemsById.set(item.id, item);
  }

  for (const lesson of comp.lessons) {
    const stage = normalizeStage(lesson.stage);
    catalogByStage[stage].completenessLessons.push(lesson);
    lessonIdsByStage[stage].push(lesson.id);
  }

  for (const lesson of promo.lessons) {
    const stage = normalizeStage(lesson.stage);
    catalogByStage[stage].promotedLessons.push(lesson);
    lessonIdsByStage[stage].push(lesson.id);
  }

  // Sharding de accepted-meanings.generated.json
  const acceptedEntries = accepted.entries ?? {};
  let acceptedTotalOut = 0;
  for (const [id, entry] of Object.entries(acceptedEntries)) {
    const stage = itemStageMap.get(id) ?? inferStageFromId(id);
    acceptedByStage[stage].entries[id] = entry;
    acceptedTotalOut += 1;
  }
  assert.equal(
    acceptedTotalOut,
    Object.keys(acceptedEntries).length,
    'accepted-meanings: pérdida de entradas al particionar por nivel'
  );

  // Sharding de src/audio/manifest.json
  const audioEntries = audio.entries ?? {};
  let audioTotalOut = 0;
  for (const [id, entry] of Object.entries(audioEntries)) {
    const stage = audioStageMap.get(id) ?? inferStageFromId(id);
    audioByStage[stage].entries[id] = entry;
    audioTotalOut += 1;
  }
  assert.equal(
    audioTotalOut,
    Object.keys(audioEntries).length,
    'audio/manifest: pérdida de entradas al particionar por nivel'
  );

  // Resúmenes precalculados por nivel (para que UI ligera muestre totales exactos sin cargar N4–N1)
  const stageSummary = {};
  const allSentencesCount = {};
  const wordKinds = new Set(['word', 'kword', 'phrase', 'grammar']);

  for (const stage of ALL_STAGES) {
    const bucket = catalogByStage[stage];
    const readyLessons = [...bucket.completenessLessons, ...bucket.promotedLessons].filter(
      (l) => l.ready !== false
    );
    const stageLessonItemIds = Array.from(
      new Set(readyLessons.flatMap((l) => (Array.isArray(l.itemIds) ? (l.itemIds as string[]) : [])))
    );
    const stageItems = stageLessonItemIds
      .map((id) => allGeneratedItemsById.get(id))
      .filter((it): it is Record<string, unknown> => Boolean(it));
    const allStageItems = [...bucket.completenessItems, ...bucket.promotedItems];

    const kanjiChars = new Set<string>();
    for (const it of stageItems) {
      if (it.kind === 'kanji' && typeof it.jp === 'string') {
        kanjiChars.add(it.jp.trim());
      }
      const exposure = it.kanjiExposure as { char?: string } | undefined;
      extractKanjiChars(exposure?.char, kanjiChars);
      extractKanjiChars(typeof it.jp === 'string' ? it.jp : undefined, kanjiChars);
    }

    const sentencesInReadyLessons = stageItems.filter(
      (it) => typeof it.contextSentence === 'string' && it.contextSentence.trim().length > 0
    ).length;
    const sentencesInAllItems = allStageItems.filter(
      (it) => typeof it.contextSentence === 'string' && it.contextSentence.trim().length > 0
    ).length;
    const wordsWithLessonCount = stageItems.filter((it) => typeof it.kind === 'string' && wordKinds.has(it.kind)).length;

    stageSummary[stage] = {
      lessonsCount: readyLessons.length,
      itemsWithLessonCount: stageItems.length,
      sentencesCount: sentencesInReadyLessons,
      kanjiWithLessonCount: kanjiChars.size,
      wordsWithLessonCount,
      totalItemsCount: allStageItems.length,
      acceptedMeaningsCount: Object.keys(acceptedByStage[stage].entries).length,
      audioEntriesCount: Object.keys(audioByStage[stage].entries).length
    };
    allSentencesCount[stage] = sentencesInAllItems;
  }

  // Metadatos globales de audio + 12 entradas semilla de pares mínimos prosódicos (~0.5 KiB gz)
  const seedEntries = {};
  for (const assetId of PITCH_MINIMAL_PAIR_IDS) {
    if (audioEntries[assetId]) {
      seedEntries[assetId] = audioEntries[assetId];
    }
  }
  const audioMeta = {
    version: audio.version,
    generatedAt: audio.generatedAt,
    apiCallsCount: audio.apiCallsCount,
    filesGeneratedCount: audio.filesGeneratedCount,
    newlyWrittenInLastRun: audio.newlyWrittenInLastRun,
    entriesCount: audio.entriesCount,
    policy: audio.policy,
    seedEntries
  };

  // Subconjunto mínimo de prosodia para pares mínimos (evita incluir los 789 KiB en el chunk de UI)
  const pitchMinimalProsodyEntries = {};
  for (const assetId of PITCH_MINIMAL_PAIR_IDS) {
    const pEntry = prosodyData.entries?.[assetId];
    if (pEntry) {
      pitchMinimalProsodyEntries[assetId] = pEntry;
    }
  }

  // Índice ligero de arranque
  const catalogIndex = {
    version: 'shirube-stage-index-v1',
    baseItemMetadata: comp.baseItemMetadata ?? {},
    itemIdsByStage,
    lessonIdsByStage,
    stageSummary,
    totalSentencesByStage: allSentencesCount,
    frequencyCounts: freqData.counts ?? {
      totalCommonWords: 993,
      nf01Count: 498,
      nf02Count: 495,
      wordsWithOfficialSpanishGloss: 916,
      wordsWithUnreviewedSpanishGloss: 77,
      totalRankedKanji: 2501,
      kanjiFreq1to500: 500,
      kanjiFreq501to1000: 500,
      kanjiFreq1001to2500: 1501,
      deterministicLessonBatchesOf6: 20
    },
    totals: {
      completenessItems: comp.items.length,
      promotedItems: promo.items.length,
      completenessLessons: comp.lessons.length,
      promotedLessons: promo.lessons.length,
      acceptedMeanings: acceptedTotalOut,
      audioEntries: audioTotalOut
    }
  };

  const writes = [
    writeFile(path.join(outDir, 'catalog-index.json'), JSON.stringify(catalogIndex), 'utf8'),
    writeFile(path.join(outDir, 'audio-meta.json'), JSON.stringify(audioMeta), 'utf8'),
    writeFile(
      path.join(outDir, 'pitch-minimal-pairs-prosody.json'),
      JSON.stringify({ schema: 'shirube.prosody-minimal-pairs.v1', entries: pitchMinimalProsodyEntries }),
      'utf8'
    )
  ];

  for (const stage of ALL_STAGES) {
    writes.push(
      writeFile(
        path.join(outDir, `catalog-${stage}.json`),
        JSON.stringify(catalogByStage[stage]),
        'utf8'
      ),
      writeFile(
        path.join(outDir, `accepted-meanings-${stage}.json`),
        JSON.stringify(acceptedByStage[stage]),
        'utf8'
      ),
      writeFile(
        path.join(outDir, `audio-${stage}.json`),
        JSON.stringify(audioByStage[stage]),
        'utf8'
      )
    );
  }

  await Promise.all(writes);

  return {
    outDir,
    stageSummary,
    totals: catalogIndex.totals
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const result = await buildStageShards();
  console.log(
    `[stage-shards] Generados ${ALL_STAGES.length * 3 + 2} archivos en ${path.relative(process.cwd(), result.outDir)}`
  );
  console.log(JSON.stringify(result.stageSummary, null, 2));
}
