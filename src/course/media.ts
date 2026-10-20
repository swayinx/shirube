import catalog from './media-runtime.json';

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
  semantic?: { planId:string; itemIds:string[]; relation:'unit-overview'|'kana-detail'|'lexical-scene'; note:string };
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
export type MediaPurpose = 'decorative-cover' | 'course-cover' | 'didactic' | 'teaching-audio' | 'listening-model';
export type MediaAccess = 'preview' | 'published';

export const mediaResources = catalog.resources as CourseMedia[];

/** Candidatos declarados para enseñanza de un ítem; conserva los planned para que la UI explique la falta de audio. */
export function teachingAudioForItem(itemId: string): CourseMedia[] {
  return mediaResources.filter(resource => resource.kind === 'audio' && resource.uses?.includes('teaching-audio') && resource.itemIds?.includes(itemId));
}

export function mediaFor(id: string): CourseMedia {
  const media = mediaResources.find(resource => resource.id === id);
  if (!media) throw new RangeError(`Unknown course media: ${id}`);
  return media;
}

export function mediaUsable(id: string, options: { purpose: MediaPurpose; access: MediaAccess }): { usable: boolean; reasons: string[] } {
  const media = mediaFor(id);
  const reasons: string[] = [];
  const review = (key: keyof CourseMedia['reviews'], purpose: string) => {
    if (media.reviews[key]?.status !== 'approved') reasons.push(`${purpose}: revisión ${key} pendiente o no aprobada`);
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
    if (options.purpose === 'teaching-audio' && options.access === 'preview') {
      if (!['checked', 'approved'].includes(media.reviews.asset?.status ?? '')) reasons.push('metadatos y archivo requieren comprobación técnica para enseñar');
      if (![media.source.provider, media.source.title, media.source.creator, media.source.speaker, media.source.recordedAt, media.source.licenseUrl].every(value => typeof value === 'string' && value.trim())) reasons.push('atribución completa de la grabación requerida');
    } else {
      review('pronunciation', options.access);
      review('didactic', options.access);
      if (options.access === 'published') review('asset', 'publicación');
    }
  }
  return { usable: reasons.length === 0, reasons };
}
