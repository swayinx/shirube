#!/usr/bin/env node
/**
 * scripts/promote-lexicon-pool.ts
 *
 * Promoción reproducible y determinista de léxico real hacia el catálogo vivo de Shirube
 * a partir del pool local (`src/content/lexicon-pool.generated.json`) y fuentes reales con
 * glosas en español ya presentes en el repositorio (sin inventar glosas ni audio):
 *
 *   1. `src/content/lexicon/*.json` (N5 d01–d13, N4 n4-d01–n4-d12, N3 n3-d01–n3-d04)
 *   2. `docs/material/vocab-n1-jmdict.json` (entradas JMdict N1 con glosa ES y Tatoeba)
 *   3. `docs/material/oraciones/tatoeba-jpn-spa.tsv` (pares JP→ES reales, CC BY 2.0 FR)
 *   4. `src/content/lexicon-pool.generated.json` (anclaje `jmdictId`, `band`, `priorityTags`)
 *
 * Uso:
 *   node scripts/promote-lexicon-pool.ts --dry-run
 *   node scripts/promote-lexicon-pool.ts --apply
 *   node scripts/promote-lexicon-pool.ts --check
 *
 * Salida determinista (sin timestamp dinámico):
 *   src/content/promoted-lexicon.generated.json
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toRomaji } from 'wanakana';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const POOL_PATH = path.join(ROOT, 'src/content/lexicon-pool.generated.json');
const COMPLETENESS_PATH = path.join(ROOT, 'src/generated/completeness-batches.json');
const CATALOG_TS_PATH = path.join(ROOT, 'src/course/catalog.ts');
const LEXICON_DIR = path.join(ROOT, 'src/content/lexicon');
const VOCAB_N1_PATH = path.join(ROOT, 'docs/material/vocab-n1-jmdict.json');
const JMDICT_N2N1_PATH = path.join(ROOT, 'docs/material/jmdict-spa-n2n1-priority.json');
const TATOEBA_PATH = path.join(ROOT, 'docs/material/oraciones/tatoeba-jpn-spa.tsv');
const COBERTURA_1000_PATH = path.join(ROOT, 'docs/material/cobertura-1000-generada.json');
const OUTPUT_PATH = path.join(ROOT, 'src/content/promoted-lexicon.generated.json');

const BATCH_ID = 'lote-10-lexico-promovido';
const SCHEMA_VERSION = 'shirube.promoted-lexicon.v1';
const STAGE_ORDER = ['N5', 'N4', 'N3', 'N2', 'N1'];
const MIN_LESSON_SIZE = 4;
const MAX_LESSON_SIZE = 8;
const PREFERRED_LESSON_SIZE = 6;

const JP_CHAR_RE = /[一-龯ぁ-んァ-ヴー]/u;
const HAN_CHAR_RE = /\p{Script=Han}/u;
const HANGUL_RE = /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/u;
const NF_TAG_RE = /^nf(\d{2})$/u;

const STAGE_UNIT_META = {
  N5: {
    chapterId: 'N5.LEX',
    unitTitle: 'Léxico promovido de uso cotidiano (N5)',
    label: 'N5'
  },
  N4: {
    chapterId: 'N4.LEX',
    unitTitle: 'Léxico promovido por frecuencia y dominios (N4)',
    label: 'N4'
  },
  N3: {
    chapterId: 'N3.LEX',
    unitTitle: 'Léxico promovido intermedio (N3)',
    label: 'N3'
  },
  N2: {
    chapterId: 'N2.LEX',
    unitTitle: 'Léxico promovido intermedio-alto (N2)',
    label: 'N2'
  },
  N1: {
    chapterId: 'N1.LEX',
    unitTitle: 'Léxico promovido avanzado (N1)',
    label: 'N1'
  }
};

function parseArgs(argv) {
  let mode = 'dry-run';
  for (const arg of argv) {
    if (arg === '--dry-run') mode = 'dry-run';
    else if (arg === '--apply') mode = 'apply';
    else if (arg === '--check') mode = 'check';
    else {
      throw new Error(`Argumento no reconocido: ${arg}. Usa --dry-run, --apply o --check.`);
    }
  }
  return { mode };
}

function normalizeForCopyCheck(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/ー/g, '')
    .trim();
}

function cleanDisplayEs(raw) {
  return String(raw ?? '')
    .replace(/[«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildCueForCheck(meaning) {
  return cleanDisplayEs(meaning)
    .replace(/\([^)]*[\u3040-\u30ff\u4e00-\u9faf][^)]*\)/g, '')
    .replace(/\(partícula\s+[a-z]+\)/gi, '(partícula)')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasBalancedParens(text) {
  let depth = 0;
  for (const ch of String(text ?? '')) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

function isValidSpanishGloss(text) {
  const s = String(text ?? '').trim();
  if (!s || s.length < 1) return false;
  if (JP_CHAR_RE.test(s)) return false;
  if (HANGUL_RE.test(s)) return false;
  if (/entrada JMdict #/i.test(s)) return false;
  if (!hasBalancedParens(s)) return false;
  return true;
}

function posShortLabelEs(posRaw) {
  const p = String(posRaw ?? '').toLowerCase();
  if (!p) return null;
  if (p.includes('adj-i') || p === 'i-adjective') return 'adjetivo -i';
  if (p.includes('adj-na') || p === 'na-adjective') return 'adjetivo -na';
  if (p.includes('adj-no')) return 'modificador con no';
  if (p.includes('adv')) return 'adverbio';
  if (p.includes('conj')) return 'conjunción';
  if (p.includes('exp') || p === 'expression') return 'expresión';
  if (p.includes('int') || p === 'interjection') return 'interjección';
  if (p.includes('suf')) return 'sufijo';
  if (p.includes('pref')) return 'prefijo';
  if (p.includes('ctr')) return 'contador';
  if (p.includes('pn') || p === 'pronoun') return 'pronombre';
  if (p.includes('vs') && !p.includes('&n;')) return 'verbo suru';
  if (/v1|v5|verb/.test(p) && !p.includes('&n;')) return 'verbo';
  if (p.includes('&n;') || p === 'noun') return 'sustantivo';
  return null;
}

function toHiragana(text) {
  return String(text ?? '').replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

function toKatakana(text) {
  return String(text ?? '').replace(/[\u3041-\u3096]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) + 0x60)
  );
}

function buildAcceptedKanaVariants(jp, reading) {
  const variants = new Set<string>();
  const add = (v) => {
    const t = String(v ?? '').trim();
    if (t) variants.add(t);
  };
  add(reading);
  add(toHiragana(reading));
  if (/^[\u30a0-\u30ffー]+$/u.test(jp)) {
    add(jp);
    add(toKatakana(reading));
  }
  return [...variants].sort((a, b) => a.localeCompare(b, 'ja'));
}

function lowestNfRank(priorityTags) {
  let min = 999;
  for (const tag of priorityTags || []) {
    const m = NF_TAG_RE.exec(tag);
    if (m) {
      const n = Number(m[1]);
      if (Number.isInteger(n) && n < min) min = n;
    }
  }
  return min;
}

function hasCommonPriority(priorityTags) {
  return (priorityTags || []).some((t) => t === 'ichi1' || t === 'news1' || NF_TAG_RE.test(t));
}

function buildTatoebaIndex(tsvPath) {
  const raw = fs.readFileSync(tsvPath, 'utf8');
  const lines = raw.trim().split('\n').slice(1);
  const sentences: Array<Record<string, any>> = [];
  const bigramIndex = new Map<string, number[]>();
  const charIndex = new Map<string, number[]>();

  for (const line of lines) {
    const parts = line.split('\t');
    const id = Number(parts[0]);
    const jp = (parts[1] ?? '').trim();
    const es = (parts[3] ?? '').trim();
    if (!Number.isSafeInteger(id) || !jp || !es) continue;
    if (HANGUL_RE.test(jp) || HANGUL_RE.test(es)) continue;
    if (jp.length < 6 || jp.length > 56) continue;
    if (es.length < 6 || es.length > 140) continue;

    const idx = sentences.length;
    sentences.push({ id, jp, es });

    const seenBigrams = new Set<string>();
    for (let i = 0; i < jp.length - 1; i += 1) {
      const bg = jp.slice(i, i + 2);
      if (seenBigrams.has(bg)) continue;
      seenBigrams.add(bg);
      let bucket = bigramIndex.get(bg);
      if (!bucket) {
        bucket = [];
        bigramIndex.set(bg, bucket);
      }
      bucket.push(idx);
    }

    const seenChars = new Set<string>();
    for (const ch of jp) {
      if (!HAN_CHAR_RE.test(ch) || seenChars.has(ch)) continue;
      seenChars.add(ch);
      let bucket = charIndex.get(ch);
      if (!bucket) {
        bucket = [];
        charIndex.set(ch, bucket);
      }
      bucket.push(idx);
    }
  }

  return { sentences, bigramIndex, charIndex };
}

function findBestTatoebaSentence(tatoebaIndex, jp, reading) {
  const targets = [jp];
  if (reading && reading !== jp && reading.length >= 2) {
    targets.push(reading);
  }

  for (const target of targets) {
    if (!target || target.length === 0) continue;
    let candidateIndices;
    if (target.length >= 2) {
      // Choose the rarest bigram in target for fast lookup
      let bestBucket: number[] | null = null;
      for (let i = 0; i < target.length - 1; i += 1) {
        const bg = target.slice(i, i + 2);
        const bucket = tatoebaIndex.bigramIndex.get(bg);
        if (!bucket) {
          bestBucket = [];
          break;
        }
        if (!bestBucket || bucket.length < bestBucket.length) {
          bestBucket = bucket;
        }
      }
      candidateIndices = bestBucket ?? [];
    } else if (HAN_CHAR_RE.test(target)) {
      candidateIndices = tatoebaIndex.charIndex.get(target) ?? [];
    } else {
      continue;
    }

    const matches: Array<Record<string, any>> = [];
    for (const idx of candidateIndices) {
      const sent = tatoebaIndex.sentences[idx];
      if (!sent) continue;
      if (sent.jp === target) continue;
      if (!sent.jp.includes(target)) continue;
      // Avoid sentences where the target is so short/kana-only that it embeds poorly
      if (target.length === 1 && !HAN_CHAR_RE.test(target)) continue;
      // Avoid obvious anti-copy leak in Spanish translation (e.g., romaji or JP chars in ES)
      if (JP_CHAR_RE.test(sent.es)) continue;
      matches.push(sent);
    }

    if (matches.length > 0) {
      // Prefer natural short-to-medium sentences (12–34 JP chars), deterministic tie-break by id
      matches.sort((a, b) => {
        const score = (s) => {
          const idealDist = Math.abs(s.jp.length - 20);
          const hasEndPunct = /[。？！]$/.test(s.jp) ? 0 : 8;
          const esEndsWell = /[.!?…]$/.test(s.es) ? 0 : 4;
          return idealDist + hasEndPunct + esEndsWell;
        };
        return score(a) - score(b) || a.id - b.id;
      });
      return matches[0];
    }
  }

  return null;
}

function extractBaseCatalogItemsFromTs() {
  const src = fs.readFileSync(CATALOG_TS_PATH, 'utf8');
  const pairs = new Set<string>();
  const ids = new Set<string>();
  const cues = new Map<string, Array<{ id: string; accepted: Set<string> }>>();

  // Extract inline base item objects before GENERATED_BATCH_ITEMS
  const endIdx = src.indexOf('const GENERATED_BATCH_ITEMS');
  const slice = endIdx > 0 ? src.slice(0, endIdx) : src;
  const objRe = /\{\s*id:\s*'([^']+)'[\s\S]*?\n\s*\}(?=[,\n\s\]])/g;
  for (const m of slice.matchAll(objRe)) {
    const id = m[1];
    const block = m[0];
    const jp = /\bjp:\s*'([^']+)'/.exec(block)?.[1];
    const reading = /\breading:\s*'([^']+)'/.exec(block)?.[1];
    const meaning = /\bmeaning:\s*'([^']+)'/.exec(block)?.[1];
    if (!id || !jp || !reading) continue;
    ids.add(id);
    pairs.add(`${jp}||${reading}`);
    if (meaning) {
      const cue = normalizeForCopyCheck(buildCueForCheck(meaning));
      if (cue) {
        const acc = new Set(buildAcceptedKanaVariants(jp, reading).map(normalizeForCopyCheck));
        const list = cues.get(cue) ?? [];
        list.push({ id, accepted: acc });
        cues.set(cue, list);
      }
    }
  }

  // Also grab specific nuance overrides defined in exercise-engine.ts for base items
  const specificOverrides = {
    ao: 'el color azul (sustantivo)',
    aoi: 'azul (adjetivo descriptivo)',
    iku: 'ir (forma llana de diccionario)',
    ikimasu: 'ir (forma cortés)',
    onegaishimasu: 'por favor (al pedir un servicio o encargo)',
    kudasai: 'deme / por favor (al pedir un objeto o acción)',
    'wa-particle': 'marcador de tema de la frase (partícula)',
    'wo-particle': 'marcador de objeto directo (partícula)',
    'he-particle': 'hacia / dirección de movimiento (partícula)',
    'no-particle': 'de / posesión o conexión entre sustantivos (partícula)',
    'desu-copula': 'es / soy / está (cópula cortés)'
  };
  for (const [id, cueRaw] of Object.entries(specificOverrides)) {
    const cue = normalizeForCopyCheck(cueRaw);
    if (!cues.has(cue)) cues.set(cue, []);
    cues.get(cue)?.push({ id, accepted: new Set([id]) });
  }

  return { ids, pairs, cues };
}

function normalizePosAwareMeaning(baseMeaning, posRaw, contextNoteEs, level, cueMap, acceptedNormSet) {
  const cleanBase = cleanDisplayEs(baseMeaning);
  const checkCue = (candidate) => {
    if (!isValidSpanishGloss(candidate)) return false;
    const norm = normalizeForCopyCheck(buildCueForCheck(candidate));
    if (!norm) return false;
    const existing = cueMap.get(norm);
    if (!existing) return true;
    // Compatible only if every existing entry shares at least one accepted answer
    for (const other of existing) {
      let overlaps = false;
      for (const ans of acceptedNormSet) {
        if (other.accepted.has(ans)) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) return false;
    }
    return true;
  };

  if (checkCue(cleanBase)) {
    return { meaning: cleanBase, disambiguated: false };
  }

  const posLabel = posShortLabelEs(posRaw);
  if (posLabel) {
    const withPos = `${cleanBase} (${posLabel})`;
    if (checkCue(withPos)) {
      return { meaning: withPos, disambiguated: true };
    }
  }

  const withLevel = `${cleanBase} (uso ${level})`;
  if (checkCue(withLevel)) {
    return { meaning: withLevel, disambiguated: true };
  }

  if (posLabel) {
    const withPosLevel = `${cleanBase} (${posLabel}, ${level})`;
    if (checkCue(withPosLevel)) {
      return { meaning: withPosLevel, disambiguated: true };
    }
  }

  // Last honest factual disambiguator from contextNoteEs (first concise phrase) without JP chars
  const noteClean = String(contextNoteEs ?? '')
    .split(/[.;:]/)[0]
    .replace(/\([^)]*\)/g, '')
    .trim();
  if (noteClean && noteClean.length >= 6 && noteClean.length <= 42 && isValidSpanishGloss(noteClean)) {
    const withNote = `${cleanBase} (${noteClean.toLowerCase()})`;
    if (checkCue(withNote)) {
      return { meaning: withNote, disambiguated: true };
    }
  }

  return null;
}

function doesLocalCueViolateCopy(cueTexts, answers) {
  const normAnswers = answers.map(normalizeForCopyCheck).filter((a) => a.length > 0);
  for (const rawCue of cueTexts) {
    if (!rawCue) continue;
    const normCue = normalizeForCopyCheck(rawCue);
    if (!normCue) continue;
    for (const ans of normAnswers) {
      if (normCue === ans || normCue.includes(ans)) {
        return true;
      }
    }
  }
  return false;
}

function partitionIntoBalancedChunks(list, minSize = MIN_LESSON_SIZE, maxSize = MAX_LESSON_SIZE, preferred = PREFERRED_LESSON_SIZE) {
  if (list.length < minSize) return null;
  if (list.length <= maxSize) return [list];

  const chunkCount = Math.ceil(list.length / preferred);
  const adjustedCount = Math.max(
    Math.ceil(list.length / maxSize),
    Math.min(Math.floor(list.length / minSize), chunkCount)
  );
  const baseSize = Math.floor(list.length / adjustedCount);
  const remainder = list.length % adjustedCount;

  const chunks: any[][] = [];
  let cursor = 0;
  for (let i = 0; i < adjustedCount; i += 1) {
    const size = baseSize + (i < remainder ? 1 : 0);
    chunks.push(list.slice(cursor, cursor + size));
    cursor += size;
  }
  return chunks;
}

function slugifyId(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function buildPromotionPlan() {
  const pool = JSON.parse(fs.readFileSync(POOL_PATH, 'utf8'));
  const comp = JSON.parse(fs.readFileSync(COMPLETENESS_PATH, 'utf8'));
  const cobertura1000 = JSON.parse(fs.readFileSync(COBERTURA_1000_PATH, 'utf8'));
  const baseCatalog = extractBaseCatalogItemsFromTs();
  const tatoebaIndex = buildTatoebaIndex(TATOEBA_PATH);

  // Build pool lookup maps
  const poolByPair = new Map<string, Record<string, any>>();
  const poolById = new Map<string, Record<string, any>>();
  const poolCountsByBand: Record<string, number> = {};
  const poolCompoundsByKanji = new Map<string, Array<Record<string, any>>>();

  for (const band of ['N4', 'N3', 'N2', 'N1']) {
    const rows = pool.candidatesByBand?.[band] ?? [];
    poolCountsByBand[band] = rows.length;
    for (const row of rows) {
      const pair = `${row.word}||${row.reading}`;
      if (!poolByPair.has(pair)) poolByPair.set(pair, row);
      if (!poolById.has(String(row.jmdictId))) poolById.set(String(row.jmdictId), row);
      if (row.word.length >= 2) {
        const seen = new Set<string>();
        for (const ch of row.word) {
          if (!HAN_CHAR_RE.test(ch) || seen.has(ch)) continue;
          seen.add(ch);
          const list = poolCompoundsByKanji.get(ch) ?? [];
          if (list.length < 3) {
            list.push({
              word: row.word,
              reading: row.reading,
              jmdictId: String(row.jmdictId),
              band,
              source: 'lexicon-pool'
            });
            poolCompoundsByKanji.set(ch, list);
          }
        }
      }
    }
  }

  // Build existing catalog lookup maps (IDs, pairs, Spanish cues, kanji meanings)
  const existingIds = new Set(baseCatalog.ids);
  const existingPairs = new Set(baseCatalog.pairs);
  const cueMap = new Map<string, Array<{ id: string; accepted: Set<string> }>>();
  for (const [k, v] of baseCatalog.cues.entries()) {
    cueMap.set(k, [...v]);
  }

  const kanjiMetaMap = new Map<string, Record<string, any>>();
  const existingKanjiItems: Array<Record<string, any>> = [];
  const existingCatalogWords: Array<Record<string, any>> = [];
  const existingPoolInCatalogByBand = { N4: 0, N3: 0, N2: 0, N1: 0 };

  for (const it of comp.items) {
    existingIds.add(it.id);
    existingPairs.add(`${it.jp}||${it.reading}`);

    const cue = normalizeForCopyCheck(buildCueForCheck(it.meaning ?? ''));
    if (cue) {
      const acc = new Set(
        [...(it.acceptedKana ?? []), it.reading, it.jp].map(normalizeForCopyCheck).filter(Boolean)
      );
      const list = cueMap.get(cue) ?? [];
      list.push({ id: it.id, accepted: acc });
      cueMap.set(cue, list);
    }

    if (it.kind === 'kanji') {
      existingKanjiItems.push(it);
      kanjiMetaMap.set(it.jp, {
        meaningEs: it.kanjiExposure?.meaningEs ?? String(it.meaning ?? '').replace(/^kanji\s+/i, '').replace(/\s*\(frecuencia.*\)$/i, '').trim(),
        readingUsed: it.reading
      });
    } else if (it.kind === 'word' || it.kind === 'phrase') {
      existingCatalogWords.push({
        id: it.id,
        jp: it.jp,
        reading: it.reading,
        stage: it.stage
      });
      const poolMatch = poolByPair.get(`${it.jp}||${it.reading}`);
      if (poolMatch && existingPoolInCatalogByBand[poolMatch.band] !== undefined) {
        existingPoolInCatalogByBand[poolMatch.band] += 1;
      }
    }
  }

  for (const k of cobertura1000.kanjiByFreq ?? []) {
    if (k.char && k.meaningEs && !kanjiMetaMap.has(k.char)) {
      kanjiMetaMap.set(k.char, { meaningEs: k.meaningEs, readingUsed: k.kunyomi || k.onyomi || '' });
    }
  }

  // Collect raw candidates from real repo Spanish sources
  const rawCandidates: Array<Record<string, any>> = [];
  const lexFiles = fs.readdirSync(LEXICON_DIR).filter((f) => f.endsWith('.json')).sort();

  for (const fileName of lexFiles) {
    const filePath = path.join(LEXICON_DIR, fileName);
    const domainData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const domainId = domainData.domainId ?? fileName.replace(/\.json$/, '');
    const domainTitle = domainData.unitTitle ?? domainId;

    for (const entry of domainData.entries ?? []) {
      const jp = String(entry.lemma ?? '').trim();
      const reading = String(entry.reading ?? '').trim();
      if (!jp || !reading || reading === '—') continue;

      const stage = STAGE_ORDER.includes(entry.level) ? entry.level : domainData.level;
      if (!STAGE_ORDER.includes(stage)) continue;

      const jmdictIdFromRes = entry.lexicalResolution?.jmdictId;
      const jmdictIdFromSrc = /JMdict[:\s#]+(\d+)/i.exec(entry.source?.lexicon ?? '')?.[1];
      const poolRow = poolByPair.get(`${jp}||${reading}`) ?? (jmdictIdFromRes ? poolById.get(String(jmdictIdFromRes)) : null);
      const jmdictId = poolRow?.jmdictId ?? (jmdictIdFromRes ? Number(jmdictIdFromRes) : jmdictIdFromSrc ? Number(jmdictIdFromSrc) : null);

      const romajiRaw = String(entry.romaji ?? '').trim();
      const romaji = romajiRaw || toRomaji(toHiragana(reading));

      const nonTrivialExample = (entry.examples ?? []).find(
        (ex) => ex?.ja && ex?.es && String(ex.ja).trim().length > jp.length && String(ex.ja).includes(jp) && isValidSpanishGloss(ex.es)
      ) ?? (entry.examples ?? []).find(
        (ex) => ex?.ja && ex?.es && String(ex.ja).trim() !== jp && isValidSpanishGloss(ex.es)
      );

      rawCandidates.push({
        sourceKind: 'lexicon-domain',
        sourceFile: `src/content/lexicon/${fileName}`,
        sourceEntryId: entry.id,
        domainId,
        domainTitle,
        stage,
        jp,
        reading,
        romaji,
        meaningEs: entry.meaningEs,
        acceptedMeaningsEs: Array.isArray(entry.acceptedMeaningsEs) ? entry.acceptedMeaningsEs : [],
        pos: entry.pos ?? '',
        editorialIds: Array.isArray(entry.editorialIds) ? entry.editorialIds : [],
        kanji: Array.isArray(entry.kanji) ? entry.kanji : [],
        contextNoteEs: entry.contextNoteEs ?? '',
        jmdictId: Number.isSafeInteger(jmdictId) ? String(jmdictId) : null,
        inLexiconPool: Boolean(poolRow),
        poolBand: poolRow?.band ?? null,
        priorityTags: poolRow?.priorityTags ?? [],
        tatoebaDirect: null,
        authoredExample: nonTrivialExample
          ? { jp: String(nonTrivialExample.ja).trim(), es: String(nonTrivialExample.es).trim() }
          : null
      });
    }
  }

  // Also load docs/material/vocab-n1-jmdict.json
  if (fs.existsSync(VOCAB_N1_PATH)) {
    const vn1 = JSON.parse(fs.readFileSync(VOCAB_N1_PATH, 'utf8'));
    for (const w of vn1.words ?? []) {
      const jp = String(w.jp ?? '').trim();
      const reading = String(w.reading ?? '').trim();
      if (!jp || !reading) continue;
      const poolRow = poolByPair.get(`${jp}||${reading}`) ?? poolById.get(String(w.jmdictId));
      rawCandidates.push({
        sourceKind: 'vocab-n1-jmdict',
        sourceFile: 'docs/material/vocab-n1-jmdict.json',
        sourceEntryId: `n1-jmdict-${w.jmdictId}`,
        domainId: 'n1-jmdict-promoted',
        domainTitle: 'Vocabulario avanzado JMdict (N1)',
        stage: 'N1',
        jp,
        reading,
        romaji: toRomaji(toHiragana(reading)),
        meaningEs: w.meaningEs,
        acceptedMeaningsEs: String(w.meaningEs ?? '')
          .split('/')
          .map((s) => s.trim())
          .filter(Boolean),
        pos: '',
        editorialIds: ['N1.LEX'],
        kanji: [...jp].filter((ch) => HAN_CHAR_RE.test(ch)).map((ch) => ({ char: ch, readingInWord: '' })),
        contextNoteEs: '',
        jmdictId: String(w.jmdictId),
        inLexiconPool: Boolean(poolRow),
        poolBand: poolRow?.band ?? 'N1',
        priorityTags: poolRow?.priorityTags ?? w.priorityTags ?? [],
        tatoebaDirect:
          w.tatoeba?.jp && w.tatoeba?.es
            ? { id: Number(w.tatoeba.id) || null, jp: String(w.tatoeba.jp).trim(), es: String(w.tatoeba.es).trim() }
            : null,
        authoredExample: null
      });
    }
  }

  // Also load docs/material/jmdict-spa-n2n1-priority.json (real EDRDG JMdict SPA + Tatoeba N2/N1)
  if (fs.existsSync(JMDICT_N2N1_PATH)) {
    const jn = JSON.parse(fs.readFileSync(JMDICT_N2N1_PATH, 'utf8'));
    for (const w of jn.entries ?? []) {
      const jp = String(w.jp ?? '').trim();
      const reading = String(w.reading ?? '').trim();
      const band = w.band === 'N2' ? 'N2' : w.band === 'N1' ? 'N1' : null;
      if (!jp || !reading || !band) continue;
      const glossList = Array.isArray(w.glossesEs)
        ? w.glossesEs.map((s) => String(s ?? '').trim()).filter((s) => s && isValidSpanishGloss(s))
        : [];
      if (glossList.length === 0) continue;
      const poolRow = poolByPair.get(`${jp}||${reading}`) ?? poolById.get(String(w.jmdictId));
      const posRaw = Array.isArray(w.pos) ? w.pos.join(';') : String(w.pos ?? '');
      rawCandidates.push({
        sourceKind: 'jmdict-spa-n2n1',
        sourceFile: 'docs/material/jmdict-spa-n2n1-priority.json',
        sourceEntryId: `${band.toLowerCase()}-jmdict-${w.jmdictId}`,
        domainId: `${band.toLowerCase()}-jmdict-priority`,
        domainTitle: band === 'N2'
          ? 'Vocabulario prioritario JMdict (N2)'
          : 'Vocabulario prioritario JMdict (N1)',
        stage: band,
        jp,
        reading,
        romaji: toRomaji(toHiragana(reading)),
        meaningEs: glossList[0],
        acceptedMeaningsEs: glossList,
        pos: posRaw,
        editorialIds: [`${band}.LEX`],
        kanji: [...jp].filter((ch) => HAN_CHAR_RE.test(ch)).map((ch) => ({ char: ch, readingInWord: '' })),
        contextNoteEs: '',
        jmdictId: String(w.jmdictId),
        inLexiconPool: Boolean(poolRow),
        poolBand: poolRow?.band ?? band,
        priorityTags: poolRow?.priorityTags ?? w.priorityTags ?? [],
        tatoebaDirect:
          w.contextSentence && w.contextTranslation
            ? {
                id: Number(w.tatoebaId) || null,
                jp: String(w.contextSentence).trim(),
                es: String(w.contextTranslation).trim()
              }
            : null,
        authoredExample: null
      });
    }
  }

  // Deterministic pre-sort so dedup & cue disambiguation never depend on filesystem/object ordering
  rawCandidates.sort((a, b) => {
    const stageDiff = STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage);
    if (stageDiff !== 0) return stageDiff;
    const poolDiff = Number(b.inLexiconPool) - Number(a.inLexiconPool);
    if (poolDiff !== 0) return poolDiff;
    const prioDiff = Number(hasCommonPriority(b.priorityTags)) - Number(hasCommonPriority(a.priorityTags));
    if (prioDiff !== 0) return prioDiff;
    const nfDiff = lowestNfRank(a.priorityTags) - lowestNfRank(b.priorityTags);
    if (nfDiff !== 0) return nfDiff;
    return a.jp.localeCompare(b.jp, 'ja') || a.reading.localeCompare(b.reading, 'ja') || a.sourceEntryId.localeCompare(b.sourceEntryId);
  });

  const deferred: { alreadyInCatalog: number; invalidGloss: Array<Record<string, any>>; noSentence: Array<Record<string, any>>; ambiguousCue: Array<Record<string, any>>; copyViolation: Array<Record<string, any>>; insufficientLessonGroup: Array<Record<string, any>> } = {
    alreadyInCatalog: 0,
    invalidGloss: [],
    noSentence: [],
    ambiguousCue: [],
    copyViolation: [],
    insufficientLessonGroup: []
  };

  const promotedItemsRaw: Array<Record<string, any>> = [];
  const promotedPairs = new Set<string>();
  const promotedByStageAndDomain = new Map<string, Array<Record<string, any>>>();
  let disambiguatedCount = 0;

  for (const cand of rawCandidates) {
    const pairKey = `${cand.jp}||${cand.reading}`;
    if (existingPairs.has(pairKey) || promotedPairs.has(pairKey)) {
      deferred.alreadyInCatalog += 1;
      continue;
    }

    if (!isValidSpanishGloss(cand.meaningEs)) {
      deferred.invalidGloss.push({ id: cand.sourceEntryId, jp: cand.jp, meaningEs: cand.meaningEs });
      continue;
    }

    const acceptedKana = buildAcceptedKanaVariants(cand.jp, cand.reading);
    const acceptedNormSet = new Set(
      [...acceptedKana, cand.jp, cand.reading].map(normalizeForCopyCheck).filter(Boolean)
    );

    const cueResult = normalizePosAwareMeaning(
      cand.meaningEs,
      cand.pos,
      cand.contextNoteEs,
      cand.stage,
      cueMap,
      acceptedNormSet
    );
    if (!cueResult) {
      deferred.ambiguousCue.push({ id: cand.sourceEntryId, jp: cand.jp, reading: cand.reading, meaningEs: cand.meaningEs });
      continue;
    }

    // Build sentence: prefer verified Tatoeba (direct or matched from local TSV), else non-trivial authored example
    let sentence: Record<string, any> | null = null;
    if (cand.tatoebaDirect && cand.tatoebaDirect.jp && cand.tatoebaDirect.es && isValidSpanishGloss(cand.tatoebaDirect.es)) {
      sentence = {
        jp: cand.tatoebaDirect.jp,
        es: cand.tatoebaDirect.es,
        origin: 'tatoeba',
        source: {
          kind: 'tatoeba',
          tatoebaId: cand.tatoebaDirect.id,
          labelEs: 'Tatoeba (CC BY 2.0 FR)'
        }
      };
    } else {
      const tatoebaHit = findBestTatoebaSentence(tatoebaIndex, cand.jp, cand.reading);
      if (tatoebaHit) {
        sentence = {
          jp: tatoebaHit.jp,
          es: tatoebaHit.es,
          origin: 'tatoeba',
          source: {
            kind: 'tatoeba',
            tatoebaId: tatoebaHit.id,
            labelEs: 'Tatoeba (CC BY 2.0 FR)'
          }
        };
      } else if (cand.authoredExample) {
        sentence = {
          jp: cand.authoredExample.jp,
          es: cand.authoredExample.es,
          origin: 'redactada',
          source: {
            kind: 'course-authored',
            tatoebaId: null,
            labelEs: `Ejemplo de ${cand.sourceFile} (sin revisar)`
          }
        };
      }
    }

    if (!sentence || !sentence.jp || !sentence.es) {
      deferred.noSentence.push({ id: cand.sourceEntryId, jp: cand.jp, reading: cand.reading, stage: cand.stage });
      continue;
    }

    // Clean accepted Spanish meanings (for P6)
    const acceptedMeanings = [...new Set(
      [cand.meaningEs, ...cand.acceptedMeaningsEs]
        .map((m) => cleanDisplayEs(m))
        .filter((m) => m && isValidSpanishGloss(m))
    )];

    // Verify basic anti-copy for P1 (cue must not contain kana/jp answer) and P6 (jp must not contain ES gloss)
    if (
      doesLocalCueViolateCopy([buildCueForCheck(cueResult.meaning)], [cand.reading, ...acceptedKana]) ||
      doesLocalCueViolateCopy([cand.jp], acceptedMeanings)
    ) {
      deferred.copyViolation.push({ id: cand.sourceEntryId, jp: cand.jp, meaning: cueResult.meaning });
      continue;
    }

    const rawIdBase = cand.jmdictId
      ? `promo-word-${cand.jmdictId}`
      : `promo-lex-${slugifyId(cand.sourceEntryId)}`;
    let itemId = rawIdBase;
    if (existingIds.has(itemId)) {
      itemId = `promo-lex-${slugifyId(`${cand.sourceEntryId}-${cand.reading}`)}`;
    }
    if (existingIds.has(itemId)) {
      itemId = `promo-word-${slugifyId(`${cand.jmdictId ?? cand.stage}-${cand.romaji}-${promotedItemsRaw.length}`)}`;
    }

    // Build honest kanjiExposure (single Han char + real meaning from catalog/KANJIDIC2)
    let kanjiExposure;
    const kanjiParts: string[] = [];
    for (const k of cand.kanji) {
      const ch = [...String(k?.char ?? '')].find((c) => HAN_CHAR_RE.test(c));
      if (!ch) continue;
      const meta = kanjiMetaMap.get(ch);
      if (meta?.meaningEs) {
        kanjiParts.push(`${ch} (${meta.meaningEs})`);
      }
      if (!kanjiExposure && meta?.meaningEs) {
        kanjiExposure = {
          char: ch,
          meaningEs: meta.meaningEs,
          readingUsed: String(k?.readingInWord || cand.reading),
          noteEs: ''
        };
      }
    }
    if (kanjiExposure) {
      kanjiExposure.noteEs =
        kanjiParts.length > 0
          ? `Componentes kanji: ${kanjiParts.join(' + ')}`
          : `Lectura en contexto: ${kanjiExposure.readingUsed}`;
    }

    const tagSummary = cand.priorityTags.length > 0 ? `Etiquetas JMdict: ${cand.priorityTags.join(', ')}.` : '';
    const jmSummary = cand.jmdictId ? `JMdict #${cand.jmdictId}` : 'anclaje léxico local';
    const noteParts = [
      `Vocabulario promovido (${cand.stage}, ${jmSummary}).`,
      tagSummary,
      `Lectura: «${cand.reading}» (${cand.romaji}).`,
      kanjiParts.length > 0 ? `Kanji: ${kanjiParts.join(' + ')}.` : '',
      cand.contextNoteEs ? String(cand.contextNoteEs).trim() : ''
    ].filter(Boolean);

    const item = {
      id: itemId,
      jp: cand.jp,
      reading: cand.reading,
      romaji: cand.romaji,
      meaning: cueResult.meaning,
      acceptedMeanings,
      kind: 'word',
      stage: cand.stage,
      ...(cand.jmdictId ? { jmdictId: cand.jmdictId } : {}),
      ...(cand.priorityTags.length > 0 ? { priorityTags: cand.priorityTags } : {}),
      grammarNote: noteParts.join(' '),
      moraBreakdown: `${cand.reading} (${cand.romaji})`,
      ...(kanjiExposure ? { kanjiExposure } : {}),
      acceptedKana,
      contextSentence: sentence.jp,
      contextWithTarget: sentence.jp,
      contextTranslation: sentence.es,
      contextSentenceSource: sentence.source,
      glossOrigin: 'jmdict-spa',
      glossReviewStatus: 'sin revisar',
      sentenceOrigin: sentence.origin,
      sentenceReviewStatus: 'sin revisar',
      audioOrigin: 'ninguno',
      audioReviewStatus: 'sin revisar',
      batchId: BATCH_ID
    };

    if (cueResult.disambiguated) disambiguatedCount += 1;

    existingIds.add(itemId);
    promotedPairs.add(pairKey);
    const normCue = normalizeForCopyCheck(buildCueForCheck(item.meaning));
    const existingCueList = cueMap.get(normCue) ?? [];
    existingCueList.push({ id: itemId, accepted: acceptedNormSet });
    cueMap.set(normCue, existingCueList);

    const record = {
      item,
      domainId: cand.domainId,
      domainTitle: cand.domainTitle,
      editorialIds: cand.editorialIds,
      poolBand: cand.poolBand,
      inLexiconPool: cand.inLexiconPool,
      sourceFile: cand.sourceFile
    };
    promotedItemsRaw.push(record);

    const groupKey = `${cand.stage}::${cand.domainId}`;
    const bucket = promotedByStageAndDomain.get(groupKey) ?? [];
    bucket.push(record);
    promotedByStageAndDomain.set(groupKey, bucket);
  }

  // Group promoted records into lessons strictly sized 4–8 items
  const finalItems: Array<Record<string, any>> = [];
  const finalLessons: Array<Record<string, any>> = [];
  const stageFallbackBuckets = new Map<string, Array<Record<string, any>>>();

  const sortedGroupKeys = [...promotedByStageAndDomain.keys()].sort((a, b) => {
    const [sa, da] = a.split('::');
    const [sb, db] = b.split('::');
    return STAGE_ORDER.indexOf(sa) - STAGE_ORDER.indexOf(sb) || da.localeCompare(db);
  });

  for (const groupKey of sortedGroupKeys) {
    const [stage, domainId] = groupKey.split('::');
    const records = promotedByStageAndDomain.get(groupKey) ?? [];
    if (records.length < MIN_LESSON_SIZE) {
      const fallback = stageFallbackBuckets.get(stage) ?? [];
      fallback.push(...records);
      stageFallbackBuckets.set(stage, fallback);
      continue;
    }

    const chunks = partitionIntoBalancedChunks(records) ?? [];
    const domainTitle = records[0].domainTitle;
    chunks.forEach((chunk, chunkIdx) => {
      const lessonId = `lesson-promo-${stage.toLowerCase()}-${slugifyId(domainId)}-${String(chunkIdx + 1).padStart(2, '0')}`;
      const editorialRefs = [...new Set(chunk.flatMap((r) => r.editorialIds))].sort();
      const itemsInChunk = chunk.map((r) => r.item);
      finalItems.push(...itemsInChunk);
      finalLessons.push({
        id: lessonId,
        title: `${domainTitle} · Bloque ${chunkIdx + 1}`,
        stage,
        chapterId: STAGE_UNIT_META[stage].chapterId,
        editorialRefs: editorialRefs.length > 0 ? editorialRefs : [STAGE_UNIT_META[stage].chapterId],
        summary: `Vocabulario promovido (${itemsInChunk.length} palabras) con lectura en kana, contexto real y revisión humana pendiente.`,
        itemIds: itemsInChunk.map((i) => i.id),
        prerequisites: [],
        ready: true,
        batchId: BATCH_ID
      });
    });
  }

  // Handle stage fallback buckets (merge small domain remainders within same stage)
  for (const stage of STAGE_ORDER) {
    const records = stageFallbackBuckets.get(stage);
    if (!records || records.length === 0) continue;
    if (records.length < MIN_LESSON_SIZE) {
      for (const r of records) {
        deferred.insufficientLessonGroup.push({
          id: r.item.id,
          jp: r.item.jp,
          reading: r.item.reading,
          stage,
          reason: `Solo ${records.length} ítem(s) elegible(s) nuevo(s) en ${stage} (< ${MIN_LESSON_SIZE} mínimo por lección).`
        });
      }
      continue;
    }
    const chunks = partitionIntoBalancedChunks(records) ?? [];
    chunks.forEach((chunk, chunkIdx) => {
      const lessonId = `lesson-promo-${stage.toLowerCase()}-mix-${String(chunkIdx + 1).padStart(2, '0')}`;
      const editorialRefs = [...new Set(chunk.flatMap((r) => r.editorialIds))].sort();
      const itemsInChunk = chunk.map((r) => r.item);
      finalItems.push(...itemsInChunk);
      finalLessons.push({
        id: lessonId,
        title: `Vocabulario complementario ${stage} · Bloque ${chunkIdx + 1}`,
        stage,
        chapterId: STAGE_UNIT_META[stage].chapterId,
        editorialRefs: editorialRefs.length > 0 ? editorialRefs : [STAGE_UNIT_META[stage].chapterId],
        summary: `Vocabulario complementario promovido (${itemsInChunk.length} palabras) con contexto y revisión pendiente.`,
        itemIds: itemsInChunk.map((i) => i.id),
        prerequisites: [],
        ready: true,
        batchId: BATCH_ID
      });
    });
  }

  // Compute promoted stats by stage, pool band, and sentence origin
  const promotedByStage = { N5: 0, N4: 0, N3: 0, N2: 0, N1: 0 };
  const promotedPoolByBand = { N4: 0, N3: 0, N2: 0, N1: 0 };
  const sentenceOrigins = { tatoeba: 0, redactada: 0 };
  const finalItemIds = new Set(finalItems.map((i) => i.id));
  const finalPromotedMeta = promotedItemsRaw.filter((r) => finalItemIds.has(r.item.id));

  for (const r of finalPromotedMeta) {
    promotedByStage[r.item.stage] += 1;
    sentenceOrigins[r.item.sentenceOrigin] = (sentenceOrigins[r.item.sentenceOrigin] ?? 0) + 1;
    if (r.poolBand && promotedPoolByBand[r.poolBand] !== undefined) {
      promotedPoolByBand[r.poolBand] += 1;
    }
  }

  // Build compoundExamplesByKanji for ALL 2,501 kanji in the live catalog
  const catalogCompoundsByKanji = new Map<string, Array<Record<string, any>>>();
  const promotedCompoundsByKanji = new Map<string, Array<Record<string, any>>>();

  for (const w of existingCatalogWords) {
    if (w.jp.length < 2) continue;
    const seen = new Set<string>();
    for (const ch of w.jp) {
      if (!HAN_CHAR_RE.test(ch) || seen.has(ch)) continue;
      seen.add(ch);
      const list = catalogCompoundsByKanji.get(ch) ?? [];
      if (list.length < 3) {
        list.push({ word: w.jp, reading: w.reading, itemId: w.id, source: 'catalog' });
        catalogCompoundsByKanji.set(ch, list);
      }
    }
  }

  for (const it of finalItems) {
    if (it.jp.length < 2) continue;
    const seen = new Set<string>();
    for (const ch of it.jp) {
      if (!HAN_CHAR_RE.test(ch) || seen.has(ch)) continue;
      seen.add(ch);
      const list = promotedCompoundsByKanji.get(ch) ?? [];
      if (list.length < 3) {
        list.push({ word: it.jp, reading: it.reading, itemId: it.id, source: 'promoted' });
        promotedCompoundsByKanji.set(ch, list);
      }
    }
  }

  let withCatalogCompound = 0;
  let withPromotedCompoundGain = 0;
  let withPoolCandidateOnly = 0;
  let withoutAnyCompound = 0;
  const compoundExamplesByKanji: Record<string, Array<Record<string, any>>> = {};

  for (const k of [...existingKanjiItems].sort((a, b) => (a.kanjiFreqRank ?? 9999) - (b.kanjiFreqRank ?? 9999))) {
    const ch = k.jp;
    const catList = catalogCompoundsByKanji.get(ch) ?? [];
    const promoList = promotedCompoundsByKanji.get(ch) ?? [];
    const poolList = poolCompoundsByKanji.get(ch) ?? [];

    if (catList.length > 0) {
      withCatalogCompound += 1;
      const merged = [...promoList.slice(0, 1), ...catList].slice(0, 3);
      compoundExamplesByKanji[ch] = merged;
    } else if (promoList.length > 0) {
      withPromotedCompoundGain += 1;
      compoundExamplesByKanji[ch] = promoList.slice(0, 3);
    } else if (poolList.length > 0) {
      withPoolCandidateOnly += 1;
      compoundExamplesByKanji[ch] = poolList.slice(0, 3);
    } else {
      withoutAnyCompound += 1;
    }
  }

  const awaitingSpanishJmdictByBand = {
    N4: Math.max(0, poolCountsByBand.N4 - existingPoolInCatalogByBand.N4 - promotedPoolByBand.N4),
    N3: Math.max(0, poolCountsByBand.N3 - existingPoolInCatalogByBand.N3 - promotedPoolByBand.N3),
    N2: Math.max(0, poolCountsByBand.N2 - existingPoolInCatalogByBand.N2 - promotedPoolByBand.N2),
    N1: Math.max(0, poolCountsByBand.N1 - existingPoolInCatalogByBand.N1 - promotedPoolByBand.N1)
  };

  const payload = {
    schema: SCHEMA_VERSION,
    batchId: BATCH_ID,
    sources: [
      { id: 'lexicon-pool', path: 'src/content/lexicon-pool.generated.json' },
      { id: 'lexicon-domains', path: 'src/content/lexicon/*.json', fileCount: lexFiles.length },
      { id: 'vocab-n1-jmdict', path: 'docs/material/vocab-n1-jmdict.json' },
      { id: 'tatoeba-jpn-spa', path: 'docs/material/oraciones/tatoeba-jpn-spa.tsv', license: 'CC BY 2.0 FR' }
    ],
    policy: {
      zeroInventedGlosses: true,
      zeroFakeAudioAssetIds: true,
      defaultReviewStatus: 'sin revisar',
      lessonSizeRange: [MIN_LESSON_SIZE, MAX_LESSON_SIZE]
    },
    counts: {
      promotedItems: finalItems.length,
      promotedLessons: finalLessons.length,
      promotedByStage,
      promotedPoolByBand,
      sentenceOrigins,
      disambiguatedCues: disambiguatedCount,
      poolCandidatesTotal: poolCountsByBand,
      poolAlreadyInCatalogByBand: existingPoolInCatalogByBand,
      awaitingSpanishJmdictByBand,
      deferred: {
        alreadyInCatalog: deferred.alreadyInCatalog,
        invalidGloss: deferred.invalidGloss.length,
        noSentence: deferred.noSentence.length,
        ambiguousCue: deferred.ambiguousCue.length,
        copyViolation: deferred.copyViolation.length,
        insufficientLessonGroup: deferred.insufficientLessonGroup.length
      }
    },
    compoundCoverage: {
      totalKanji: existingKanjiItems.length,
      withCatalogCompound,
      withPromotedCompoundGain,
      withCatalogOrPromotedCompound: withCatalogCompound + withPromotedCompoundGain,
      withPoolCandidateOnly,
      withoutAnyCompound
    },
    deferredSamples: {
      ambiguousCue: deferred.ambiguousCue.slice(0, 15),
      noSentence: deferred.noSentence.slice(0, 15),
      insufficientLessonGroup: deferred.insufficientLessonGroup.slice(0, 15),
      invalidGloss: deferred.invalidGloss.slice(0, 15),
      copyViolation: deferred.copyViolation.slice(0, 15)
    },
    items: finalItems,
    lessons: finalLessons,
    compoundExamplesByKanji
  };

  return payload;
}

function assertPayloadInvariants(payload) {
  assert.equal(payload.schema, SCHEMA_VERSION, 'Schema inesperado.');
  const seenIds = new Set<string>();
  const seenPairs = new Set<string>();

  for (const it of payload.items) {
    assert.ok(!seenIds.has(it.id), `ID duplicado en promoted-lexicon: ${it.id}`);
    seenIds.add(it.id);
    const pair = `${it.jp}||${it.reading}`;
    assert.ok(!seenPairs.has(pair), `Par (jp, reading) duplicado en promoted-lexicon: ${pair}`);
    seenPairs.add(pair);
    assert.ok(it.contextSentence && it.contextSentence.trim().length > 0, `contextSentence vacío en ${it.id}`);
    assert.ok(it.contextTranslation && it.contextTranslation.trim().length > 0, `contextTranslation vacío en ${it.id}`);
    assert.equal(it.audioAssetId, undefined, `No debe existir audioAssetId inventado en ${it.id}`);
    assert.equal(it.audioOrigin, 'ninguno', `audioOrigin debe ser 'ninguno' en ${it.id}`);
    assert.equal(it.glossReviewStatus, 'sin revisar', `glossReviewStatus debe ser 'sin revisar' en ${it.id}`);
    assert.ok(isValidSpanishGloss(it.meaning), `Glosa inválida en ${it.id}: ${it.meaning}`);
    assert.ok(!HANGUL_RE.test(`${it.jp} ${it.reading} ${it.meaning} ${it.contextSentence}`), `Hangul detectado en ${it.id}`);
    if (it.kanjiExposure) {
      assert.equal([...it.kanjiExposure.char].length, 1, `kanjiExposure.char debe tener 1 carácter en ${it.id}`);
    }
  }

  const seenLessons = new Set<string>();
  for (const l of payload.lessons) {
    assert.ok(!seenLessons.has(l.id), `Lección duplicada: ${l.id}`);
    seenLessons.add(l.id);
    assert.ok(
      l.itemIds.length >= MIN_LESSON_SIZE && l.itemIds.length <= MAX_LESSON_SIZE,
      `Lección ${l.id} fuera de rango ${MIN_LESSON_SIZE}–${MAX_LESSON_SIZE}: ${l.itemIds.length}`
    );
    for (const id of l.itemIds) {
      assert.ok(seenIds.has(id), `Lección ${l.id} referencia ítem ausente: ${id}`);
    }
  }
}

function main() {
  const { mode } = parseArgs(process.argv.slice(2));
  const payload = buildPromotionPlan();
  assertPayloadInvariants(payload);
  const serialized = `${JSON.stringify(payload, null, 2)}\n`;

  const c = payload.counts;
  const kc = payload.compoundCoverage;
  const summaryLines = [
    `[promote-lexicon-pool] modo=${mode}`,
    `  Promovidos: ${c.promotedItems} ítems en ${c.promotedLessons} lecciones (4–8 ítems/lección)`,
    `  Por etapa: N5=${c.promotedByStage.N5}, N4=${c.promotedByStage.N4}, N3=${c.promotedByStage.N3}, N2=${c.promotedByStage.N2}, N1=${c.promotedByStage.N1}`,
    `  Pool JMdict cubierto (promovidos): N4=${c.promotedPoolByBand.N4}, N3=${c.promotedPoolByBand.N3}, N2=${c.promotedPoolByBand.N2}, N1=${c.promotedPoolByBand.N1}`,
    `  Awaiting Spanish JMdict XML: N4=${c.awaitingSpanishJmdictByBand.N4}, N3=${c.awaitingSpanishJmdictByBand.N3}, N2=${c.awaitingSpanishJmdictByBand.N2}, N1=${c.awaitingSpanishJmdictByBand.N1}`,
    `  Oraciones: tatoeba=${c.sentenceOrigins.tatoeba}, redactada=${c.sentenceOrigins.redactada}`,
    `  Pistas desambiguadas: ${c.disambiguatedCues}`,
    `  Diferidos: alreadyInCatalog=${c.deferred.alreadyInCatalog}, ambiguousCue=${c.deferred.ambiguousCue}, noSentence=${c.deferred.noSentence}, invalidGloss=${c.deferred.invalidGloss}, copyViolation=${c.deferred.copyViolation}, insufficientLessonGroup=${c.deferred.insufficientLessonGroup}`,
    `  Compuestos kanji (${kc.totalKanji} total): catalogo=${kc.withCatalogCompound}, +gananciaPromovidos=${kc.withPromotedCompoundGain}, soloPool=${kc.withPoolCandidateOnly}, sinCompuesto=${kc.withoutAnyCompound}`
  ];

  if (mode === 'check') {
    assert.ok(fs.existsSync(OUTPUT_PATH), `Falta ${path.relative(ROOT, OUTPUT_PATH)}. Ejecuta --apply.`);
    const current = fs.readFileSync(OUTPUT_PATH, 'utf8');
    assert.equal(current, serialized, `${path.relative(ROOT, OUTPUT_PATH)} está desactualizado. Ejecuta --apply.`);
    console.log(summaryLines.join('\n'));
    console.log('[promote-lexicon-pool] CHECK OK (determinista y válido).');
    return;
  }

  if (mode === 'apply') {
    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, serialized, 'utf8');
    console.log(summaryLines.join('\n'));
    console.log(`[promote-lexicon-pool] APPLY OK → ${path.relative(ROOT, OUTPUT_PATH)} (${Buffer.byteLength(serialized)} bytes)`);
    return;
  }

  console.log(summaryLines.join('\n'));
  console.log('[promote-lexicon-pool] DRY-RUN OK (sin escribir archivos).');
}

main();
