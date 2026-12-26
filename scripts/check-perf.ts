import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import zlib from 'node:zlib';
import { createServer } from 'vite';

const SYNTHETIC_EVENT_COUNT = 5_000;
const INCREMENTAL_SAMPLE_COUNT = 200;
const REPLAY_BUDGET_MS = 50;
const INCREMENTAL_BUDGET_MS = 1;
const ENTRY_GZIP_BUDGET_KIB = 120;
const INITIAL_FUNDAMENTOS_GZIP_BUDGET_KIB = 250;

function percentile(sortedValues, p) {
  if (sortedValues.length === 0) return 0;
  const idx = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedValues.length) - 1)
  );
  return sortedValues[idx];
}

function buildSyntheticEvents(lessons, itemFor, totalCount) {
  const events: Array<Record<string, any>> = [];
  const lessonPool = lessons.slice(0, Math.min(20, lessons.length));
  const exercisePool = ['P4', 'P2', 'P1', 'P6', 'P5'];
  const baseMs = Date.parse('2026-10-01T10:00:00.000Z');

  for (let i = 0; i < totalCount; i++) {
    const lesson = lessonPool[i % lessonPool.length];
    const itemId = lesson.itemIds[i % lesson.itemIds.length];
    const item = itemFor(itemId);
    const at = new Date(baseMs + i * 15_000).toISOString();

    if (i % 50 === 0) {
      events.push({
        id: `perf-ses-${i}`,
        kind: 'session_lifecycle',
        schemaVersion: 1,
        profileId: 'perfil-principal',
        lessonId: lesson.id,
        action: i % 100 === 0 ? 'start' : 'exit_midway',
        cardsCompleted: i % 50,
        totalCardsPlanned: 15,
        at
      });
      continue;
    }

    if (i % 5 === 0) {
      events.push({
        id: `perf-exp-${i}`,
        kind: 'exposure',
        schemaVersion: 1,
        profileId: 'perfil-principal',
        itemId,
        pieceType: item?.kind === 'vowel' || item?.kind === 'k' ? 'kana' : 'palabra',
        lessonId: lesson.id,
        phase: 'teaching',
        at
      });
      continue;
    }

    const exType = exercisePool[i % exercisePool.length];
    const isKana = item?.kind === 'vowel' || item?.kind === 'k' || item?.kind === 'katakana';
    const pieceType = isKana ? 'kana' : item?.kind === 'kanji' ? 'kanji' : 'palabra';
    const usedReveal = i % 17 === 0;
    const correct = i % 7 !== 0;

    events.push({
      id: `perf-att-${i}`,
      kind: 'attempt',
      schemaVersion: 1,
      profileId: 'perfil-principal',
      itemId,
      pieceType,
      lessonId: lesson.id,
      phase: i % 3 === 0 ? 'review' : 'practice',
      exerciseType: exType,
      cueKind: exType === 'P2' ? 'audio' : 'kana',
      expectedScript: exType === 'P6' ? 'spanish' : exType === 'P4' ? 'romaji' : 'kana',
      conversionOn: exType === 'P1' || exType === 'P2' || exType === 'P5',
      at,
      rawGiven: item?.romaji ?? 'a',
      normalizedGiven: item?.jp ?? 'あ',
      expected: item?.jp ?? 'あ',
      correct,
      usedReveal,
      attemptNumber: (i % 4) + 1,
      derivedRating: !correct || usedReveal ? 'Again' : 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 650 + (i % 10) * 80,
      msEscritura: 250 + (i % 5) * 40,
      pestañaOcultaDurante: false
    });
  }

  return events;
}

