#!/usr/bin/env node
import { applyTtsControl } from './generate-audio.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = await mkdtemp(path.join(os.tmpdir(), 'shirube-audio-selection-'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const transcript = 'かなのテストです。';
const ids = {
  explicit: 'audio.fixture.selected-explicit',
  fallback: 'audio.fixture.selected-fallback',
  n4: 'audio.fixture.n4-unselected',
  n3: 'audio.fixture.n3-unselected',
  extra: 'audio.fixture.n3-extra-planned',
  untouched: 'audio.fixture.n3-available',
};
const itemIds = { explicit: 'item.fixture.explicit', fallback: 'item.fixture.fallback', n4: 'item.fixture.n4', n3: 'item.fixture.n3' };
const synthesisRequests = [];
let engineRequests = 0;
let server;

function wavSilence() {
  const sampleRate = 24000, sampleCount = 2400, dataBytes = sampleCount * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + dataBytes, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(dataBytes, 40);
  return wav;
}

function planned(id, itemId, text) {
  return {
    id, kind: 'audio', status: 'planned', itemIds: [itemId],
    uses: ['teaching-audio', 'listening-practice-unverified', 'listening-model'],
    language: 'ja', transcript: text, system: 'kana',
    objective: { id: `obj.${itemId}.listening-comprehension`, statement: 'Comprender el fixture de audio.' },
    source: { proposal: 'fixture' }, plannedReason: `${id}: fixture planned.`, license: null,
    intendedUse: 'Fixture sintética.',
    reviews: {
      asset: { status: 'pending', note: 'Fixture.' },
      pronunciation: { status: 'pending', note: 'Fixture.' },
      didactic: { status: 'pending', note: 'Fixture.' },
    },
  };
}

function run(args, url) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(temp, 'scripts/generate-audio.mjs'), ...args], {
      env: { ...process.env, VOICEVOX_URL: url },
    });
    let stdout = '', stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', status => resolve({ status, stdout, stderr }));
  });
}

async function digestFiles(dir) {
  const result = new Map();
  async function visit(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await visit(full);
      else result.set(path.relative(temp, full), hash(await readFile(full)));
    }
  }
  await visit(dir);
  return result;
}

