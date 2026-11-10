export {
  hasAudioAsset,
  playTeachingAudio,
  resolveAudioUrl
} from '../src/audio/index';

const coverModules = import.meta.glob('./assets/course-covers/*.svg', {
  eager: true,
  import: 'default'
}) as Record<string, string>;

const COVER_BY_ID: Record<string, string> = {};

for (const [filePath, assetUrl] of Object.entries(coverModules)) {
  const fileName = filePath.split('/').pop() ?? '';
  const id = fileName.replace(/\.svg$/i, '');
  if (id) {
    COVER_BY_ID[id] = assetUrl;
  }
}

const COVER_ALIASES: Record<string, string> = {
  'thematic.batch.f08.f08-1': 'thematic.demo.k-words',
  'thematic.batch.f09.f09-1': 'thematic.batch.n5.communication.courtesy',
  'thematic.batch.n5_01.n5-01-1': 'thematic.batch.n5.communication.identity',
  'thematic.batch.n5_02.n5-02-1': 'thematic.batch.n5.nominal.lexicon'
};

export function resolveCoverUrl(coverId: string): string {
  const direct = COVER_BY_ID[coverId];
  if (direct) return direct;
  const aliasKey = COVER_ALIASES[coverId];
  if (aliasKey && COVER_BY_ID[aliasKey]) {
    return COVER_BY_ID[aliasKey];
  }
  return COVER_BY_ID['thematic.demo.vowels'] ?? Object.values(COVER_BY_ID)[0] ?? '';
}

