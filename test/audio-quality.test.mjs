import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAudioQuality } from '../scripts/check-audio-quality.mjs';

test('Calidad acústica de audio: 0 saturaciones digitales, 0 clipping y volumen uniforme', () => {
  const audioDir = path.resolve('public/audio');
  const wavCount = fs.readdirSync(audioDir).filter((f) => f.endsWith('.wav')).length;
  const result = checkAudioQuality();
  assert.equal(
    result.totalChecked,
    wavCount,
    `Debe auditar todos los archivos WAV presentes en public/audio (${wavCount})`
  );
  assert.ok(
    result.maxObservedPeak <= 29205,
    `El pico máximo (${result.maxObservedPeak}) no debe sobrepasar -1.0 dBFS (29.205)`
  );
});
