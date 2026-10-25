import { mediaIndex } from './course-shards';

export type MediaReview = { status: 'pending' | 'checked' | 'approved' | 'rejected' | 'not-required'; reviewer?: string; reviewedAt?: string; scope?: string; note?: string };
export type CourseMedia = {
  id: string;
  kind: 'image' | 'audio';
  status: 'available' | 'planned';
  file?: string;
  mimeType?: string;
  sha256?: string;
  source: { url?: string; provider?: string; workId?: string; proposal?: string; title?: string; creator?: string; speaker?: string; recordedAt?: string; licenseUrl?: string };
  license: { id: string; name: string; redistribution: string; url?: string } | null;
  decorative?: boolean;
  alt?: string;
  /** IDs exactos de unidades o lecciones que reciben esta obra como cubierta propia. */
  coverFor?: string[];
  semantic?: { planId:string; itemIds:string[]; relation:'unit-overview'|'kana-detail'|'lexical-scene'|'pattern-scene'|'phonetic-scene'; note:string };
  derivedFrom?: string[];
  objective?: { id: string; statement: string };
  /** Ítems del curso a los que pertenece este modelo; se guarda en el medio para evitar listas paralelas. */
  itemIds?: string[];
  uses?: MediaPurpose[];
  language?: string;
  transcript?: string;
  system?: string;
  intendedUse?: string;
  production?: AudioProduction;
  reviews: { asset: MediaReview; decorative?: MediaReview; didactic: MediaReview; pronunciation?: MediaReview };
};
/** Huella de síntesis para poder regenerar/comparar un audio; no prueba calidad ni licencia del modelo. */
export type AudioProduction = {
  method: 'synthesized';
  engine: string;
  engineVersion: string;
  voiceId: string;
  voiceVersion: string;
  modelId?: string;
  modelVersion?: string;
  settings?: Record<string, string | number>;
};
export type MediaPurpose = 'decorative-cover' | 'course-cover' | 'didactic' | 'teaching-audio' | 'listening-practice-unverified' | 'listening-model';
export type MediaAccess = 'preview' | 'published';

type CompactMediaCatalog = {
  resources: unknown[];
  coverAttributions?: Array<[provider: string, creator: string]>;
  coverLicenses?: Array<CourseMedia['license']>;
  coverSourceUrls?: string[];
  coverRelations?: NonNullable<CourseMedia['semantic']>['relation'][];
  voicevoxVoices?: Array<[id: string, creator: string, credit: string, license: NonNullable<CourseMedia['license']>]>;
  voicevoxProductions?: Array<[engineVersion: string, voiceVersion: string]>;
  voicevoxDates?: string[];
};
const compactCatalog = mediaIndex as unknown as CompactMediaCatalog;
const voicevoxSettings = { container: 'ogg', codec: 'libopus', sampleRateHz: 24000, channels: 1, bitrateKbps: 32 };

