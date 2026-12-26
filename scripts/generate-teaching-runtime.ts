import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createTeachingSourceServer } from './lib/teaching-source-server.ts';

const root = process.cwd();
const sourcePaths = ['src/course/fundamentals-batch.json', 'src/course/kana-extension.json', 'src/course/yoon-batch.json', 'src/course/n5-nominal-batch.json', 'src/course/f07-batch.json', 'src/course/n5-communication-batch.json', 'src/course/f12-particles-batch.json'].map(path => resolve(root, path));
const teachingPath = resolve(root, 'src/course/teaching.ts');
const mediaSourcePath = resolve(root, 'src/course/media-catalog.json');
const audioVoiceCatalogPath = resolve(root, 'src/course/audio-voice-catalog.json');
const digest = value => createHash('sha256').update(value).digest('hex');
const pretty = value => `${JSON.stringify(value, null, 2)}\n`;
const sourceEntries = await Promise.all(sourcePaths.map(async path => ({ path, text: await readFile(path, 'utf8') })));
const sources = sourceEntries.map(entry => JSON.parse(entry.text));
const mediaSourceText = await readFile(mediaSourcePath, 'utf8');
const mediaSource = JSON.parse(mediaSourceText);
const audioVoiceCatalog = JSON.parse(await readFile(audioVoiceCatalogPath, 'utf8'));
const sourceHash = digest(sourceEntries.map(entry => digest(entry.text)).join('\n'));
const teachingSourceHash = digest(await readFile(teachingPath));
const mediaSourceHash = digest(mediaSourceText);
const outputs = new Map<string, string>();
for (const [index, source] of sources.entries()) {
  const { sourceRefs, teachingPlans, ...runtimeFields } = source;
  const generated = { sourceSha256: digest(sourceEntries[index].text) };
  const stem = ['fundamentals-batch', 'kana-extension', 'yoon-batch', 'n5-nominal-batch', 'f07-batch', 'n5-communication-batch', 'f12-particles-batch'][index];
  if (stem === 'n5-communication-batch') {
    outputs.set('src/course/n5-communication-sources.runtime.json', pretty({
      itemSources: Object.fromEntries(source.items.map(item => [item.id, item.source])),
      _generated: generated,
    }));
    runtimeFields.items = source.items.map(({ source: _source, ...item }) => item);
  }
  outputs.set(`src/course/${stem}.runtime.json`, pretty({ ...runtimeFields, teachingPlanCount: teachingPlans.length, _generated: generated }));
  outputs.set(`src/course/${stem}.teaching.json`, pretty({ sourceRefs, teachingPlans, _generated: generated }));
}
const checkOnly = process.argv.includes('--check');
const stale: string[] = [];
if (!checkOnly) {
  await writeFile(resolve(root, 'src/course/media-runtime.json'), pretty({ ...mediaSource, resources: mediaSource.resources, _generated: { sourceSha256: mediaSourceHash } }));
}
for (const [path, content] of outputs) {
  const absolute = resolve(root, path);
  if (checkOnly) {
    let current = '';
    try { current = await readFile(absolute, 'utf8'); } catch { /* generated artifact is missing */ }
    if (current !== content) stale.push(path);
  } else {
    await writeFile(absolute, content);
  }
}
if (checkOnly && stale.length) throw new Error(`Derivados de lote obsoletos o ausentes: ${stale.join(', ')}. Ejecuta node scripts/generate-teaching-runtime.ts.`);

