#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const BATCHES_PATH = path.join(ROOT, 'src/generated/completeness-batches.json');
const ACCEPTED_MEANINGS_PATH = path.join(ROOT, 'src/content/accepted-meanings.generated.json');
const GRAMMAR_DIR = path.join(ROOT, 'src/content/grammar');
const TEXTS_DIR = path.join(ROOT, 'src/content/texts');

const STAGE_ORDER = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];
const TARGET_LEVELS = ['N3', 'N2', 'N1'];

const LEVEL_TARGETS = {
  N3: { grammarPatterns: 130, readingPassages: 45, listeningPassages: 90 },
  N2: { grammarPatterns: 140, readingPassages: 54, listeningPassages: 108 },
  N1: { grammarPatterns: 140, readingPassages: 75, listeningPassages: 150 }
};

const MIN_KANJI_ANCHORS = 2;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function listJsonFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => path.join(dirPath, name));
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function countGrammarPatternsByLevel() {
  const counts = { N3: 0, N2: 0, N1: 0 };
  const filesByLevel = { N3: [], N2: [], N1: [] };

  for (const filePath of listJsonFiles(GRAMMAR_DIR)) {
    const data = readJson(filePath);
    const patterns = Array.isArray(data.patterns) ? data.patterns : [];
    const matchedInFile = new Set<string>();
    for (const pattern of patterns) {
      const level = pattern?.level ?? data.level;
      if (level in counts) {
        counts[level] += 1;
        matchedInFile.add(level);
      }
    }
    const rel = path.relative(ROOT, filePath);
    for (const level of matchedInFile) {
      filesByLevel[level].push(rel);
    }
  }

  return { counts, filesByLevel };
}

function countPassagesByLevel() {
  const counts = {
    N3: { reading: 0, listening: 0, other: 0 },
    N2: { reading: 0, listening: 0, other: 0 },
    N1: { reading: 0, listening: 0, other: 0 }
  };
  const filesByLevel = { N3: [], N2: [], N1: [] };

  for (const filePath of listJsonFiles(TEXTS_DIR)) {
    const data = readJson(filePath);
    const level = data.level;
    if (!(level in counts)) continue;
    const passages = Array.isArray(data.passages) ? data.passages : [];
    for (const passage of passages) {
      if (passage?.kind === 'reading') counts[level].reading += 1;
      else if (passage?.kind === 'listening') counts[level].listening += 1;
      else counts[level].other += 1;
    }
    filesByLevel[level].push(path.relative(ROOT, filePath));
  }

  return { counts, filesByLevel };
}

