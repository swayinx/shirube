import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFile, readdir, mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentRoot = path.join(root, 'src/content');
const catalogPath = path.join(root, 'src/course/media-catalog.json');
const voicesPath = path.join(root, 'src/course/audio-voice-catalog.json');
const engineUrl = (process.env.VOICEVOX_URL ?? 'http://127.0.0.1:50021').replace(/\/$/, '');
const ffmpeg = '/usr/bin/ffmpeg';
const audioUses = ['teaching-audio', 'listening-practice-unverified', 'listening-model'];
const kanaOnly = /^[\p{Script=Hiragana}\p{Script=Katakana}\p{M}\p{White_Space}、。・ー゠「」『』（）［］【】！？!?…〜～]+$/u;
const validPauseMs = value => Number.isInteger(value) && value >= 50 && value <= 3_000;

const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function jsonFiles(dir) {
  try { return (await readdir(dir, { withFileTypes: true })).filter(entry => entry.isFile() && entry.name.endsWith('.json')).map(entry => path.join(dir, entry.name)).sort(); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}

function addReference(groups, { audioRef, transcript, itemId, level, domainId, location, voiceId, uses = audioUses, productionMethod = 'voicevox', recordingRequirement, associatedItemIds = [], objectiveId, ttsControl }) {
  if (!audioRef) return;
  if (!/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(audioRef)) throw new Error(`${location}: audioRef inválido: ${audioRef}`);
  if (typeof transcript !== 'string' || !kanaOnly.test(transcript)) throw new Error(`${location}: reading debe contener solo kana y puntuación japonesa: ${JSON.stringify(transcript)}`);
  if (!/^[A-Z][A-Z0-9]*$/.test(level)) throw new Error(`${location}: level inválido: ${level}`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(domainId)) throw new Error(`${location}: domainId no es seguro como directorio: ${domainId}`);
  if (!['voicevox','human-recording'].includes(productionMethod) || (productionMethod === 'human-recording' && (typeof recordingRequirement !== 'string' || !recordingRequirement.trim()))) throw new Error(`${location}: productionMethod/recordingRequirement inválidos`);
  const current = groups.get(audioRef) ?? { audioRef, transcript, levels: new Set(), itemIds: new Set(), domainIds: new Set(), voiceIds: new Set(), uses: new Set(), locations: [] };
  if (current.transcript !== transcript) throw new Error(`${audioRef}: se declaró con transcripciones distintas (${current.transcript} / ${transcript})`);
  if (current.productionMethod && current.productionMethod !== productionMethod) throw new Error(`${audioRef}: métodos de producción incompatibles`);
  if (ttsControl !== undefined) {
    validateTtsControl(ttsControl, `${location}: ttsControl`, productionMethod);
    if (current.ttsControl && JSON.stringify(current.ttsControl) !== JSON.stringify(ttsControl)) throw new Error(`${audioRef}: controles TTS incompatibles`);
    current.ttsControl = ttsControl;
  }
  current.productionMethod = productionMethod;
  if (recordingRequirement) current.recordingRequirement = recordingRequirement;
  current.levels.add(level);
  current.itemIds.add(itemId);
  current.additionalItemIds ??= new Set();
  for (const id of associatedItemIds) current.additionalItemIds.add(id);
  if (objectiveId) {
    if (current.objective?.id && current.objective.id !== objectiveId) throw new Error(`${audioRef}: objetivos de audio incompatibles`);
    current.objective = {id:objectiveId,statement:'Modelo auditivo asociado al objetivo declarado en la tabla de recursos.'};
  }
  current.domainIds.add(domainId);
  if (voiceId) current.voiceIds.add(String(voiceId));
  for (const use of uses) current.uses.add(use);
  current.locations.push(location);
  groups.set(audioRef, current);
}

function validateTtsControl(control, location = 'ttsControl', productionMethod = 'voicevox') {
  const phraseKeys = ['moraPitchContour', 'moraPitchSemitones', 'moraVowelLengthMs', 'terminalRise', 'pauseAfterMs'];
  if (!control || typeof control !== 'object' || Array.isArray(control) || productionMethod !== 'voicevox' || Object.keys(control).some(key => !['moraPitchContour', 'terminalRise', 'terminalPauseMs', 'accentPhraseControls'].includes(key))) throw new Error(`${location} inválido`);
  if (control.terminalRise !== undefined && typeof control.terminalRise !== 'boolean') throw new Error(`${location}.terminalRise debe ser booleano`);
  if (control.terminalPauseMs !== undefined && !validPauseMs(control.terminalPauseMs)) throw new Error(`${location}.terminalPauseMs debe ser un entero entre 50 y 3000 ms`);
  if (control.moraPitchContour !== undefined && (!Array.isArray(control.moraPitchContour) || !control.moraPitchContour.length || control.moraPitchContour.some(tone => !['L', 'H'].includes(tone)))) throw new Error(`${location}.moraPitchContour inválido`);
  if (control.accentPhraseControls !== undefined) {
    if (!Array.isArray(control.accentPhraseControls) || !control.accentPhraseControls.length || control.moraPitchContour !== undefined || control.terminalRise !== undefined) throw new Error(`${location}.accentPhraseControls inválido o incompatible con controles globales`);
    for (const [phraseIndex, phrase] of control.accentPhraseControls.entries()) {
      const prefix = `${location}.accentPhraseControls[${phraseIndex}]`;
      if (!phrase || typeof phrase !== 'object' || Array.isArray(phrase) || Object.keys(phrase).some(key => !phraseKeys.includes(key))) throw new Error(`${prefix} inválido`);
      if (phrase.terminalRise !== undefined && typeof phrase.terminalRise !== 'boolean') throw new Error(`${prefix}.terminalRise debe ser booleano`);
      if (phrase.pauseAfterMs !== undefined && !validPauseMs(phrase.pauseAfterMs)) throw new Error(`${prefix}.pauseAfterMs debe ser un entero entre 50 y 3000 ms`);
      if (phrase.moraPitchContour !== undefined && (!Array.isArray(phrase.moraPitchContour) || !phrase.moraPitchContour.length || phrase.moraPitchContour.some(tone => !['L', 'H'].includes(tone)))) throw new Error(`${prefix}.moraPitchContour inválido`);
      if (phrase.moraPitchSemitones !== undefined && (!Array.isArray(phrase.moraPitchSemitones) || !phrase.moraPitchSemitones.length || phrase.moraPitchSemitones.some(value => !Number.isFinite(value) || value < -12 || value > 12))) throw new Error(`${prefix}.moraPitchSemitones debe contener valores entre -12 y 12 semitonos`);
      if (phrase.moraPitchContour !== undefined && phrase.moraPitchSemitones !== undefined) throw new Error(`${prefix}: usa moraPitchContour o moraPitchSemitones, no ambos`);
      if (phrase.moraVowelLengthMs !== undefined && (!Array.isArray(phrase.moraVowelLengthMs) || !phrase.moraVowelLengthMs.length || phrase.moraVowelLengthMs.some(value => value !== null && !validPauseMs(value)))) throw new Error(`${prefix}.moraVowelLengthMs debe contener milisegundos entre 50 y 3000 o null`);
    }
  }
  return control;
}

async function discoverReferences() {
  const groups = new Map();
  const domainIds = new Set();
  for (const file of await jsonFiles(path.join(contentRoot, 'lexicon'))) {
    const batch = await readJson(file);
    if (batch.domainId) domainIds.add(batch.domainId);
    for (const [entryIndex, entry] of (batch.entries ?? []).entries()) {
      const base = `src/content/lexicon/${path.basename(file)}`;
      const uses = entry.listeningMode === 'resource-only' ? ['teaching-audio'] : audioUses;
      addReference(groups, { audioRef: entry.audioRef, transcript: entry.reading, itemId: entry.id, level: batch.level, domainId: batch.domainId, uses, location: `${base}#/entries/${entryIndex}/audioRef` });
      for (const [exampleIndex, example] of (entry.examples ?? []).entries()) {
        addReference(groups, { audioRef: example.audioRef, transcript: example.reading, itemId: entry.id, level: batch.level, domainId: batch.domainId, uses, location: `${base}#/entries/${entryIndex}/examples/${exampleIndex}/audioRef` });
      }
    }
  }
  for (const file of await jsonFiles(path.join(contentRoot, 'grammar'))) {
    const batch = await readJson(file);
    if (batch.domainId) domainIds.add(batch.domainId);
    for (const [patternIndex, pattern] of (batch.patterns ?? []).entries()) {
      const base = `src/content/grammar/${path.basename(file)}`;
      addReference(groups, { audioRef: pattern.audioRef, transcript: pattern.reading, itemId: pattern.id, level: batch.level, domainId: batch.domainId, location: `${base}#/patterns/${patternIndex}/audioRef` });
      for (const [exampleIndex, example] of (pattern.examples ?? []).entries()) {
        addReference(groups, { audioRef: example.audioRef, transcript: example.reading, itemId: pattern.id, level: batch.level, domainId: batch.domainId, location: `${base}#/patterns/${patternIndex}/examples/${exampleIndex}/audioRef` });
      }
    }
  }
  for (const file of await jsonFiles(path.join(contentRoot, 'texts'))) {
    const batch = await readJson(file);
    if (batch.domainId) domainIds.add(batch.domainId);
    for (const passage of batch.passages ?? []) for (const [turnIndex, turn] of (passage.turns ?? []).entries()) {
      addReference(groups, { audioRef: turn.audioRef, transcript: turn.audioText ?? turn.transcript, itemId: passage.itemId, level: batch.level, domainId: batch.domainId, voiceId: turn.voiceId, location: `src/content/texts/${path.basename(file)}#/passages/${passage.id}/turns/${turnIndex}` });
    }
  }
  const audioReferenceFiles = await jsonFiles(path.join(contentRoot, 'audio-references'));
  if (audioReferenceFiles.length) {
    const index = await readJson(path.join(root, 'src/course/lesson-payloads/catalog-index.json'));
    const itemById = new Map((index.items ?? []).map(item => [item[0], item]));
    for (const file of audioReferenceFiles) {
      const table = await readJson(file);
      if (table.schema !== 'shirube.audio-reference-table.v1' || !['form', 'reading'].includes(table.transcriptField) || !Array.isArray(table.entries)) {
        throw new Error(`${path.relative(root, file)}: esquema de referencias de audio inválido`);
      }
      const objectiveIds = table.entries.some(entry => entry.objectiveId !== undefined)
        ? new Set((await readJson(path.join(root,'src/course/catalog-order.json'))).objectiveIds) : undefined;
      if (table.domainId) domainIds.add(table.domainId);
      for (const [entryIndex, entry] of table.entries.entries()) {
        if (entry.domainId) domainIds.add(entry.domainId);
        const location = `${path.relative(root, file)}#/entries/${entryIndex}`;
        const item = itemById.get(entry.itemId);
        const transcriptField = entry.transcriptField ?? table.transcriptField;
        if (!['form', 'reading'].includes(transcriptField)) throw new Error(`${location}: transcriptField debe ser form o reading`);
        const canonicalTranscript = item?.[transcriptField === 'form' ? 1 : 2];
        if (!item || canonicalTranscript !== entry.transcript) {
          throw new Error(`${location}: transcript no coincide con ${entry.itemId}.${transcriptField} del catálogo generado`);
        }
        if (entry.associatedItemIds !== undefined && (!Array.isArray(entry.associatedItemIds) || entry.associatedItemIds.some(id => typeof id !== 'string' || !itemById.has(id)))) throw new Error(`${location}: associatedItemIds debe referenciar ítems del catálogo`);
        if (entry.objectiveId !== undefined && !objectiveIds?.has(entry.objectiveId)) throw new Error(`${location}: objetivo auditivo desconocido`);
        const existing = groups.get(entry.audioRef);
        if (existing) {
          if (entry.productionMethod && entry.productionMethod !== existing.productionMethod) throw new Error(`${location}: métodos de producción incompatibles`);
          if (existing.transcript !== entry.transcript) throw new Error(`${location}: ${entry.audioRef} ya declara otra transcripción`);
          existing.additionalItemIds ??= new Set();
          existing.additionalItemIds.add(entry.itemId);
          for (const id of entry.associatedItemIds ?? []) existing.additionalItemIds.add(id);
          existing.locations.push(`${location}/audioRef`);
          continue;
        }
        addReference(groups, {
          audioRef: entry.audioRef,
          productionMethod: entry.productionMethod, recordingRequirement: entry.recordingRequirement, voiceId: entry.plannedVoiceId,
          associatedItemIds: entry.associatedItemIds, objectiveId: entry.objectiveId, ttsControl: entry.ttsControl,
          transcript: entry.transcript,
          itemId: entry.itemId,
          level: entry.level ?? table.level,
          domainId: entry.domainId ?? table.domainId,
          location: `${location}/audioRef`,
        });
      }
    }
  }
  const references = [...groups.values()].map(reference => ({
    ...reference,
    itemIds: [...reference.itemIds].sort(),
    additionalItemIds: [...(reference.additionalItemIds ?? [])].sort(),
    level: (() => {
      if (reference.levels.size !== 1) throw new Error(`${reference.audioRef}: las referencias compartidas deben usar un solo nivel.`);
      return [...reference.levels][0];
    })(),
    domainIds: [...reference.domainIds].sort(),
    voiceIds: [...reference.voiceIds].sort(),
    uses: [...reference.uses].sort(),
    locations: [...new Set(reference.locations)].sort(),
  })).sort((left, right) => left.audioRef.localeCompare(right.audioRef));
  return { references, domainIds };
}

function validateVoiceCatalog(catalog) {
  if (catalog?.schema !== 'shirube.audio-voice-catalog.v1' || catalog.engine?.id !== 'voicevox-engine' || !catalog.engine.termsUrl || !Array.isArray(catalog.voices) || catalog.voices.length !== 2) {
    throw new Error('audio-voice-catalog.json: esquema, motor o dos voces D5 requeridos');
  }
  const ids = new Set();
  const speakerIds = new Set();
  for (const voice of catalog.voices) {
    if (!voice.id || !Number.isInteger(voice.speakerId) || !voice.credit || !voice.creator || !voice.license?.id || !voice.license.name || !voice.license.url || !voice.license.redistribution) throw new Error(`Catálogo de voces incompleto: ${JSON.stringify(voice)}`);
    if (ids.has(voice.id) || speakerIds.has(voice.speakerId)) throw new Error(`Voz duplicada: ${voice.id}/${voice.speakerId}`);
    ids.add(voice.id);
    speakerIds.add(voice.speakerId);
  }
}

function plannedResource(reference) {
  return {
    id: reference.audioRef,
    kind: 'audio',
    status: 'planned',
    itemIds: [...new Set([...reference.itemIds, ...reference.additionalItemIds])].sort(),
    uses: reference.uses,
    language: 'ja',
    transcript: reference.transcript,
    system: 'kana',
    objective: reference.objective ?? {
      id: `obj.${reference.itemIds[0]}.listening-comprehension`,
      statement: 'Comprender de forma auditiva el contenido asociado a esta pregunta.',
    },
    source: { proposal: reference.locations.join(' | ') },
    plannedReason: reference.productionMethod === 'human-recording'
      ? `${reference.audioRef}: ${reference.recordingRequirement}`
      : `Pendiente de síntesis para ${reference.audioRef}; el archivo no se declara disponible hasta generar y verificar su Ogg/Opus.`,
    license: null,
    intendedUse: 'Audio generado pendiente de revisión técnica, didáctica y de pronunciación.',
    reviews: {
      asset: { status: 'pending', note: 'Archivo todavía no generado o verificado.' },
      pronunciation: { status: 'pending', note: 'Revisión humana competente de pronunciación pendiente.' },
      didactic: { status: 'pending', note: 'Revisión didáctica pendiente.' },
    },
  };
}

function reconcilePlanned(catalog, references) {
  if (catalog?.schema !== 'shirube.course-media.v1' || !Array.isArray(catalog.resources)) throw new Error('media-catalog.json: esquema o resources inválidos');
  const byId = new Map(catalog.resources.map(resource => [resource.id, resource]));
  let changed = false;
  for (const reference of references) {
    let resource = byId.get(reference.audioRef);
    if (!resource) {
      resource = plannedResource(reference);
      catalog.resources.push(resource);
      byId.set(resource.id, resource);
      changed = true;
      continue;
    }
    if (resource.kind !== 'audio') throw new Error(`${reference.audioRef}: el audioRef ya identifica un recurso que no es audio`);
    if (resource.transcript && resource.transcript !== reference.transcript) throw new Error(`${reference.audioRef}: la transcripción de tabla no coincide con media-catalog.json`);
    const before = JSON.stringify(resource);
    resource.itemIds = [...new Set([...(resource.itemIds ?? []), ...reference.itemIds, ...reference.additionalItemIds])].sort();
    if (resource.status === 'planned') {
      resource.uses = [...new Set(reference.uses)];
      resource.language ??= 'ja';
      resource.transcript ??= reference.transcript;
      resource.system ??= 'kana';
      resource.objective ??= plannedResource(reference).objective;
      resource.source ??= {};
      resource.source.proposal = reference.locations.join(' | ');
      resource.plannedReason ??= plannedResource(reference).plannedReason;
      resource.license ??= null;
      resource.reviews ??= plannedResource(reference).reviews;
      resource.intendedUse ??= 'Audio generado pendiente de revisión técnica, didáctica y de pronunciación.';
    }
    if (before !== JSON.stringify(resource)) changed = true;
  }
  return changed;
}

async function saveCatalog(catalog) {
  const temp = `${catalogPath}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(catalog, null, 2)}\n`);
  await rename(temp, catalogPath);
}

