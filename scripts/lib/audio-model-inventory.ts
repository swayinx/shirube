export const audioModelCategories = ['foundations', 'lemmas', 'examples', 'texts'];
const clean = value => typeof value === 'string' ? value.normalize('NFC').trim() : '';
const levels = new Set(['F', 'N5', 'N4', 'N3', 'N2', 'N1']);

function isCandidate(entry) {
  return entry.candidate === true || entry.jmdictCandidate === true || entry.teachingStatus === 'candidate' || entry.status === 'candidate';
}

function record({ id, category, level, source, sourceId, audioRef, mediaPath, model, role = 'model', status, reason }: {
  id: string;
  category: string;
  level: string;
  source: string;
  sourceId: string;
  audioRef?: string;
  mediaPath?: string;
  model?: Record<string, unknown>;
  role?: string;
  status: string;
  reason?: string;
}) {
  return {
    id, category, level, source, sourceId, ...(audioRef ? { audioRef } : {}), ...(mediaPath ? { mediaPath } : {}),
    ...(model ? { model } : {}), role, expected: role !== 'reference' && role !== 'exemption',
    status, ...(reason ? { reason } : {}),
  };
}

function classify(audioRef: string | undefined, mediaById: Map<string, Record<string, any>>, existingFiles: Set<string>) {
  if (!audioRef) return { status: 'missing-reference', reason: 'La fuente no declara audioRef.' };
  const media = mediaById.get(audioRef);
  if (!media || media.kind !== 'audio') return { status: 'missing-reference', reason: `audioRef ${audioRef} no apunta a un medio de audio en media-catalog.json.` };
  if (media.status === 'planned') return { status: 'planned', mediaPath: media.file, reason: clean(media.plannedReason) || 'El recurso sigue planned; no cuenta como disponible.' };
  if (media.status === 'available' && media.file && existingFiles.has(media.file)) return { status: 'available', mediaPath: media.file };
  return { status: 'missing-asset', mediaPath: media.file, reason: media.status === 'available'
    ? `El recurso available no tiene archivo existente: ${media.file || '(sin ruta)'}.`
    : `Estado de medio no utilizable: ${media.status || '(sin estado)'}.` };
}

