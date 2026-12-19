import {
  getCatalogFrequencyCounts,
  getCatalogStageSummary,
  isCatalogStageLoaded,
  items,
  lessons,
  onCatalogHydrated,
  type CatalogFrequencyCounts,
  type Item,
  type Lesson,
  type StageId
} from './catalog';
import {
  computeGroupConfidence,
  computeItemConfidence,
  ENHANCED_KANJI_CATALOG,
  getClearMemoryStatus
} from './mastery-confidence';
import reviewPolicy from './review-policy.json';
import type { Session } from './session';

interface RealFrequencyWordSample {
  jmdictId: number;
  nfBand: string;
  priorityTags?: string[];
  jp: string;
  reading: string;
  meaningEs: string;
  reviewStatus?: string;
  stageHint?: string | null;
}

interface RealFrequencyKanjiSample {
  char: string;
  freq: number;
  freqBand: string;
  meaningEs: string;
  kunyomi: string;
  onyomi: string;
  strokes: number;
  reviewStatus?: string;
  stageHint?: string | null;
}

interface RealFrequencyPayload {
  counts: CatalogFrequencyCounts;
  allCommonWordKeys: RealFrequencyWordSample[];
  kanjiFreqSample1to500: RealFrequencyKanjiSample[];
  kanjiFreqSample501to1000: RealFrequencyKanjiSample[];
  kanjiFreqSample1001to2500: RealFrequencyKanjiSample[];
}

let loadedFrequencyData: RealFrequencyPayload | null = null;
let frequencyDataPromise: Promise<RealFrequencyPayload> | null = null;
const frequencyHydratedListeners = new Set<() => void>();

export function isFrequencyCorpusLoaded(): boolean {
  return loadedFrequencyData !== null;
}

export function onFrequencyCorpusHydrated(listener: () => void): () => void {
  frequencyHydratedListeners.add(listener);
  return () => {
    frequencyHydratedListeners.delete(listener);
  };
}

export function ensureFrequencyCorpusLoaded(): Promise<void> {
  if (loadedFrequencyData !== null) {
    return Promise.resolve();
  }
  if (!frequencyDataPromise) {
    frequencyDataPromise = import('./real-frequency-data.json')
      .then((mod) => {
        const raw = ((mod as { default?: unknown }).default ?? mod) as RealFrequencyPayload;
        loadedFrequencyData = raw;
        rebuildFrequencyCorpora();
        for (const listener of frequencyHydratedListeners) {
          listener();
        }
        return raw;
      })
      .catch((err) => {
        frequencyDataPromise = null;
        throw err;
      });
  }
  return frequencyDataPromise.then(() => undefined);
}

export const MIN_ITEMS_FOR_LEVEL_CONFIDENCE =
  reviewPolicy.minItemsForLevelConfidence ?? 20;

export type WordNfBandId = 'nf01' | 'nf02';
export type KanjiFreqBandId = 'freq-1-500' | 'freq-501-1000' | 'freq-1001-2500';
export type FrequencyBandId = WordNfBandId | KanjiFreqBandId | 'curso-70';

export interface LinguisticCorpusSource {
  id: string;
  name: string;
  scopeEs: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  localDatasetPath: string;
}

export interface FrequentWordEntry {
  id: string;
  jmdictId: number;
  nfBand: WordNfBandId;
  priorityTags: string[];
  jp: string;
  reading: string;
  romaji: string;
  meaningEs: string;
  reviewStatus: 'revisado-fuente' | 'sin revisar';
  stage: StageId | null;
  hasLessonInCourse: boolean;
  linkedItemIds: string[];
  lessonId: string | null;
  sourceId: 'jmdict-edrdg';
}

export interface FrequentSentenceEntry {
  id: string;
  rank: number;
  band: 'curso-70';
  jp: string;
  reading: string;
  romaji: string;
  meaningEs: string;
  stage: StageId;
  tatoebaJpId: number | null;
  sourceLabelEs: 'redactada para el curso, sin fuente externa';
  linkedItemIds: string[];
  lessonId: string;
  sourceId: 'shirube-course-authored';
}

export interface FrequentKanjiEntry {
  char: string;
  freq: number;
  freqBand: KanjiFreqBandId;
  meaningEs: string;
  kunyomi: string;
  onyomi: string;
  strokesCount: number;
  reviewStatus: 'revisado-fuente' | 'sin revisar';
  stage: StageId | null;
  hasLessonInCourse: boolean;
  linkedItemIds: string[];
  lessonId: string | null;
  sourceId: 'kanjidic2-freq';
}

export interface BandProgressSummary {
  band: string;
  labelEs: string;
  targetTotal: number;
  withLessonCount: number;
  onlyInDataCount: number;
  masteredCount: number;
  practicedCount: number;
}

export interface RealUsageCriterion {
  id: string;
  levelTitleEs: string;
  bandRequirementEs: string;
  kanjiRequirementEs: string;
  canDoDescriptionEs: string;
  citationEs: string;
  achieved: boolean;
  progressPercent: number;
}

export interface LevelContentAuditRow {
  stage: StageId;
  lessonsCount: number;
  itemsWithLessonCount: number;
  sentencesCount: number;
  sentenceSourceEs: string;
  kanjiWithLessonCount: number;
  kanjiOnlyInInventoryCount: number;
  wordsWithLessonCount: number;
  wordsOnlyInInventoryCount: number;
}

