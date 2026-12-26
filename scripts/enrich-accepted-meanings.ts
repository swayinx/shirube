#!/usr/bin/env node
/**
 * Enriquece significados aceptados en español (P6) exclusivamente a partir de
 * fuentes locales existentes del repositorio (sin inventar sinónimos):
 *   1. src/generated/completeness-batches.json (word, kanji, phrase)
 *   2. src/course/real-frequency-data.json
 *   3. src/content/lexicon/*.json
 *   4. Opcional: --jmdict <ruta-xml> para incorporar <gloss xml:lang="spa">
 *
 * Uso:
 *   node scripts/enrich-accepted-meanings.ts [--jmdict <ruta>] [--check]
 *
 * Salida determinista (sin timestamp dinámico):
 *   src/content/accepted-meanings.generated.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPLETENESS_PATH = path.join(ROOT, 'src/generated/completeness-batches.json');
const REAL_FREQ_PATH = path.join(ROOT, 'src/course/real-frequency-data.json');
const LEXICON_DIR = path.join(ROOT, 'src/content/lexicon');
const OUTPUT_PATH = path.join(ROOT, 'src/content/accepted-meanings.generated.json');
const SCHEMA_VERSION = 'shirube-accepted-meanings-v1';

const INCLUDED_BATCH_KINDS = new Set(['word', 'kanji', 'phrase']);
const JP_CHAR_RE = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf]/;

function parseArgs(argv) {
  let checkOnly = false;
  let jmdictPath: string | null = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      checkOnly = true;
    } else if (arg === '--jmdict') {
      const next = argv[i + 1];
      if (!next) {
        throw new Error('Falta la ruta XML tras --jmdict.');
      }
      jmdictPath = path.resolve(process.cwd(), next);
      i += 1;
    } else if (arg.startsWith('--jmdict=')) {
      jmdictPath = path.resolve(process.cwd(), arg.slice('--jmdict='.length));
    } else {
      throw new Error(`Argumento no reconocido: ${arg}`);
    }
  }

  return { checkOnly, jmdictPath };
}

function normalizeForDedup(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[¡!¿?.,;:«»"'()[\]/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeXmlEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function expandGenderedSlash(token) {
  const trimmed = token.trim();
  const match = trimmed.match(/^([a-záéíóúüñA-ZÁÉÍÓÚÜÑ]+)\/([aoAO])$/);
  if (!match) return null;
  const stem = match[1];
  const alt = match[2].toLowerCase();
  const last = stem[stem.length - 1]?.toLowerCase();
  if ((last === 'o' && alt === 'a') || (last === 'a' && alt === 'o')) {
    return [stem, `${stem.slice(0, -1)}${alt}`];
  }
  return [stem];
}

function splitOutsideParens(input, delimiters) {
  const parts: string[] = [];
  let current = '';
  let depth = 0;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '(' || ch === '[') {
      depth += 1;
      current += ch;
    } else if (ch === ')' || ch === ']') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (depth === 0 && delimiters.has(ch)) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

const PRIMARY_DELIMITERS = new Set([';', ',']);
const SLASH_DELIMITERS = new Set(['/']);

function stripParentheticals(raw) {
  return String(raw ?? '')
    .replace(/[«»]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\([^)]*$/g, '')
    .replace(/\[[^\]]*$/g, '')
    .replace(/[()[\]]/g, '');
}

function sanitizeSingleGloss(raw) {
  let s = stripParentheticals(raw)
    .replace(/\s+/g, ' ')
    .trim();

  s = s.replace(/^kanji\s+/i, '').trim();
  s = s.replace(/^[\s.,;:¡!¿?'"—–-]+|[\s.,;:¡!¿?'"—–-]+$/g, '').trim();
  s = s.replace(/\//g, ' ').replace(/\s+/g, ' ').trim();

  if (!s) return '';
  if (JP_CHAR_RE.test(s)) return '';
  if (s.length < 2 && !/^\d$/.test(s)) return '';
  return s;
}

/**
 * Extrae glosas limpias desde un significado compuesto (separadores `/`, `;`, `,`)
 * respetando paréntesis/corchetes y preservando formas flexionadas como `niño/a` → `niño`, `niña`.
 */