function roundPct(part, total) {
  if (total === 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function auditLevel(level, items, acceptedMeanings, grammarStats, passageStats) {
  const levelIndex = STAGE_ORDER.indexOf(level);
  const allowedStages = new Set(STAGE_ORDER.slice(0, levelIndex + 1));

  // Gate (a): new kanji anchored to >=2 real words in same or previous levels
  const kanjiItems = items.filter((item) => item.stage === level && item.kind === 'kanji');
  const wordPool: Array<Record<string, any>> = [];
  const seenPoolJp = new Set<string>();
  for (const item of items) {
    if (!allowedStages.has(item.stage) || item.kind !== 'word' || !isNonEmptyString(item.jp)) {
      continue;
    }
    const surface = item.jp.trim();
    if (seenPoolJp.has(surface)) continue;
    seenPoolJp.add(surface);
    wordPool.push(surface);
  }

  let anchoredGe2 = 0;
  let anchoredEq1 = 0;
  let anchoredEq0 = 0;
  const sampleUnanchored: Array<Record<string, any>> = [];

  for (const kanji of kanjiItems) {
    const ch = typeof kanji.jp === 'string' ? kanji.jp.trim() : '';
    const matches = ch ? wordPool.filter((jp) => jp.includes(ch)) : [];
    if (matches.length >= MIN_KANJI_ANCHORS) {
      anchoredGe2 += 1;
    } else {
      if (matches.length === 1) anchoredEq1 += 1;
      else anchoredEq0 += 1;
      if (sampleUnanchored.length < 10) {
        sampleUnanchored.push({ id: kanji.id, char: ch, anchorCount: matches.length });
      }
    }
  }

  const gateA = {
    passed: kanjiItems.length > 0 && anchoredGe2 === kanjiItems.length,
    minAnchorsRequired: MIN_KANJI_ANCHORS,
    totalKanji: kanjiItems.length,
    anchoredGe2,
    anchoredEq1,
    anchoredEq0,
    unanchoredCount: kanjiItems.length - anchoredGe2,
    coveragePct: roundPct(anchoredGe2, kanjiItems.length),
    sampleUnanchored
  };

  // Gate (b): 100% of new words with contextSentence + contextTranslation + accepted-meanings entry
  const levelWords = items.filter((item) => item.stage === level && item.kind === 'word');
  let withContextSentence = 0;
  let withContextTranslation = 0;
  let withAcceptedMeanings = 0;
  let completeWords = 0;
  const sampleIncomplete: Array<Record<string, any>> = [];

  for (const word of levelWords) {
    const hasSentence = isNonEmptyString(word.contextSentence);
    const hasTranslation = isNonEmptyString(word.contextTranslation);
    const amEntry = acceptedMeanings[word.id];
    const hasAcceptedMeanings = Boolean(
      amEntry && Array.isArray(amEntry.acceptedMeanings) && amEntry.acceptedMeanings.length > 0
    );

    if (hasSentence) withContextSentence += 1;
    if (hasTranslation) withContextTranslation += 1;
    if (hasAcceptedMeanings) withAcceptedMeanings += 1;

    if (hasSentence && hasTranslation && hasAcceptedMeanings) {
      completeWords += 1;
    } else if (sampleIncomplete.length < 10) {
      const missing: string[] = [];
      if (!hasSentence) missing.push('contextSentence');
      if (!hasTranslation) missing.push('contextTranslation');
      if (!hasAcceptedMeanings) missing.push('acceptedMeanings');
      sampleIncomplete.push({ id: word.id, jp: word.jp, missing });
    }
  }

  const gateB = {
    passed: levelWords.length > 0 && completeWords === levelWords.length,
    totalWords: levelWords.length,
    completeWords,
    withContextSentence,
    withContextTranslation,
    withAcceptedMeanings,
    missingContextSentence: levelWords.length - withContextSentence,
    missingContextTranslation: levelWords.length - withContextTranslation,
    missingAcceptedMeanings: levelWords.length - withAcceptedMeanings,
    coveragePct: roundPct(completeWords, levelWords.length),
    sampleIncomplete
  };

  // Gate (c): grammar patterns and reading/listening passages vs targets
  const target = LEVEL_TARGETS[level];
  const grammarActual = grammarStats.counts[level];
  const readingActual = passageStats.counts[level].reading;
  const listeningActual = passageStats.counts[level].listening;

  const grammarPassed = grammarActual >= target.grammarPatterns;
  const readingPassed = readingActual >= target.readingPassages;
  const listeningPassed = listeningActual >= target.listeningPassages;

  const gateC = {
    passed: grammarPassed && readingPassed && listeningPassed,
    grammar: {
      actual: grammarActual,
      target: target.grammarPatterns,
      gap: Math.max(0, target.grammarPatterns - grammarActual),
      coveragePct: roundPct(grammarActual, target.grammarPatterns),
      passed: grammarPassed,
      files: grammarStats.filesByLevel[level]
    },
    readingPassages: {
      actual: readingActual,
      target: target.readingPassages,
      gap: Math.max(0, target.readingPassages - readingActual),
      coveragePct: roundPct(readingActual, target.readingPassages),
      passed: readingPassed
    },
    listeningPassages: {
      actual: listeningActual,
      target: target.listeningPassages,
      gap: Math.max(0, target.listeningPassages - listeningActual),
      coveragePct: roundPct(listeningActual, target.listeningPassages),
      passed: listeningPassed
    },
    textFiles: passageStats.filesByLevel[level]
  };

  const ready = gateA.passed && gateB.passed && gateC.passed;

  return {
    level,
    status: ready ? 'ready' : 'planned',
    ready,
    gates: {
      kanjiAnchors: gateA,
      wordContextAndMeanings: gateB,
      grammarAndPassages: gateC
    }
  };
}

function buildReport() {
  const batches = readJson(BATCHES_PATH);
  const acceptedMeaningsArtifact = readJson(ACCEPTED_MEANINGS_PATH);
  const items = Array.isArray(batches.items) ? batches.items : [];
  const acceptedMeanings = acceptedMeaningsArtifact.entries ?? {};
  const grammarStats = countGrammarPatternsByLevel();
  const passageStats = countPassagesByLevel();

  const levels: Record<string, any> = {};
  for (const level of TARGET_LEVELS) {
    levels[level] = auditLevel(level, items, acceptedMeanings, grammarStats, passageStats);
  }

  const allReady = TARGET_LEVELS.every((level) => levels[level].ready);

  const totals = {
    kanjiTotal: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.kanjiAnchors.totalKanji, 0),
    kanjiAnchoredGe2: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.kanjiAnchors.anchoredGe2, 0),
    wordsTotal: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.wordContextAndMeanings.totalWords, 0),
    wordsComplete: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.wordContextAndMeanings.completeWords, 0),
    grammarActual: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.grammarAndPassages.grammar.actual, 0),
    grammarTarget: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.grammarAndPassages.grammar.target, 0),
    readingActual: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.grammarAndPassages.readingPassages.actual, 0),
    readingTarget: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.grammarAndPassages.readingPassages.target, 0),
    listeningActual: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.grammarAndPassages.listeningPassages.actual, 0),
    listeningTarget: TARGET_LEVELS.reduce((sum, lv) => sum + levels[lv].gates.grammarAndPassages.listeningPassages.target, 0)
  };

  return {
    schema: 'shirube-n3-n1-readiness-v1',
    overallStatus: allReady ? 'ready' : 'planned',
    overallReady: allReady,
    sources: {
      completenessBatches: path.relative(ROOT, BATCHES_PATH),
      acceptedMeanings: path.relative(ROOT, ACCEPTED_MEANINGS_PATH),
      grammarDir: path.relative(ROOT, GRAMMAR_DIR),
      textsDir: path.relative(ROOT, TEXTS_DIR)
    },
    targets: LEVEL_TARGETS,
    totals,
    levels
  };
}

