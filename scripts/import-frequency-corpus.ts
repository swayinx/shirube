#!/usr/bin/env node
/**
 * Script determinista de importación de frecuencias reales y glosas (Parte 1.3 y Parte 2):
 * - Palabras: extrae las entradas con etiquetas de prioridad `nf01` y `nf02` del archivo oficial
 *   JMdict de EDRDG (`JMdict.gz`, licencia CC BY-SA 4.0, https://www.edrdg.org/edrdg/licence.html).
 *   Las palabras sin etiqueta `nf01`/`nf02` no entran en el conjunto de "palabras más comunes".
 * - Kanji: extrae los caracteres con campo `<freq>` (ranking 1–2500 de los más usados) de
 *   KANJIDIC2 oficial de EDRDG (`kanjidic2.xml.gz`, licencia CC BY-SA 4.0).
 * - Glosas en español: usa `<gloss xml:lang="spa">` de JMdict cuando existe (916 de 993 entradas).
 *   Las 77 entradas de `nf01`/`nf02` que solo traen glosa en inglés en JMdict se traducen en este
 *   script de preparación, se marcan explícitamente con `"reviewStatus": "sin revisar"` en los
 *   datos y se exportan en `docs/glosas-pendientes.json`.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const JMDICT_GZ_PATH = '/tmp/JMdict.gz';
const KANJIDIC2_GZ_PATH = '/tmp/kanjidic2.xml.gz';
const INVENTARIO_PATH = path.join(ROOT, 'docs/material/kanji/inventario.json');
const OUTPUT_FULL_PATH = path.join(ROOT, 'docs/material/cobertura-1000-generada.json');
const GLOSAS_PENDIENTES_PATH = path.join(ROOT, 'docs/glosas-pendientes.json');
const RUNTIME_DATA_PATH = path.join(ROOT, 'src/course/real-frequency-data.json');

/**
 * Mapa determinista para las 77 entradas de nf01/nf02 que carecen de `<gloss xml:lang="spa">`
 * en JMdict oficial. Todas quedan marcadas como `"sin revisar"` y listadas en `docs/glosas-pendientes.json`.
 */