function extractGlosses(raw, { allowWholeSlash = false } = {}) {
  const input = stripParentheticals(raw)
    .replace(/^kanji\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!input) return [];

  const results: string[] = [];
  const primaryParts = splitOutsideParens(input, PRIMARY_DELIMITERS);

  for (const part of primaryParts) {
    const trimmedPart = part.trim();
    if (!trimmedPart) continue;

    if (trimmedPart.includes('/')) {
      const gendered = expandGenderedSlash(trimmedPart);
      if (gendered) {
        for (const form of gendered) {
          const clean = sanitizeSingleGloss(form);
          if (clean) results.push(clean);
        }
        continue;
      }
      const slashParts = splitOutsideParens(trimmedPart, SLASH_DELIMITERS);
      for (const sp of slashParts) {
        const subGendered = expandGenderedSlash(sp);
        if (subGendered) {
          for (const form of subGendered) {
            const clean = sanitizeSingleGloss(form);
            if (clean) results.push(clean);
          }
        } else {
          const clean = sanitizeSingleGloss(sp);
          if (clean) results.push(clean);
        }
      }
      if (allowWholeSlash && slashParts.length > 1) {
        const cleanWhole = sanitizeSingleGloss(trimmedPart.replace(/\//g, ', '));
        if (cleanWhole) results.push(cleanWhole);
      }
    } else {
      const clean = sanitizeSingleGloss(trimmedPart);
      if (clean) results.push(clean);
    }
  }

  return results;
}

function createRecord() {
  return {
    meanings: new Map(), // normalized -> display string
    reviewedNorms: new Set(),
    origins: new Set(),
    baseCount: 0
  };
}

function addGlossesToRecord(record, glosses, origin, isReviewedSource, isBase = false) {
  let added = false;
  for (const gloss of glosses) {
    const norm = normalizeForDedup(gloss);
    if (!norm) continue;
    if (!record.meanings.has(norm)) {
      record.meanings.set(norm, gloss);
      added = true;
    }
    if (isReviewedSource) {
      record.reviewedNorms.add(norm);
    }
  }
  if (added || record.meanings.size > 0) {
    if (origin && added) record.origins.add(origin);
    else if (origin && isReviewedSource && glosses.some((g) => record.reviewedNorms.has(normalizeForDedup(g)))) {
      record.origins.add(origin);
    }
  }
  if (isBase) {
    record.baseCount = record.meanings.size;
  }
}

function parseJmdictXml(xmlPath) {
  if (!fs.existsSync(xmlPath)) {
    throw new Error(`No se encontró el archivo JMdict XML: ${xmlPath}`);
  }
  const xml = fs.readFileSync(xmlPath, 'utf8');
  const bySeq = new Map<string, string[]>();
  const byJpReading = new Map<string, string[]>();

  const entryRe = /<entry>([\s\S]*?)<\/entry>/g;
  const seqRe = /<ent_seq>(\d+)<\/ent_seq>/;
  const kebRe = /<keb>([^<]+)<\/keb>/g;
  const rebRe = /<reb>([^<]+)<\/reb>/g;
  const glossSpaRe = /<gloss[^>]*xml:lang="spa"[^>]*>([^<]+)<\/gloss>/g;

  let match;
  while ((match = entryRe.exec(xml)) !== null) {
    const body = match[1];
    const glosses: string[] = [];
    let gm;
    glossSpaRe.lastIndex = 0;
    while ((gm = glossSpaRe.exec(body)) !== null) {
      const text = decodeXmlEntities(gm[1]).trim();
      if (text) glosses.push(text);
    }
    if (glosses.length === 0) continue;

    const seqMatch = body.match(seqRe);
    if (seqMatch) {
      bySeq.set(seqMatch[1], glosses);
    }

    const kebs: string[] = [];
    const rebs: string[] = [];
    let m;
    kebRe.lastIndex = 0;
    while ((m = kebRe.exec(body)) !== null) kebs.push(decodeXmlEntities(m[1]).trim());
    rebRe.lastIndex = 0;
    while ((m = rebRe.exec(body)) !== null) rebs.push(decodeXmlEntities(m[1]).trim());

    for (const reb of rebs) {
      if (kebs.length === 0) {
        const key = `${reb}||${reb}`;
        if (!byJpReading.has(key)) byJpReading.set(key, []);
        byJpReading.get(key)?.push(...glosses);
      } else {
        for (const keb of kebs) {
          const key = `${keb}||${reb}`;
          if (!byJpReading.has(key)) byJpReading.set(key, []);
          byJpReading.get(key)?.push(...glosses);
        }
      }
    }
  }

  return { bySeq, byJpReading };
}

function buildAcceptedMeaningsPayload({ jmdictPath = null as string | null } = {}) {
  const cb = JSON.parse(fs.readFileSync(COMPLETENESS_PATH, 'utf8'));
  const rf = JSON.parse(fs.readFileSync(REAL_FREQ_PATH, 'utf8'));

  const records = new Map<string, Record<string, any>>(); // itemId -> record
  const wordIdByJmdict = new Map<string, string[]>(); // jmdictId string -> itemId[]
  const itemIdsByJpReading = new Map<string, string[]>(); // jp||reading -> itemId[]
  const kanjiIdsByChar = new Map<string, string[]>(); // char -> itemId[]

  const pushIndex = (map, key, val) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    const list = map.get(key);
    if (!list.includes(val)) list.push(val);
  };

  let cbMultiBefore = 0;
  let cbTotalItems = 0;

  // 1) Base: src/generated/completeness-batches.json (word, kanji, phrase)
  for (const item of cb.items ?? []) {
    if (!INCLUDED_BATCH_KINDS.has(item.kind)) continue;
    cbTotalItems += 1;

    const record = createRecord();
    const glosses = extractGlosses(item.meaning);
    const isReviewed = item.glossReviewStatus === 'revisado-fuente';
    const origin = `completeness-batches:${item.glossOrigin || 'desconocido'}`;
    addGlossesToRecord(record, glosses, origin, isReviewed, true);

    if (record.meanings.size > 1) {
      cbMultiBefore += 1;
    }

    records.set(item.id, record);

    const jmMatch = String(item.id).match(/^word-(\d+)$/);
    if (jmMatch) {
      pushIndex(wordIdByJmdict, jmMatch[1], item.id);
    }
    if (item.kind !== 'kanji' && item.jp && item.reading) {
      pushIndex(itemIdsByJpReading, `${item.jp}||${item.reading}`, item.id);
    }
    if (item.kind === 'kanji' && item.jp) {
      pushIndex(kanjiIdsByChar, item.jp, item.id);
    }
  }

  // 2) Enriquecer desde src/course/real-frequency-data.json
  const rfWords = [
    ...(rf.nf01Sample ?? []),
    ...(rf.nf02Sample ?? []),
    ...(rf.allCommonWordKeys ?? [])
  ];
  for (const w of rfWords) {
    const targets = new Set<string>();
    if (w.jmdictId != null) {
      for (const id of wordIdByJmdict.get(String(w.jmdictId)) ?? []) targets.add(id);
    }
    if (w.jp && w.reading) {
      for (const id of itemIdsByJpReading.get(`${w.jp}||${w.reading}`) ?? []) targets.add(id);
    }
    if (targets.size === 0) continue;

    const glosses = extractGlosses(w.meaningEs);
    const isReviewed = w.reviewStatus === 'revisado-fuente';
    const origin = `real-frequency-data:${w.glossSource || 'allCommonWordKeys'}`;
    for (const id of targets) {
      addGlossesToRecord(records.get(id), glosses, origin, isReviewed, false);
    }
  }

  const rfKanji = [
    ...(rf.kanjiFreqSample1to500 ?? []),
    ...(rf.kanjiFreqSample501to1000 ?? []),
    ...(rf.kanjiFreqSample1001to2500 ?? [])
  ];
  for (const k of rfKanji) {
    const targets = kanjiIdsByChar.get(k.char) ?? [];
    if (targets.length === 0) continue;
    const glosses = extractGlosses(k.meaningEs);
    const isReviewed = k.reviewStatus === 'revisado-fuente';
    const origin = `real-frequency-data:${k.glossSource || 'kanjiFreqSample'}`;
    for (const id of targets) {
      addGlossesToRecord(records.get(id), glosses, origin, isReviewed, false);
    }
  }

  // 3) Enriquecer e incorporar desde src/content/lexicon/*.json
  const lexFiles = fs
    .readdirSync(LEXICON_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  let lexMultiBefore = 0;
  let lexUniqueAdded = 0;
  let lexMatchedToCb = 0;

  for (const file of lexFiles) {
    const data = JSON.parse(fs.readFileSync(path.join(LEXICON_DIR, file), 'utf8'));
    const domainId = data.domainId || file.replace(/\.json$/, '');
    const origin = `lexicon:${domainId}`;

    for (const entry of data.entries ?? []) {
      const isReviewed = entry.review?.status === 'revisado-fuente';
      const rawCandidates = [
        ...(Array.isArray(entry.acceptedMeaningsEs) ? entry.acceptedMeaningsEs : []),
        entry.meaningEs
      ].filter(Boolean);

      const glosses: string[] = [];
      for (const raw of rawCandidates) {
        glosses.push(...extractGlosses(raw));
      }
      if (glosses.length === 0) continue;

      const targets = new Set<string>();
      const jmRes = entry.lexicalResolution?.jmdictId;
      if (jmRes != null) {
        for (const id of wordIdByJmdict.get(String(jmRes)) ?? []) targets.add(id);
      }
      const srcMatch = String(entry.source?.lexicon ?? '').match(/^JMdict:(\d+)$/);
      if (srcMatch) {
        for (const id of wordIdByJmdict.get(srcMatch[1]) ?? []) targets.add(id);
      }
      if (entry.lemma && entry.reading) {
        for (const id of itemIdsByJpReading.get(`${entry.lemma}||${entry.reading}`) ?? []) {
          targets.add(id);
        }
      }

      if (targets.size > 0) {
        lexMatchedToCb += 1;
        for (const id of targets) {
          addGlossesToRecord(records.get(id), glosses, origin, isReviewed, false);
        }
      } else if (!entry.reusesCanonicalItemId && entry.id) {
        if (!records.has(entry.id)) {
          const rec = createRecord();
          addGlossesToRecord(rec, glosses, origin, isReviewed, true);
          if (rec.meanings.size > 0) {
            records.set(entry.id, rec);
            lexUniqueAdded += 1;
            if (rec.meanings.size > 1) lexMultiBefore += 1;
          }
        } else {
          addGlossesToRecord(records.get(entry.id), glosses, origin, isReviewed, false);
        }
      }
    }
  }

  // 4) Opcional: JMdict XML externo (--jmdict <ruta>)
  let jmdictMatches = 0;
  if (jmdictPath) {
    const jmdict = parseJmdictXml(jmdictPath);
    for (const item of cb.items ?? []) {
      if (!INCLUDED_BATCH_KINDS.has(item.kind)) continue;
      const rec = records.get(item.id);
      if (!rec) continue;

      let matchedGlosses: string[] | null = null;
      const jmMatch = String(item.id).match(/^word-(\d+)$/);
      if (jmMatch && jmdict.bySeq.has(jmMatch[1])) {
        matchedGlosses = jmdict.bySeq.get(jmMatch[1]) ?? null;
      } else if (item.jp && item.reading) {
        matchedGlosses = jmdict.byJpReading.get(`${item.jp}||${item.reading}`) ?? null;
      }

      if (matchedGlosses && matchedGlosses.length > 0) {
        const clean = matchedGlosses.flatMap((g) => extractGlosses(g));
        if (clean.length > 0) {
          // JMdict XML no incluye bandera editorial de revisión; no promociona a 'revisado-fuente'
          addGlossesToRecord(rec, clean, 'jmdict-xml-spa', false, false);
          jmdictMatches += 1;
        }
      }
    }
  }

  // Construcción determinista ordenada por itemId
  const sortedIds = Array.from(records.keys()).sort((a, b) => a.localeCompare(b));
  const entries: Record<string, any> = {};
  let multiAfter = 0;
  let reviewedCount = 0;
  let unreviewedCount = 0;
  let cbMultiAfter = 0;
  let cbEnrichedItems = 0;

  const cbIdSet = new Set(
    (cb.items ?? []).filter((i) => INCLUDED_BATCH_KINDS.has(i.kind)).map((i) => i.id)
  );

  for (const id of sortedIds) {
    const rec = records.get(id);
    if (!rec || rec.meanings.size === 0) continue;

    const acceptedMeanings = Array.from(rec.meanings.values());
    const origin = Array.from(rec.origins).sort((a, b) => String(a).localeCompare(String(b)));
    const allReviewed = Array.from(rec.meanings.keys()).every((norm) =>
      rec.reviewedNorms.has(norm)
    );
    const reviewStatus = allReviewed ? 'revisado-fuente' : 'sin revisar';

    entries[id] = {
      acceptedMeanings,
      origin,
      reviewStatus
    };

    if (acceptedMeanings.length > 1) {
      multiAfter += 1;
      if (cbIdSet.has(id)) cbMultiAfter += 1;
    }
    if (cbIdSet.has(id) && acceptedMeanings.length > rec.baseCount) {
      cbEnrichedItems += 1;
    }
    if (reviewStatus === 'revisado-fuente') reviewedCount += 1;
    else unreviewedCount += 1;
  }

  const payload = {
    schema: SCHEMA_VERSION,
    itemCount: Object.keys(entries).length,
    entries
  };

  return {
    payload,
    stats: {
      cbTotalItems,
      cbMultiBefore,
      cbMultiAfter,
      cbEnrichedItems,
      lexMatchedToCb,
      lexUniqueAdded,
      lexMultiBefore,
      jmdictMatches,
      totalItems: payload.itemCount,
      multiAfter,
      reviewedCount,
      unreviewedCount
    }
  };
}

function formatStats(stats) {
  return [
    `Ítems totales: ${stats.totalItems} (CB: ${stats.cbTotalItems}, lexicon únicos añadidos: ${stats.lexUniqueAdded})`,
    `Glosas múltiples en CB: antes=${stats.cbMultiBefore} → después=${stats.cbMultiAfter} (${stats.cbEnrichedItems} ítems CB enriquecidos con variantes nuevas)`,
    `Glosas múltiples totales: antes=${stats.cbMultiBefore + stats.lexMultiBefore} → después=${stats.multiAfter}`,
    `Cruces lexicon→CB: ${stats.lexMatchedToCb}${stats.jmdictMatches > 0 ? ` | JMdict XML: ${stats.jmdictMatches}` : ''}`,
    `Estado de revisión: revisado-fuente=${stats.reviewedCount}, sin revisar=${stats.unreviewedCount}`
  ].join('\n');
}

function hasUnbalancedParens(text) {
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth < 0) return true;
    }
  }
  return depth !== 0;
}