function formatTextReport(report) {
  const lines = [
    'Shirube — Auditoría de preparación curricular N3–N1',
    `Estado global: ${report.overallStatus} (${report.overallReady ? 'TODAS LAS PUERTAS COMPLETAS' : 'BRECHAS PENDIENTES'})`,
    ''
  ];

  for (const level of TARGET_LEVELS) {
    const entry = report.levels[level];
    const gA = entry.gates.kanjiAnchors;
    const gB = entry.gates.wordContextAndMeanings;
    const gC = entry.gates.grammarAndPassages;
    lines.push(`[${level}] estado=${entry.status}`);
    lines.push(
      `  (a) Kanji >=2 anclas reales: ${gA.anchoredGe2}/${gA.totalKanji} (${gA.coveragePct}%) | 1 ancla: ${gA.anchoredEq1} | 0 anclas: ${gA.anchoredEq0} | ${gA.passed ? 'OK' : 'PENDIENTE'}`
    );
    lines.push(
      `  (b) Palabras con contexto+traducción+acceptedMeanings: ${gB.completeWords}/${gB.totalWords} (${gB.coveragePct}%) | sin oración: ${gB.missingContextSentence} | sin traducción: ${gB.missingContextTranslation} | sin acceptedMeanings: ${gB.missingAcceptedMeanings} | ${gB.passed ? 'OK' : 'PENDIENTE'}`
    );
    lines.push(
      `  (c) Gramática: ${gC.grammar.actual}/${gC.grammar.target} (brecha ${gC.grammar.gap}) | Lectura: ${gC.readingPassages.actual}/${gC.readingPassages.target} (brecha ${gC.readingPassages.gap}) | Escucha: ${gC.listeningPassages.actual}/${gC.listeningPassages.target} (brecha ${gC.listeningPassages.gap}) | ${gC.passed ? 'OK' : 'PENDIENTE'}`
    );
    lines.push('');
  }

  const t = report.totals;
  lines.push(
    `Totales N3–N1: kanji ${t.kanjiAnchoredGe2}/${t.kanjiTotal}, palabras completas ${t.wordsComplete}/${t.wordsTotal}, gramática ${t.grammarActual}/${t.grammarTarget}, lectura ${t.readingActual}/${t.readingTarget}, escucha ${t.listeningActual}/${t.listeningTarget}.`
  );
  return lines.join('\n');
}

function main() {
  const args = new Set(process.argv.slice(2));
  const jsonMode = args.has('--json');
  const strictMode = args.has('--strict');

  const report = buildReport();
  if (jsonMode) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(`${formatTextReport(report)}\n`);
  }

  if (strictMode && !report.overallReady) {
    process.exitCode = 1;
  }
}

main();