export type SkillAreaId = 'hiragana' | 'katakana' | 'kanji' | 'vocabulario' | 'gramatica';

export interface AreaConfidenceSummary {
  id: SkillAreaId;
  labelEs: string;
  hasLessons: boolean;
  seenCount: number;
  totalItemsInLessons: number;
  confidencePercent: number | null;
  statusTextEs: string;
}

export interface CoverageReport {
  words: {
    targetTotal: number;
    nf01Total: number;
    nf02Total: number;
    withLessonCount: number;
    onlyInDataCount: number;
    officialSpanishGlossCount: number;
    unreviewedSpanishGlossCount: number;
    masteredCount: number;
    practicedCount: number;
    bands: BandProgressSummary[];
    entries: Array<FrequentWordEntry & { hits: number; badgeEs: string; mastered: boolean }>;
  };
  sentences: {
    targetTotal: number;
    loadedCount: number;
    masteredCount: number;
    practicedCount: number;
    bands: BandProgressSummary[];
    entries: Array<FrequentSentenceEntry & { hits: number; badgeEs: string; mastered: boolean }>;
  };
  kanji: {
    joyoOfficialTotal: 2136;
    targetTopTotal: 2500;
    rankedKanjiActualCount: number;
    withLessonCount: number;
    onlyInInventoryCount: number;
    masteredCount: number;
    practicedCount: number;
    bands: BandProgressSummary[];
    entries: Array<FrequentKanjiEntry & { hits: number; badgeEs: string; mastered: boolean }>;
  };
  methodologyLimitsEs: string[];
  realUsageIndicator: {
    currentLevelTitleEs: string;
    currentSummaryEs: string;
    mandatoryDisclaimerEs: 'estimación aproximada';
    criteria: RealUsageCriterion[];
  };
}

export const LINGUISTIC_CORPUS_SOURCES: LinguisticCorpusSource[] = [
  {
    id: 'jmdict-edrdg',
    name: 'JMdict Oficial (Electronic Dictionary Research and Development Group — EDRDG)',
    scopeEs:
      'Conjunto real de 993 palabras con etiquetas de prioridad nf01 (498 entradas) y nf02 (495 entradas) derivadas del análisis de frecuencias del periódico Mainichi Shimbun (junto con etiquetas news1/2, ichi1/2, spec1/2, gai1/2). 951 entradas cuentan con glosa española verificada en el catálogo activo y 42 quedan marcadas "sin revisar" en docs/glosas-pendientes.json.',
    license: 'Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)',
    licenseUrl: 'https://www.edrdg.org/edrdg/licence.html',
    sourceUrl: 'https://www.edrdg.org/jmdict/j_jmdict.html',
    localDatasetPath: 'docs/material/cobertura-1000-generada.json y docs/glosas-pendientes.json'
  },
  {
    id: 'kanjidic2-freq',
    name: 'KANJIDIC2 Oficial (EDRDG) + Tabla Jōyō Kanji (MEXT)',
    scopeEs:
      'Ranking de frecuencia real de los 2.501 kanji más usados en prensa (campo <freq> 1–2501 de KANJIDIC2, con 2.303 significados oficiales en español <meaning m_lang="es"> y 198 marcados "sin revisar").',
    license: 'CC BY-SA 4.0 (KANJIDIC2 - EDRDG) + Dominio Público (Tabla Jōyō MEXT)',
    licenseUrl: 'https://www.edrdg.org/edrdg/licence.html',
    sourceUrl: 'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project',
    localDatasetPath: 'docs/material/cobertura-1000-generada.json y docs/material/kanji/inventario.json'
  },
  {
    id: 'shirube-course-authored',
    name: 'Oraciones contextuales redactadas para el curso Shirube (sin fuente externa)',
    scopeEs:
      'Las 250 oraciones contextuales activas en src/course/catalog.ts fueron redactadas específicamente para el curso respetando la secuencia incremental de prerrequisitos. Ninguna procede de Tatoeba (tatoebaId: null).',
    license: 'Propio del curso Shirube (redactada para el curso, sin fuente externa)',
    licenseUrl: 'docs/material/revision-linguistica.md',
    sourceUrl: 'src/course/catalog.ts',
    localDatasetPath: 'src/course/catalog.ts (250 oraciones con contextSentenceSource)'
  }
];

export const METHODOLOGY_LIMITS_ES: string[] = [
  'Sesgo hacia lenguaje de periódico: las etiquetas nf01 y nf02 de JMdict proceden del recuento de cuatro años del diario Mainichi Shimbun; por ello incluyen vocabulario político, parlamentario y económico (p. ej. 参院, 衆院, 自民党, 株価) y subrepresentan giros coloquiales orales.',
  'Etiquetas de prioridad imperfectas: en JMdict las marcas nfNN, news1/2, ichi1/2, spec y gai se asignan por lema y lectura sin desambiguar homógrafos ni separar usos gramaticales por contexto.',
  'Menor precisión en los últimos rangos de Kanji: el campo freq (1–2500) de KANJIDIC2 pierde precisión estadística a partir del rango ~1.800–2.500 debido a la baja frecuencia absoluta de aparición de esos caracteres.',
  'Oraciones contextuales del curso: las 70 frases activas están redactadas para el curso (sin ID de Tatoeba) para garantizar que solo aparezcan moras y partículas ya enseñadas.'
];

