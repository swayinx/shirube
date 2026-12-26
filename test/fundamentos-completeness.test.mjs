import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import AUDIO_MANIFEST from '../src/audio/manifest.json' with { type: 'json' };
import { didacticUnits, ensureAllCatalogStagesLoaded, itemFor, lessons } from '../src/course/catalog.ts';
import { getStrokesForText, parseKanjivgSvg } from '../src/learning/kanjivg-strokes.ts';

await ensureAllCatalogStagesLoaded();

function loadDiskKanjivgMap() {
  const dirs = [
    'prototipo-ui/assets/sources/kanjivg-hiragana',
    'prototipo-ui/assets/sources/kanjivg-katakana',
    'prototipo-ui/assets/sources/kanjivg-kanji'
  ];
  const out = {};
  for (const dir of dirs) {
    const absDir = path.resolve(dir);
    for (const file of fs.readdirSync(absDir)) {
      if (!file.endsWith('.svg')) continue;
      out[file.replace(/\.svg$/i, '').toLowerCase()] = fs.readFileSync(
        path.join(absDir, file),
        'utf8'
      );
    }
  }
  return out;
}

test('Fundamentos cubre F.01–F.20 con 100% WAV locales, notas pedagógicas, portadas únicas y trazos KanjiVG', () => {
  const fundLessons = lessons.filter((l) => l.stage === 'Fundamentos');
  assert.ok(fundLessons.length >= 64, `Se esperaban >= 64 pasos en Fundamentos; hallados ${fundLessons.length}`);

  const requiredCoverageLessons = [
    'lesson-f08-fonologia-ensordecimiento-r-n',
    'lesson-f10-acento-tonal-pares',
    'lesson-f14-romanizacion-ime',
    'lesson-f16-lecturas-okurigana',
    'lesson-f17-compuestos-rendaku',
    'lesson-f18-orden-diccionario-busqueda',
    'lesson-f19-trazos-y-disposicion',
    'lesson-f20-prosodia-y-variacion'
  ];
  for (const lessonId of requiredCoverageLessons) {
    const found = fundLessons.find((l) => l.id === lessonId);
    assert.ok(found, `Falta la lección obligatoria de cobertura F.01–F.20: ${lessonId}`);
    assert.ok(found.itemIds.length >= 5, `${lessonId} debe tener al menos 5 ítems`);
  }

  const curriculumIndex = JSON.parse(fs.readFileSync(path.resolve('src/generated/curriculum-index.json'), 'utf8'));
  const curriculumChapters = Array.isArray(curriculumIndex) ? curriculumIndex : curriculumIndex.chapters ?? [];
  const fChapters = curriculumChapters.filter((ch) => (ch.level ?? ch.band) === 'F');
  assert.equal(fChapters.length, 20, 'El índice curricular de Fundamentos debe tener exactamente 20 capítulos (F.01–F.20)');
  const expectedFSubtopics = new Set(
    fChapters.flatMap((ch) => (ch.subtopics ?? []).map((s) => (typeof s === 'string' ? s : s.id)))
  );
  assert.equal(expectedFSubtopics.size, 138, 'Fundamentos debe declarar exactamente 138 subtemas F.01.1–F.20.8');

  const coveredFRefs = new Set();
  for (const lesson of fundLessons) {
    for (const ref of lesson.editorialRefs ?? []) {
      if (ref.startsWith('F.')) coveredFRefs.add(ref);
    }
  }
  const missingFRefs = [...expectedFSubtopics].filter((id) => !coveredFRefs.has(id));
  assert.deepEqual(missingFRefs, [], `Faltan subtemas F.* en editorialRefs de Fundamentos: ${missingFRefs.join(', ')}`);

  const dispositionData = JSON.parse(fs.readFileSync(path.resolve('src/content/curriculum-disposition.json'), 'utf8'));
  const fDispositionRows = (dispositionData.rows ?? []).filter((row) => row.level === 'F');
  assert.equal(fDispositionRows.length, 138, 'curriculum-disposition.json debe tener 138 filas para el nivel F');
  const pendingFRows = fDispositionRows.filter(
    (row) => row.disposition !== 'implemented-in-demo' || !Array.isArray(row.unitIds) || row.unitIds.length === 0
  );
  assert.deepEqual(pendingFRows, [], 'Todas las 138 filas de F en curriculum-disposition.json deben estar implemented-in-demo con unitIds');

  const voiceConfig = JSON.parse(fs.readFileSync(path.resolve('src/audio/voice.json'), 'utf8'));
  assert.equal(voiceConfig.engine, 'voicevox_core', 'Motor de voz debe ser voicevox_core');
  assert.equal(voiceConfig.speakerId, 16, 'La voz canónica debe ser speakerId 16 (九州そら)');
  assert.equal(voiceConfig.sampleRate, 48000, 'La frecuencia de muestreo canónica debe ser 48000 Hz');

  const audioDir = path.resolve('public/audio');
  const coversDir = path.resolve('prototipo-ui/assets/course-covers');
  const seenCoverIds = new Set();

  for (const lesson of fundLessons) {
    assert.ok(lesson.coverId, `La lección ${lesson.id} debe tener coverId asignado`);
    if (lesson.id !== 'lesson-f01-vocales') {
      assert.notEqual(
        lesson.coverId,
        'thematic.demo.vowels',
        `La lección ${lesson.id} no debe usar el respaldo genérico thematic.demo.vowels`
      );
    }
    const coverSvgPath = path.join(coversDir, `${lesson.coverId}.svg`);
    assert.ok(
      fs.existsSync(coverSvgPath),
      `Falta portada SVG en disco para ${lesson.id}: ${lesson.coverId}.svg`
    );
    assert.ok(
      !seenCoverIds.has(lesson.coverId),
      `Portada repetida entre lecciones de Fundamentos: ${lesson.coverId} en ${lesson.id}`
    );
    seenCoverIds.add(lesson.coverId);

    for (const itemId of lesson.itemIds) {
      const item = itemFor(itemId);
      assert.ok(item, `Falta ítem ${itemId} referenciado en ${lesson.id}`);
      assert.ok(item.audioAssetId, `Falta audioAssetId en ítem de Fundamentos ${item.id}`);
      const manifestEntry = AUDIO_MANIFEST.entries[item.audioAssetId];
      assert.ok(manifestEntry, `Falta entrada de manifest para ${item.audioAssetId}`);
      if (manifestEntry.audio_path !== null) {
        const relPath = (manifestEntry.audio_path ?? manifestEntry.file ?? '')
          .replace(/^public\//, '')
          .replace(/^\/+/, '');
        const resolvedPath = path.resolve('public', relPath);
        assert.ok(fs.existsSync(resolvedPath), `Falta archivo de audio en disco: ${resolvedPath}`);
        const minSize = resolvedPath.endsWith('.opus') ? 400 : 2000;
        assert.ok(
          fs.statSync(resolvedPath).size > minSize,
          `Archivo de audio vacío o inválido: ${resolvedPath}`
        );
      }

      assert.ok(
        item.phoneticTipEs && item.phoneticTipEs.trim().length > 5,
        `Falta phoneticTipEs en ${item.id}`
      );
      assert.ok(
        item.mnemonic && item.mnemonic.trim().length > 5,
        `Falta mnemonic en ${item.id}`
      );
      assert.ok(
        item.strokeHint && item.strokeHint.trim().length > 5,
        `Falta strokeHint en ${item.id}`
      );
      assert.ok(
        item.contrastNote && item.contrastNote.trim().length > 5,
        `Falta contrastNote en ${item.id}`
      );
    }
  }

  const fundUnits = didacticUnits.filter((u) => u.stage === 'Fundamentos');
  const seenUnitCovers = new Set();
  for (const unit of fundUnits) {
    assert.ok(unit.coverId, `Falta coverId en unidad ${unit.id}`);
    assert.ok(
      fs.existsSync(path.join(coversDir, `${unit.coverId}.svg`)),
      `Falta SVG en disco para unidad ${unit.id}: ${unit.coverId}.svg`
    );
    assert.ok(
      !seenUnitCovers.has(unit.coverId),
      `Portada de unidad repetida en Fundamentos: ${unit.coverId}`
    );
    seenUnitCovers.add(unit.coverId);
  }
});

test('Parser KanjiVG resuelve hiragana, katakana sonoros (NFD) y kanjis locales con orden numerado', () => {
  const map = loadDiskKanjivgMap();
  const sampleA = parseKanjivgSvg(map['03042'], 'あ', '03042');
  assert.ok(sampleA && sampleA.strokes.length === 3, 'あ debe tener 3 trazos en KanjiVG');
  assert.equal(sampleA.strokes[0].index, 1);

  const katakanaVoiced = getStrokesForText('ガパッーあ一', map);
  const chars = katakanaVoiced.map((g) => g.char);
  assert.deepEqual(chars, ['ガ', 'パ', 'ッ', 'あ', '一']);
  assert.equal(katakanaVoiced[0].strokes.length, 4, 'ガ = カ (2) + dakuten (2)');
  assert.equal(katakanaVoiced[1].strokes.length, 3, 'パ = ハ (2) + handakuten (1)');
});