export function decodeCompactVoicevoxAudio(resource: unknown, tables: CompactMediaCatalog = compactCatalog): CourseMedia {
  if (!Array.isArray(resource) || resource[0] !== 'voicevox') throw new TypeError('Invalid compact VOICEVOX audio tuple.');
  const [, id, transcript, itemIds, voiceIndex, productionIndex, dateIndex, file] = resource;
  const voice = tables.voicevoxVoices?.[voiceIndex as number];
  const production = tables.voicevoxProductions?.[productionIndex as number];
  const date = tables.voicevoxDates?.[dateIndex as number];
  if (typeof id !== 'string' || typeof transcript !== 'string' || !Array.isArray(itemIds) || !itemIds.length ||
      itemIds.some(itemId => typeof itemId !== 'string') || !Number.isInteger(voiceIndex) || !voice ||
      !Number.isInteger(productionIndex) || !production || !Number.isInteger(dateIndex) || !date ||
      typeof file !== 'string' || !file.startsWith('public/course-audio/') || !file.endsWith('.ogg')) {
    throw new TypeError(`Invalid compact VOICEVOX audio metadata: ${String(id)}`);
  }
  const [voiceId, creator, credit, license] = voice;
  const [engineVersion, voiceVersion] = production;
  if (!license || !creator || !credit || !voiceId || !engineVersion || !voiceVersion || !/^\d{4}-\d{2}-\d{2}$/u.test(date)) {
    throw new TypeError(`Incomplete compact VOICEVOX audio metadata: ${id}`);
  }
  return {
    id, kind: 'audio', status: 'available', file, mimeType: 'audio/ogg',
    source: {
      url: license.url, provider: 'VOICEVOX', workId: `voicevox:${voiceId}:${id}`,
      title: `Audio sintetizado en kana: ${transcript}`, creator, speaker: credit,
      recordedAt: date, licenseUrl: license.url,
    },
    license,
    production: { method: 'synthesized', engine: 'voicevox-engine', engineVersion, voiceId, voiceVersion, settings: voicevoxSettings },
    uses: ['teaching-audio', 'listening-practice-unverified', 'listening-model'],
    language: 'ja', transcript, system: 'kana',
    objective: { id: `obj.${itemIds[0]}.listening-comprehension`, statement: 'Comprender de forma auditiva el contenido asociado a esta pregunta.' },
    itemIds: itemIds as string[],
    reviews: {
      asset: { status: 'checked', reviewer: 'scripts/generate-audio.mjs', reviewedAt: date, scope: 'Ogg/Opus, tamaño, MIME y SHA-256 verificados.' },
      pronunciation: { status: 'pending' },
      didactic: { status: 'checked', reviewer: 'scripts/generate-audio.mjs', reviewedAt: date, scope: 'Correspondencia transcript/itemId/objetivo verificada contra src/content.' },
    },
  };
}

export const mediaResources: CourseMedia[] = compactCatalog.resources.map(resource => {
  if (Array.isArray(resource)) {
    if (resource[0] === 'voicevox') return decodeCompactVoicevoxAudio(resource);
    const [planIdValue, altValue, itemIdsValue, relationIndexValue, attributionIndexValue, licenseIndexValue, sourceUrlIndexValue] = resource;
    if (typeof planIdValue !== 'string' || typeof altValue !== 'string' || !Array.isArray(itemIdsValue) ||
        !Number.isInteger(relationIndexValue) || !Number.isInteger(attributionIndexValue) || !Number.isInteger(licenseIndexValue) || !Number.isInteger(sourceUrlIndexValue)) {
      throw new TypeError('Invalid compact semantic cover tuple.');
    }
    const planId = planIdValue;
    const targetId = planId.replace(/^thematic\./, '');
    const attribution = compactCatalog.coverAttributions?.[attributionIndexValue as number];
    const license = compactCatalog.coverLicenses?.[licenseIndexValue as number];
    const sourceUrl = compactCatalog.coverSourceUrls?.[sourceUrlIndexValue as number];
    const relation = compactCatalog.coverRelations?.[relationIndexValue as number];
    if (!attribution || license === undefined || !sourceUrl || !relation || !targetId || !itemIdsValue.length || itemIdsValue.some(id => typeof id !== 'string')) {
      throw new TypeError(`Incomplete compact cover attribution: ${planId}`);
    }
    return {
      id: `cover.reference.${planId}`,
      kind: 'image', status: 'available', file: `prototipo-ui/assets/course-covers/${planId}.svg`, mimeType: 'image/svg+xml',
      sha256: 'verified-in-catalog',
      source: { provider: attribution[0], creator: attribution[1], url: sourceUrl, title: altValue, workId: `shirube-composition:${planId}` },
      license, decorative: false, alt: altValue, coverFor: [targetId], uses: ['course-cover'],
      semantic: { planId, itemIds: itemIdsValue as string[], relation, note: 'Consulta media-catalog.json para la nota editorial completa.' },
      reviews: { asset: { status: 'checked' }, didactic: { status: 'pending' } },
    };
  }
  if (!resource || typeof resource !== 'object') throw new TypeError('Invalid generated media resource.');
  const { coverAttributionIndex, coverLicenseIndex, coverSourceUrlIndex, ...media } = resource as Partial<CourseMedia> & {
    coverAttributionIndex?: number; coverLicenseIndex?: number; coverSourceUrlIndex?: number;
  };
  if (coverAttributionIndex === undefined && coverLicenseIndex === undefined && coverSourceUrlIndex === undefined) return media as CourseMedia;
  const attribution = compactCatalog.coverAttributions?.[coverAttributionIndex ?? -1];
  const license = compactCatalog.coverLicenses?.[coverLicenseIndex ?? -1];
  const sourceUrl = compactCatalog.coverSourceUrls?.[coverSourceUrlIndex ?? -1];
  const planId = media.semantic?.planId;
  if (!attribution || license === undefined || !sourceUrl || !planId || !media.alt || !media.semantic?.itemIds?.length) throw new TypeError(`Incomplete compact cover attribution: ${media.id}`);
  const targetId = planId.replace(/^thematic\./, '');
  return {
    ...media,
    id: media.id ?? `cover.reference.${planId}`,
    kind: media.kind ?? 'image',
    status: media.status ?? 'available',
    file: `prototipo-ui/assets/course-covers/${planId}.svg`,
    mimeType: media.mimeType ?? 'image/svg+xml',
    source: { provider: attribution[0], creator: attribution[1], url: sourceUrl, title: media.alt, workId: `shirube-composition:${planId}` },
    decorative: false,
    coverFor: [targetId],
    semantic: media.semantic as CourseMedia['semantic'],
    uses: ['course-cover'],
    reviews: { asset: { status: 'checked' }, didactic: { status: 'pending' } },
    license,
  };
});
const mediaById = new Map<string, CourseMedia>(mediaResources.map(resource => [resource.id, resource] as const));
const findMedia = (id: string) => mediaById.get(id) ?? mediaResources.find(resource => resource.id === id);