/**
 * Tabla de auditoría exacta por nivel calculada desde `catalog-index.json` cuando
 * el shard del nivel aún no está hidratado, y desde `src/course/catalog.ts` en cuanto se carga.
 */
const STAGE_ORDER: StageId[] = ['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1'];

function computeLevelContentAuditRow(stage: StageId): LevelContentAuditRow {
  const stageLessons = lessons.filter(
    (l) => (l.stage ?? 'Fundamentos') === stage && l.ready !== false
  );
  const itemById = new Map<string, Item>(items.map((it) => [it.id, it]));
  const stageItemIds = Array.from(new Set(stageLessons.flatMap((l) => l.itemIds)));
  const stageItems = stageItemIds
    .map((id) => itemById.get(id))
    .filter((it): it is Item => Boolean(it));

  const sentencesCount = stageItems.filter((it) =>
    Boolean(it.contextSentence && it.contextSentence.trim())
  ).length;

  const kanjiChars = new Set<string>();
  for (const it of stageItems) {
    if (it.kind === 'kanji') {
      kanjiChars.add(it.jp.trim());
    }
    if (it.kanjiExposure?.char) {
      for (const ch of Array.from(it.kanjiExposure.char)) {
        if (/[\u4e00-\u9faf\u3400-\u4dbf]/.test(ch)) kanjiChars.add(ch);
      }
    }
    for (const ch of Array.from(it.jp)) {
      if (/[\u4e00-\u9faf\u3400-\u4dbf]/.test(ch)) kanjiChars.add(ch);
    }
  }

  const wordsCount = stageItems.filter(
    (it) =>
      it.kind === 'word' ||
      it.kind === 'kword' ||
      it.kind === 'phrase' ||
      it.kind === 'grammar'
  ).length;

  if (!isCatalogStageLoaded(stage)) {
    const summary = getCatalogStageSummary()[stage];
    if (summary) {
      return {
        stage,
        lessonsCount: stageLessons.length + summary.lessonsCount,
        itemsWithLessonCount: stageItems.length + summary.itemsWithLessonCount,
        sentencesCount: sentencesCount + summary.sentencesCount,
        sentenceSourceEs: 'redactada para el curso, sin fuente externa',
        kanjiWithLessonCount: kanjiChars.size + summary.kanjiWithLessonCount,
        kanjiOnlyInInventoryCount: 0,
        wordsWithLessonCount: wordsCount + summary.wordsWithLessonCount,
        wordsOnlyInInventoryCount: 0
      };
    }
  }

  return {
    stage,
    lessonsCount: stageLessons.length,
    itemsWithLessonCount: stageItems.length,
    sentencesCount,
    sentenceSourceEs: 'redactada para el curso, sin fuente externa',
    kanjiWithLessonCount: kanjiChars.size,
    kanjiOnlyInInventoryCount: 0,
    wordsWithLessonCount: wordsCount,
    wordsOnlyInInventoryCount: 0
  };
}

export const LEVEL_CONTENT_AUDIT_TABLE: LevelContentAuditRow[] = STAGE_ORDER.map(
  computeLevelContentAuditRow
);

function refreshLevelContentAuditTable(): void {
  const next = STAGE_ORDER.map(computeLevelContentAuditRow);
  LEVEL_CONTENT_AUDIT_TABLE.length = 0;
  LEVEL_CONTENT_AUDIT_TABLE.push(...next);
}

function findMatchingCatalogItems(jp: string, reading: string, jmdictId?: number): Item[] {
  const cleanJp = jp.trim();
  const cleanReb = reading.trim();
  const jmdictStr = jmdictId !== undefined ? String(jmdictId) : null;
  const exactById = jmdictStr
    ? items.filter((it) => it.jmdictId === jmdictStr)
    : [];
  const others = items.filter(
    (it) =>
      it.kind !== 'vowel' &&
      it.kind !== 'k' &&
      it.jmdictId !== jmdictStr &&
      (it.jp === cleanJp ||
        it.reading === cleanReb ||
        it.jp === cleanReb ||
        it.kanjiExposure?.char === cleanJp)
  );
  return [...exactById, ...others];
}

/**
 * Las 993 palabras más comunes con etiquetas reales nf01 (498) y nf02 (495) de JMdict oficial.
 * Las palabras sin etiqueta de frecuencia no entran en este conjunto.
 */
