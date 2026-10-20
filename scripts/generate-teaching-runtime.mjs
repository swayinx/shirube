import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const root = process.cwd();
const sourcePaths = ['src/course/fundamentals-batch.json', 'src/course/kana-extension.json', 'src/course/yoon-batch.json', 'src/course/n5-nominal-batch.json', 'src/course/f07-batch.json', 'src/course/n5-communication-batch.json', 'src/course/f12-particles-batch.json'].map(path => resolve(root, path));
const teachingPath = resolve(root, 'src/course/teaching.ts');
const mediaSourcePath = resolve(root, 'src/course/media-catalog.json');
const digest = value => createHash('sha256').update(value).digest('hex');
const pretty = value => `${JSON.stringify(value, null, 2)}\n`;
const sourceEntries = await Promise.all(sourcePaths.map(async path => ({ path, text: await readFile(path, 'utf8') })));
const sources = sourceEntries.map(entry => JSON.parse(entry.text));
const mediaSourceText = await readFile(mediaSourcePath, 'utf8');
const mediaSource = JSON.parse(mediaSourceText);
const compactCatalogIndex = JSON.parse(await readFile(resolve(root, 'src/course/lesson-payloads/catalog-index.json'), 'utf8'));
const itemIndexById = new Map(compactCatalogIndex.items.map((row, index) => [row[0], index]));
const sourceHash = digest(sourceEntries.map(entry => digest(entry.text)).join('\n'));
const teachingSourceHash = digest(await readFile(teachingPath));
const mediaSourceHash = digest(mediaSourceText);
const outputs = new Map();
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
const stale = [];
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
if (checkOnly && stale.length) throw new Error(`Derivados de lote obsoletos o ausentes: ${stale.join(', ')}. Ejecuta node scripts/generate-teaching-runtime.mjs.`);

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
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
  const n5Inflections = n5InflectionsRuntime.buildN5Inflections(catalog.items, catalog.objectives);
  const n5Small = n5SmallBuilder.buildN5SmallBatches(catalog.items, catalog.objectives);
  const allTeachingPlans = [...teaching.teachingPlans, ...f12Teaching.f12TeachingPlans, ...n5VerbTeaching.n5VerbTeachingPlans, ...n5Inflections.teachingPlans, ...n4Teaching.n4ShortFormsTeachingPlans, ...n5Small.teachingPlans];
  const deferredLessonIds = new Set(catalog.lessons.filter(lesson => lesson.payloadLoading === 'deferred').map(lesson => lesson.id));
  const validation = teaching.validateTeaching(allTeachingPlans);
  if (!validation.valid) throw new Error(`Teaching inválido: ${validation.errors.join('; ')}`);
  const publicationIssueStrings = [], publicationIssueIndexes = new Map();
  const publicationIssueIndex = value => {
    if (!publicationIssueIndexes.has(value)) {
      publicationIssueIndexes.set(value, publicationIssueStrings.length);
      publicationIssueStrings.push(value);
    }
    return publicationIssueIndexes.get(value);
  };
  const plans = allTeachingPlans.map(plan => ({
    lessonId: plan.lessonId,
    steps: plan.steps.map(step => ({ id: step.id, introducedObjectiveIds: step.introducedObjectiveIds })),
    review: plan.review,
    publicationIssueIndices: (deferredLessonIds.has(plan.lessonId) && plan.review.status === 'draft'
      ? ['El plan de enseñanza aún no tiene revisión aprobada.']
      : teaching.teachingPublicationIssues(plan.lessonId)).map(publicationIssueIndex),
  }));
  const lessonIds = catalog.lessons.map(lesson => lesson.id);
  const referencedMedia = new Set([
    ...catalog.lessons.map(lesson => lesson.coverMediaId).filter(Boolean),
    ...catalog.didacticUnits.flatMap(unit => unit.cover?.mediaId ? [unit.cover.mediaId] : []),
  ]);
  const runtimeMedia = {
    schema: mediaSource.schema,
    resources: [],
    coverAttributions: [],
    coverLicenses: [],
    coverSourceUrls: [],
    _generated: { sourceSha256: mediaSourceHash },
  };
const attributionIndices = new Map(), licenseIndices = new Map(), sourceUrlIndices = new Map();
for (const media of mediaSource.resources.filter(media => media.kind === 'audio' && media.status === 'available' || media.coverFor?.length || referencedMedia.has(media.id))) {
  if (media.kind !== 'image' || !media.semantic?.planId) {
    runtimeMedia.resources.push(media.kind === 'image' ? (() => {
      const { itemIds: _itemIds, derivedFrom: _derivedFrom, ...cover } = media;
      return { ...cover, reviews: Object.fromEntries(Object.entries(media.reviews).map(([key, review]) => [key, review ? { status: review.status } : undefined]).filter(([, review]) => review)) };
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
  const semanticItemIndices = media.semantic.itemIds.map(itemId => {
    const index = itemIndexById.get(itemId);
    if (index === undefined) throw new Error(`Unknown semantic cover item ${itemId} for ${media.id}`);
    return index;
  });
  const { itemIds: _itemIds, derivedFrom: _derivedFrom, source: _source, license: _license, file: _file, coverFor: _coverFor,
    id: _id, kind: _kind, status: _status, mimeType: _mimeType, decorative: _decorative, uses: _uses, reviews: _reviews, semantic, ...cover } = media;
  const { itemIds: _semanticItemIds, ...semanticDetails } = semantic;
  runtimeMedia.resources.push({
    ...cover,
    semantic: semanticDetails,
    semanticItemIndices,
    coverAttributionIndex: attributionIndices.get(attributionKey),
    coverLicenseIndex: licenseIndices.get(licenseKey),
    coverSourceUrlIndex: sourceUrlIndices.get(media.source.url),
    reviews: Object.fromEntries(Object.entries(media.reviews).map(([key, review]) => [key, review ? { status: review.status } : undefined]).filter(([, review]) => review)),
  });
}
  outputs.set('src/course/media-runtime.json', pretty(runtimeMedia));
  const lessonSet = new Set(lessonIds);
  if (plans.some(plan => !lessonSet.has(plan.lessonId))) throw new Error('Índice contiene planes para lecciones ausentes.');
  const index = {
    schema: 1,
    sourceSha256: sourceHash,
    teachingSourceSha256: teachingSourceHash,
    lessonIds,
    reviewLessonIds: [...catalog.reviewLessonIds],
    publicationIssueStrings,
    plans,
  };
  outputs.set('src/course/teaching-index.generated.json', pretty(index));
} finally {
  await server.close();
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
if (stale.length) throw new Error(`Derivados de enseñanza obsoletos o ausentes: ${stale.join(', ')}. Ejecuta node scripts/generate-teaching-runtime.mjs.`);
process.stdout.write(`${checkOnly ? 'Índice y proyección vigentes' : 'Índice y proyección generados'}: ${plansCount(outputs.get('src/course/teaching-index.generated.json'))} planes.\n`);

function plansCount(jsonText) {
  return JSON.parse(jsonText).plans.length;
}