/** Candidatos declarados para enseñanza de un ítem; conserva los planned para que la UI explique la falta de audio. */
export function teachingAudioForItem(itemId: string): CourseMedia[] {
  return mediaResources.filter(resource => resource.kind === 'audio' && resource.uses?.includes('teaching-audio') && resource.itemIds?.includes(itemId));
}

export function mediaFor(id: string): CourseMedia {
  const media = findMedia(id);
  if (!media) throw new RangeError(`Unknown course media: ${id}`);
  return media;
}

/** Elige el propósito de escucha compatible con el estado real de pronunciación. */
export function listeningPurposeFor(media: CourseMedia): Extract<MediaPurpose, 'listening-practice-unverified' | 'listening-model'> | undefined {
  if (media.reviews.pronunciation?.status === 'approved' && media.uses?.includes('listening-model')) return 'listening-model';
  if (media.uses?.includes('listening-practice-unverified')) return 'listening-practice-unverified';
  if (media.uses?.includes('listening-model')) return 'listening-model';
  return undefined;
}

/** Contrato común para elegibilidad y UI; una pregunta no se responde sin audio usable. */
export function listeningPracticeUsable(id: string | undefined, access: MediaAccess): { usable: boolean; reasons: string[] } {
  if (!id) return { usable: false, reasons: ['falta una referencia de audio'] };
  const media = findMedia(id);
  if (!media) return { usable: false, reasons: ['el audio no está disponible en el runtime'] };
  const purpose = listeningPurposeFor(media);
  if (!purpose) return { usable: false, reasons: ['el medio no declara un propósito de escucha'] };
  return mediaUsable(id, { purpose, access });
}