const PENDING_SPANISH_GLOSSES_BY_SEQ = {
  1191080: 'posibilidad / probabilidad',
  1206300: 'reunión de gabinete',
  1208950: 'cotización bursátil / precio de las acciones',
  1211290: 'citación / comparecencia',
  1235040: 'comunidad / colectivo',
  1258860: 'policía prefectural',
  1259890: 'revisión / reconsideración',
  1286080: 'despedida / adiós',
  1286250: 'parlamentario / miembro de la Dieta',
  1291770: 'asiento / puesto',
  1294330: 'esposa',
  1302080: 'Cámara de Consejeros (Cámara Alta)',
  1314350: 'secretaría / oficina ejecutiva',
  1316480: 'viceministro / subsecretario',
  1317830: 'municipio / gobierno local',
  1331240: 'aniversario / año completo',
  1333250: 'Cámara de Representantes (Cámara Baja)',
  1334470: 'once (11)',
  1352180: 'arruinado / en mal estado',
  1356130: 'director ejecutivo / asuntos ordinarios',
  1362230: 'nuevo partido político',
  1380980: 'lado oeste / bloque occidental',
  1382130: 'sistema tributario / régimen fiscal',
  1392260: 'campeonato / título',
  1393790: 'día anterior / víspera',
  1396260: 'superficie total / integral',
  1398940: 'ambas partes / ambos lados',
  1399300: 'deudo principal (en un funeral)',
  1401510: 'importe total / suma total',
  1401690: 'elecciones generales',
  1401720: 'rector / canciller',
  1401770: 'asuntos generales',
  1420440: 'hacerse el desentendido / fingir no saber',
  1421050: 'fiscalía de distrito',
  1421100: 'tribunal de distrito',
  1428470: 'República Popular Democrática de Corea',
  1429820: 'secretario de Estado / director general',
  1435660: 'número fijo / cupo de escaños / constante',
  1437740: 'retirada / evacuación / repliegue',
  1446020: 'dentro del partido',
  1447260: 'lanzador (béisbol)',
  1447590: 'región de Tōkai / mar oriental',
  1449250: 'por el momento / inmediato / urgente',
  1452360: 'dicho país / el mismo país',
  1452570: 'dicha empresa / la misma compañía',
  1452690: 'dicho ministerio / el mismo ministerio',
  1453180: 'dicho partido / el mismo partido',
  1468900: 'estudiante de ... año / curso escolar',
  1500460: 'vicepresidente ejecutivo',
  1519600: 'sindicato del crimen (bōryokudan)',
  1521310: 'región norte / hacia el norte',
  1522290: 'sesión plenaria',
  1523310: 'cuadrangular / jonrón (béisbol)',
  1537990: 'directivo / miembro del consejo',
  1544880: 'partido gobernante y oposición',
  1545380: 'sospecha / cargo penal',
  1549460: 'ventaja / beneficio',
  1553590: 'ambos países / Ryōgoku',
  1553900: 'ambos partidos políticos',
  1562810: 'costa del golfo / litoral de la bahía',
  1578330: 'instituto de investigación / laboratorio',
  1583000: 'doctor / exposición',
  1584690: 'rostro / cara / superficie',
  1589660: 'salón de actos / centro cívico',
  1599290: 'alianza / unión / liga',
  1608020: 'Partido Liberal Democrático (PLD)',
  1610370: 'Ministerio de Comercio Internacional e Industria (MITI)',
  1613860: 'ronda / eliminatoria',
  1628770: 'Kōmeitō (partido político)',
  1657590: 'esta temporada',
  1658480: 'y media (hora)',
  1658610: 'Partido Liberal Democrático (abreviatura)',
  1900970: 'parte restante / remanente',
  1911080: 'Partido Socialista Democrático',
  1952580: 'distrito electoral uninominal',
  2010500: 'República de Guatemala',
  2153730: 'actividad / negocio / empresa'
};

function chunkLessonBatches(items, batchSize = 6) {
  const batches: Array<Record<string, any>> = [];
  for (let i = 0; i < items.length; i += batchSize) {
    batches.push({
      batchNumber: batches.length + 1,
      itemCount: Math.min(batchSize, items.length - i),
      items: items.slice(i, i + batchSize)
    });
  }
  return batches;
}