function buildFrequentWordsCorpus(): FrequentWordEntry[] {
  if (!loadedFrequencyData) return [];
  return loadedFrequencyData.allCommonWordKeys.map((w) => {
    const matched = findMatchingCatalogItems(w.jp, w.reading, w.jmdictId);
    const firstItem = matched[0];
    const lessonForMatched = firstItem
      ? lessons.find((l) => l.itemIds.includes(firstItem.id))
      : undefined;

    return {
      id: `jmdict-${w.jmdictId}`,
      jmdictId: w.jmdictId,
      nfBand: (w.nfBand === 'nf01' ? 'nf01' : 'nf02') as WordNfBandId,
      priorityTags: w.priorityTags ?? [w.nfBand],
      jp: w.jp,
      reading: w.reading,
      romaji: firstItem?.romaji ?? w.reading,
      meaningEs: firstItem?.meaning?.replace(/[«»]/g, '') ?? w.meaningEs,
      reviewStatus: ((firstItem?.glossReviewStatus ?? w.reviewStatus) === 'sin revisar'
        ? 'sin revisar'
        : 'revisado-fuente') as 'revisado-fuente' | 'sin revisar',
      stage: (firstItem?.stage ?? (w.stageHint as StageId | null) ?? null),
      hasLessonInCourse: matched.length > 0,
      linkedItemIds: matched.map((m) => m.id),
      lessonId: lessonForMatched?.id ?? null,
      sourceId: 'jmdict-edrdg'
    };
  });
}

export const FREQUENT_WORDS_CORPUS: FrequentWordEntry[] = buildFrequentWordsCorpus();

/**
 * Las 70 oraciones contextuales del catálogo con su fuente real verificada
 * ("redactada para el curso, sin fuente externa", tatoebaJpId: null).
 */
function buildFrequentSentencesCorpus(): FrequentSentenceEntry[] {
  return items
    .filter((it) => Boolean(it.contextSentence && it.contextSentence.trim()))
    .map((it, idx) => {
      const sentenceJp = it.contextSentence!;
      const sentenceEs = (it.contextTranslation ?? it.meaning ?? '').replace(/[«»]/g, '');
      const lesson = lessons.find((l) => l.itemIds.includes(it.id)) ?? lessons[0]!;
      return {
        id: `sent-cat-${it.id}`,
        rank: idx + 1,
        band: 'curso-70' as const,
        jp: sentenceJp,
        reading: sentenceJp,
        romaji: `${it.romaji} (${it.jp})`,
        meaningEs: sentenceEs,
        stage: it.stage ?? 'Fundamentos',
        tatoebaJpId: it.contextSentenceSource?.tatoebaId ?? null,
        sourceLabelEs: 'redactada para el curso, sin fuente externa' as const,
        linkedItemIds: [it.id],
        lessonId: lesson.id,
        sourceId: 'shirube-course-authored' as const
      };
    });
}

export const FREQUENT_SENTENCES_CORPUS: FrequentSentenceEntry[] = buildFrequentSentencesCorpus();

/**
 * Muestra representativa y enlaces con el curso de los 2.500 kanji más usados por campo `freq` de KANJIDIC2.
 */
function buildFrequentKanjiCorpus(): FrequentKanjiEntry[] {
  const allSamples = loadedFrequencyData
    ? [
        ...loadedFrequencyData.kanjiFreqSample1to500,
        ...loadedFrequencyData.kanjiFreqSample501to1000,
        ...loadedFrequencyData.kanjiFreqSample1001to2500
      ]
    : [];
  const seenChars = new Set<string>();
  const result: FrequentKanjiEntry[] = [];

  // Primero aseguramos que todos los kanji con lección en el catálogo estén presentes con su freq real
  for (const catKanji of ENHANCED_KANJI_CATALOG) {
    const sampleMatch = allSamples.find((s) => s.char === catKanji.char);
    seenChars.add(catKanji.char);
    const freq = sampleMatch?.freq ?? 120;
    const freqBand: KanjiFreqBandId =
      freq <= 500 ? 'freq-1-500' : freq <= 1000 ? 'freq-501-1000' : 'freq-1001-2500';
    result.push({
      char: catKanji.char,
      freq,
      freqBand,
      meaningEs: catKanji.meaningEs.replace(/[«»]/g, ''),
      kunyomi: catKanji.kunyomi,
      onyomi: catKanji.onyomi,
      strokesCount: catKanji.strokesCount,
      reviewStatus: 'revisado-fuente',
      stage: catKanji.stage,
      hasLessonInCourse: true,
      linkedItemIds: catKanji.linkedItemIds,
      lessonId: catKanji.lessonId,
      sourceId: 'kanjidic2-freq'
    });
  }

  for (const s of allSamples) {
    if (seenChars.has(s.char)) continue;
    seenChars.add(s.char);
    const linked = items.filter(
      (it) => it.jp.includes(s.char) || it.kanjiExposure?.char.includes(s.char)
    );
    const firstLesson = linked[0]
      ? lessons.find((l) => l.itemIds.includes(linked[0]!.id))
      : undefined;
    result.push({
      char: s.char,
      freq: s.freq,
      freqBand: s.freqBand as KanjiFreqBandId,
      meaningEs: s.meaningEs,
      kunyomi: s.kunyomi,
      onyomi: s.onyomi,
      strokesCount: s.strokes,
      reviewStatus: (s.reviewStatus === 'sin revisar'
        ? 'sin revisar'
        : 'revisado-fuente') as 'revisado-fuente' | 'sin revisar',
      stage: (s.stageHint as StageId | null) ?? null,
      hasLessonInCourse: linked.length > 0,
      linkedItemIds: linked.map((i) => i.id),
      lessonId: firstLesson?.id ?? null,
      sourceId: 'kanjidic2-freq'
    });
  }

  return result.sort((a, b) => a.freq - b.freq);
}