function main() {
  const { checkOnly, jmdictPath } = parseArgs(process.argv.slice(2));
  const { payload, stats } = buildAcceptedMeaningsPayload({ jmdictPath });
  const serialized = `${JSON.stringify(payload, null, 2)}\n`;

  if (checkOnly) {
    if (!fs.existsSync(OUTPUT_PATH)) {
      console.error(`FALLÓ --check: no existe ${path.relative(ROOT, OUTPUT_PATH)}.`);
      process.exit(1);
    }
    const existing = fs.readFileSync(OUTPUT_PATH, 'utf8');
    let parsedExistingCheck: Record<string, any> | null = null;
    try {
      parsedExistingCheck = JSON.parse(existing);
    } catch {
      parsedExistingCheck = null;
    }
    if (parsedExistingCheck?.entries) {
      const unbalanced: string[] = [];
      for (const [k, rawV] of Object.entries(parsedExistingCheck.entries)) {
        const v = rawV as Record<string, any> | undefined;
        if ((v?.acceptedMeanings ?? []).some((m) => hasUnbalancedParens(String(m)))) {
          unbalanced.push(k);
        }
      }
      if (unbalanced.length > 0) {
        console.error(
          `FALLÓ --check: ${unbalanced.length} entradas con paréntesis desbalanceados: ${unbalanced.slice(0, 10).join(', ')}`
        );
        process.exit(1);
      }
    }
    if (existing !== serialized) {
      if (!jmdictPath) {
        let parsedExisting: Record<string, any> | null = null;
        try {
          parsedExisting = JSON.parse(existing);
        } catch {
          parsedExisting = null;
        }
        const hasJmdictOverlay =
          parsedExisting &&
          parsedExisting.entries &&
          (Object.values(parsedExisting.entries) as Array<Record<string, any>>).some(
            (e) =>
              Array.isArray(e?.origin) &&
              e.origin.some((o) => String(o).startsWith('jmdict'))
          );
        if (hasJmdictOverlay) {
          const baseKeys = Object.keys(payload.entries);
          const existingObj = parsedExisting;
          const sameSchema =
            existingObj &&
            existingObj.schema === payload.schema &&
            existingObj.itemCount === payload.itemCount &&
            Object.keys(existingObj.entries).length === baseKeys.length;
          let missingBaseGloss = 0;
          let promotedJmdict = 0;
          for (const key of baseKeys) {
            const existingEntry = existingObj?.entries[key];
            const baseEntry = payload.entries[key];
            if (!existingEntry) {
              missingBaseGloss += 1;
              continue;
            }
            const existingNorm = new Set(
              (existingEntry.acceptedMeanings ?? []).map(normalizeForDedup)
            );
            for (const m of baseEntry.acceptedMeanings) {
              if (!existingNorm.has(normalizeForDedup(m))) {
                missingBaseGloss += 1;
              }
            }
            const usesJmdict = (existingEntry.origin ?? []).some((o) =>
              String(o).startsWith('jmdict')
            );
            if (usesJmdict && existingEntry.reviewStatus === 'revisado-fuente') {
              promotedJmdict += 1;
            }
          }
          if (sameSchema && missingBaseGloss === 0 && promotedJmdict === 0) {
            const jmdictCount = (Object.values(existingObj?.entries ?? {}) as Array<Record<string, any>>).filter((e) =>
              (e.origin ?? []).some((o) => String(o).startsWith('jmdict'))
            ).length;
            console.log(
              `OK --check: ${path.relative(ROOT, OUTPUT_PATH)} preserva toda la base local e incluye overlay JMdict (${jmdictCount} ítems en 'sin revisar').`
            );
            console.log(formatStats(stats));
            return;
          }
        }
      }
      console.error(
        `FALLÓ --check: ${path.relative(ROOT, OUTPUT_PATH)} está desactualizado o no coincide de forma determinista.`
      );
      console.error(formatStats(stats));
      process.exit(1);
    }
    console.log(`OK --check: ${path.relative(ROOT, OUTPUT_PATH)} está vigente y es determinista.`);
    console.log(formatStats(stats));
    return;
  }

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, serialized, 'utf8');
  console.log(`Generado ${path.relative(ROOT, OUTPUT_PATH)}.`);
  console.log(formatStats(stats));
}

main();