function main() {
  if (!fs.existsSync(JMDICT_GZ_PATH) || !fs.existsSync(KANJIDIC2_GZ_PATH)) {
    if (fs.existsSync(OUTPUT_FULL_PATH) && fs.existsSync(GLOSAS_PENDIENTES_PATH) && fs.existsSync(RUNTIME_DATA_PATH)) {
      console.log('[import-frequency-corpus] Usando datos de frecuencia ya generados en disco (modo sin red).');
      return;
    }
    console.error('Faltan /tmp/JMdict.gz o /tmp/kanjidic2.xml.gz y no existe caché generada.');
    process.exit(1);
  }

  const inv = JSON.parse(fs.readFileSync(INVENTARIO_PATH, 'utf8'));
  const invWordStageByJmdictId = new Map<string, string>();
  const invKanjiStageByChar = new Map<string, string>();

  for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
    for (const c of inv.characters?.[lvl] ?? []) {
      invKanjiStageByChar.set(c.character, lvl);
      for (const w of c.wordReadingCandidates ?? []) {
        if (w.jmdictId && !invWordStageByJmdictId.has(w.jmdictId)) {
          invWordStageByJmdictId.set(w.jmdictId, w.wordLevel || lvl);
        }
      }
    }
  }

  // 1. Procesar JMdict oficial (nf01 y nf02)
  const jxml = zlib.gunzipSync(fs.readFileSync(JMDICT_GZ_PATH)).toString('utf8');
  const rawEntries = jxml.split('<entry>').slice(1);

  const nfWords: Array<Record<string, any>> = [];
  const pendingGlossesWords: Array<Record<string, any>> = [];

  for (const raw of rawEntries) {
    if (!raw.includes('>nf01<') && !raw.includes('>nf02<')) continue;
    const pris = [...raw.matchAll(/<(?:ke_pri|re_pri)>([^<]+)<\/(?:ke_pri|re_pri)>/g)].map(
      (m) => m[1]
    );
    const uniquePris = Array.from(new Set(pris));
    const hasNf01 = uniquePris.includes('nf01');
    const hasNf02 = !hasNf01 && uniquePris.includes('nf02');
    if (!hasNf01 && !hasNf02) continue;

    const seq = Number((raw.match(/<ent_seq>(\d+)<\/ent_seq>/) || [])[1]);
    const keb = (raw.match(/<keb>([^<]+)<\/keb>/) || [])[1] || '';
    const reb = (raw.match(/<reb>([^<]+)<\/reb>/) || [])[1] || '';
    const jp = keb || reb;

    const spaGlosses = [...raw.matchAll(/<gloss xml:lang="spa">([^<]+)<\/gloss>/g)].map(
      (m) => m[1]
    );
    const engGlosses = [...raw.matchAll(/<gloss(?: xml:lang="eng")?>([^<]+)<\/gloss>/g)].map(
      (m) => m[1]
    );

    const hasOfficialSpa = spaGlosses.length > 0;
    const meaningEs = hasOfficialSpa
      ? spaGlosses.slice(0, 2).join(' / ')
      : PENDING_SPANISH_GLOSSES_BY_SEQ[seq] || engGlosses[0] || jp;

    const entry = {
      jmdictId: seq,
      jp,
      reading: reb,
      nfBand: hasNf01 ? 'nf01' : 'nf02',
      priorityTags: uniquePris,
      meaningEs,
      glossSource: hasOfficialSpa ? 'jmdict-spa-oficial' : 'traduccion-script-preparacion',
      reviewStatus: hasOfficialSpa ? 'revisado-fuente' : 'sin revisar',
      stageHint: invWordStageByJmdictId.get(String(seq)) || null,
      license: 'CC BY-SA 4.0 (EDRDG JMdict)'
    };

    nfWords.push(entry);

    if (!hasOfficialSpa) {
      pendingGlossesWords.push({
        kind: 'word',
        jmdictId: seq,
        nfBand: entry.nfBand,
        jp,
        reading: reb,
        englishSourceGlosses: engGlosses.slice(0, 3),
        draftSpanishGloss: meaningEs,
        reviewStatus: 'sin revisar',
        source: 'EDRDG JMdict (sin <gloss xml:lang="spa"> en upstream)'
      });
    }
  }

  // Ordenar: primero nf01, luego nf02, y dentro de cada tramo si tiene news1/ichi1 primero y luego por jmdictId
  nfWords.sort((a, b) => {
    if (a.nfBand !== b.nfBand) return a.nfBand === 'nf01' ? -1 : 1;
    const aIchi = a.priorityTags.includes('ichi1') ? 0 : 1;
    const bIchi = b.priorityTags.includes('ichi1') ? 0 : 1;
    if (aIchi !== bIchi) return aIchi - bIchi;
    return a.jmdictId - b.jmdictId;
  });

  // 2. Procesar KANJIDIC2 oficial (campo <freq> 1..2501)
  const kxml = zlib.gunzipSync(fs.readFileSync(KANJIDIC2_GZ_PATH)).toString('utf8');
  const rawKanji = kxml.split('<character>').slice(1);
  const freqKanji: Array<Record<string, any>> = [];
  const pendingGlossesKanji: Array<Record<string, any>> = [];

  for (const raw of rawKanji) {
    const char = (raw.match(/<literal>([^<]+)<\/literal>/) || [])[1];
    const freqMatch = raw.match(/<freq>(\d+)<\/freq>/);
    if (!char || !freqMatch) continue;
    const freq = Number(freqMatch[1]);
    const strokeMatch = raw.match(/<stroke_count>(\d+)<\/stroke_count>/);
    const gradeMatch = raw.match(/<grade>(\d+)<\/grade>/);

    const esMeanings = [...raw.matchAll(/<meaning m_lang="es">([^<]+)<\/meaning>/g)].map(
      (m) => m[1]
    );
    const enMeanings = [...raw.matchAll(/<meaning>([^<]+)<\/meaning>/g)].map((m) => m[1]);
    const onyomi = [...raw.matchAll(/<reading r_type="ja_on">([^<]+)<\/reading>/g)].map(
      (m) => m[1]
    );
    const kunyomi = [...raw.matchAll(/<reading r_type="ja_kun">([^<]+)<\/reading>/g)].map(
      (m) => m[1]
    );

    const hasOfficialEs = esMeanings.length > 0;
    const meaningEs = hasOfficialEs
      ? esMeanings.slice(0, 2).join(' / ')
      : (enMeanings[0] || 'kanji') + ' (sin revisar)';

    const freqBand =
      freq <= 500 ? 'freq-1-500' : freq <= 1000 ? 'freq-501-1000' : 'freq-1001-2500';

    freqKanji.push({
      char,
      freq,
      freqBand,
      strokes: strokeMatch ? Number(strokeMatch[1]) : 0,
      grade: gradeMatch ? Number(gradeMatch[1]) : null,
      onyomi: onyomi[0] || '—',
      kunyomi: kunyomi[0] || '—',
      meaningEs,
      glossSource: hasOfficialEs ? 'kanjidic2-es-oficial' : 'kanjidic2-en-sin-revisar',
      reviewStatus: hasOfficialEs ? 'revisado-fuente' : 'sin revisar',
      stageHint: invKanjiStageByChar.get(char) || null,
      license: 'CC BY-SA 4.0 (EDRDG KANJIDIC2)'
    });

    if (!hasOfficialEs) {
      pendingGlossesKanji.push({
        kind: 'kanji',
        char,
        freq,
        englishSourceMeanings: enMeanings.slice(0, 3),
        draftSpanishGloss: meaningEs,
        reviewStatus: 'sin revisar',
        source: 'EDRDG KANJIDIC2 (sin <meaning m_lang="es"> en upstream)'
      });
    }
  }

  freqKanji.sort((a, b) => a.freq - b.freq || a.char.localeCompare(b.char));

  const nf01Words = nfWords.filter((w) => w.nfBand === 'nf01');
  const nf02Words = nfWords.filter((w) => w.nfBand === 'nf02');
  const wordsWithOfficialSpa = nfWords.filter((w) => w.reviewStatus === 'revisado-fuente').length;
  const wordsPendingSpa = nfWords.filter((w) => w.reviewStatus === 'sin revisar').length;

  const kanjiFreq1to500 = freqKanji.filter((k) => k.freq <= 500);
  const kanjiFreq501to1000 = freqKanji.filter((k) => k.freq > 500 && k.freq <= 1000);
  const kanjiFreq1001to2500 = freqKanji.filter((k) => k.freq > 1000);

  const deterministicBatches = chunkLessonBatches(
    nfWords.filter((w) => w.reviewStatus === 'revisado-fuente').slice(0, 120),
    6
  );

  // Guardar docs/glosas-pendientes.json
  const glosasPendientesPayload = {
    generatedAt: new Date().toISOString(),
    policyNote:
      'Toda glosa en español ausente en JMdict/KANJIDIC2 oficial y generada en el script de preparación se marca "sin revisar" y se lista aquí. Prohibido usar LLM en tiempo de ejecución.',
    counts: {
      totalCommonWordsNf01Nf02: nfWords.length,
      commonWordsWithOfficialJmdictSpa: wordsWithOfficialSpa,
      commonWordsPendingReview: pendingGlossesWords.length,
      totalKanjiWithFreq: freqKanji.length,
      kanjiWithOfficialKanjidic2Es: freqKanji.length - pendingGlossesKanji.length,
      kanjiPendingReview: pendingGlossesKanji.length
    },
    pendingWordGlosses: pendingGlossesWords,
    pendingKanjiGlosses: pendingGlossesKanji
  };
  fs.writeFileSync(
    GLOSAS_PENDIENTES_PATH,
    JSON.stringify(glosasPendientesPayload, null, 2),
    'utf8'
  );

  // Guardar docs/material/cobertura-1000-generada.json
  const fullPayload = {
    generatedAt: new Date().toISOString(),
    orderingCriteria:
      'Palabras por etiquetas reales de frecuencia JMdict (nf01 y nf02, bloques de ~500 palabras del corpus de periódico Mainichi Shimbun) y Kanji por campo freq (1–2501) de KANJIDIC2.',
    sources: [
      {
        name: 'EDRDG JMdict (Multilingual Japanese-Spanish/English Dictionary)',
        license: 'CC BY-SA 4.0',
        url: 'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project'
      },
      {
        name: 'EDRDG KANJIDIC2',
        license: 'CC BY-SA 4.0',
        url: 'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project'
      }
    ],
    counts: {
      totalCommonWords: nfWords.length,
      nf01Count: nf01Words.length,
      nf02Count: nf02Words.length,
      wordsWithOfficialSpanishGloss: wordsWithOfficialSpa,
      wordsWithUnreviewedSpanishGloss: wordsPendingSpa,
      totalRankedKanji: freqKanji.length,
      kanjiFreq1to500: kanjiFreq1to500.length,
      kanjiFreq501to1000: kanjiFreq501to1000.length,
      kanjiFreq1001to2500: kanjiFreq1001to2500.length,
      deterministicLessonBatchesOf6: deterministicBatches.length
    },
    wordsNf01AndNf02: nfWords,
    kanjiByFreq: freqKanji,
    lessonBatches: deterministicBatches
  };
  fs.writeFileSync(OUTPUT_FULL_PATH, JSON.stringify(fullPayload, null, 2), 'utf8');

  // Guardar datos compactos para el runtime en src/course/real-frequency-data.json
  const runtimePayload = {
    counts: fullPayload.counts,
    nf01Sample: nf01Words.slice(0, 30),
    nf02Sample: nf02Words.slice(0, 30),
    allCommonWordKeys: nfWords.map((w) => ({
      jmdictId: w.jmdictId,
      jp: w.jp,
      reading: w.reading,
      nfBand: w.nfBand,
      priorityTags: w.priorityTags,
      meaningEs: w.meaningEs,
      reviewStatus: w.reviewStatus,
      stageHint: w.stageHint
    })),
    kanjiFreqSample1to500: kanjiFreq1to500.slice(0, 30),
    kanjiFreqSample501to1000: kanjiFreq501to1000.slice(0, 30),
    kanjiFreqSample1001to2500: kanjiFreq1001to2500.slice(0, 30),
    lessonBatches: deterministicBatches.slice(0, 12)
  };
  fs.writeFileSync(RUNTIME_DATA_PATH, JSON.stringify(runtimePayload, null, 2), 'utf8');

  console.log(
    `[import-frequency-corpus] JMdict nf01=${nf01Words.length}, nf02=${nf02Words.length} (total REAL=${nfWords.length}; glosa ES oficial=${wordsWithOfficialSpa}, sin revisar=${wordsPendingSpa}) | KANJIDIC2 freq=${freqKanji.length} (1-500: ${kanjiFreq1to500.length}, 501-1000: ${kanjiFreq501to1000.length}, 1001-2500: ${kanjiFreq1001to2500.length})`
  );
}

main();
