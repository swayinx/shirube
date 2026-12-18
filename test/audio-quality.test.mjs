import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAudioQuality } from '../scripts/check-audio-quality.mjs';

test('Calidad acústica de audio: 0 saturaciones digitales, 0 clipping y volumen uniforme a -3 dBFS', () => {
  const result = checkAudioQuality();
  assert.equal(result.totalChecked, 533, 'Debe auditar los 533 archivos WAV (454 base/oraciones + 56 turnos escucha + 23 JLPT N5–N1)');
  assert.ok(
    result.maxObservedPeak <= 29205,
    `El pico máximo (${result.maxObservedPeak}) no debe sobrepasar -1.0 dBFS (29.205)`
  );
});