/** Enumerates expected teaching audio slots from authored tables; no filesystem access. */
export function buildAudioModelInventory({
  lexiconTables = [],
  grammarTables = [],
  textTables = [],
  teachingModels = [],
  mediaResources = [],
  existingFiles = new Set<string>(),
}: {
  lexiconTables?: Array<Record<string, any>>;
  grammarTables?: Array<Record<string, any>>;
  textTables?: Array<Record<string, any>>;
  teachingModels?: Array<Record<string, any>>;
  mediaResources?: Array<Record<string, any>>;
  existingFiles?: Set<string>;
} = {}) {
  const mediaById = new Map<string, Record<string, any>>(mediaResources.map(media => [media.id, media]));
  const lexiconEntries = lexiconTables.flatMap(table => (table.entries ?? []).map(entry => ({ entry, level: table.level, domainId: table.domainId, sourcePath: table.sourcePath })));
  const canonicalById = new Map<string, Record<string, any>>(lexiconEntries.filter(({ entry }) => !entry.reusesCanonicalItemId && !isCandidate(entry)).map(value => [value.entry.id, value]));
  const teachingById = new Map<string, Record<string, any>>(teachingModels.map(model => [model.id, model]));
  const slots: Array<ReturnType<typeof record>> = [];
  const references: Array<ReturnType<typeof record>> = [];
  const seenCanonical = new Set<string>();

  for (const { entry, level: tableLevel, domainId, sourcePath } of lexiconEntries) {
    if (isCandidate(entry)) continue;
    const canonicalId = entry.reusesCanonicalItemId || entry.id;
    const legacy=teachingById.get(canonicalId);
    const canonical = canonicalById.get(canonicalId) ?? (legacy ? {entry:{...legacy,lemma:legacy.form},level:legacy.level,sourcePath:legacy.source} : { entry, level: tableLevel, domainId, sourcePath });
    if (!seenCanonical.has(canonicalId)) {
      seenCanonical.add(canonicalId);
      const { entry: modelEntry } = canonical;
      const state = classify(modelEntry.audioRef, mediaById, existingFiles);
      slots.push(record({
        id: `lemma:${canonicalId}`, category: 'lemmas', level: canonical.level,
        source: canonical.sourcePath ?? `src/content/lexicon/${canonical.domainId}.json`, sourceId: canonicalId,
        audioRef: modelEntry.audioRef, model: { form: modelEntry.lemma, reading: modelEntry.reading },
        role: modelEntry.densityRole === 'support' ? 'support' : 'primary', ...state,
      }));
    }
    for (const example of entry.examples ?? []) {
      if (!example?.id || !(clean(example.ja) || clean(example.reading))) continue;
      const state = classify(example.audioRef, mediaById, existingFiles);
      slots.push(record({
        id: `example:${example.id}`, category: 'examples', level: tableLevel,
        source: sourcePath ?? `src/content/lexicon/${domainId}.json`, sourceId: example.id,
        audioRef: example.audioRef, model: { ja: example.ja, reading: example.reading },
        role: entry.densityRole === 'support' ? 'support' : 'context', ...state,
      }));
    }
  }

  for(const model of teachingModels) {
    if(seenCanonical.has(model.id))continue;
    seenCanonical.add(model.id);
    slots.push(record({id:`model:${model.id}`,category:model.category,level:model.level,source:model.source,sourceId:model.id,
      audioRef:model.audioRef,model:{form:model.form,reading:model.reading},role:'primary',...classify(model.audioRef,mediaById,existingFiles)}));
  }

  for (const table of grammarTables) for (const pattern of table.patterns ?? []) {
    if (pattern.audioRef) {
      const state = classify(pattern.audioRef, mediaById, existingFiles);
      references.push(record({
        id: `pattern-reference:${pattern.id}`, category: 'pattern-references', level: table.level,
        source: table.sourcePath ?? `src/content/grammar/${table.domainId}.json`, sourceId: pattern.id,
        audioRef: pattern.audioRef, model: { patternId: pattern.id }, role: 'reference', ...state,
      }));
    }
    for (const example of pattern.examples ?? []) {
      if (!example?.id || !(clean(example.ja) || clean(example.reading))) continue;
      const state = classify(example.audioRef, mediaById, existingFiles);
      slots.push(record({
        id: `example:${example.id}`, category: 'examples', level: table.level,
        source: table.sourcePath ?? `src/content/grammar/${table.domainId}.json`, sourceId: example.id,
        audioRef: example.audioRef, model: { ja: example.ja, reading: example.reading }, role: 'context', ...state,
      }));
    }
  }

  for (const table of textTables) for (const passage of table.passages ?? []) {
    const source = table.sourcePath ?? `src/content/texts/${table.domainId}.json`;
    if (Array.isArray(passage.turns) && passage.turns.length) {
      passage.turns.forEach((turn, index) => {
        const id = turn.id || `${passage.id}.turn.${String(index + 1).padStart(2, '0')}`;
        const state = classify(turn.audioRef, mediaById, existingFiles);
        slots.push(record({ id: `text:${id}`, category: 'texts', level: table.level, source, sourceId: id,
          audioRef: turn.audioRef, model: { ja: turn.transcript, reading: turn.reading }, role: 'turn', ...state }));
      });
    } else if (passage.kind === 'reading') {
      slots.push(record({ id: `text:${passage.id}.body`, category: 'texts', level: table.level, source, sourceId: passage.id,
        model: { ja: passage.body, reading: passage.reading }, role: 'exemption', status: 'exempt',
        reason: 'El contrato de texts exige body para kind=reading y prohíbe turns; no exige audioRef para lectura (scripts/generate-text-runtime.ts).' }));
    } else {
      const state = classify(passage.audioRef, mediaById, existingFiles);
      slots.push(record({ id: `text:${passage.id}.body`, category: 'texts', level: table.level, source, sourceId: passage.id,
        audioRef: passage.audioRef, model: { ja: passage.body, reading: passage.reading }, role: 'body', ...state }));
    }
  }

  for (const slot of slots) if (!levels.has(slot.level)) throw new Error(`${slot.id}: nivel inválido ${slot.level}`);
  const summary: Record<string, Record<string, { expected: number; available: number; planned: number; missingReference: number; missingAsset: number; exempt: number }>> = {};
  for (const category of audioModelCategories) {
    summary[category] = {};
    for (const level of levels) {
      const entries = slots.filter(slot => slot.category === category && slot.level === level);
      summary[category][level] = {
        expected: entries.filter(slot => slot.expected).length,
        available: entries.filter(slot => slot.status === 'available').length,
        planned: entries.filter(slot => slot.status === 'planned').length,
        missingReference: entries.filter(slot => slot.status === 'missing-reference').length,
        missingAsset: entries.filter(slot => slot.status === 'missing-asset').length,
        exempt: entries.filter(slot => slot.status === 'exempt').length,
      };
    }
  }
  return { schema: 'shirube.audio-model-inventory.v1', slots, references, summary };
}