function measureDistBundles() {
  const assetsDir = path.resolve('dist/assets');
  if (!fs.existsSync(assetsDir)) {
    return null;
  }
  const files = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
  const toEntry = (fileName) => {
    const buf = fs.readFileSync(path.join(assetsDir, fileName));
    return {
      file: fileName,
      rawKiB: buf.length / 1024,
      gzipKiB: zlib.gzipSync(buf).length / 1024
    };
  };

  const forbiddenLegacyChunks = files.filter(
    (f) =>
      f.startsWith('course-catalog-data-') ||
      f.startsWith('audio-manifest-data-') ||
      f.startsWith('accepted-meanings.generated-')
  );

  const entryFile = files.find((f) => /^index-.*\.js$/.test(f)) ?? null;
  const stageIndexFile = files.find((f) => /^stage-index-.*\.js$/.test(f)) ?? null;
  const dialogosFile = files.find((f) => f.includes('dialogos')) ?? null;
  const casosFile = files.find((f) => f.includes('casos')) ?? null;
  const fundamentosShards = files
    .filter((f) => /^shard-.*-fundamentos-.*\.js$/.test(f))
    .sort()
    .map(toEntry);
  const deferredStageShards = files
    .filter((f) => /^shard-.*-(n[1-5])-.*\.js$/.test(f))
    .sort()
    .map(toEntry);
  const frequencyCorpusFile = files.find((f) => /^shard-frequency-corpus-.*\.js$/.test(f)) ?? null;

  const entry = entryFile ? toEntry(entryFile) : null;
  const stageIndex = stageIndexFile ? toEntry(stageIndexFile) : null;
  const frequencyCorpus = frequencyCorpusFile ? toEntry(frequencyCorpusFile) : null;
  const fundamentosTotalGzipKiB = fundamentosShards.reduce((acc, s) => acc + s.gzipKiB, 0);
  const initialPlusFundamentosGzipKiB =
    (entry?.gzipKiB ?? 0) + (stageIndex?.gzipKiB ?? 0) + fundamentosTotalGzipKiB;

  return {
    forbiddenLegacyChunks,
    entry,
    stageIndex,
    frequencyCorpus,
    fundamentosShards,
    deferredStageShards,
    initialPlusFundamentosGzipKiB,
    dialogos: dialogosFile ? toEntry(dialogosFile) : null,
    casos: casosFile ? toEntry(casosFile) : null
  };
}

const server = await createServer({
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  server: { middlewareMode: true }
});