export const FREQUENT_KANJI_CORPUS: FrequentKanjiEntry[] = buildFrequentKanjiCorpus();

let coverageReportCache = new WeakMap<Session, CoverageReport>();

function rebuildFrequencyCorpora(): void {
  const nextWords = buildFrequentWordsCorpus();
  FREQUENT_WORDS_CORPUS.length = 0;
  FREQUENT_WORDS_CORPUS.push(...nextWords);
  const nextSentences = buildFrequentSentencesCorpus();
  FREQUENT_SENTENCES_CORPUS.length = 0;
  FREQUENT_SENTENCES_CORPUS.push(...nextSentences);
  const nextKanji = buildFrequentKanjiCorpus();
  FREQUENT_KANJI_CORPUS.length = 0;
  FREQUENT_KANJI_CORPUS.push(...nextKanji);
  coverageReportCache = new WeakMap<Session, CoverageReport>();
}

onCatalogHydrated(() => {
  refreshLevelContentAuditTable();
  rebuildFrequencyCorpora();
});

export function buildCoverageReport(session: Session): CoverageReport {
  const cached = coverageReportCache.get(session);
  if (cached) return cached;

  const evaluateIds = (ids: string[]) => {
    if (ids.length === 0) return { hits: 0, badgeEs: 'Solo en dato', mastered: false };
    if (ids.length === 1) {
      const mem = getClearMemoryStatus(computeItemConfidence(session, ids[0]!));
      return { hits: mem.hits, badgeEs: mem.badgeEs, mastered: mem.stageCode === 'mastered' };
    }
    const mem = getClearMemoryStatus(computeGroupConfidence(session, ids));
    return { hits: mem.hits, badgeEs: mem.badgeEs, mastered: mem.stageCode === 'mastered' };
  };

  const wordEntries = FREQUENT_WORDS_CORPUS.map((w) => {
    const status = evaluateIds(w.linkedItemIds);
    return { ...w, ...status };
  });

  const sentenceEntries = FREQUENT_SENTENCES_CORPUS.map((s) => {
    const status = evaluateIds(s.linkedItemIds);
    return { ...s, ...status };
  });

  const kanjiEntries = FREQUENT_KANJI_CORPUS.map((k) => {
    const status = evaluateIds(k.linkedItemIds);
    return { ...k, ...status };
  });

  const nf01Entries = wordEntries.filter((w) => w.nfBand === 'nf01');
  const nf02Entries = wordEntries.filter((w) => w.nfBand === 'nf02');

  const freqCounts = loadedFrequencyData?.counts ?? getCatalogFrequencyCounts();
  const nf01Target = loadedFrequencyData ? nf01Entries.length : freqCounts.nf01Count;
  const nf02Target = loadedFrequencyData ? nf02Entries.length : freqCounts.nf02Count;

  const wordsBands: BandProgressSummary[] = [
    {
      band: 'nf01',
      labelEs: 'Tramo JMdict nf01 (primer bloque de frecuencia en prensa)',
      targetTotal: nf01Target,
      withLessonCount: nf01Entries.filter((w) => w.hasLessonInCourse).length,
      onlyInDataCount: nf01Entries.filter((w) => !w.hasLessonInCourse).length,
      masteredCount: nf01Entries.filter((w) => w.mastered).length,
      practicedCount: nf01Entries.filter((w) => !w.mastered && w.hits >= 1).length
    },
    {
      band: 'nf02',
      labelEs: 'Tramo JMdict nf02 (segundo bloque de frecuencia en prensa)',
      targetTotal: nf02Target,
      withLessonCount: nf02Entries.filter((w) => w.hasLessonInCourse).length,
      onlyInDataCount: nf02Entries.filter((w) => !w.hasLessonInCourse).length,
      masteredCount: nf02Entries.filter((w) => w.mastered).length,
      practicedCount: nf02Entries.filter((w) => !w.mastered && w.hits >= 1).length
    }
  ];

  // Conteo total de kanji únicos con lección en el catálogo
  const allLessonKanjiSet = new Set<string>();
  for (const it of items) {
    const str = (it.jp || '') + (it.kanjiExposure?.char || '');
    for (const ch of str) {
      if (/[\u4e00-\u9faf\u3400-\u4dbf]/.test(ch)) {
        allLessonKanjiSet.add(ch);
      }
    }
  }
  const totalKanjiWithLesson = allLessonKanjiSet.size;
  const totalKanjiRanked = freqCounts.totalRankedKanji;

  const kBand1 = kanjiEntries.filter((k) => k.freqBand === 'freq-1-500');
  const kBand2 = kanjiEntries.filter((k) => k.freqBand === 'freq-501-1000');
  const kBand3 = kanjiEntries.filter((k) => k.freqBand === 'freq-1001-2500');

  const kanjiBands: BandProgressSummary[] = [
    {
      band: 'freq-1-500',
      labelEs: 'KANJIDIC2 freq 1–500 (los 500 kanji más frecuentes)',
      targetTotal: freqCounts.kanjiFreq1to500,
      withLessonCount: kBand1.filter((k) => k.hasLessonInCourse).length,
      onlyInDataCount:
        freqCounts.kanjiFreq1to500 -
        kBand1.filter((k) => k.hasLessonInCourse).length,
      masteredCount: kBand1.filter((k) => k.mastered).length,
      practicedCount: kBand1.filter((k) => !k.mastered && k.hits >= 1).length
    },
    {
      band: 'freq-501-1000',
      labelEs: 'KANJIDIC2 freq 501–1000',
      targetTotal: freqCounts.kanjiFreq501to1000,
      withLessonCount: kBand2.filter((k) => k.hasLessonInCourse).length,
      onlyInDataCount:
        freqCounts.kanjiFreq501to1000 -
        kBand2.filter((k) => k.hasLessonInCourse).length,
      masteredCount: kBand2.filter((k) => k.mastered).length,
      practicedCount: kBand2.filter((k) => !k.mastered && k.hits >= 1).length
    },
    {
      band: 'freq-1001-2500',
      labelEs: 'KANJIDIC2 freq 1001–2500 (rango final de menor precisión)',
      targetTotal: freqCounts.kanjiFreq1001to2500,
      withLessonCount: kBand3.filter((k) => k.hasLessonInCourse).length,
      onlyInDataCount:
        freqCounts.kanjiFreq1001to2500 -
        kBand3.filter((k) => k.hasLessonInCourse).length,
      masteredCount: kBand3.filter((k) => k.mastered).length,
      practicedCount: kBand3.filter((k) => !k.mastered && k.hits >= 1).length
    }
  ];

  const sentencesBands: BandProgressSummary[] = [
    {
      band: 'curso-70',
      labelEs: 'Oraciones del curso (redactadas para el curso, sin fuente externa)',
      targetTotal: sentenceEntries.length,
      withLessonCount: sentenceEntries.length,
      onlyInDataCount: 0,
      masteredCount: sentenceEntries.filter((s) => s.mastered).length,
      practicedCount: sentenceEntries.filter((s) => !s.mastered && s.hits >= 1).length
    }
  ];

  const wordsMastered = wordEntries.filter((e) => e.mastered).length;
  const wordsPracticed = wordEntries.filter((e) => !e.mastered && e.hits >= 1).length;
  const sentencesMastered = sentenceEntries.filter((e) => e.mastered).length;
  const sentencesPracticed = sentenceEntries.filter((e) => !e.mastered && e.hits >= 1).length;
  const kanjiMastered = kanjiEntries.filter((e) => e.mastered).length;
  const kanjiPracticed = kanjiEntries.filter((e) => !e.mastered && e.hits >= 1).length;

  const criteria: RealUsageCriterion[] = [
    {
      id: 'crit-1-supervivencia',
      levelTitleEs: 'Nivel 1 · Supervivencia Fonética y Cartelería Básica',
      bandRequirementEs: 'Primeras palabras con lección en nf01 y oraciones básicas del curso',
      kanjiRequirementEs: 'Primeros kanji de alta frecuencia (freq 1–500: 日, 本, 人, 水, 上, 青, 家, 駅)',
      canDoDescriptionEs:
        'Leer hiragana sin titubeos, identificar cartelería de estación y construir frases elementales con partículas は, の, を, へ.',
      citationEs:
        'Basado en etiquetas de prioridad nf01/ichi1 de JMdict (EDRDG) y campo freq de KANJIDIC2.',
      achieved: wordsMastered >= 10 && kanjiMastered >= 3,
      progressPercent: Math.min(
        100,
        Math.round(((wordsMastered / 10 + kanjiMastered / 3) / 2) * 100)
      )
    },
    {
      id: 'crit-2-cotidiano',
      levelTitleEs: 'Nivel 2 · Comprensión Cotidiana Inicial',
      bandRequirementEs: 'Tramo nf01 (498 palabras de JMdict)',
      kanjiRequirementEs: 'Kanji con freq 1–500 en KANJIDIC2',
      canDoDescriptionEs:
        'Comprender horarios, planes cotidianos (-たい / -てから) y consultas breves.',
      citationEs: 'Basado en tramo nf01 de JMdict y primeros 500 kanji por freq en KANJIDIC2.',
      achieved: wordsMastered >= 40 && kanjiMastered >= 10,
      progressPercent: Math.min(
        100,
        Math.round(((wordsMastered / 40 + kanjiMastered / 10) / 2) * 100)
      )
    },
    {
      id: 'crit-3-prensa-general',
      levelTitleEs: 'Nivel 3 · Cobertura de Frecuencia nf01 + nf02 (993 palabras)',
      bandRequirementEs: 'Conjunto completo nf01 + nf02 (993 palabras distintas en JMdict)',
      kanjiRequirementEs: 'Kanji con freq 1–1000 en KANJIDIC2',
      canDoDescriptionEs:
        'Reconocer el vocabulario nuclear de textos informativos y prensa japonesa.',
      citationEs: 'Basado en nf01 + nf02 de JMdict y freq 1–1000 de KANJIDIC2 (EDRDG).',
      achieved: wordsMastered >= 250 && kanjiMastered >= 100,
      progressPercent: Math.min(
        100,
        Math.round(((wordsMastered / 250 + kanjiMastered / 100) / 2) * 100)
      )
    }
  ];

  const currentLevel = criteria[2]?.achieved
    ? criteria[2]!
    : criteria[1]?.achieved
      ? criteria[1]!
      : criteria[0]!;

  const report: CoverageReport = {
    words: {
      targetTotal: loadedFrequencyData ? wordEntries.length : freqCounts.totalCommonWords, // 993 palabras reales con nf01 o nf02
      nf01Total: nf01Target, // 498
      nf02Total: nf02Target, // 495
      withLessonCount: wordEntries.filter((w) => w.hasLessonInCourse).length,
      onlyInDataCount: wordEntries.filter((w) => !w.hasLessonInCourse).length,
      officialSpanishGlossCount: loadedFrequencyData
        ? wordEntries.filter((w) => w.reviewStatus === 'revisado-fuente').length
        : freqCounts.wordsWithOfficialSpanishGloss,
      unreviewedSpanishGlossCount: loadedFrequencyData
        ? wordEntries.filter((w) => w.reviewStatus === 'sin revisar').length
        : freqCounts.wordsWithUnreviewedSpanishGloss,
      masteredCount: wordsMastered,
      practicedCount: wordsPracticed,
      bands: wordsBands,
      entries: wordEntries
    },
    sentences: {
      targetTotal: sentenceEntries.length, // 250
      loadedCount: sentenceEntries.length,
      masteredCount: sentencesMastered,
      practicedCount: sentencesPracticed,
      bands: sentencesBands,
      entries: sentenceEntries
    },
    kanji: {
      joyoOfficialTotal: 2136,
      targetTopTotal: 2500,
      rankedKanjiActualCount: totalKanjiRanked, // 2501
      withLessonCount: totalKanjiWithLesson,
      onlyInInventoryCount: Math.max(0, totalKanjiRanked - totalKanjiWithLesson),
      masteredCount: kanjiMastered,
      practicedCount: kanjiPracticed,
      bands: kanjiBands,
      entries: kanjiEntries
    },
    methodologyLimitsEs: METHODOLOGY_LIMITS_ES,
    realUsageIndicator: {
      currentLevelTitleEs: currentLevel.levelTitleEs,
      currentSummaryEs: currentLevel.canDoDescriptionEs,
      mandatoryDisclaimerEs: 'estimación aproximada',
      criteria
    }
  };

  coverageReportCache.set(session, report);
  return report;
}

