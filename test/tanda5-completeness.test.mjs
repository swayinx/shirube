import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AUDIO_MANIFEST, ensureAllAudioStagesLoaded } from '../src/audio/index.ts';
import {
  baseCatalogItems,
  baseCatalogLessons,
  didacticUnits,
  ensureAllCatalogStagesLoaded,
  items,
  lessons,
  loadCourseDialogues,
  loadCourseReadingCases
} from '../src/course/catalog.ts';

await Promise.all([ensureAllCatalogStagesLoaded(), ensureAllAudioStagesLoaded()]);

test('Completitud, consistencia 1 a 1 y calidad lingüística del catálogo (6.222 ítems, 977 pasos, 50 unidades, 533 WAV únicos)', async () => {
  const [COURSE_DIALOGUES, COURSE_READING_CASES] = await Promise.all([
    loadCourseDialogues(),
    loadCourseReadingCases()
  ]);
  assert.equal(AUDIO_MANIFEST.apiCallsCount, 0, 'Cero llamadas a APIs externas');
  assert.equal(
    AUDIO_MANIFEST.filesGeneratedCount,
    533,
    '533 archivos WAV generados localmente (454 base/oraciones + 56 turnos escucha + 23 JLPT N5–N1)'
  );
  assert.equal(
    AUDIO_MANIFEST.entriesCount,
    4575,
    '4.575 IDs en src/audio/manifest.json (533 WAV locales + MP3 en bundles N5–N1 + extras.tar)'
  );
  const audioDir = path.resolve('public/audio');
  const wavFilesOnDisk = fs
    .readdirSync(audioDir)
    .filter((f) => f.endsWith('.wav'));
  assert.equal(
    wavFilesOnDisk.length,
    AUDIO_MANIFEST.filesGeneratedCount,
    'El número de archivos WAV en disco debe coincidir 1 a 1 con manifest.filesGeneratedCount'
  );

  // Verificar que los 533 WAV no estén vacíos ni duplicados en SHA-256
  const wavHashes = new Map();
  for (const wavFile of wavFilesOnDisk) {
    const fullPath = path.join(audioDir, wavFile);
    const buf = fs.readFileSync(fullPath);
    assert.ok(buf.length > 1000, `El archivo WAV ${wavFile} no puede estar vacío (${buf.length} bytes)`);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    assert.ok(
      !wavHashes.has(sha),
      `El archivo WAV ${wavFile} duplica el contenido binario SHA-256 de ${wavHashes.get(sha)}`
    );
    wavHashes.set(sha, wavFile);
  }

  assert.equal(
    didacticUnits.length,
    50,
    'Debe haber 50 unidades temáticas estructuradas (Fundamentos a N1, incluyendo léxico promovido N5–N1)'
  );
  assert.equal(baseCatalogItems.length, 70, '70 ítems en el catálogo base');
  assert.equal(baseCatalogLessons.length, 14, '14 pasos en el catálogo base');
  assert.equal(lessons.length, 977, 'Debe haber 977 pasos ready en el catálogo tras Lote 10 (N5–N1)');
  assert.equal(items.length, 6222, 'Debe haber 6222 ítems verificados en el catálogo tras Lote 10 (N5–N1)');
  assert.equal(
    COURSE_DIALOGUES.length,
    12,
    'Debe haber 12 diálogos/microinteracciones situacionales (2 Fundamentos + 10 N5..N1) desde docs/material/dialogos.json'
  );
  for (const dlg of COURSE_DIALOGUES) {
    assert.ok(dlg.stage, `El diálogo ${dlg.id} debe tener stage definido`);
    assert.ok(dlg.turns.length >= 2, `El diálogo ${dlg.id} debe tener al menos 2 turnos`);
    for (const t of dlg.turns) {
      assert.ok(t.jp && t.jp.length > 0, `Turno vacío en diálogo ${dlg.id}`);
    }
  }

  assert.equal(
    COURSE_READING_CASES.length,
    18,
    'Debe haber 18 casos de comprensión y producción (3 por nivel de Fundamentos a N1) desde docs/material/casos.json'
  );
  for (const cs of COURSE_READING_CASES) {
    assert.ok(cs.stage, `El caso ${cs.id} debe tener stage definido`);
    assert.ok(cs.promptEs.length > 10, `El caso ${cs.id} debe tener consigna interactiva promptEs`);
    assert.ok(cs.acceptedAnswers.length >= 1, `El caso ${cs.id} debe tener respuestas aceptadas`);
  }

  // Todas las lecciones ready tienen entre 4 y 8 ítems y tareas definidas
  for (const lesson of lessons) {
    assert.ok(
      lesson.itemIds.length >= 4 && lesson.itemIds.length <= 8,
      `La lección ${lesson.id} tiene ${lesson.itemIds.length} ítems (fuera de 4..8)`
    );
    assert.ok(
      lesson.tasks.length >= lesson.itemIds.length,
      `La lección ${lesson.id} debe tener tasks generadas`
    );
  }

  const hangulRegex = /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/;
  const jpCharInMeaningRegex = /[一-龯ぁ-んァ-ヴー]/;
  const lexicalPairs = new Map();

  const cobertura1000 = JSON.parse(
    fs.readFileSync(path.resolve('docs/material/cobertura-1000-generada.json'), 'utf8')
  );
  const kanjiInvRaw = JSON.parse(
    fs.readFileSync(path.resolve('docs/material/kanji/inventario.json'), 'utf8')
  );
  const invEntries = kanjiInvRaw.characters
    ? Array.isArray(kanjiInvRaw.characters)
      ? kanjiInvRaw.characters
      : Object.values(kanjiInvRaw.characters).flat()
    : kanjiInvRaw.kanji || kanjiInvRaw.items || [];
  const jmdictCandRaw = JSON.parse(
    fs.readFileSync(path.resolve('docs/material/kanji/jmdict-candidatos.json'), 'utf8')
  );
  const validSingleMoraByKanji = new Map();
  const registerKanjiSourceReadings = (literal, onRaw, kunRaw, wordCands = []) => {
    if (!literal) return;
    const validOneMora = validSingleMoraByKanji.get(literal) ?? new Set();
    const onList = Array.isArray(onRaw) ? onRaw : String(onRaw || '').split(/[,/、・\s]+/);
    const kunList = Array.isArray(kunRaw) ? kunRaw : String(kunRaw || '').split(/[,/、・\s]+/);
    for (const on of onList) {
      const hira = String(on || '')
        .replace(/[.-]/g, '')
        .trim()
        .replace(/[\u30a1-\u30f6]/g, (ch) =>
          String.fromCharCode(ch.charCodeAt(0) - 0x60)
        );
      if ([...hira].length === 1) validOneMora.add(hira);
    }
    for (const kun of kunList) {
      const trimmed = String(kun || '').replace(/^[-]+|[-]+$/g, '').trim();
      if (trimmed && !/[.-]/.test(trimmed)) {
        const cleanKun = trimmed.replace(/[\u30a1-\u30f6]/g, (ch) =>
          String.fromCharCode(ch.charCodeAt(0) - 0x60)
        );
        if ([...cleanKun].length === 1) validOneMora.add(cleanKun);
      }
    }
    for (const cand of wordCands) {
      if (cand?.reading && cand?.word === literal) {
        const cleanCand = String(cand.reading)
          .trim()
          .replace(/[\u30a1-\u30f6]/g, (ch) =>
            String.fromCharCode(ch.charCodeAt(0) - 0x60)
          );
        if ([...cleanCand].length === 1) validOneMora.add(cleanCand);
      }
    }
    validSingleMoraByKanji.set(literal, validOneMora);
  };
  for (const k of cobertura1000.kanjiByFreq || []) {
    registerKanjiSourceReadings(k.char || k.literal, k.onyomi, k.kunyomi);
  }
  for (const k of invEntries) {
    registerKanjiSourceReadings(
      k.character || k.literal,
      k.onyomi,
      k.kunyomi,
      k.wordReadingCandidates || []
    );
  }
  for (const [literal, jc] of Object.entries(jmdictCandRaw.characters || {})) {
    registerKanjiSourceReadings(literal, jc.onyomi, jc.kunyomi, jc.candidates || []);
  }

  // Calidad lingüística: sin lecturas "—", sin "(entrada JMdict #...)", sin paréntesis truncados, sin hangul, sin caracteres japoneses filtrados en meaning y sin duplicados léxicos
  for (const it of items) {
    assert.ok(
      Boolean(it.grammarNote || it.contrastNote || it.mnemonic),
      `El ítem ${it.id} debe tener nota explicativa`
    );
    assert.notEqual(
      it.reading,
      '—',
      `El ítem ${it.id} (${it.jp}) no puede tener "—" como lectura principal`
    );
    assert.ok(
      !hangulRegex.test(
        `${it.jp} ${it.reading} ${it.meaning ?? ''} ${it.contextSentence ?? ''} ${it.contextWithTarget ?? ''}`
      ),
      `El ítem ${it.id} contiene caracteres coreanos (hangul)`
    );
    assert.ok(
      !/entrada JMdict #/i.test(it.meaning ?? ''),
      `El ítem ${it.id} no debe tener desambiguador crudo "(entrada JMdict #...)"`
    );
    assert.ok(
      !jpCharInMeaningRegex.test(it.meaning ?? ''),
      `El ítem ${it.id} (${it.jp}) filtra caracteres japoneses dentro de meaning: "${it.meaning}"`
    );
    const openParens = ((it.meaning ?? '').match(/\(/g) || []).length;
    const closeParens = ((it.meaning ?? '').match(/\)/g) || []).length;
    assert.equal(
      openParens,
      closeParens,
      `El ítem ${it.id} tiene paréntesis desbalanceados en meaning: "${it.meaning}"`
    );

    if (it.kanjiExposure) {
      assert.equal(
        [...it.kanjiExposure.char].length,
        1,
        `El ítem ${it.id} debe exponer exactamente 1 carácter en kanjiExposure.char (actual: "${it.kanjiExposure.char}")`
      );
    }

    if (it.kind === 'kanji' && Array.isArray(it.acceptedKana)) {
      const validOneMora = validSingleMoraByKanji.get(it.jp) ?? new Set();
      for (const cand of it.acceptedKana) {
        if (cand === it.jp || cand === it.reading) continue;
        if ([...cand].length === 1) {
          assert.ok(
            validOneMora.has(cand),
            `El kanji ${it.id} (${it.jp}) tiene raíz truncada de 1 mora "${cand}" en acceptedKana`
          );
        }
      }
    }

    if (it.kind === 'word' || it.kind === 'phrase') {
      const pairKey = `${it.jp}||${it.reading}`;
      assert.ok(
        !lexicalPairs.has(pairKey),
        `Par léxico (jp, reading) duplicado entre ${lexicalPairs.get(pairKey)} y ${it.id}: ${it.jp} (${it.reading})`
      );
      lexicalPairs.set(pairKey, it.id);
    }

    if (
      it.batchId === 'lote-6-gramatica-y-uso' ||
      (it.batchId === 'lote-2-base-f-n5' && it.kind !== 'mora') ||
      it.batchId === 'lote-6-base-n4-n1'
    ) {
      assert.ok(
        Boolean(it.contextSentence || it.contextWithTarget),
        `El ítem ${it.id} debe tener oración de ejemplo contextual`
      );
      assert.ok(
        Boolean(it.contextTranslation),
        `El ítem ${it.id} debe tener traducción del ejemplo contextual`
      );
    }
  }

  const kanjiItems = items.filter((it) => it.kind === 'kanji');
  assert.equal(kanjiItems.length, 2501, 'Los 2.501 kanji con freq en KANJIDIC2 tienen lección');

  const nfWords = items.filter(
    (it) => it.frequencyBand === 'nf01' || it.frequencyBand === 'nf02'
  );
  assert.equal(nfWords.length, 993, 'Las 993 palabras nf01 y nf02 tienen lección');
});