try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  await catalog.ensureAllCatalogStagesLoaded();
  const eventLog = await server.ssrLoadModule('/src/learning/study-event-log.ts');

  assert(catalog.items.length > 0 && catalog.lessons.length > 0, 'El catálogo debe contener ítems y lecciones.');
  assert(catalog.itemFor(catalog.items[0].id)?.id === catalog.items[0].id, 'itemFor lookup falló.');
  assert(catalog.lessonFor(catalog.lessons[0].id)?.id === catalog.lessons[0].id, 'lessonFor lookup falló.');
  if (catalog.objectives.length > 0) {
    assert(catalog.objectiveFor(catalog.objectives[0].id)?.id === catalog.objectives[0].id, 'objectiveFor lookup falló.');
  }
  if (catalog.didacticUnits.length > 0) {
    assert(catalog.unitFor(catalog.didacticUnits[0].id)?.id === catalog.didacticUnits[0].id, 'unitFor lookup falló.');
  }

  const allEvents = buildSyntheticEvents(
    catalog.lessons,
    catalog.itemFor,
    SYNTHETIC_EVENT_COUNT + INCREMENTAL_SAMPLE_COUNT
  );
  const replayEvents = allEvents.slice(0, SYNTHETIC_EVENT_COUNT);
  const incrementalEvents = allEvents.slice(SYNTHETIC_EVENT_COUNT);

  // Warmup (estabiliza JIT/GC tras la carga dinámica de shards)
  for (let w = 0; w < 3; w++) {
    eventLog.replayStudyEventsToState(replayEvents);
  }

  const replaySamples: number[] = [];
  let baseState: Record<string, any> | null = null;
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    baseState = eventLog.replayStudyEventsToState(replayEvents);
    replaySamples.push(performance.now() - start);
  }
  replaySamples.sort((a, b) => a - b);
  const replayMedianMs = replaySamples[2];

  const incSamples: number[] = [];
  let currentState = baseState;
  for (const ev of incrementalEvents) {
    const start = performance.now();
    currentState = eventLog.applyStudyEventToState(currentState, ev);
    incSamples.push(performance.now() - start);
  }
  const incAvgMs = incSamples.reduce((acc, v) => acc + v, 0) / incSamples.length;
  const incSorted = [...incSamples].sort((a, b) => a - b);
  const incP95Ms = percentile(incSorted, 95);

  // Verificar paridad básica del estado incremental tras el benchmark
  assert.ok(currentState && baseState);
  assert.equal(currentState.session.attempts.length >= baseState.session.attempts.length, true);

  const distInfo = measureDistBundles();
  const lines = [
    `replayStudyEventsToState (${SYNTHETIC_EVENT_COUNT} eventos): mediana ${replayMedianMs.toFixed(2)} ms (presupuesto <= ${REPLAY_BUDGET_MS} ms)`,
    `applyStudyEventToState (${INCREMENTAL_SAMPLE_COUNT} eventos incrementales): avg ${incAvgMs.toFixed(3)} ms, p95 ${incP95Ms.toFixed(3)} ms (presupuesto <= ${INCREMENTAL_BUDGET_MS} ms)`,
    `catálogo real: ${catalog.items.length} ítems, ${catalog.lessons.length} lecciones, ${catalog.objectives.length} objetivos, ${catalog.didacticUnits.length} unidades`
  ];
  if (distInfo) {
    assert.equal(
      distInfo.forbiddenLegacyChunks.length,
      0,
      `Se detectaron chunks monolíticos obsoletos en dist/assets/: ${distInfo.forbiddenLegacyChunks.join(', ')}`
    );
    if (distInfo.entry) {
      lines.push(
        `dist entry (${distInfo.entry.file}): ${distInfo.entry.gzipKiB.toFixed(2)} KiB gzip (presupuesto <= ${ENTRY_GZIP_BUDGET_KIB} KiB)`
      );
      assert.ok(
        distInfo.entry.gzipKiB <= ENTRY_GZIP_BUDGET_KIB,
        `dist entry (${distInfo.entry.gzipKiB.toFixed(2)} KiB gzip) superó el presupuesto de ${ENTRY_GZIP_BUDGET_KIB} KiB.`
      );
    }
    if (distInfo.stageIndex) {
      lines.push(
        `dist stage-index (${distInfo.stageIndex.file}): ${distInfo.stageIndex.gzipKiB.toFixed(2)} KiB gzip`
      );
    }
    for (const s of distInfo.fundamentosShards) {
      lines.push(`dist shard inicial (${s.file}): ${s.gzipKiB.toFixed(2)} KiB gzip`);
    }
    lines.push(
      `dist arranque inicial (entry + stage-index + shards Fundamentos): ${distInfo.initialPlusFundamentosGzipKiB.toFixed(2)} KiB gzip (presupuesto <= ${INITIAL_FUNDAMENTOS_GZIP_BUDGET_KIB} KiB)`
    );
    assert.ok(
      distInfo.initialPlusFundamentosGzipKiB <= INITIAL_FUNDAMENTOS_GZIP_BUDGET_KIB,
      `El arranque inicial (${distInfo.initialPlusFundamentosGzipKiB.toFixed(2)} KiB gzip) superó el presupuesto de ${INITIAL_FUNDAMENTOS_GZIP_BUDGET_KIB} KiB.`
    );
    lines.push(
      `dist shards diferidos N5–N1: ${distInfo.deferredStageShards.length} chunks (${distInfo.deferredStageShards
        .reduce((acc, s) => acc + s.gzipKiB, 0)
        .toFixed(2)} KiB gzip total bajo demanda)`
    );
    if (distInfo.frequencyCorpus) {
      lines.push(
        `dist diferido frequency-corpus (${distInfo.frequencyCorpus.file}): ${distInfo.frequencyCorpus.gzipKiB.toFixed(2)} KiB gzip`
      );
    }
    if (distInfo.dialogos) {
      lines.push(`dist diferido dialogos (${distInfo.dialogos.file}): ${distInfo.dialogos.gzipKiB.toFixed(2)} KiB gzip`);
    }
    if (distInfo.casos) {
      lines.push(`dist diferido casos (${distInfo.casos.file}): ${distInfo.casos.gzipKiB.toFixed(2)} KiB gzip`);
    }
  }

  for (const line of lines) {
    console.log(line);
  }

  assert.ok(
    replayMedianMs <= REPLAY_BUDGET_MS,
    `replayStudyEventsToState (${replayMedianMs.toFixed(2)} ms) superó el presupuesto de ${REPLAY_BUDGET_MS} ms.`
  );
  assert.ok(
    incAvgMs <= INCREMENTAL_BUDGET_MS && incP95Ms <= INCREMENTAL_BUDGET_MS,
    `applyStudyEventToState (avg ${incAvgMs.toFixed(3)} ms, p95 ${incP95Ms.toFixed(3)} ms) superó el presupuesto de ${INCREMENTAL_BUDGET_MS} ms.`
  );

  console.log('OK: todos los presupuestos de rendimiento en verde.');
} finally {
  await server.close();
}
