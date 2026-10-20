import catalog from './media-runtime.json';
import courseIndex from './lesson-payloads/catalog-index.json';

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
  semantic?: { planId:string; itemIds:string[]; relation:'unit-overview'|'kana-detail'|'lexical-scene'|'pattern-scene'; note:string };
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
  resources: Array<Omit<CourseMedia, 'id'|'kind'|'status'|'file'|'mimeType'|'source'|'license'|'decorative'|'coverFor'|'semantic'|'uses'|'reviews'> &
    Partial<Pick<CourseMedia, 'id'|'kind'|'status'|'file'|'mimeType'|'source'|'license'|'decorative'|'coverFor'|'uses'|'reviews'>> & {
      semantic?: Omit<NonNullable<CourseMedia['semantic']>, 'itemIds'> & { itemIds?: string[] };
      semanticItemIndices?: number[];
      coverAttributionIndex?: number;
      coverLicenseIndex?: number;
      coverSourceUrlIndex?: number;
    }>;
  coverAttributions?: Array<[provider: string, creator: string]>;
  coverLicenses?: Array<CourseMedia['license']>;
  coverSourceUrls?: string[];
};
const compactCatalog = catalog as unknown as CompactMediaCatalog;
export const mediaResources: CourseMedia[] = compactCatalog.resources.map(({ coverAttributionIndex, coverLicenseIndex, coverSourceUrlIndex, ...media }) => {
  const semanticItemIndices = (media as typeof media & { semanticItemIndices?: number[] }).semanticItemIndices;
  delete (media as typeof media & { semanticItemIndices?: number[] }).semanticItemIndices;
  if (coverAttributionIndex === undefined && coverLicenseIndex === undefined && coverSourceUrlIndex === undefined && semanticItemIndices === undefined) return media as CourseMedia;
  const attribution = compactCatalog.coverAttributions?.[coverAttributionIndex ?? -1];
  const license = compactCatalog.coverLicenses?.[coverLicenseIndex ?? -1];
  const sourceUrl = compactCatalog.coverSourceUrls?.[coverSourceUrlIndex ?? -1];
  const planId = media.semantic?.planId;
  if (!attribution || license === undefined || !sourceUrl || !planId || !media.alt || !semanticItemIndices) throw new TypeError(`Incomplete compact cover attribution: ${media.id}`);
  const targetId = planId.replace(/^thematic\./, '');
  const semanticItemIds = semanticItemIndices.map(index => courseIndex.items[index]?.[0]);
  if (semanticItemIds.some(id => typeof id !== 'string')) throw new RangeError(`Unknown compact cover item for ${planId}`);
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
    semantic: { ...media.semantic, itemIds: semanticItemIds as string[] } as CourseMedia['semantic'],
    uses: ['course-cover'],
    reviews: { asset: { status: 'checked' }, didactic: { status: 'pending' } },
    license,
  };
});

/** Candidatos declarados para enseñanza de un ítem; conserva los planned para que la UI explique la falta de audio. */
export function teachingAudioForItem(itemId: string): CourseMedia[] {
  return mediaResources.filter(resource => resource.kind === 'audio' && resource.uses?.includes('teaching-audio') && resource.itemIds?.includes(itemId));
}

export function mediaFor(id: string): CourseMedia {
  const media = mediaResources.find(resource => resource.id === id);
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
  const media = mediaResources.find(resource => resource.id === id);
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
  if (media.status !== 'available' || !media.file || !media.sha256) reasons.push('archivo disponible con hash requerido');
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
