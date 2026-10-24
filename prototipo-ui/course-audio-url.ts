const files = import.meta.glob<string>('./assets/audio/**/*', { eager: true, query: '?url', import: 'default' });

/** Catalog paths use public/ for static course assets and prototipo-ui/ for bundled originals. */
export function courseAudioUrl(file: string | undefined): string | undefined {
  if (!file) return undefined;
  return file.startsWith('public/') ? `/${file.slice('public/'.length)}` : files[`./${file.replace(/^prototipo-ui\//u, '')}`];
}