const sourceServer = await createTeachingSourceServer(root, 'teaching-runtime');
const { server } = sourceServer;
try {
  const [teaching, catalog, f12Teaching, n5VerbTeaching, n5InflectionsRuntime, n4Teaching, n5SmallBuilder] = await Promise.all([
    server.ssrLoadModule('/src/course/teaching.ts'),
    server.ssrLoadModule('/src/course/catalog.ts'),
    server.ssrLoadModule('/src/course/f12-particles-teaching.ts'),
    server.ssrLoadModule('/src/course/n5-verb-teaching.ts'),
    server.ssrLoadModule('/src/course/n5-inflections-runtime.ts'),
    server.ssrLoadModule('/src/course/n4-short-forms-teaching.ts'),
    server.ssrLoadModule('/src/course/n5-small-batches.ts'),
  ]);
  sourceServer.assertSourceBoundary();
  const n5Inflections = n5InflectionsRuntime.buildN5Inflections(catalog.items, catalog.objectives);
  const n5Small = n5SmallBuilder.buildN5SmallBatches(catalog.items, catalog.objectives);
  const allTeachingPlans = [...teaching.teachingPlans, ...f12Teaching.f12TeachingPlans, ...n5VerbTeaching.n5VerbTeachingPlans, ...n5Inflections.teachingPlans, ...n4Teaching.n4ShortFormsTeachingPlans, ...n5Small.teachingPlans];
  const validation = teaching.validateTeaching(allTeachingPlans);
  if (!validation.valid) throw new Error(`Teaching inválido: ${validation.errors.join('; ')}`);
  const publicationIssueStrings: string[] = [], publicationIssueIndexes = new Map<string, number>();
  const publicationIssueIndex = value => {
    if (!publicationIssueIndexes.has(value)) {
      publicationIssueIndexes.set(value, publicationIssueStrings.length);
      publicationIssueStrings.push(value);
    }
    return publicationIssueIndexes.get(value);
  };
  const lessonIndexes = new Map<string, number>(catalog.lessons.map((lesson, index) => [lesson.id, index]));
  const objectiveIndexes = new Map<string, number>(catalog.objectives.map((objective, index) => [objective.id, index]));
  const reviewRecords: any[] = [], reviewRecordIndexes = new Map<string, number>();
  const reviewRecordIndex = review => {
    const key = JSON.stringify(review);
    if (!reviewRecordIndexes.has(key)) {
      reviewRecordIndexes.set(key, reviewRecords.length);
      reviewRecords.push(review);
    }
    return reviewRecordIndexes.get(key);
  };
  const plans = allTeachingPlans.map(plan => {
    const lessonIndex = lessonIndexes.get(plan.lessonId);
    if (lessonIndex === undefined) throw new Error(`Teaching plan references unknown lesson: ${plan.lessonId}`);
    const stepPrefix = `teach.${plan.lessonId}.`;
    const steps = plan.steps.map(step => {
      const introduced = step.introducedObjectiveIds.map(id => {
        const index = objectiveIndexes.get(id);
        if (index === undefined) throw new Error(`${plan.lessonId}/${step.id}: unknown introduced objective ${id}`);
        return index;
      });
      const id = step.id.startsWith(stepPrefix) ? `~${step.id.slice(stepPrefix.length)}` : step.id;
      const revisions = (step.previousRevisions ?? []).map(revision => [revision.id, revision.introducedObjectiveIds.map(objectiveId => {
        const index = objectiveIndexes.get(objectiveId);
        if (index === undefined) throw new Error(`${plan.lessonId}/${step.id}: unknown historical objective ${objectiveId}`);
        return index;
      })]);
      return revisions.length ? [id, introduced, step.legacyStepIds ?? [], revisions] : step.legacyStepIds?.length ? [id, introduced, step.legacyStepIds] : [id, introduced];
    });
    const issues = teaching.teachingSourcePublicationIssues(plan).map(publicationIssueIndex);
    const previousIntroduced = (plan.previousIntroducedObjectiveIds ?? []).map(objectiveId => {
      const index = objectiveIndexes.get(objectiveId);
      if (index === undefined) throw new Error(`${plan.lessonId}: unknown previous objective ${objectiveId}`);
      return index;
    });
    return plan.previousIntroducedObjectiveIds !== undefined ? [lessonIndex, steps, reviewRecordIndex(plan.review), issues, previousIntroduced] : [lessonIndex, steps, reviewRecordIndex(plan.review), issues];
  });
  const lessonIds = catalog.lessons.map(lesson => lesson.id);
  const activeItemIds = new Set<string>(catalog.items.map(item => item.id));
  const referencedMedia = new Set([
    ...catalog.lessons.map(lesson => lesson.coverMediaId).filter(Boolean),
    ...catalog.didacticUnits.flatMap(unit => unit.cover?.mediaId ? [unit.cover.mediaId] : []),
    ...catalog.lessons.flatMap(lesson => lesson.tasks.map(task => task.audioRef).filter(Boolean)),
    ...mediaSource.resources.filter(media => media.kind === 'audio' && media.status === 'planned' &&
      media.itemIds?.some(itemId => activeItemIds.has(itemId))).map(media => media.id),
  ]);
  const runtimeMedia: Record<string, any> = {
    schema: mediaSource.schema,
    resources: [],
    coverAttributions: [],
    coverLicenses: [],
    coverSourceUrls: [],
    coverRelations: [],
  };
const attributionIndices = new Map<string, number>(), licenseIndices = new Map<string, number>(), sourceUrlIndices = new Map<string, number>(), relationIndices = new Map<string, number>();
const voicevoxVoices: any[] = [], voicevoxVoiceIndices = new Map<string, number>();
const voicevoxProductions: any[] = [], voicevoxProductionIndices = new Map<string, number>();
const voicevoxDates: any[] = [], voicevoxDateIndices = new Map<string, number>();
const intern = (index, table, value) => {
  const key = JSON.stringify(value);
  if (!index.has(key)) { index.set(key, table.length); table.push(value); }
  return index.get(key);
};
const compactVoicevoxAudio = media => {
  const production = media.production, source = media.source, reviews = media.reviews;
  const sourceVoiceIndex = audioVoiceCatalog.voices.findIndex(voice => voice.id === production?.voiceId);
  const voice = audioVoiceCatalog.voices[sourceVoiceIndex];
  const settings = { container: 'ogg', codec: 'libopus', sampleRateHz: 24000, channels: 1, bitrateKbps: 32 };
  const reviewMatches = review => review?.status === 'checked' && review.reviewer === 'scripts/generate-audio.ts' &&
    review.reviewedAt === source.recordedAt && review.scope === (review === reviews.asset
      ? 'Ogg/Opus, tamaño, MIME y SHA-256 verificados.'
      : 'Correspondencia transcript/itemId/objetivo verificada contra src/content.') &&
    Object.keys(review).every(key => ['status', 'reviewer', 'reviewedAt', 'scope'].includes(key));
  if (!voice || media.kind !== 'audio' || media.status !== 'available' || media.mimeType !== 'audio/ogg' ||
      media.language !== 'ja' || media.system !== 'kana' || !Array.isArray(media.itemIds) || !media.itemIds.length ||
      !Array.isArray(media.uses) || JSON.stringify(media.uses) !== JSON.stringify(['teaching-audio', 'listening-practice-unverified', 'listening-model']) ||
      media.objective?.id !== `obj.${media.itemIds[0]}.listening-comprehension` ||
      media.objective?.statement !== 'Comprender de forma auditiva el contenido asociado a esta pregunta.' ||
      production?.method !== 'synthesized' || production.engine !== audioVoiceCatalog.engine.id || production.voiceId !== voice.id ||
      JSON.stringify(production.settings) !== JSON.stringify(settings) ||
      source.provider !== 'VOICEVOX' || source.workId !== `voicevox:${voice.id}:${media.id}` ||
      source.title !== `Audio sintetizado en kana: ${media.transcript}` || source.creator !== voice.creator ||
      source.speaker !== voice.credit || source.url !== voice.license.url || source.licenseUrl !== voice.license.url ||
      !/^\d{4}-\d{2}-\d{2}$/u.test(source.recordedAt ?? '') ||
      Object.keys(source).some(key => !['proposal', 'url', 'provider', 'workId', 'title', 'creator', 'speaker', 'recordedAt', 'licenseUrl'].includes(key)) ||
      !media.file?.startsWith('public/course-audio/') || !media.file.endsWith('.ogg') ||
      media.license?.id !== voice.license.id || media.license?.name !== voice.license.name ||
      media.license?.redistribution !== voice.license.redistribution || media.license?.url !== voice.license.url ||
      !reviewMatches(reviews.asset) || reviews.pronunciation?.status !== 'pending' ||
      Object.keys(reviews.pronunciation).some(key => !['status', 'note'].includes(key)) || !reviewMatches(reviews.didactic)) return undefined;
  const voiceIndex = intern(voicevoxVoiceIndices, voicevoxVoices,
    [voice.id, voice.creator, voice.credit, voice.license]);
  const productionIndex = intern(voicevoxProductionIndices, voicevoxProductions,
    [production.engineVersion, production.voiceVersion]);
  const dateIndex = intern(voicevoxDateIndices, voicevoxDates, source.recordedAt);
  return ['voicevox', media.id, media.transcript, media.itemIds, voiceIndex, productionIndex, dateIndex, media.file];
};
for (const media of mediaSource.resources.filter(media => media.kind === 'audio' && media.status === 'available' || media.coverFor?.length || referencedMedia.has(media.id))) {
  if (media.kind !== 'image' || !media.semantic?.planId) {
    if (media.kind === 'audio') {
      const compact = compactVoicevoxAudio(media);
      if (compact) { runtimeMedia.resources.push(compact); continue; }
    }
    runtimeMedia.resources.push(media.kind === 'audio' ? (() => {
      const { sha256: _sha256, intendedUse: _intendedUse, source, reviews, ...audio } = media;
      const { proposal: _proposal, ...attribution } = source;
      return {
        ...audio,
        source: attribution,
        reviews: Object.fromEntries(Object.entries(reviews).map(([key, rawReview]) => {
          const review = rawReview as Record<string, any> | undefined;
          if (!review) return [key, review];
          const { note: _note, ...statusAndEvidence } = review;
          return [key, statusAndEvidence];
        })),
      };
    })() : media.kind === 'image' ? (() => {
      const { itemIds: _itemIds, derivedFrom: _derivedFrom, ...cover } = media;
      return { ...cover, reviews: Object.fromEntries(Object.entries(media.reviews).map(([key, rawReview]) => { const review = rawReview as Record<string, any> | undefined; return [key, review ? { status: review.status } : undefined]; }).filter(([, review]) => review)) };
    })() : media);
    continue;
  }
  const { planId } = media.semantic;
  const targetId = planId.replace(/^thematic\./, '');
  if (planId !== `thematic.${targetId}` || JSON.stringify(media.coverFor) !== JSON.stringify([targetId]) ||
      media.source.workId !== `shirube-composition:${planId}` || media.source.title !== media.alt || !media.source.url ||
      media.file !== `prototipo-ui/assets/course-covers/${planId}.svg` || media.id !== `cover.reference.${planId}` ||
      media.kind !== 'image' || media.status !== 'available' || media.mimeType !== 'image/svg+xml' || media.decorative !== false ||
      JSON.stringify(media.uses) !== JSON.stringify(['course-cover']) || media.reviews.asset?.status !== 'checked' || media.reviews.didactic?.status !== 'pending' ||
      Object.keys(media.source).some(key => !['provider', 'creator', 'url', 'title', 'workId'].includes(key))) {
    throw new Error(`Cover metadata cannot be compacted without changing its contract: ${media.id}`);
  }
  const attribution = [media.source.provider ?? '', media.source.creator ?? ''];
  const attributionKey = JSON.stringify(attribution);
  if (!attributionIndices.has(attributionKey)) {
    attributionIndices.set(attributionKey, runtimeMedia.coverAttributions.length);
    runtimeMedia.coverAttributions.push(attribution);
  }
  const license = media.license;
  const licenseKey = JSON.stringify(license);
  if (!licenseIndices.has(licenseKey)) {
    licenseIndices.set(licenseKey, runtimeMedia.coverLicenses.length);
    runtimeMedia.coverLicenses.push(license);
  }
  if (!sourceUrlIndices.has(media.source.url)) {
    sourceUrlIndices.set(media.source.url, runtimeMedia.coverSourceUrls.length);
    runtimeMedia.coverSourceUrls.push(media.source.url);
  }
  if (!relationIndices.has(media.semantic.relation)) {
    relationIndices.set(media.semantic.relation, runtimeMedia.coverRelations.length);
    runtimeMedia.coverRelations.push(media.semantic.relation);
  }
  runtimeMedia.resources.push([
    planId,
    media.alt,
    media.semantic.itemIds,
    relationIndices.get(media.semantic.relation),
    attributionIndices.get(attributionKey),
    licenseIndices.get(licenseKey),
    sourceUrlIndices.get(media.source.url),
  ]);
}
if (voicevoxVoices.length) Object.assign(runtimeMedia, {
  voicevoxVoices,
  voicevoxProductions,
  voicevoxDates,
});
  outputs.set('src/course/media-runtime.json', pretty(runtimeMedia));
  if (plans.some(([lessonIndex]) => typeof lessonIds[lessonIndex] !== 'string')) throw new Error('Índice contiene planes para lecciones ausentes.');
  const index = {
    schema: 1,
    sourceSha256: sourceHash,
    teachingSourceSha256: teachingSourceHash,
    publicationIssueStrings,
    reviewRecords,
    plans,
  };
  outputs.set('src/course/teaching-index.generated.json', pretty(index));
} finally {
  await sourceServer.close();
}

for (const [path, content] of outputs) {
  const absolute = resolve(root, path);
  if (checkOnly) {
    let current = '';
    try { current = await readFile(absolute, 'utf8'); } catch { /* generated artifact is missing */ }
    if (current !== content) stale.push(path);
  } else {
    await writeFile(absolute, content);
  }
}
if (stale.length) throw new Error(`Derivados de enseñanza obsoletos o ausentes: ${stale.join(', ')}. Ejecuta node scripts/generate-teaching-runtime.ts.`);
process.stdout.write(`${checkOnly ? 'Índice y proyección vigentes' : 'Índice y proyección generados'}: ${plansCount(outputs.get('src/course/teaching-index.generated.json'))} planes.\n`);

function plansCount(jsonText) {
  return JSON.parse(jsonText).plans.length;
}