/**
 * Calcula la probabilidad de recuerdo actual según la curva de olvido FSRS:
 * R(t, S) = (1 + (19/81) * (t / S)) ^ (-0.5)
 */
export function computeFsrsRetrievabilityPercent(
  stabilityDays: number,
  lastReviewIso: string,
  now: Date = new Date()
): number {
  if (stabilityDays <= 0) return 0;
  const elapsedMs = Math.max(0, now.getTime() - new Date(lastReviewIso).getTime());
  const elapsedDays = elapsedMs / (1000 * 60 * 60 * 24);
  const r = Math.pow(1 + (19 / 81) * (elapsedDays / stabilityDays), -0.5);
  return Math.max(0, Math.min(100, Math.round(r * 100)));
}

/**
 * Calcula la confianza por área (Parte 3) para el encabezado de Mapa:
 * Hiragana, Katakana, Kanji, Vocabulario, Gramática.
 * Si un área no tiene lecciones en el catálogo (p. ej. Katakana), devuelve hasLessons: false
 * y statusTextEs: "Sin lecciones aún" sin porcentaje.
 */
export function computeAreaConfidenceSummaries(
  session: Session,
  fsrsCards: Record<string, { stabilityDays: number; lastReviewIso: string }>,
  now: Date = new Date()
): AreaConfidenceSummary[] {
  const lessonItemIds = new Set(lessons.flatMap((l) => l.itemIds));
  const lessonItems = items.filter((it) => lessonItemIds.has(it.id));

  const areas: Array<{
    id: SkillAreaId;
    labelEs: string;
    filter: (it: Item) => boolean;
  }> = [
    {
      id: 'hiragana',
      labelEs: 'Hiragana',
      filter: (it) =>
        it.kind === 'vowel' ||
        (it.kind === 'k' && !it.id.startsWith('kata-')) ||
        Boolean(it.kanaCategory?.startsWith('hiragana'))
    },
    {
      id: 'katakana',
      labelEs: 'Katakana',
      filter: (it) =>
        it.kind === 'katakana' ||
        it.id.startsWith('kata-') ||
        Boolean(it.kanaCategory?.startsWith('katakana'))
    },
    {
      id: 'kanji',
      labelEs: 'Kanji',
      filter: (it) => it.kind === 'kanji'
    },
    {
      id: 'vocabulario',
      labelEs: 'Vocabulario',
      filter: (it) => it.kind === 'word' || it.kind === 'kword'
    },
    {
      id: 'gramatica',
      labelEs: 'Gramática',
      filter: (it) =>
        it.kind === 'grammar' ||
        it.kind === 'phrase' ||
        it.id.startsWith('gram-') ||
        it.id.startsWith('verb-') ||
        it.id.endsWith('-particle') ||
        it.id === 'desu-copula'
    }
  ];

  const practicedItemIds = new Set(session.attempts.map((a) => a.itemId));

  return areas.map((area) => {
    const areaItems = lessonItems.filter(area.filter);
    if (areaItems.length === 0) {
      return {
        id: area.id,
        labelEs: area.labelEs,
        hasLessons: false,
        seenCount: 0,
        totalItemsInLessons: 0,
        confidencePercent: null,
        statusTextEs: 'Sin lecciones aún'
      };
    }

    const seenItems = areaItems.filter(
      (it) => practicedItemIds.has(it.id) || Boolean(fsrsCards[it.id])
    );

    if (seenItems.length === 0) {
      return {
        id: area.id,
        labelEs: area.labelEs,
        hasLessons: true,
        seenCount: 0,
        totalItemsInLessons: areaItems.length,
        confidencePercent: 0,
        statusTextEs: `0% · visto 0 de ${areaItems.length}`
      };
    }

    let sumRetrievability = 0;
    for (const it of seenItems) {
      const card = fsrsCards[it.id];
      if (card && card.stabilityDays > 0) {
        sumRetrievability += computeFsrsRetrievabilityPercent(
          card.stabilityDays,
          card.lastReviewIso,
          now
        );
      } else {
        // Respaldo si el intento viene de una sesión sin tarjeta FSRS explícita
        const lastAttempt = [...session.attempts]
          .reverse()
          .find((a) => a.itemId === it.id);
        sumRetrievability += lastAttempt?.correct ? 85 : 35;
      }
    }

    const avgPercent = Math.round(sumRetrievability / seenItems.length);

    return {
      id: area.id,
      labelEs: area.labelEs,
      hasLessons: true,
      seenCount: seenItems.length,
      totalItemsInLessons: areaItems.length,
      confidencePercent: avgPercent,
      statusTextEs: `${avgPercent}% · visto ${seenItems.length} de ${areaItems.length}`
    };
  });
}

