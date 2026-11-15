import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import AUDIO_MANIFEST from '../src/audio/manifest.json' with { type: 'json' };
import { didacticUnits, itemFor, lessons } from '../src/course/catalog.ts';
import { getStrokesForText, parseKanjivgSvg } from '../src/learning/kanjivg-strokes.ts';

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
  assert.ok(fundLessons.length >= 59, `Se esperaban >= 59 pasos en Fundamentos; hallados ${fundLessons.length}`);

  const requiredCoverageLessons = [
    'lesson-f08-fonologia-ensordecimiento-r-n',
    'lesson-f10-acento-tonal-pares',
    'lesson-f14-romanizacion-ime',
    'lesson-f18-orden-diccionario-busqueda'
  ];
  for (const lessonId of requiredCoverageLessons) {
    const found = fundLessons.find((l) => l.id === lessonId);
    assert.ok(found, `Falta la lección obligatoria de cobertura F.01–F.20: ${lessonId}`);
    assert.ok(found.itemIds.length >= 5, `${lessonId} debe tener al menos 5 ítems`);
  }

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
      const wavPath = path.join(audioDir, `${item.audioAssetId}.wav`);
      assert.ok(fs.existsSync(wavPath), `Falta WAV en disco: ${wavPath}`);
      assert.ok(fs.statSync(wavPath).size > 2000, `WAV vacío o inválido: ${wavPath}`);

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