function selectedVoice(reference, voices) {
  if (reference.voiceIds?.length > 1) throw new Error(`${reference.audioRef}: una referencia compartida declara varias voces.`);
  if (reference.voiceIds?.length === 1) {
    const selected = voices.find(voice => voice.id === reference.voiceIds[0]);
    if (!selected) throw new Error(`${reference.audioRef}: voiceId no existe en el catálogo de voces.`);
    return selected;
  }
  const index = createHash('sha256').update(reference.audioRef).digest()[0] % voices.length;
  return voices[index];
}

async function request(url, init, timeoutMs = 10_000) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

async function engineInfo() {
  try {
    const versionResponse = await request(`${engineUrl}/version`, undefined, 2_000);
    const versionText = (await versionResponse.text()).trim();
    const version = versionText.replace(/^"|"$/g, '');
    const speakersResponse = await request(`${engineUrl}/speakers`, undefined, 5_000);
    const speakers = await speakersResponse.json();
    if (!version || !Array.isArray(speakers)) return undefined;
    return { version, speakers };
  } catch { return undefined; }
}

function voiceVersionFor(voice, speakers) {
  const speaker = speakers.find(candidate => candidate.styles?.some(style => style.id === voice.speakerId));
  const style = speaker?.styles?.find(candidate => candidate.id === voice.speakerId);
  if (!speaker || !style || speaker.name !== voice.speakerName) throw new Error(`VOICEVOX no expone la voz/style esperado ${voice.speakerName} (${voice.speakerId}).`);
  return `${speaker.speaker_uuid ?? 'speaker'}:${style.id}:${style.name}`;
}

