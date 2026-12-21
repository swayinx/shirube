import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPitchMoraPattern, segmentMoras } from './pitch-pattern';

test('segmentMoras fusiona kana pequeño y conserva っ, ん y ー como moras propias', () => {
  assert.deepEqual(segmentMoras('きゃ'), ['きゃ']);
  assert.deepEqual(segmentMoras('とうきょう'), ['と', 'う', 'きょ', 'う']);
  assert.deepEqual(segmentMoras('がっこう'), ['が', 'っ', 'こ', 'う']);
  assert.deepEqual(segmentMoras('さんぽ'), ['さ', 'ん', 'ぽ']);
  assert.deepEqual(segmentMoras('コーヒー'), ['コ', 'ー', 'ヒ', 'ー']);
  assert.deepEqual(segmentMoras('ファイル'), ['ファ', 'イ', 'ル']);
  assert.deepEqual(segmentMoras('しゅっしょう'), ['しゅ', 'っ', 'しょ', 'う']);
  assert.deepEqual(segmentMoras('ちょっと'), ['ちょ', 'っ', 'と']);
  assert.deepEqual(segmentMoras(' はな。 '), ['は', 'な']);
});

test('buildPitchMoraPattern distingue Heiban (0) de Odaka (n) mediante la partícula final', () => {
  // 2 moras: はな (nariz = heiban 0 vs flor = odaka 2)
  const hanaHeiban = buildPitchMoraPattern('はな', 0);
  assert.ok(hanaHeiban);
  assert.equal(hanaHeiban.accentType, 'heiban');
  assert.equal(hanaHeiban.nodes.length, 3);
  assert.deepEqual(hanaHeiban.nodes, [0, 1, 1]);

  const hanaOdaka = buildPitchMoraPattern('はな', 2);
  assert.ok(hanaOdaka);
  assert.equal(hanaOdaka.accentType, 'odaka');
  assert.equal(hanaOdaka.nodes.length, 3);
  assert.deepEqual(hanaOdaka.nodes, [0, 1, 0]);

  // 3 moras: おとこ (odaka 3) vs heiban (0)
  const otokoHeiban = buildPitchMoraPattern('おとこ', 0);
  assert.deepEqual(otokoHeiban?.nodes, [0, 1, 1, 1]);
  const otokoOdaka = buildPitchMoraPattern('おとこ', 3);
  assert.deepEqual(otokoOdaka?.nodes, [0, 1, 1, 0]);
  assert.equal(otokoOdaka?.accentType, 'odaka');

  // 1 mora: え (heiban 0 vs odaka/atamadaka 1)
  assert.deepEqual(buildPitchMoraPattern('え', 0)?.nodes, [0, 1]);
  assert.deepEqual(buildPitchMoraPattern('え', 1)?.nodes, [1, 0]);
});

test('buildPitchMoraPattern cubre Atamadaka (1), Nakadaka (2..n-1) y entradas nulas o inválidas', () => {
  const ameRain = buildPitchMoraPattern('あめ', 1);
  assert.ok(ameRain);
  assert.equal(ameRain.accentType, 'atamadaka');
  assert.deepEqual(ameRain.nodes, [1, 0, 0]);

  const kokoro = buildPitchMoraPattern('こころ', 2);
  assert.ok(kokoro);
  assert.equal(kokoro.accentType, 'nakadaka');
  assert.deepEqual(kokoro.nodes, [0, 1, 0, 0]);

  // Dígrafo + ん + ー
  const kyo = buildPitchMoraPattern('きょう', 1);
  assert.deepEqual(kyo?.moras, ['きょ', 'う']);
  assert.deepEqual(kyo?.nodes, [1, 0, 0]);

  assert.equal(buildPitchMoraPattern('はな', null), null);
  assert.equal(buildPitchMoraPattern('はな', -1), null);
  assert.equal(buildPitchMoraPattern('はな', 3), null);
  assert.equal(buildPitchMoraPattern('はな', 1.5), null);
  assert.equal(buildPitchMoraPattern('', 0), null);
});
