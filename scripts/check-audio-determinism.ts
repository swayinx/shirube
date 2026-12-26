#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';
const catalog = JSON.parse(await readFile(path.join(root, 'src/course/media-catalog.json'), 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const available = catalog.resources.filter(media => media.kind === 'audio' && media.status === 'available' && media.production?.method === 'synthesized' && media.file && media.sha256);
const voices = [...new Set(available.map(media => media.production.voiceId))];
assert.equal(voices.length, 2, 'El muestreo necesita los dos voiceId declarados.');
const selected = voices.flatMap(voiceId => available.filter(media => media.production.voiceId === voiceId).sort((a, b) => a.id.localeCompare(b.id)).slice(0, 10));
assert.equal(selected.length, 20, 'Se requieren 20 clips sintetizados disponibles, diez por voz.');

function ffmpegRun(args, input?: Buffer) {
  const result = spawnSync(ffmpeg, args, { input, maxBuffer: 32 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${ffmpeg} falló: ${result.stderr.toString('utf8')}`);
  return result.stdout;
}

for (const media of selected) {
  const source = await readFile(path.join(root, media.file));
  assert.equal(hash(source), media.sha256, `${media.id}: hash fuente inválido.`);
  const wav = ffmpegRun(['-nostdin', '-hide_banner', '-loglevel', 'error', '-i', media.file, '-vn', '-ac', '1', '-ar', '24000', '-f', 'wav', 'pipe:1']);
  const args = ['-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'wav', '-i', 'pipe:0', '-vn', '-ac', '1', '-ar', '24000', '-c:a', 'libopus', '-b:a', '32k', '-bitexact', '-fflags', '+bitexact', '-f', 'ogg', 'pipe:1'];
  const first = ffmpegRun(args, wav);
  const second = ffmpegRun(args, wav);
  assert.equal(hash(first), hash(second), `${media.id}: la regeneración bitexact no repitió SHA-256.`);
}
console.log(`Audio determinista: 20 clips reencodificados dos veces con ffmpeg bitexact; SHA-256 repetible en ambas voces.`);