function toOggOpus(wav) {
  if (wav.length < 44 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') throw new Error('VOICEVOX devolvió un archivo que no parece WAV.');
  const result = spawnSync(ffmpeg, ['-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'wav', '-i', 'pipe:0', '-vn', '-ac', '1', '-ar', '24000', '-c:a', 'libopus', '-b:a', '32k', '-bitexact', '-fflags', '+bitexact', '-f', 'ogg', 'pipe:1'], { input: wav, maxBuffer: 32 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`ffmpeg no pudo convertir a Ogg/Opus: ${result.stderr.toString('utf8').trim()}`);
  if (result.stdout.length < 64 || result.stdout.toString('ascii', 0, 4) !== 'OggS') throw new Error('ffmpeg no devolvió un contenedor Ogg válido.');
  return result.stdout;
}

/** Controls authored demonstrations in voiced moras; never fabricates pitch for unvoiced segments. */
export function applyTtsControl(query, control) {
  if (!control) return query;
  validateTtsControl(control);
  const phrases=query.accent_phrases;
  if (!Array.isArray(phrases) || !phrases.length || phrases.some(phrase=>!Array.isArray(phrase.moras))) throw new Error('TTS control requires accent phrases and moras.');
  const moras=phrases.flatMap(phrase=>phrase.moras);
  if (control.moraPitchContour) {
    if (control.moraPitchContour.length!==moras.length) throw new Error(`TTS contour has ${control.moraPitchContour.length} labels for ${moras.length} moras.`);
    const voiced=moras.map(mora=>mora.pitch).filter(pitch=>Number.isFinite(pitch)&&pitch>0);
    if (!voiced.length) throw new Error('TTS contour requires voiced moras.');
    const center=voiced.reduce((sum,pitch)=>sum+pitch,0)/voiced.length;
    // Pitch is log(Hz) in the engine; this offset separates the controlled H/L models.
    const offset=0.25;
    moras.forEach((mora,index)=>{if(mora.pitch>0)mora.pitch=center+(control.moraPitchContour[index]==='H'?offset:-offset);});
  }
  if (control.terminalRise!==undefined)phrases.at(-1).is_interrogative=control.terminalRise;
  if (control.terminalPauseMs !== undefined) query.postPhonemeLength = control.terminalPauseMs / 1_000;
  if (control.accentPhraseControls !== undefined) {
    if (control.accentPhraseControls.length !== phrases.length) throw new Error(`TTS phrase controls have ${control.accentPhraseControls.length} entries for ${phrases.length} accent phrases.`);
    control.accentPhraseControls.forEach((phraseControl, phraseIndex) => {
      const phrase = phrases[phraseIndex];
      const phraseMoras = phrase.moras;
      if (phraseControl.moraPitchContour || phraseControl.moraPitchSemitones) {
        const values = phraseControl.moraPitchContour ?? phraseControl.moraPitchSemitones;
        if (values.length !== phraseMoras.length) throw new Error(`TTS phrase ${phraseIndex} has ${values.length} mora controls for ${phraseMoras.length} moras.`);
        if (phraseControl.moraPitchContour) {
          const voiced = phraseMoras.map(mora => mora.pitch).filter(pitch => Number.isFinite(pitch) && pitch > 0);
          if (!voiced.length) throw new Error(`TTS phrase ${phraseIndex} contour requires voiced moras.`);
          const center = voiced.reduce((sum, pitch) => sum + pitch, 0) / voiced.length;
          phraseMoras.forEach((mora, index) => { if (mora.pitch > 0) mora.pitch = center + (phraseControl.moraPitchContour[index] === 'H' ? 0.25 : -0.25); });
        } else {
          // AudioQuery pitch is log-frequency; convert the authored semitone offset to ln(Hz).
          phraseMoras.forEach((mora, index) => { if (mora.pitch > 0) mora.pitch += phraseControl.moraPitchSemitones[index] * Math.LN2 / 12; });
        }
      }
      if (phraseControl.moraVowelLengthMs) {
        if (phraseControl.moraVowelLengthMs.length !== phraseMoras.length) throw new Error(`TTS phrase ${phraseIndex} has ${phraseControl.moraVowelLengthMs.length} vowel lengths for ${phraseMoras.length} moras.`);
        phraseMoras.forEach((mora, index) => { if (phraseControl.moraVowelLengthMs[index] !== null) mora.vowel_length = phraseControl.moraVowelLengthMs[index] / 1_000; });
      }
      if (phraseControl.terminalRise !== undefined) phrase.is_interrogative = phraseControl.terminalRise;
      if (phraseControl.pauseAfterMs !== undefined) {
        if (!phrase.pause_mora || !Number.isFinite(phrase.pause_mora.vowel_length)) throw new Error(`TTS phrase ${phraseIndex} has no engine pause_mora for pauseAfterMs.`);
        phrase.pause_mora.vowel_length = phraseControl.pauseAfterMs / 1_000;
      }
    });
  }
  return query;
}

async function synthesize(reference, voice, voiceVersion, engineVersion) {
  const queryUrl = new URL('/audio_query', engineUrl);
  queryUrl.searchParams.set('speaker', String(voice.speakerId));
  queryUrl.searchParams.set('text', reference.transcript);
  const queryResponse = await request(queryUrl, { method: 'POST' }, 30_000);
  const query = applyTtsControl(await queryResponse.json(),reference.ttsControl);
  const synthesisUrl = new URL('/synthesis', engineUrl);
  synthesisUrl.searchParams.set('speaker', String(voice.speakerId));
  const synthesisResponse = await request(synthesisUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(query),
  }, 60_000);
  const wav = Buffer.from(await synthesisResponse.arrayBuffer());
  const ogg = toOggOpus(wav);
  const relativeFile = path.posix.join('public/course-audio', reference.level.toLowerCase(), reference.domainIds[0], `${reference.audioRef}.ogg`);
  const absoluteFile = path.join(root, relativeFile);
  await mkdir(path.dirname(absoluteFile), { recursive: true });
  const tempFile = `${absoluteFile}.${process.pid}.tmp`;
  await writeFile(tempFile, ogg);
  await rename(tempFile, absoluteFile);
  return {
    file: relativeFile,
    bytes: ogg,
    audioQuery: query,
    production: {
      method: 'synthesized',
      engine: 'voicevox-engine',
      engineVersion,
      ...(reference.ttsControl?{ttsControl:reference.ttsControl}:{}),
      voiceId: voice.id,
      voiceVersion,
      settings: { container: 'ogg', codec: 'libopus', sampleRateHz: 24000, channels: 1, bitrateKbps: 32 },
    },
  };
}

function setGeneratedMetadata(resource, reference, voice, generated) {
  const termsUrl = voice.license.url;
  const checkedAt = new Date().toISOString().slice(0, 10);
  resource.status = 'available';
  resource.file = generated.file;
  resource.mimeType = 'audio/ogg';
  resource.sha256 = sha256(generated.bytes);
  resource.uses = [...new Set(reference.uses)];
  resource.language = 'ja';
  resource.transcript = reference.transcript;
  resource.system = 'kana';
  resource.production = generated.production;
  resource.source = {
    ...resource.source,
    url: termsUrl,
    provider: 'VOICEVOX',
    workId: `voicevox:${voice.id}:${reference.audioRef}`,
    title: `Audio sintetizado en kana: ${reference.transcript}`,
    creator: voice.creator,
    speaker: voice.credit,
    recordedAt: new Date().toISOString().slice(0, 10),
    licenseUrl: termsUrl,
  };
  resource.license = {
    id: voice.license.id,
    name: voice.license.name,
    redistribution: voice.license.redistribution,
    url: termsUrl,
  };
  resource.intendedUse = 'Modelo TTS para enseñanza y práctica de escucha en preview; no es pronunciación aprobada.';
  resource.reviews = {
    asset: { status: 'checked', reviewer: 'scripts/generate-audio.mjs', reviewedAt: checkedAt, scope: 'Ogg/Opus, tamaño, MIME y SHA-256 verificados.' },
    pronunciation: { status: 'pending', note: 'Pendiente de revisión humana competente; generación sintética no aprueba pronunciación.' },
    didactic: { status: 'checked', reviewer: 'scripts/generate-audio.mjs', reviewedAt: checkedAt, scope: 'Correspondencia transcript/itemId/objetivo verificada contra src/content.' },
  };
}

async function checkState(references, catalog, voiceCatalog, { selectedIds } = {}) {
  validateVoiceCatalog(voiceCatalog);
  const errors = [];
  const byId = new Map(catalog.resources.map(resource => [resource.id, resource]));
  const referencesByAudioRef = new Map(references.map(reference => [reference.audioRef, reference]));
  for (const reference of references) {
    const media = byId.get(reference.audioRef);
    if (!media) { errors.push(`${reference.audioRef}: falta medio declarado en media-catalog.json`); continue; }
    if (reference.productionMethod === 'human-recording' && media.status === 'available' && media.production?.method !== 'recorded') errors.push(`${media.id}: requiere grabación humana, no síntesis`);
    if (media.status === 'available' && JSON.stringify(media.production?.ttsControl) !== JSON.stringify(reference.ttsControl)) errors.push(`${media.id}: controles TTS obsoletos frente a la fuente`);
    if (media.kind !== 'audio') errors.push(`${reference.audioRef}: el audioRef no apunta a kind audio`);
    if (media.transcript !== reference.transcript) errors.push(`${reference.audioRef}: transcript no coincide con reading`);
    const expectedObjective = plannedResource(reference).objective;
    if (media.objective?.id !== expectedObjective.id) errors.push(`${reference.audioRef}: objective no coincide con el primer itemId asociado`);
    for (const itemId of [...reference.itemIds, ...reference.additionalItemIds]) if (!media.itemIds?.includes(itemId)) errors.push(`${reference.audioRef}: falta asociación itemId ${itemId}`);
    for (const use of reference.uses) if (!media.uses?.includes(use)) errors.push(`${reference.audioRef}: falta uso ${use}`);
  }
  let available = 0;
  let planned = 0;
  for (const media of catalog.resources.filter(resource => resource.kind === 'audio' && (!selectedIds || selectedIds.has(resource.id)))) {
    if (media.status === 'planned') {
      planned++;
      if (typeof media.plannedReason !== 'string' || !media.plannedReason.trim()) errors.push(`${media.id}: planned requiere un motivo específico por clip`);
      if (media.file || media.mimeType || media.sha256 || media.production) errors.push(`${media.id}: planned no puede declarar archivo, MIME, hash o producción realizada`);
      continue;
    }
    available++;
    if (!media.file || !media.sha256 || !/^[a-f0-9]{64}$/.test(media.sha256)) { errors.push(`${media.id}: available requiere archivo y SHA-256`); continue; }
    const file = path.resolve(root, media.file);
    if (!file.startsWith(`${root}${path.sep}`)) { errors.push(`${media.id}: ruta fuera del repositorio`); continue; }
    try {
      const bytes = await readFile(file);
      if (sha256(bytes) !== media.sha256) errors.push(`${media.id}: SHA-256 no coincide con el archivo`);
      if (path.extname(file).toLowerCase() === '.ogg' && media.mimeType !== 'audio/ogg') errors.push(`${media.id}: MIME debe ser audio/ogg`);
    } catch { errors.push(`${media.id}: archivo no encontrado (${media.file})`); }
    if (media.production?.method === 'synthesized') {
      if (![media.source?.provider, media.source?.workId, media.source?.title, media.source?.creator, media.source?.speaker, media.source?.recordedAt, media.source?.licenseUrl, media.license?.id, media.license?.name, media.license?.redistribution].every(value => typeof value === 'string' && value.trim())) errors.push(`${media.id}: metadatos de producción/licencia/atribución incompletos`);
      if (media.source?.provider !== 'VOICEVOX' || media.source?.workId !== `voicevox:${media.production.voiceId}:${media.id}`) errors.push(`${media.id}: provider/workId no coinciden con producción VOICEVOX`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(media.source?.recordedAt ?? '')) errors.push(`${media.id}: recordedAt debe ser una fecha ISO YYYY-MM-DD`);
      if (media.source?.licenseUrl !== media.license?.url) errors.push(`${media.id}: licenseUrl y URL de licencia deben coincidir`);
      const voice = voiceCatalog.voices.find(candidate => candidate.id === media.production.voiceId);
      if (!voice || media.production.engine !== voiceCatalog.engine.id || media.source?.speaker !== voice.credit || media.source?.creator !== voice.creator || media.source?.licenseUrl !== voice.license.url || media.license?.id !== voice.license.id || media.license?.name !== voice.license.name || media.license?.redistribution !== voice.license.redistribution) errors.push(`${media.id}: metadatos no coinciden con el catálogo de voz y términos aplicables`);
      const referencedUses = referencesByAudioRef.get(media.id)?.uses ?? [];
      if (referencedUses.some(use => !media.uses?.includes(use))) errors.push(`${media.id}: el medio sintetizado debe declarar todos sus usos referenciados`);
      for (const [key, scope] of [
        ['asset', 'Ogg/Opus, tamaño, MIME y SHA-256 verificados.'],
        ['didactic', 'Correspondencia transcript/itemId/objetivo verificada contra src/content.'],
      ]) {
        const review = media.reviews?.[key];
        if (review?.status !== 'checked' || review.reviewer !== 'scripts/generate-audio.mjs' || !review.reviewedAt || review.scope !== scope) {
          errors.push(`${media.id}: review ${key} no registra la comprobación técnica automatizada de D5`);
        }
      }
      if (!['pending', 'approved'].includes(media.reviews?.pronunciation?.status ?? '')) errors.push(`${media.id}: pronunciation requiere estado explícito`);
    }
  }
  if (errors.length) throw new Error(`generate-audio --check falló:\n- ${errors.join('\n- ')}`);
  console.log(`generate-audio --check OK: ${references.length} audioRef de tablas; ${planned} medios planned; ${available} disponibles con archivo/hash; ${voiceCatalog.voices.length} voces y términos registrados.`);
}

function parseArgs(argv) {
  const args = argv[0] === '--' ? argv.slice(1) : argv;
  const requestedIds = [];
  let level;
  let domain;
  let checkOnly = false;
  const usage = 'Uso: npm run generate:audio [-- --check] [--level F|N5|N4|N3|N2|N1] [--domain <domainId>] [--id <audioRef> ...]\nLos filtros --level, --domain y --id se combinan por intersección. --id exige un audioRef exacto; referencias compartidas se procesan una sola vez y las voces se asignan sobre el plan completo antes de filtrar. --check solo valida y no escribe.';
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--help' && args.length === 1) return { help: true, helpText: usage };
    if (arg === '--check' && !checkOnly) { checkOnly = true; continue; }
    if (arg === '--id') {
      const id = args[++index];
      if (!id || id.startsWith('--') || id.trim() !== id || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(id)) {
        throw new Error(`--id requiere un audioRef exacto. ${usage}`);
      }
      requestedIds.push(id);
      continue;
    }
    if (arg === '--level' || arg === '--domain') {
      const value = args[++index];
      if (!value || value.startsWith('--') || value.trim() !== value) throw new Error(`${arg} requiere un valor. ${usage}`);
      if (arg === '--level') {
        if (level !== undefined) throw new Error('--level solo puede indicarse una vez.');
        if (!['F', 'N5', 'N4', 'N3', 'N2', 'N1'].includes(value)) throw new Error(`Nivel inválido: ${value}. Valores admitidos: F, N5, N4, N3, N2, N1.`);
        level = value;
      } else {
        if (domain !== undefined) throw new Error('--domain solo puede indicarse una vez.');
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new Error(`domainId inválido: ${value}. ${usage}`);
        domain = value;
      }
      continue;
    }
    throw new Error(`Argumento de generate:audio desconocido: ${arg}. ${usage}`);
  }
  return { help: false, checkOnly, requestedIds: [...new Set(requestedIds)], level, domain };
}

async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) { console.log(options.helpText ?? ''); return; }
  const { checkOnly, requestedIds, level, domain } = options;
  const [{ references, domainIds }, catalog, voiceCatalog] = await Promise.all([discoverReferences(), readJson(catalogPath), readJson(voicesPath)]);
  const mediaById = new Map(catalog.resources.map(media => [media.id, media]));
  for (const reference of references) reference.objective ??= mediaById.get(reference.audioRef)?.objective;
  validateVoiceCatalog(voiceCatalog);
  // Assign every voice from the complete canonical plan before applying any CLI selection.
  const fullPlan = references.map(reference => ({ reference, voice: selectedVoice(reference, voiceCatalog.voices) }));
  const canonicalIds = new Set(fullPlan.map(({ reference }) => reference.audioRef));
  const unknownIds = requestedIds.filter(id => !canonicalIds.has(id));
  if (unknownIds.length) throw new Error(`audioRef desconocido: ${unknownIds.join(', ')}`);
  if (domain && !domainIds.has(domain)) throw new Error(`domainId desconocido: ${domain}`);
  const filtersApplied = level !== undefined || domain !== undefined || requestedIds.length > 0;
  const selectedIds = filtersApplied ? new Set(fullPlan.filter(({ reference }) =>
    (level === undefined || reference.level === level) &&
    (domain === undefined || reference.domainIds.includes(domain)) &&
    (!requestedIds.length || requestedIds.includes(reference.audioRef)),
  ).map(({ reference }) => reference.audioRef)) : undefined;
  const plan = selectedIds ? fullPlan.filter(({ reference }) => selectedIds.has(reference.audioRef)) : fullPlan;
  if (filtersApplied && !plan.length) throw new Error('La selección explícita no contiene audioRef; comprueba la intersección de --level, --domain y --id.');
  const selectedReferences = plan.map(({ reference }) => reference);
  if (checkOnly) { await checkState(selectedReferences, catalog, voiceCatalog, { selectedIds }); return; }

  const changed = reconcilePlanned(catalog, selectedReferences);
  if (!selectedReferences.length) {
    console.log('Sin filas con audioRef en src/content; media-catalog.json no cambia.');
    return;
  }
  const pending = [];
  for (const planItem of plan) {
    const { reference } = planItem;
    const media = catalog.resources.find(candidate => candidate.id === reference.audioRef);
    if (reference.productionMethod === 'human-recording') {
      if (media.status === 'available' && media.production?.method !== 'recorded') throw new Error(`${media.id}: requiere grabación humana, no síntesis`);
      continue;
    }
    if (media?.status !== 'available' || !media.file || !/^[a-f0-9]{64}$/.test(media.sha256 ?? '') || JSON.stringify(media.production?.ttsControl) !== JSON.stringify(reference.ttsControl)) {
      pending.push(planItem);
      continue;
    }
    try {
      const bytes = await readFile(path.resolve(root, media.file));
      if (sha256(bytes) !== media.sha256) pending.push(planItem);
    } catch { pending.push(planItem); }
  }
  if (!pending.length) {
    if (changed) await saveCatalog(catalog);
    console.log(`Sin medios pendientes de síntesis; ${selectedReferences.length} referencias seleccionadas, incluidas grabaciones humanas que conservan su estado planned.`);
    return;
  }
  const engine = await engineInfo();
  if (!engine) {
    const checkedAt = new Date().toISOString();
    const pendingIds = new Set(pending.map(({ reference }) => reference.audioRef));
    for (const media of catalog.resources) {
      if (media.kind !== 'audio' || media.status !== 'planned') continue;
      if (selectedIds ? !pendingIds.has(media.id) : (!pendingIds.has(media.id) && media.plannedReason)) continue;
      media.plannedReason = `VOICEVOX local en ${engineUrl} no respondió en ${checkedAt}; ${media.id} permanece sin archivo reproducible.`;
    }
    await saveCatalog(catalog);
    console.log(`VOICEVOX no responde en ${engineUrl}; ${pending.length} referencias quedan registradas como planned con motivo individual. Pendiente ARGON-OPT-10.`);
    return;
  }
  const ffmpegCheck = spawnSync(ffmpeg, ['-hide_banner', '-encoders'], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  if (ffmpegCheck.error) throw ffmpegCheck.error;
  if (ffmpegCheck.status !== 0 || !/\blibopus\b/.test(ffmpegCheck.stdout)) throw new Error(`${ffmpeg} debe incluir el encoder libopus.`);
  const voiceVersions = new Map(voiceCatalog.voices.map(voice => [voice.id, voiceVersionFor(voice, engine.speakers)]));
  if (changed) await saveCatalog(catalog);
  for (const { reference, voice } of pending) {
    const generated = await synthesize(reference, voice, voiceVersions.get(voice.id), engine.version);
    const media = catalog.resources.find(candidate => candidate.id === reference.audioRef);
    setGeneratedMetadata(media, reference, voice, generated);
    await saveCatalog(catalog);
    console.log(`AUDIO_RECORD ${JSON.stringify({ id: media.id, transcript: media.transcript, voiceId: voice.id, speakerId: voice.speakerId, speaker: voice.credit, engineVersion: engine.version, voiceVersion: media.production.voiceVersion, synthesisParameters: generated.audioQuery, encoding: media.production.settings, path: media.file, sha256: media.sha256, bytes: generated.bytes.length })}`);
    console.log(`${reference.audioRef}: ${generated.file} (${generated.bytes.length} bytes; ${voice.credit}; revisión pendiente).`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
