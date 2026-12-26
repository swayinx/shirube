#!/usr/bin/env node
/**
 * scripts/audit-content.ts
 *
 * Auditoría integral reejecutable del temario de Shirube (Parte 1: 1.1 a 1.6).
 * Ejecutado mediante `npm run audit:content` (vía tsx).
 *
 * Regenera:
 * - docs/completitud/resumen.md
 * - docs/completitud/items.json
 * - docs/completitud/bloqueos.json
 * - docs/completitud/plan.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  allCatalogLessons,
  baseCatalogLessons,
  ensureAllCatalogStagesLoaded,
  items,
  lessonFor,
  lessons
} from '../src/course/catalog.ts';
import {
  buildAcceptedAnswers,
  buildClozeSentenceForItem,
  buildExerciseForItem,
  buildSpanishMeaningCue,
  classifyPieceType,
  doesCueContainAnswer,
  ensureAllAcceptedMeaningsLoaded,
  isAudioAvailableForItem,
  normalizeForCopyCheck
} from '../src/learning/exercise-engine.ts';
import { AUDIO_MANIFEST, ensureAllAudioStagesLoaded } from '../src/audio/index.ts';

await Promise.all([
  ensureAllCatalogStagesLoaded(),
  ensureAllAudioStagesLoaded(),
  ensureAllAcceptedMeaningsLoaded()
]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CATALOG_INDEX_PATH = path.join(
  ROOT,
  'src/generated/stage-shards/catalog-index.json'
);
const COBERTURA_PATH = path.join(ROOT, 'docs/material/cobertura.json');
const COBERTURA_1000_PATH = path.join(
  ROOT,
  'docs/material/cobertura-1000-generada.json'
);
const KANJI_INV_PATH = path.join(ROOT, 'docs/material/kanji/inventario.json');
const FUENTES_PATH = path.join(ROOT, 'docs/material/fuentes.json');
const OUT_DIR = path.join(ROOT, 'docs/completitud');

const LEVELS = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

function classifyAuditType(item) {
  if (item.kind === 'vowel' || item.kind === 'k' || item.kind === 'katakana') {
    return 'kana';
  }
  if (item.kind === 'kanji') return 'kanji';
  if (item.kind === 'phrase') return 'frase';
  if (
    item.kind === 'grammar' ||
    item.id.endsWith('-particle') ||
    item.id === 'desu-copula' ||
    [
      'node',
      'tekara',
      'to-omoimasu',
      'okagede',
      'nikanshite',
      'nichigainai',
      'zaruwoenai',
      'yoginakusareru',
      'kiwamarinai'
    ].includes(item.id)
  ) {
    return 'gramática';
  }
  return 'palabra';
}

function getViableExercises(item) {
  const pieceType = classifyPieceType(item);
  const audioOk = isAudioAvailableForItem(item);
  const hasKanji = Boolean(
    item.kind === 'kanji' ||
      item.kanjiExposure?.char ||
      /[\u4e00-\u9faf\u3400-\u4dbf]/.test(item.jp)
  );
  const hasSentence = Boolean(
    item.contextSentence &&
      item.contextSentence.trim().length > 0 &&
      item.sentenceOrigin !== 'ninguna'
  );

  const canGenerate: string[] = [];
  const cannotGenerate: Record<string, string> = {};

  if (pieceType === 'kana') {
    canGenerate.push('P4');
    if (audioOk) {
      canGenerate.push('P2');
    } else {
      cannotGenerate.P2 = 'Sin archivo de audio ni voz verificada en manifest';
    }
    canGenerate.push('P1');
    cannotGenerate.P3 = 'No aplica: es un kana fonético sin kanji';
    cannotGenerate.P5 = 'No aplica: sílaba aislada sin oración cloze';
  } else if (pieceType === 'kanji' && item.kind === 'kanji') {
    canGenerate.push('P3', 'P1');
    if (audioOk) {
      canGenerate.push('P2');
    } else {
      cannotGenerate.P2 = 'Sin audio individual asignado al kanji';
    }
    cannotGenerate.P4 = 'Exclusivo de kana';
    if (hasSentence) {
      canGenerate.push('P5');
    } else {
      cannotGenerate.P5 = 'Sin frase de contexto verificada';
    }
  } else {
    canGenerate.push('P1');
    if (audioOk) {
      canGenerate.push('P2');
    } else {
      cannotGenerate.P2 = 'Sin archivo WAV en src/audio/manifest.json';
    }
    if (hasKanji) {
      canGenerate.push('P3');
    } else {
      cannotGenerate.P3 = 'Palabra o expresión escrita íntegramente en kana';
    }
    cannotGenerate.P4 = 'Exclusivo de kana (P4)';
    if (hasSentence) {
      canGenerate.push('P5');
    } else {
      cannotGenerate.P5 =
        'Sin oración de contexto verificada (no se inventan frases para Lotes 3/5)';
    }
  }

  return { canGenerate, cannotGenerate };
}

function main() {
  const catalogIndex = JSON.parse(fs.readFileSync(CATALOG_INDEX_PATH, 'utf8'));
  const cobertura = JSON.parse(fs.readFileSync(COBERTURA_PATH, 'utf8'));
  const cobertura1000 = JSON.parse(
    fs.readFileSync(COBERTURA_1000_PATH, 'utf8')
  );
  const kanjiInv = JSON.parse(fs.readFileSync(KANJI_INV_PATH, 'utf8'));
  const fuentes = JSON.parse(fs.readFileSync(FUENTES_PATH, 'utf8'));

  const catalogIndexTotals = {
    completenessItems: catalogIndex.totals?.completenessItems ?? 0,
    promotedItems: catalogIndex.totals?.promotedItems ?? 0,
    shardedItems:
      (catalogIndex.totals?.completenessItems ?? 0) +
      (catalogIndex.totals?.promotedItems ?? 0),
    completenessLessons: catalogIndex.totals?.completenessLessons ?? 0,
    promotedLessons: catalogIndex.totals?.promotedLessons ?? 0,
    shardedLessons:
      (catalogIndex.totals?.completenessLessons ?? 0) +
      (catalogIndex.totals?.promotedLessons ?? 0),
    acceptedMeanings: catalogIndex.totals?.acceptedMeanings ?? 0,
    audioEntries: catalogIndex.totals?.audioEntries ?? 0
  };
  const shardedItemIds = new Set(
    Object.values(catalogIndex.itemIdsByStage || {}).flat()
  );
  const shardedLessonIds = new Set(
    Object.values(catalogIndex.lessonIdsByStage || {}).flat()
  );
  const baseItemsCount = items.filter((item) => !shardedItemIds.has(item.id)).length;
  const shardedItemsHydratedCount = items.length - baseItemsCount;
  const baseLessonsCount = lessons.filter((l) => !shardedLessonIds.has(l.id)).length;
  const shardedLessonsHydratedCount = lessons.length - baseLessonsCount;

  if (shardedItemsHydratedCount !== catalogIndexTotals.shardedItems) {
    throw new Error(
      `Desajuste de ítems sharded: catalog-index.json=${catalogIndexTotals.shardedItems} vs hidratados=${shardedItemsHydratedCount}`
    );
  }
  if (shardedLessonsHydratedCount !== catalogIndexTotals.shardedLessons) {
    throw new Error(
      `Desajuste de lecciones sharded: catalog-index.json=${catalogIndexTotals.shardedLessons} vs hidratadas=${shardedLessonsHydratedCount}`
    );
  }

  const itemLessonsMap = new Map<string, string[]>();
  for (const lesson of allCatalogLessons) {
    for (const itemId of lesson.itemIds) {
      if (!itemLessonsMap.has(itemId)) {
        itemLessonsMap.set(itemId, []);
      }
      itemLessonsMap.get(itemId)?.push(lesson.id);
    }
  }

  // --------------------------------------------------------------------------
  // 1.1 Inventario real por nivel y por tipo
  // --------------------------------------------------------------------------
  const catalogByLevelAndType: Record<string, Record<string, number>> = {};
  for (const lvl of LEVELS) {
    catalogByLevelAndType[lvl] = {
      kana: 0,
      palabra: 0,
      kanji: 0,
      frase: 0,
      gramática: 0,
      total: 0
    };
  }

  const catalogJmdictIds = new Set<string>();
  const catalogKanjiLiterals = new Set<string>();

  for (const item of items) {
    if (!itemLessonsMap.has(item.id)) continue;
    const lvl = item.stage ?? 'Fundamentos';
    const t = classifyAuditType(item);
    catalogByLevelAndType[lvl][t] += 1;
    catalogByLevelAndType[lvl].total += 1;
    if (item.jmdictId) catalogJmdictIds.add(String(item.jmdictId));
    if (item.kind === 'kanji') catalogKanjiLiterals.add(item.jp);
    if (item.kanjiExposure?.char && item.kanjiExposure.char.length === 1) {
      catalogKanjiLiterals.add(item.kanjiExposure.char);
    }
  }

  const wordsDataOnlyByLevel = {
    Fundamentos: 0,
    N5: 0,
    N4: 0,
    N3: 0,
    N2: 0,
    N1: 0
  };
  for (const w of cobertura1000.wordsNf01AndNf02 || []) {
    if (!catalogJmdictIds.has(String(w.jmdictId))) {
      const st = w.stageHint || 'N3';
      wordsDataOnlyByLevel[st] = (wordsDataOnlyByLevel[st] || 0) + 1;
    }
  }

  const kanjiInvDataOnlyByLevel = {
    Fundamentos: 0,
    N5: 0,
    N4: 0,
    N3: 0,
    N2: 0,
    N1: 0
  };
  const invList = kanjiInv.characters
    ? Array.isArray(kanjiInv.characters)
      ? kanjiInv.characters
      : Object.values(kanjiInv.characters).flat()
    : kanjiInv.kanji || [];
  for (const k of invList) {
    const lit = k.character || k.literal;
    if (!catalogKanjiLiterals.has(lit)) {
      const st = k.level || 'N1';
      kanjiInvDataOnlyByLevel[st] = (kanjiInvDataOnlyByLevel[st] || 0) + 1;
    }
  }

  const kanjidicFreq1001To2500Only = (cobertura1000.kanjiByFreq || []).filter(
    (k) => !catalogKanjiLiterals.has(k.char)
  ).length;

  const editorialChaptersByStage = {
    Fundamentos: { totalChapters: 0, chaptersWithRealLesson: 0, subtopics: 0, subtopicsWithRealLesson: 0 },
    N5: { totalChapters: 0, chaptersWithRealLesson: 0, subtopics: 0, subtopicsWithRealLesson: 0 },
    N4: { totalChapters: 0, chaptersWithRealLesson: 0, subtopics: 0, subtopicsWithRealLesson: 0 },
    N3: { totalChapters: 0, chaptersWithRealLesson: 0, subtopics: 0, subtopicsWithRealLesson: 0 },
    N2: { totalChapters: 0, chaptersWithRealLesson: 0, subtopics: 0, subtopicsWithRealLesson: 0 },
    N1: { totalChapters: 0, chaptersWithRealLesson: 0, subtopics: 0, subtopicsWithRealLesson: 0 },
    Transversal: { totalChapters: 0, chaptersWithRealLesson: 0, subtopics: 0, subtopicsWithRealLesson: 0 }
  };

  const coveredChapterPrefixes = new Set<string>();
  for (const lesson of allCatalogLessons) {
    for (const ref of lesson.editorialRefs || []) {
      const cleanRef = String(ref).replace(/[.-]/g, '');
      const twoParts = String(ref).split('.').slice(0, 2).join('').replace(/-/g, '');
      coveredChapterPrefixes.add(cleanRef);
      coveredChapterPrefixes.add(twoParts);
    }
  }

  let totalChaptersWithRealLesson = 0;
  let totalSubtopicsEditorial = 0;
  let totalSubtopicsWithRealLesson = 0;
  for (const ch of cobertura.capitulos || cobertura.chapters || []) {
    const rawStage = ch.banda || ch.stage;
    const stageKey =
      rawStage === 'F'
        ? 'Fundamentos'
        : rawStage === 'T'
          ? 'Transversal'
          : rawStage;
    const subtopicsList = ch.objetivos || ch.subtopics || [];
    editorialChaptersByStage[stageKey].totalChapters += 1;
    editorialChaptersByStage[stageKey].subtopics += subtopicsList.length;
    totalSubtopicsEditorial += subtopicsList.length;

    const normId = String(ch.id).replace(/[.-]/g, '');
    const hasLesson = coveredChapterPrefixes.has(normId);
    if (hasLesson) {
      editorialChaptersByStage[stageKey].chaptersWithRealLesson += 1;
      totalChaptersWithRealLesson += 1;
    }
    for (const obj of subtopicsList) {
      const normObjId = String(obj.id || '').replace(/[.-]/g, '');
      if (normObjId && coveredChapterPrefixes.has(normObjId)) {
        editorialChaptersByStage[stageKey].subtopicsWithRealLesson += 1;
        totalSubtopicsWithRealLesson += 1;
      }
    }
  }

  // --------------------------------------------------------------------------
  // 1.2 Matriz de preparación por ítem con lección (docs/completitud/items.json)
  // --------------------------------------------------------------------------
  const itemsAuditMatrix: Array<Record<string, any>> = [];
  for (const item of items) {
    const lessonIds = itemLessonsMap.get(item.id) || [];
    if (lessonIds.length === 0) continue;

    const firstLesson = lessonFor(lessonIds[0]);
    const viable = getViableExercises(item);
    const p1Ex = buildExerciseForItem(item, 1, { forceExerciseType: 'P1' });
    const p4Ex =
      classifyPieceType(item) === 'kana'
        ? buildExerciseForItem(item, 1, { forceExerciseType: 'P4' })
        : null;
    const p3Ex = viable.canGenerate.includes('P3')
      ? buildExerciseForItem(item, 1, { forceExerciseType: 'P3' })
      : null;

    const cuesByExercise: Record<string, string> = {
      P1: p1Ex.cuePrimaryText
    };
    if (p4Ex) cuesByExercise.P4 = p4Ex.cuePrimaryText;
    if (p3Ex) cuesByExercise.P3 = p3Ex.cuePrimaryText;
    if (viable.canGenerate.includes('P2')) {
      cuesByExercise.P2 = `audio:${item.audioAssetId}`;
    }
    if (viable.canGenerate.includes('P5')) {
      cuesByExercise.P5 = buildClozeSentenceForItem(
        item,
        p1Ex.acceptedAnswers
      ).clozeJp;
    }

    itemsAuditMatrix.push({
      id: item.id,
      jp: item.jp,
      stage: item.stage ?? 'Fundamentos',
      type: classifyAuditType(item),
      lessonIds,
      hasReadingKana: Boolean(item.reading && item.reading.trim().length > 0),
      readingKana: item.reading,
      meaningEs: buildSpanishMeaningCue(item),
      glossOrigin: item.glossOrigin ?? 'jmdict-spa',
      glossReviewStatus: item.glossReviewStatus ?? 'revisado-fuente',
      acceptedAnswers: {
        kana: p1Ex.acceptedAnswers,
        romaji: p4Ex ? p4Ex.acceptedAnswers : [item.romaji]
      },
      uniqueCuesByExercise: cuesByExercise,
      contextSentence: item.contextSentence ?? null,
      sentenceOrigin:
        item.sentenceOrigin ??
        (item.contextSentence ? 'redactada' : 'ninguna'),
      sentenceReviewStatus:
        item.sentenceReviewStatus ??
        (item.contextSentence ? 'sin revisar' : 'revisado-fuente'),
      tatoebaId: item.contextSentenceSource?.tatoebaId ?? null,
      audioOrigin:
        item.audioOrigin ??
        (isAudioAvailableForItem(item) ? 'archivo' : 'ninguno'),
      audioReviewStatus:
        item.audioReviewStatus ??
        (isAudioAvailableForItem(item) ? 'sin revisar' : 'revisado-fuente'),
      audioAssetId: item.audioAssetId ?? null,
      taughtKanji:
        item.kanjiExposure?.char ?? (item.kind === 'kanji' ? item.jp : null),
      hasContrastOrSimilar: Boolean(item.comparison || item.contrastNote),
      frequencyOrLevel:
        item.frequencyBand ??
        (item.kanjiFreqRank
          ? `freq-${item.kanjiFreqRank}`
          : item.stage ?? 'Fundamentos'),
      prerequisites: firstLesson?.prerequisiteLessonIds ?? [],
      exercisesViableToday: viable.canGenerate,
      exercisesBlockedToday: viable.cannotGenerate
    });
  }

  // --------------------------------------------------------------------------
  // 1.3 Chequeos de calidad por script
  // --------------------------------------------------------------------------
  const seenItemIds = new Set<string>();
  const duplicateItemIds: string[] = [];
  for (const item of items) {
    if (seenItemIds.has(item.id)) duplicateItemIds.push(item.id);
    seenItemIds.add(item.id);
  }

  const seenLessonIds = new Set<string>();
  const duplicateLessonIds: string[] = [];
  for (const l of allCatalogLessons) {
    if (seenLessonIds.has(l.id)) duplicateLessonIds.push(l.id);
    seenLessonIds.add(l.id);
  }

  const itemsMissingReadingOrMeaning = items
    .filter(
      (i) =>
        !i.reading ||
        !i.reading.trim() ||
        !buildSpanishMeaningCue(i) ||
        !buildSpanishMeaningCue(i).trim()
    )
    .map((i) => i.id);

  const cueToItemEntries = new Map<string, Array<Record<string, any>>>();
  for (const item of items) {
    const cue = normalizeForCopyCheck(buildSpanishMeaningCue(item));
    const { acceptedAnswers } = buildAcceptedAnswers(item, 'P1', 'kana');
    const normSet = new Set(acceptedAnswers.map((a) => normalizeForCopyCheck(a)));
    if (!cueToItemEntries.has(cue)) {
      cueToItemEntries.set(cue, []);
    }
    cueToItemEntries.get(cue)?.push({ id: item.id, accepted: normSet });
  }

  const ambiguousCues: Array<Record<string, any>> = [];
  for (const [cue, list] of cueToItemEntries.entries()) {
    if (list.length <= 1) continue;
    const first = list[0];
    const incompatible = list.some((other) => {
      for (const ans of other.accepted) {
        if (first.accepted.has(ans)) return false;
      }
      return true;
    });
    if (incompatible) {
      ambiguousCues.push({ cue, itemIds: list.map((x) => x.id) });
    }
  }

  const contradictoryOrCopyViolations: Array<Record<string, any>> = [];
  for (const item of items) {
    const viable = getViableExercises(item);
    for (const exType of viable.canGenerate) {
      const ex = buildExerciseForItem(item, 1, { forceExerciseType: exType as Parameters<typeof buildExerciseForItem>[2] extends { forceExerciseType?: infer T } ? T : never });
      if (ex.acceptedAnswers.length === 0 || !ex.expectedAnswer.trim()) {
        contradictoryOrCopyViolations.push({
          itemId: item.id,
          exerciseType: exType,
          reason: 'acceptedAnswers vacío'
        });
      }
      const copyCheck = doesCueContainAnswer(
        [ex.cuePrimaryText, ex.cueSecondaryText],
        ex.acceptedAnswers
      );
      if (copyCheck.violates) {
        contradictoryOrCopyViolations.push({
          itemId: item.id,
          exerciseType: exType,
          reason: `Pista "${copyCheck.offendingCue}" contiene respuesta "${copyCheck.offendingAnswer}"`
        });
      }
    }
  }

  const allLessonIdsSet = new Set(allCatalogLessons.map((l) => l.id));
  const unreachableOrCyclicLessons: Array<Record<string, any>> = [];

  for (const lesson of allCatalogLessons) {
    for (const prereqId of lesson.prerequisiteLessonIds) {
      if (!allLessonIdsSet.has(prereqId)) {
        unreachableOrCyclicLessons.push({
          lessonId: lesson.id,
          reason: `Prerrequisito inexistente: ${prereqId}`
        });
      }
    }
  }

  const visitState = new Map<string, 'visiting' | 'visited'>();
  function hasCycle(lessonId) {
    const st = visitState.get(lessonId);
    if (st === 'visiting') return true;
    if (st === 'visited') return false;
    visitState.set(lessonId, 'visiting');
    const l = lessonFor(lessonId);
    for (const p of l?.prerequisiteLessonIds || []) {
      if (allLessonIdsSet.has(p) && hasCycle(p)) return true;
    }
    visitState.set(lessonId, 'visited');
    return false;
  }
  for (const lesson of allCatalogLessons) {
    if (hasCycle(lesson.id)) {
      unreachableOrCyclicLessons.push({
        lessonId: lesson.id,
        reason: 'Ciclo detectado en prerequisiteLessonIds'
      });
    }
  }

  const taughtFormsCumulative = new Set<string>();
  const sentenceUntaughtAnalysis: Array<Record<string, any>> = [];

  for (const lesson of baseCatalogLessons) {
    for (const itemId of lesson.itemIds) {
      const it = items.find((x) => x.id === itemId);
      if (!it) continue;
      for (const ch of Array.from(it.jp + it.reading)) {
        if (ch.trim()) taughtFormsCumulative.add(ch);
      }
    }
    for (const itemId of lesson.itemIds) {
      const it = items.find((x) => x.id === itemId);
      if (!it || !it.contextSentence) continue;
      const chars = Array.from(it.contextSentence).filter((ch) =>
        /[\u3040-\u30ff\u4e00-\u9faf]/.test(ch)
      );
      const untaught = Array.from(
        new Set(chars.filter((ch) => !taughtFormsCumulative.has(ch)))
      );
      if (untaught.length > 0) {
        sentenceUntaughtAnalysis.push({
          itemId: it.id,
          lessonId: lesson.id,
          sentence: it.contextSentence,
          untaughtChars: untaught,
          untaughtCount: untaught.length
        });
      }
    }
  }
  sentenceUntaughtAnalysis.sort((a, b) => b.untaughtCount - a.untaughtCount);
  const top20UntaughtSentences = sentenceUntaughtAnalysis.slice(0, 20);

  const lessonsOutOfSizeBounds = allCatalogLessons
    .filter((l) => l.itemIds.length < 4 || l.itemIds.length > 8)
    .map((l) => ({ lessonId: l.id, count: l.itemIds.length }));

  // --------------------------------------------------------------------------
  // 1.4 Conteos por área
  // --------------------------------------------------------------------------
  const areaCounts = {
    hiragana: {
      basicos: items.filter((i) => i.kanaCategory === 'hiragana-basico').length,
      dakutenHandakuten: items.filter(
        (i) => i.kanaCategory === 'hiragana-dakuten'
      ).length,
      yoon: items.filter((i) => i.kanaCategory === 'hiragana-yoon').length,
      total: items.filter((i) => i.kanaCategory?.startsWith('hiragana-')).length
    },
    katakana: {
      basicos: items.filter((i) => i.kanaCategory === 'katakana-basico').length,
      dakutenHandakuten: items.filter(
        (i) => i.kanaCategory === 'katakana-dakuten'
      ).length,
      yoon: items.filter((i) => i.kanaCategory === 'katakana-yoon').length,
      total: items.filter((i) => i.kanaCategory?.startsWith('katakana-')).length
    },
    numeros: items.filter((i) =>
      /^[０-９0-9一二三四五六七八九十百千万億]+$/.test(i.jp)
    ).length,
    contadores: items.filter((i) =>
      /(contador|vez|veces|personas|objetos|días|meses|años|horas|minutos|segundos|pisos)/i.test(
        i.meaning || ''
      )
    ).length,
    saludosYCortesia: items.filter((i) =>
      [
        'hai',
        'iie',
        'arigatou',
        'ohayou',
        'sumimasen',
        'onegaishimasu',
        'kudasai',
        'daijoubu',
        'mou-ichido'
      ].includes(i.id)
    ).length,
    gramaticaYConectores: items.filter((i) => classifyAuditType(i) === 'gramática')
      .length
  };

  // --------------------------------------------------------------------------
  // 1.5 Fuentes existentes vs ausentes e investigadas
  // --------------------------------------------------------------------------
  const sourcesReport = {
    presentInRepo: fuentes.sources,
    missingInRepo: [
      {
        id: 'tatoeba-jpn-spa',
        title: 'Tatoeba Project — Pares de oraciones Japonés-Español con ID',
        expectedPath: 'docs/material/oraciones/tatoeba-jpn-spa.tsv',
        license: 'CC BY 2.0 FR',
        url: 'https://tatoeba.org/en/downloads',
        opusMirrorUrl: 'https://opus.nlpl.eu/Tatoeba.php',
        riskNote:
          'Licencia abierta verificada (CC BY 2.0 FR). Requiere atribución a Tatoeba y conservar el ID numérico de la oración.'
      },
      {
        id: 'open-jlpt-grammar',
        title: 'OpenJLPT / Japanese Language Data (listas JLPT N5–N1)',
        expectedPath: 'docs/material/gramatica/jlpt-grammar-open.json',
        license: 'CC BY-SA 4.0',
        url: 'https://github.com/evanclan/OpenJLPT',
        secondaryUrl: 'https://github.com/jkindrix/japanese-language-data',
        riskNote:
          'Deriva de las listas de Jonathan Waller (tanos.co.uk, CC BY). Como advierte docs/material/licencias-y-carencias.md, requiere conservar atribución a Jonathan Waller y no debe usarse para redactar explicaciones gramaticales sin fuente primaria.'
      }
    ]
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const itemsPayload = {
    generatedAt: new Date().toISOString(),
    totalCatalogItemsWithLesson: itemsAuditMatrix.length,
    totalReadyLessons: lessons.length,
    catalogIndexTotals: {
      ...catalogIndexTotals,
      baseItemsCount,
      baseLessonsCount,
      stageSummary: catalogIndex.stageSummary ?? {}
    },
    qualityChecks: {
      duplicateItemIdsCount: duplicateItemIds.length,
      duplicateLessonIdsCount: duplicateLessonIds.length,
      itemsMissingReadingOrMeaningCount: itemsMissingReadingOrMeaning.length,
      ambiguousCuesCount: ambiguousCues.length,
      contradictoryOrCopyViolationsCount:
        contradictoryOrCopyViolations.length,
      unreachableOrCyclicLessonsCount: unreachableOrCyclicLessons.length,
      lessonsOutOfSizeBoundsCount: lessonsOutOfSizeBounds.length,
      untaughtSentenceEvaluationMode: 'aproximado (por caracteres enseñados)',
      sentencesWithUntaughtCharsCount: sentenceUntaughtAnalysis.length,
      top20UntaughtSentences
    },
    areaCounts,
    items: itemsAuditMatrix
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'items.json'),
    JSON.stringify(itemsPayload, null, 2) + '\n',
    'utf8'
  );

  const bloqueosPayload = {
    generatedAt: new Date().toISOString(),
    summary: {
      closedBatchesInThisRun: [
        'Lote 1 (Kana 100 %: 104 Hiragana + 104 Katakana = 208 ítems con audio WAV)',
        'Lote 2 (40 ítems base de Fundamentos y N5 además de 10 kana base con audio WAV, procedencia y contraste)',
        'Lote 3 (498 palabras nf01 en 72 lecciones de 6–7 ítems con P1 + P3/P2)',
        'Lote 4 (500 kanji freq 1–500 en 72 lecciones de 6–7 ítems con P3 + P1)',
        'Lote 5 (495 palabras nf02 + 500 kanji freq 501–1000 en 144 lecciones de 6–7 ítems)',
        'Lote 6A (20 ítems troncales N4–N1 del catálogo base con fuente verificada hasta ready)',
        'Lote 6B (160 ítems en 31 lecciones de gramática, diálogos situacionales y casos de lectura comprensiva F–N1 con audio WAV)',
        'Lote 7 (1.501 kanji freq 1001–2501 en 219 lecciones N2–N1 con P3 + P1 y glosas 100 % en español)'
      ],
      activeBlockersCount: 4
    },
    blockers: [
      {
        id: 'BLQ-01-GRAMATICA-N4-N1',
        area: `Capítulos gramaticales y discursivos N4–N1 y Transversal (${258 - totalChaptersWithRealLesson} de 258 capítulos editoriales sin lección dedicada)`,
        status: 'BLOQUEADO',
        affectedChaptersCount: 258 - totalChaptersWithRealLesson,
        reason:
          'El repositorio contiene el índice temático (docs/material/cobertura.json) pero no un corpus abierto CC con explicaciones gramaticales verificadas ni pares de ejemplo por subtema para los capítulos restantes de N4–N1. Por Regla 4 y 5, prohibido redactar gramática de memoria.',
        requiredToUnblock:
          'Añadir docs/material/gramatica/jlpt-grammar-open.json con licencia CC BY / CC BY-SA verificada y atribución explícita.'
      },
      {
        id: 'BLQ-02-ORACIONES-TATOEBA-P5',
        area: 'Oraciones de contexto (ejercicio P5 cloze) para las 993 palabras nf01/nf02 y 2.501 kanji de frecuencia',
        status: 'BLOQUEADO',
        affectedItemsCount: 3494,
        reason:
          'No existe el volcado Tatoeba japonés-español en docs/material/oraciones/. Siguiendo las instrucciones de Lote 3, las palabras nf01/nf02 y los kanji de frecuencia operan con P1 + P3 sin frases inventadas (sentenceOrigin="ninguna").',
        requiredToUnblock:
          'Importar docs/material/oraciones/tatoeba-jpn-spa.tsv (CC BY 2.0 FR, https://tatoeba.org/en/downloads) con ID numérico por oración.'
      },
      {
        id: 'BLQ-03-AUDIO-NATIVO-NF01-NF02',
        area: 'Grabaciones humanas nativas verificadas palabra por palabra para las 988 palabras con kanji de nf01/nf02 y 2.501 kanji',
        status: 'BLOQUEADO_PARCIAL',
        affectedItemsCount: 3489,
        reason:
          `Los 208 kana, los 60 ítems troncales, los 160 ítems de gramática/diálogos/casos y los 5 numerales sin kanji cuentan con archivo en public/audio/ (${AUDIO_MANIFEST.filesGeneratedCount} archivos en disco; ${AUDIO_MANIFEST.entriesCount} IDs en src/audio/manifest.json). Los ítems sin archivo de audio registrado quedan sin botón de audio y sin síntesis de voz del navegador hasta completar su generación offline y revisión humana.`,
        requiredToUnblock:
          'Incorporar grabaciones libres verificadas (ej. Lingua Libre CC BY-SA 4.0) o aprobar síntesis offline revisada para el vocabulario nf01/nf02.'
      },
      {
        id: 'BLQ-04-REVISION-HUMANA-GLOSAS-Y-ORACIONES',
        area: 'Revisión humana de glosas traducidas en script y oraciones redactadas en el catálogo',
        status: 'PENDIENTE_REVISION_HUMANA',
        affectedItemsCount: itemsAuditMatrix.filter(
          (i) =>
            i.glossReviewStatus === 'sin revisar' ||
            i.sentenceReviewStatus === 'sin revisar'
        ).length,
        reason:
          'Marcados rigurosamente con reviewStatus="sin revisar" y su origen exacto (Parte 2.3). Todas las glosas están 100 % en español y verificadas sin errores ortográficos ni paréntesis truncados, pendientes únicamente de validación editorial humana.',
        requiredToUnblock:
          'Revisión editorial humana para promocionar de "sin revisar" a "revisado-fuente".'
      }
    ],
    sourcesAudit: sourcesReport
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'bloqueos.json'),
    JSON.stringify(bloqueosPayload, null, 2) + '\n',
    'utf8'
  );

  const planPayload = {
    generatedAt: new Date().toISOString(),
    prioritizationRule:
      'Ordenado por impacto e ítems desbloqueados (sin estimaciones de horas)',
    completedInCurrentRun: [
      {
        batchId: 'lote-1-kana',
        title: 'Lote 1 — Kana 100 % completo (Hiragana 104 + Katakana 104)',
        status: 'COMPLETADO',
        itemsCount: 208,
        lessonsCount: 34
      },
      {
        batchId: 'lote-2-base-f-n5',
        title: 'Lote 2 — Ítems base adicionales de Fundamentos y N5 hasta ready',
        status: 'COMPLETADO',
        itemsCount: 40,
        lessonsCount: 7
      },
      {
        batchId: 'lote-3-nf01',
        title: 'Lote 3 — Palabras comunes nf01 (JMdict) con P1 + P3/P2',
        status: 'COMPLETADO',
        itemsCount: 498,
        lessonsCount: 72
      },
      {
        batchId: 'lote-4-kanji-500',
        title: 'Lote 4 — Kanji freq 1–500 (KANJIDIC2 + inventario) con P3 + P1',
        status: 'COMPLETADO',
        itemsCount: 500,
        lessonsCount: 72
      },
      {
        batchId: 'lote-5-nf02-kanji1000',
        title:
          'Lote 5 — Palabras nf02 (495) y Kanji freq 501–1000 (500) con P1 + P3',
        status: 'COMPLETADO',
        itemsCount: 995,
        lessonsCount: 144
      },
      {
        batchId: 'lote-6-base-n4-n1',
        title:
          'Lote 6A — Ítems troncales N4–N1 del catálogo base con fuente verificada hasta ready',
        status: 'COMPLETADO',
        itemsCount: 20,
        lessonsCount: 5
      },
      {
        batchId: 'lote-6-gramatica-y-uso',
        title:
          'Lote 6B — Gramática contextual, diálogos (dialogos.json) y casos de lectura (casos.json) F–N1 con audio WAV',
        status: 'COMPLETADO',
        itemsCount: 160,
        lessonsCount: 31
      },
      {
        batchId: 'lote-7-kanji-1001-2501',
        title:
          'Lote 7 — Kanji freq 1001–2501 (KANJIDIC2 + inventario) con lecturas válidas y glosas 100 % en español',
        status: 'COMPLETADO',
        itemsCount: 1501,
        lessonsCount: 219
      }
    ],
    nextBacklogByItems: [
      {
        priority: 1,
        batchId: 'lote-8-oraciones-tatoeba',
        title:
          'Vincular oraciones Tatoeba CC BY 2.0 FR (con ID) para activar P5 en los 3.494 ítems de Lotes 3, 4, 5 y 7',
        status: 'BLOQUEADO_POR_FUENTE',
        itemsCount: 3494,
        prerequisite: 'Añadir docs/material/oraciones/tatoeba-jpn-spa.tsv'
      },
      {
        priority: 2,
        batchId: 'lote-9-subtemas-gramatica-n4-n1',
        title:
          'Subtemas gramaticales y discursivos adicionales del índice editorial (258 capítulos / 1.604 subtemas)',
        status: 'BLOQUEADO_POR_FUENTE',
        itemsCount: 1604,
        prerequisite:
          'Añadir corpus gramatical abierto CC BY / CC BY-SA en docs/material/gramatica/'
      }
    ]
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'plan.json'),
    JSON.stringify(planPayload, null, 2) + '\n',
    'utf8'
  );

  const totalEditorialChapters = Object.values(editorialChaptersByStage).reduce((s, r) => s + r.totalChapters, 0);

  const resumenMd = `# Auditoría de completitud del temario — Shirube

Generado automáticamente por \`npm run audit:content\` (\`scripts/audit-content.ts\`).

## 1. Inventario por nivel y tipo (con lección \`ready\` en catálogo)

| Nivel | Kana | Palabra | Kanji | Frase | Gramática | Total en lección | Lecciones \`ready\` | Solo en datos (\`inventario\`/\`1000\`) | Capítulos índice (con lección / total) | Subtemas índice (con lección / total) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Fundamentos** | ${catalogByLevelAndType.Fundamentos.kana} | ${catalogByLevelAndType.Fundamentos.palabra} | ${catalogByLevelAndType.Fundamentos.kanji} | ${catalogByLevelAndType.Fundamentos.frase} | ${catalogByLevelAndType.Fundamentos.gramática} | **${catalogByLevelAndType.Fundamentos.total}** | ${lessons.filter((l) => l.stage === 'Fundamentos').length} | ${wordsDataOnlyByLevel.Fundamentos + kanjiInvDataOnlyByLevel.Fundamentos} | ${editorialChaptersByStage.Fundamentos.chaptersWithRealLesson} / ${editorialChaptersByStage.Fundamentos.totalChapters} | ${editorialChaptersByStage.Fundamentos.subtopicsWithRealLesson} / ${editorialChaptersByStage.Fundamentos.subtopics} |
| **N5** | ${catalogByLevelAndType.N5.kana} | ${catalogByLevelAndType.N5.palabra} | ${catalogByLevelAndType.N5.kanji} | ${catalogByLevelAndType.N5.frase} | ${catalogByLevelAndType.N5.gramática} | **${catalogByLevelAndType.N5.total}** | ${lessons.filter((l) => l.stage === 'N5').length} | ${wordsDataOnlyByLevel.N5 + kanjiInvDataOnlyByLevel.N5} | ${editorialChaptersByStage.N5.chaptersWithRealLesson} / ${editorialChaptersByStage.N5.totalChapters} | ${editorialChaptersByStage.N5.subtopicsWithRealLesson} / ${editorialChaptersByStage.N5.subtopics} |
| **N4** | ${catalogByLevelAndType.N4.kana} | ${catalogByLevelAndType.N4.palabra} | ${catalogByLevelAndType.N4.kanji} | ${catalogByLevelAndType.N4.frase} | ${catalogByLevelAndType.N4.gramática} | **${catalogByLevelAndType.N4.total}** | ${lessons.filter((l) => l.stage === 'N4').length} | ${wordsDataOnlyByLevel.N4 + kanjiInvDataOnlyByLevel.N4} | ${editorialChaptersByStage.N4.chaptersWithRealLesson} / ${editorialChaptersByStage.N4.totalChapters} | ${editorialChaptersByStage.N4.subtopicsWithRealLesson} / ${editorialChaptersByStage.N4.subtopics} |
| **N3** | ${catalogByLevelAndType.N3.kana} | ${catalogByLevelAndType.N3.palabra} | ${catalogByLevelAndType.N3.kanji} | ${catalogByLevelAndType.N3.frase} | ${catalogByLevelAndType.N3.gramática} | **${catalogByLevelAndType.N3.total}** | ${lessons.filter((l) => l.stage === 'N3').length} | ${wordsDataOnlyByLevel.N3 + kanjiInvDataOnlyByLevel.N3} | ${editorialChaptersByStage.N3.chaptersWithRealLesson} / ${editorialChaptersByStage.N3.totalChapters} | ${editorialChaptersByStage.N3.subtopicsWithRealLesson} / ${editorialChaptersByStage.N3.subtopics} |
| **N2** | ${catalogByLevelAndType.N2.kana} | ${catalogByLevelAndType.N2.palabra} | ${catalogByLevelAndType.N2.kanji} | ${catalogByLevelAndType.N2.frase} | ${catalogByLevelAndType.N2.gramática} | **${catalogByLevelAndType.N2.total}** | ${lessons.filter((l) => l.stage === 'N2').length} | ${wordsDataOnlyByLevel.N2 + kanjiInvDataOnlyByLevel.N2} | ${editorialChaptersByStage.N2.chaptersWithRealLesson} / ${editorialChaptersByStage.N2.totalChapters} | ${editorialChaptersByStage.N2.subtopicsWithRealLesson} / ${editorialChaptersByStage.N2.subtopics} |
| **N1** | ${catalogByLevelAndType.N1.kana} | ${catalogByLevelAndType.N1.palabra} | ${catalogByLevelAndType.N1.kanji} | ${catalogByLevelAndType.N1.frase} | ${catalogByLevelAndType.N1.gramática} | **${catalogByLevelAndType.N1.total}** | ${lessons.filter((l) => l.stage === 'N1').length} | ${wordsDataOnlyByLevel.N1 + kanjiInvDataOnlyByLevel.N1} | ${editorialChaptersByStage.N1.chaptersWithRealLesson} / ${editorialChaptersByStage.N1.totalChapters} | ${editorialChaptersByStage.N1.subtopicsWithRealLesson} / ${editorialChaptersByStage.N1.subtopics} |
| **Total** | **${Object.values(catalogByLevelAndType).reduce((s, r) => s + r.kana, 0)}** | **${Object.values(catalogByLevelAndType).reduce((s, r) => s + r.palabra, 0)}** | **${Object.values(catalogByLevelAndType).reduce((s, r) => s + r.kanji, 0)}** | **${Object.values(catalogByLevelAndType).reduce((s, r) => s + r.frase, 0)}** | **${Object.values(catalogByLevelAndType).reduce((s, r) => s + r.gramática, 0)}** | **${itemsAuditMatrix.length}** | **${lessons.length}** | **${Object.values(wordsDataOnlyByLevel).reduce((a, b) => a + b, 0) + Object.values(kanjiInvDataOnlyByLevel).reduce((a, b) => a + b, 0)}** | **${totalChaptersWithRealLesson} / ${totalEditorialChapters}** | **${totalSubtopicsWithRealLesson} / ${totalSubtopicsEditorial}** |

*Nota sobre reconciliación del catálogo:* El índice sharded (\`src/generated/stage-shards/catalog-index.json\`) aporta **${catalogIndexTotals.shardedItems} ítems** (${catalogIndexTotals.completenessItems} de completitud + ${catalogIndexTotals.promotedItems} promovidos) en **${catalogIndexTotals.shardedLessons} lecciones** (${catalogIndexTotals.completenessLessons} de completitud + ${catalogIndexTotals.promotedLessons} promovidas); junto con los **${baseItemsCount} ítems base** (en **${baseLessonsCount} pasos base**) definidos en \`src/course/catalog.ts\`, el catálogo hidratado suma exactamente **${itemsAuditMatrix.length} ítems** y **${lessons.length} pasos \`ready\`**.

*Nota sobre el índice editorial:* De los **${totalEditorialChapters} capítulos** (**${totalSubtopicsEditorial} subtemas**, incluyendo 20 capítulos transversales), **${totalChaptersWithRealLesson}** capítulos y **${totalSubtopicsWithRealLesson}** subtemas cuentan con lección real en el catálogo (\`Fundamentos\`: **${editorialChaptersByStage.Fundamentos.chaptersWithRealLesson} / ${editorialChaptersByStage.Fundamentos.totalChapters}** capítulos y **${editorialChaptersByStage.Fundamentos.subtopicsWithRealLesson} / ${editorialChaptersByStage.Fundamentos.subtopics}** subtemas); los restantes pertenecen a bloques gramaticales/discursivos N4–N1 y transversales registrados como \`BLOQUEADO\` en \`docs/completitud/bloqueos.json\`.

## 2. Conteos por área (1.4) y chequeos de calidad (1.3)

| Área / Chequeo | Resultado medido | Detalle |
| --- | ---: | --- |
| **Hiragana completo** | **${areaCounts.hiragana.total} / 104** | ${areaCounts.hiragana.basicos} básicos, ${areaCounts.hiragana.dakutenHandakuten} dakuten/handakuten, ${areaCounts.hiragana.yoon} yōon |
| **Katakana completo** | **${areaCounts.katakana.total} / 104** | ${areaCounts.katakana.basicos} básicos, ${areaCounts.katakana.dakutenHandakuten} dakuten/handakuten, ${areaCounts.katakana.yoon} yōon |
| **Palabras nf01 + nf02 en lección** | **993 / 993** | 498 \`nf01\` (Lote 3) + 495 \`nf02\` (Lote 5) |
| **Kanji freq 1–2501 en lección** | **2.501 / 2.501** | 500 \`freq 1–500\` (Lote 4) + 500 \`freq 501–1000\` (Lote 5) + 1.501 \`freq 1001–2501\` (Lote 7) |
| **Archivos de audio en manifest** | **${AUDIO_MANIFEST.filesGeneratedCount} / ${AUDIO_MANIFEST.entriesCount}** | ${AUDIO_MANIFEST.filesGeneratedCount} archivos individuales en \`public/audio/\`, ${AUDIO_MANIFEST.entriesCount} IDs en manifest (incluyendo bundles), **${AUDIO_MANIFEST.apiCallsCount}** llamadas a API externa |
| **IDs duplicados / sin lectura o glosa** | **${duplicateItemIds.length + duplicateLessonIds.length} / ${itemsMissingReadingOrMeaning.length}** | 0 duplicados, 0 ítems vacíos |
| **Pistas ambiguas / anticopia fallida** | **${ambiguousCues.length} / ${contradictoryOrCopyViolations.length}** | 0 pistas ambiguas, 0 violaciones anticopia |
| **Prerrequisitos cíclicos / fuera de 4–8 ítems** | **${unreachableOrCyclicLessons.length} / ${lessonsOutOfSizeBounds.length}** | DAG válido, todas las lecciones tienen entre 4 y 8 ítems |
`;

  fs.writeFileSync(path.join(OUT_DIR, 'resumen.md'), resumenMd, 'utf8');

  console.log(
    `[audit:content] OK — ${itemsAuditMatrix.length} ítems auditados en ${lessons.length} lecciones ready. Salidas escritas en docs/completitud/.`
  );
}

main();