export function mediaUsable(id: string, options: { purpose: MediaPurpose; access: MediaAccess }): { usable: boolean; reasons: string[] } {
  const media = mediaFor(id);
  const reasons: string[] = [];
  const review = (key: keyof CourseMedia['reviews'], purpose: string) => {
    if (media.reviews[key]?.status !== 'approved') reasons.push(`${purpose}: revisión ${key} pendiente o no aprobada`);
  };
  const checked = (key: keyof CourseMedia['reviews']) => {
    if (!['checked', 'approved'].includes(media.reviews[key]?.status ?? '')) reasons.push(`${options.purpose}: revisión ${key} requiere comprobación identificada`);
  };
  if (media.status !== 'available' || !media.file || !['checked', 'approved'].includes(media.reviews.asset?.status ?? '')) reasons.push('archivo disponible con comprobación técnica requerida');
  if (!media.license?.id || !media.license.name || !media.license.redistribution || !media.source.url) reasons.push('licencia y procedencia verificables requeridas');

  if (options.purpose === 'decorative-cover') {
    if (media.kind !== 'image' || media.decorative !== true || media.alt !== '') reasons.push('se requiere imagen marcada como decorativa con alternativa vacía');
    if (options.access === 'published') {
      review('asset', 'publicación');
      review('decorative', 'publicación');
    }
  } else if (options.purpose === 'course-cover') {
    if (media.kind !== 'image' || media.decorative !== false || !media.alt?.trim() || !media.uses?.includes('course-cover') ||
        !media.semantic?.planId || !media.semantic.itemIds.length || !media.semantic.note.trim() || !media.coverFor?.length) reasons.push('portada relacionada con contenido, alternativa y asociación curricular requeridas');
    if (!['checked','approved'].includes(media.reviews.asset?.status??'')) reasons.push('comprobación técnica de la composición requerida');
    if (options.access === 'published') { review('asset','publicación');review('didactic','publicación'); }
  } else if (options.purpose === 'didactic') {
    if (media.kind !== 'image' || media.decorative === true || !media.alt?.trim()) reasons.push('se requiere imagen didáctica con texto alternativo');
    review('didactic', options.access);
    if (options.access === 'published') review('asset', 'publicación');
  } else {
    if (media.kind !== 'audio') reasons.push('se requiere audio');
    if (!media.language || !media.transcript || !media.system || !media.objective?.id) reasons.push('idioma, transcripción, sistema y objetivo requeridos');
    if (!media.uses?.includes(options.purpose)) reasons.push(`el medio no declara el propósito ${options.purpose}`);
    if (options.purpose === 'listening-practice-unverified') {
      if (options.access !== 'preview') reasons.push('la escucha sin pronunciación aprobada solo se permite en preview');
      if (media.production?.method !== 'synthesized') reasons.push('la práctica no verificada requiere audio sintetizado con producción declarada');
      if (media.reviews.pronunciation?.status === 'approved') reasons.push('la pronunciación aprobada debe usar listening-model');
      checked('asset');
      checked('didactic');
      if (![media.source.provider, media.source.title, media.source.creator, media.source.speaker, media.source.recordedAt, media.source.licenseUrl].every(value => typeof value === 'string' && value.trim())) reasons.push('atribución completa de la grabación requerida');
    } else if (options.purpose === 'teaching-audio' && options.access === 'preview') {
      if (!['checked', 'approved'].includes(media.reviews.asset?.status ?? '')) reasons.push('metadatos y archivo requieren comprobación técnica para enseñar');
      if (![media.source.provider, media.source.title, media.source.creator, media.source.speaker, media.source.recordedAt, media.source.licenseUrl].every(value => typeof value === 'string' && value.trim())) reasons.push('atribución completa de la grabación requerida');
    } else if (options.purpose === 'listening-model') {
      review('pronunciation', options.access);
      review('didactic', options.access);
      if (options.access === 'published') review('asset', 'publicación');
      else checked('asset');
    } else {
      review('pronunciation', options.access);
      review('didactic', options.access);
      if (options.access === 'published') review('asset', 'publicación');
    }
  }
  return { usable: reasons.length === 0, reasons };
}