/**
 * Parte 3: El chip de ubicación nunca sugiere una ruta completa hasta N1 ("Paso 1 de 14").
 * Devuelve el paso dentro del nivel actual (ej. "Fundamentos · Paso 1 de 5").
 */
export function formatLocationWithinLevel(lesson: Lesson): string {
  const stage: StageId = lesson.stage ?? 'Fundamentos';
  const stageLessons = lessons.filter((l) => (l.stage ?? 'Fundamentos') === stage);
  const idx = Math.max(
    1,
    stageLessons.findIndex((l) => l.id === lesson.id) + 1
  );
  const auditTotal = LEVEL_CONTENT_AUDIT_TABLE.find((r) => r.stage === stage)?.lessonsCount;
  const totalInStage = Math.max(1, auditTotal ?? stageLessons.length);
  return `${stage} · Paso ${idx} de ${totalInStage}`;
}

/**
 * Parte 3: Un nivel con menos de N ítems con lección (minItemsForLevelConfidence = 20 en review-policy.json)
 * se muestra como "Contenido inicial: X ítems", sin porcentaje de confianza.
 */
export function getLevelHonestStatus(
  stageId: StageId,
  completedLessonsInStage: number
): {
  isEmpty: boolean;
  isInitialContent: boolean;
  itemsWithLessonCount: number;
  lessonsCount: number;
  labelEs: string;
} {
  const auditRow = LEVEL_CONTENT_AUDIT_TABLE.find((r) => r.stage === stageId);
  const lessonsCount = auditRow?.lessonsCount ?? 0;
  const itemsWithLessonCount = auditRow?.itemsWithLessonCount ?? 0;

  if (lessonsCount === 0 || itemsWithLessonCount === 0) {
    return {
      isEmpty: true,
      isInitialContent: false,
      itemsWithLessonCount: 0,
      lessonsCount: 0,
      labelEs: 'Sin lecciones aún'
    };
  }

  if (itemsWithLessonCount < MIN_ITEMS_FOR_LEVEL_CONFIDENCE) {
    return {
      isEmpty: false,
      isInitialContent: true,
      itemsWithLessonCount,
      lessonsCount,
      labelEs: `Contenido inicial: ${itemsWithLessonCount} ítems`
    };
  }

  return {
    isEmpty: false,
    isInitialContent: false,
    itemsWithLessonCount,
    lessonsCount,
    labelEs: `${completedLessonsInStage}/${lessonsCount} pasos · ${itemsWithLessonCount} ítems`
  };
}

/**
 * Parte 3: Muestra 20 palabras al azar (semilla fija determinista) de las 916 con glosa española
 * oficial de JMdict (<gloss xml:lang="spa">, reviewStatus === 'revisado-fuente').
 */
export function sampleOfficialSpanishGlossWords(
  count = 20,
  seed = 20261108
): FrequentWordEntry[] {
  const officialPool = FREQUENT_WORDS_CORPUS.filter(
    (w) => w.reviewStatus === 'revisado-fuente'
  );
  const indices = officialPool.map((_, i) => i);

  // Generador pseudoaleatorio determinista Mulberry32 con semilla fija
  let state = seed >>> 0;
  const nextRand = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = indices[i]!;
    indices[i] = indices[j]!;
    indices[j] = tmp;
  }

  return indices.slice(0, count).map((idx) => officialPool[idx]!);
}