try {
  const sourceDirs = [
    'src/content/grammar', 'src/content/texts', 'src/course', 'scripts',
  ];
  for (const dir of sourceDirs) await mkdir(path.join(temp, dir), { recursive: true });
  await copyFile(path.join(root, 'scripts/generate-audio.mjs'), path.join(temp, 'scripts/generate-audio.mjs'));
  await copyFile(path.join(root, 'src/course/audio-voice-catalog.json'), path.join(temp, 'src/course/audio-voice-catalog.json'));

  const grammar = (level, domainId, patternId, audioRef) => ({
    schema: 'shirube.grammar-batch.v1', level, domainId,
    patterns: [{ id: patternId, examples: [{ audioRef, reading: transcript }] }],
  });
  const n5Pattern = grammar('N5', 'fixture-n5', itemIds.fallback, ids.fallback);
  const n4Pattern = grammar('N4', 'fixture-n4', itemIds.n4, ids.n4);
  const n3Pattern = grammar('N3', 'fixture-n3', itemIds.n3, ids.n3);
  await writeFile(path.join(temp, 'src/content/grammar/n5.json'), JSON.stringify(n5Pattern));
  await writeFile(path.join(temp, 'src/content/grammar/n4.json'), JSON.stringify(n4Pattern));
  await writeFile(path.join(temp, 'src/content/grammar/n3.json'), JSON.stringify(n3Pattern));
  await writeFile(path.join(temp, 'src/content/texts/n5.json'), JSON.stringify({
    schema: 'shirube.texts.v1', level: 'N5', domainId: 'fixture-n5',
    passages: [{ id: 'text.fixture', itemId: itemIds.explicit, turns: [{ audioRef: ids.explicit, audioText: transcript, voiceId: '13' }] }],
  }));

  const untouchedBytes = Buffer.from('unchanged unselected Ogg fixture');
  const untouchedFile = 'public/course-audio/n3/fixture/untouched.ogg';
  await mkdir(path.dirname(path.join(temp, untouchedFile)), { recursive: true });
  await writeFile(path.join(temp, untouchedFile), untouchedBytes);
  const resources = [
    planned(ids.explicit, itemIds.explicit, transcript),
    planned(ids.fallback, itemIds.fallback, transcript),
    planned(ids.n4, itemIds.n4, transcript),
    planned(ids.n3, itemIds.n3, transcript),
    planned(ids.extra, 'item.fixture.extra', transcript),
    {
      id: ids.untouched, kind: 'audio', status: 'available', file: untouchedFile,
      mimeType: 'audio/ogg', sha256: hash(untouchedBytes), source: {}, license: null,
      reviews: { asset: { status: 'pending' }, didactic: { status: 'pending' } },
    },
  ];
  const catalogPath = path.join(temp, 'src/course/media-catalog.json');
  await writeFile(catalogPath, JSON.stringify({ schema: 'shirube.course-media.v1', resources }, null, 2) + '\n');

  server = http.createServer(async (request, response) => {
    engineRequests++;
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/version') { response.end(JSON.stringify('fixture-voicevox-1')); return; }
    if (url.pathname === '/speakers') {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify([
        { name: '四国めたん', speaker_uuid: 'fixture-metan', styles: [{ id: 2, name: 'ノーマル' }] },
        { name: '青山龍星', speaker_uuid: 'fixture-ryusei', styles: [{ id: 13, name: 'ノーマル' }] },
      ]));
      return;
    }
    if (url.pathname === '/audio_query') {
      const speakerId = Number(url.searchParams.get('speaker'));
      const text = url.searchParams.get('text');
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ text, speaker: speakerId, speedScale: 1, pitchScale: 0, intonationScale: 1, volumeScale: 1, prePhonemeLength: 0.1, postPhonemeLength: 0.1, outputSamplingRate: 24000, outputStereo: false, kana: text, accent_phrases:[{moras:[{vowel:'a',pitch:5,vowel_length:0.1},{vowel:'a',pitch:5.2,vowel_length:0.2}],pause_mora:{text:'、',vowel:'pau',pitch:0,vowel_length:0.15},is_interrogative:false}] }));
      return;
    }
    if (url.pathname === '/synthesis') {
      const speakerId = Number(url.searchParams.get('speaker'));
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const query = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      synthesisRequests.push({ speakerId, query });
      response.setHeader('content-type', 'audio/wav');
      response.end(wavSilence());
      return;
    }
    response.statusCode = 404; response.end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;

  const before = new Map(resources.map(resource => [resource.id, structuredClone(resource)]));
  const expectedFallbackSpeaker = [2, 13][createHash('sha256').update(ids.fallback).digest()[0] % 2];
  const help = await run(['--help'], url);
  assert.equal(help.status, 0, help.stderr || help.stdout);
  assert.match(help.stdout, /se combinan por intersección/u);
  assert.match(help.stdout, /--check solo valida y no escribe/u);
  const generated = await run(['--id', ids.explicit, '--id', ids.fallback, '--id', ids.fallback], url);
  assert.equal(generated.status, 0, generated.stderr || generated.stdout);
  assert.equal(synthesisRequests.length, 2, 'IDs duplicados deben sintetizarse una sola vez.');
  assert.deepEqual(synthesisRequests.map(entry => entry.speakerId).sort(), [13, expectedFallbackSpeaker].sort(), 'La selección debe conservar voces explícitas y deterministas del plan global.');

  const afterCatalog = JSON.parse(await readFile(catalogPath, 'utf8'));
  const afterById = new Map(afterCatalog.resources.map(resource => [resource.id, resource]));
  for (const id of [ids.n4, ids.n3, ids.extra, ids.untouched]) assert.deepEqual(afterById.get(id), before.get(id), `${id}: recurso no seleccionado cambió.`);
  assert.equal(hash(await readFile(path.join(temp, untouchedFile))), hash(untouchedBytes), 'Un archivo no seleccionado cambió.');
  const records = generated.stdout.split('\n').filter(line => line.startsWith('AUDIO_RECORD ')).map(line => JSON.parse(line.slice('AUDIO_RECORD '.length)));
  assert.deepEqual(records.map(record => record.id).sort(), [ids.explicit, ids.fallback].sort());
  assert(records.every(record => record.transcript === transcript && record.path && /^[a-f0-9]{64}$/.test(record.sha256) && record.synthesisParameters));
  assert(records.every(record => afterById.get(record.id).reviews.pronunciation.status === 'pending'));
  const scoped = await run(['--level', 'N4', '--domain', 'fixture-n4', '--id', ids.n4], url);
  assert.equal(scoped.status, 0, scoped.stderr || scoped.stdout);
  assert.equal(synthesisRequests.length, 3, 'La intersección level/domain/id debe procesar solo el lote solicitado.');
  assert.equal(synthesisRequests[2].speakerId, [2, 13][createHash('sha256').update(ids.n4).digest()[0] % 2], 'Filtrar no debe reasignar la voz del plan completo.');
  const afterScoped = JSON.parse(await readFile(catalogPath, 'utf8'));
  const afterScopedById = new Map(afterScoped.resources.map(resource => [resource.id, resource]));
  for (const id of [ids.n3, ids.extra, ids.untouched]) assert.deepEqual(afterScopedById.get(id), before.get(id), `${id}: recurso fuera del lote cambió.`);
  assert.equal(hash(await readFile(path.join(temp, untouchedFile))), hash(untouchedBytes), 'Hash fuera de selección cambió.');
  const beforeCheck = hash(await readFile(catalogPath));
  const beforeFiles = await digestFiles(path.join(temp, 'public'));
  const beforeRequests = synthesisRequests.length;
  const focalCheck = await run(['--check', '--level', 'N4', '--domain', 'fixture-n4'], url);
  assert.equal(focalCheck.status, 0, focalCheck.stderr || focalCheck.stdout);
  assert.equal(hash(await readFile(catalogPath)), beforeCheck, 'El --check focal escribió media-catalog.json.');
  assert.deepEqual(await digestFiles(path.join(temp, 'public')), beforeFiles, 'El --check focal escribió o alteró un archivo.');
  assert.equal(synthesisRequests.length, beforeRequests, 'El --check focal llamó a síntesis.');

  for (const [args, errorText] of [
    [['--level', 'N7'], /Nivel inválido/u],
    [['--domain', 'fixture-missing'], /domainId desconocido/u],
    [['--level', 'F'], /selección explícita no contiene/u],
    [['--level', 'N4', '--domain', 'fixture-n3'], /selección explícita no contiene/u],
    [['--level', 'N4', '--id', ids.n3], /selección explícita no contiene/u],
  ]) {
    const beforeInvalid = hash(await readFile(catalogPath));
    const requestsBeforeInvalid = engineRequests;
    const invalid = await run(args, url);
    assert.notEqual(invalid.status, 0, `${args.join(' ')} debe fallar.`);
    assert.match(invalid.stderr, errorText);
    assert.equal(hash(await readFile(catalogPath)), beforeInvalid, 'Un selector inválido escribió el catálogo.');
    assert.equal(engineRequests, requestsBeforeInvalid, 'Un selector inválido contactó el motor.');
    assert.equal(synthesisRequests.length, beforeRequests, 'Un selector inválido llamó a síntesis.');
  }

  const beforeUnknown = hash(await readFile(catalogPath));
  const requestsBeforeUnknown = engineRequests;
  const unknown = await run(['--id', 'audio.fixture.unknown'], url);
  assert.notEqual(unknown.status, 0, 'Un ID desconocido debe fallar.');
  assert.match(unknown.stderr, /audioRef desconocido/u);
  assert.equal(hash(await readFile(catalogPath)), beforeUnknown, 'Un ID desconocido escribió el catálogo.');
  assert.equal(engineRequests, requestsBeforeUnknown, 'Un ID desconocido contactó el motor.');
  assert.equal(synthesisRequests.length, beforeRequests, 'Un ID desconocido llamó a síntesis.');
  for (const invalidArgs of [['--id'], ['--unknown']]) {
    const invalid = await run(invalidArgs, url);
    assert.notEqual(invalid.status, 0, `${invalidArgs.join(' ')} debe fallar.`);
    assert.equal(hash(await readFile(catalogPath)), beforeUnknown, 'Argumentos inválidos escribieron el catálogo.');
    assert.equal(synthesisRequests.length, beforeRequests, 'Argumentos inválidos llamaron a síntesis.');
  }

  const globalCheck = await run(['--check'], url);
  assert.equal(globalCheck.status, 0, globalCheck.stderr || globalCheck.stdout);
  assert.equal(hash(await readFile(catalogPath)), beforeUnknown, 'El --check global dejó de ser de solo lectura.');
  // A recording requirement must stop before even contacting a synthesis engine.
  const recordingId='audio.fixture.human-required',recordingItem='word.fixture.human',recordingOwner='pattern.fixture.contrast';
  await mkdir(path.join(temp,'src/content/audio-references'),{recursive:true});
  await mkdir(path.join(temp,'src/course/lesson-payloads'),{recursive:true});
  await writeFile(path.join(temp,'src/course/lesson-payloads/catalog-index.json'),JSON.stringify({items:[[recordingItem,transcript,transcript],[recordingOwner,'コントラスト','コントラスト']]}));
  await writeFile(path.join(temp,'src/content/audio-references/recording.json'),JSON.stringify({
    schema:'shirube.audio-reference-table.v1',level:'N5',domainId:'fixture-recording',transcriptField:'form',
    entries:[{audioRef:recordingId,itemId:recordingItem,transcript,productionMethod:'human-recording',associatedItemIds:[recordingOwner],recordingRequirement:'Contraste acústico con realización humana controlada; TTS no acredita el rasgo.'}],
  }));
  const beforeRecording=engineRequests;
  const recording=await run(['--id',recordingId],url);
  assert.equal(recording.status,0,recording.stderr||recording.stdout);
  assert.equal(engineRequests,beforeRecording,'Un recurso que requiere grabación humana no debe contactar el motor.');
  const recordingMedia=JSON.parse(await readFile(catalogPath,'utf8')).resources.find(resource=>resource.id===recordingId);
  assert.equal(recordingMedia.status,'planned');
  assert.match(recordingMedia.plannedReason,/Contraste acústico/u);
  assert.equal(recordingMedia.file,undefined);
  assert(recordingMedia.itemIds.includes(recordingOwner),'El recurso mantiene la asociación al objetivo de contraste, además de su transcripción canónica.');
  const recordingCheck=await run(['--check','--id',recordingId],url);
  assert.equal(recordingCheck.status,0,recordingCheck.stderr||recordingCheck.stdout);
  const control={moraPitchContour:['L','H'],terminalRise:true,terminalPauseMs:400};
  const query={accent_phrases:[{moras:[{pitch:5,vowel_length:0.1},{pitch:5.2,vowel_length:0.2},{pitch:0,vowel_length:0.3}],is_interrogative:false}]};
  applyTtsControl(query,{moraPitchContour:['L','H','L'],terminalRise:true});
  assert(query.accent_phrases[0].moras[0].pitch<query.accent_phrases[0].moras[1].pitch);
  assert.equal(query.accent_phrases[0].moras[2].pitch,0,'No se inventa tono en un segmento sordo.');
  assert.deepEqual(query.accent_phrases[0].moras.map(mora=>mora.vowel_length),[0.1,0.2,0.3]);
  assert.throws(()=>applyTtsControl(query,{moraPitchContour:['H']}),/labels for/u);
  const controlledId='audio.fixture.pitch-controlled';
  const referencePath=path.join(temp,'src/content/audio-references/recording.json');
  const referenceTable=JSON.parse(await readFile(referencePath,'utf8'));
  const controlledEntry={audioRef:controlledId,itemId:recordingItem,transcript,productionMethod:'voicevox',plannedVoiceId:'2',ttsControl:control};
  referenceTable.entries.push(controlledEntry);await writeFile(referencePath,JSON.stringify(referenceTable));
  const controlled=await run(['--id',controlledId],url);
  assert.equal(controlled.status,0,controlled.stderr||controlled.stdout);
  const actualQuery=synthesisRequests.at(-1).query;
  assert(actualQuery.accent_phrases[0].moras[0].pitch<actualQuery.accent_phrases[0].moras[1].pitch,'La consulta enviada al motor aplica el contorno.');
  assert.equal(actualQuery.accent_phrases.at(-1).is_interrogative,true);
  assert.equal(actualQuery.postPhonemeLength,0.4,'terminalPauseMs se convierte a segundos en AudioQuery.postPhonemeLength.');
  const controlledMedia=JSON.parse(await readFile(catalogPath,'utf8')).resources.find(resource=>resource.id===controlledId);
  assert.deepEqual(controlledMedia.production.ttsControl,control);
  controlledEntry.ttsControl={moraPitchContour:['H']};await writeFile(referencePath,JSON.stringify(referenceTable));
  const beforeInvalidContour=synthesisRequests.length;
  const staleControl=await run(['--check','--id',controlledId],url);
  assert.notEqual(staleControl.status,0,'Cambiar el contorno invalida un recurso sintetizado anterior.');
  assert.match(staleControl.stderr,/controles TTS obsoletos/u);
  const invalidContour=await run(['--id',controlledId],url);
  assert.notEqual(invalidContour.status,0,'El contorno debe coincidir con las moras reales del motor.');
  assert.match(invalidContour.stderr,/labels for/u);
  assert.equal(synthesisRequests.length,beforeInvalidContour,'El contorno inválido no llega a síntesis.');
  controlledEntry.ttsControl=control;
  const phraseControlledId='audio.fixture.phrase-controls';
  const phraseControl={accentPhraseControls:[{moraPitchSemitones:[0,1],moraVowelLengthMs:[null,600],terminalRise:false,pauseAfterMs:450}]};
  referenceTable.entries.push({audioRef:phraseControlledId,itemId:recordingItem,transcript,productionMethod:'voicevox',plannedVoiceId:'2',ttsControl:phraseControl});
  await writeFile(referencePath,JSON.stringify(referenceTable));
  const phraseGenerated=await run(['--id',phraseControlledId],url);
  assert.equal(phraseGenerated.status,0,phraseGenerated.stderr||phraseGenerated.stdout);
  const phraseQuery=synthesisRequests.at(-1).query;
  assert(Math.abs(phraseQuery.accent_phrases[0].moras[1].pitch-(5.2+Math.LN2/12))<1e-10,'moraPitchSemitones se convierte a pitch logarítmico del motor.');
  assert.equal(phraseQuery.accent_phrases[0].moras[1].vowel_length,0.6,'moraVowelLengthMs se convierte a segundos.');
  assert.equal(phraseQuery.accent_phrases[0].is_interrogative,false,'terminalRise se aplica a la frase indicada.');
  assert.equal(phraseQuery.accent_phrases[0].pause_mora.vowel_length,0.45,'pauseAfterMs se aplica al pause_mora de esa frase.');
  const beforeInvalidPause=synthesisRequests.length;
  referenceTable.entries.at(-1).ttsControl.accentPhraseControls[0].pauseAfterMs=0;
  await writeFile(referencePath,JSON.stringify(referenceTable));
  const invalidPause=await run(['--id',phraseControlledId],url);
  assert.notEqual(invalidPause.status,0,'Una pausa de cero milisegundos se rechaza.');
  assert.match(invalidPause.stderr,/pauseAfterMs debe ser un entero entre 50 y 3000/u);
  assert.equal(synthesisRequests.length,beforeInvalidPause,'Un control de pausa inválido no llega a síntesis.');
  referenceTable.entries.at(-1).ttsControl.accentPhraseControls[0].pauseAfterMs=450;
  await writeFile(referencePath,JSON.stringify(referenceTable));
  const pauseId='audio.fixture.f09-terminal-pause',pauseItem='word.fixture.hon';
  const indexPath=path.join(temp,'src/course/lesson-payloads/catalog-index.json');
  const index=JSON.parse(await readFile(indexPath,'utf8'));
  index.items.push([pauseItem,'ほん','ほん']);
  await writeFile(indexPath,JSON.stringify(index));
  await writeFile(path.join(temp,'src/content/audio-references/f09.json'),JSON.stringify({
    schema:'shirube.audio-reference-table.v1',level:'N5',domainId:'fixture-recording',transcriptField:'form',
    entries:[{audioRef:pauseId,itemId:pauseItem,transcript:'ほん',productionMethod:'voicevox',plannedVoiceId:'2',ttsControl:{terminalPauseMs:400}}],
  }));
  const pauseGenerated=await run(['--id',pauseId],url);
  assert.equal(pauseGenerated.status,0,pauseGenerated.stderr||pauseGenerated.stdout);
  assert.equal(synthesisRequests.at(-1).query.postPhonemeLength,0.4,'F09: terminalPauseMs=400 llega al AudioQuery de ほん.');
  const beforeBadTerminal=synthesisRequests.length;
  const pauseTable=JSON.parse(await readFile(path.join(temp,'src/content/audio-references/f09.json'),'utf8'));
  pauseTable.entries[0].ttsControl.terminalPauseMs=3_001;
  await writeFile(path.join(temp,'src/content/audio-references/f09.json'),JSON.stringify(pauseTable));
  const badTerminal=await run(['--id',pauseId],url);
  assert.notEqual(badTerminal.status,0,'F09 rechaza pausas terminales fuera de rango.');
  assert.match(badTerminal.stderr,/terminalPauseMs debe ser un entero entre 50 y 3000/u);
  assert.equal(synthesisRequests.length,beforeBadTerminal,'Una pausa terminal inválida no llega a síntesis.');
  console.log(`Selección de audio: IDs exactos y filtros conservados; grabación humana sigue bloqueada sin motor; controles globales y por frase aplican pitch, duración, interrogación y pausas; F09 ほん terminalPauseMs=400 llega a postPhonemeLength=0.4; pausas inválidas se rechazan antes de síntesis.`);
} finally {
  if (server) await new Promise(resolve => server.close(resolve));
  await rm(temp, { recursive: true, force: true });
}
