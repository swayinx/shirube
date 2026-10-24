import { expect, it } from 'vitest';
import { courseAudioUrl } from '../prototipo-ui/course-audio-url';
it('uses the same static-asset URL in teaching and listening without hiding public course audio', () => {
  expect(courseAudioUrl('public/course-audio/n5/model.ogg')).toBe('/course-audio/n5/model.ogg');
  expect(courseAudioUrl(undefined)).toBeUndefined();
  expect(courseAudioUrl('missing/file.ogg')).toBeUndefined();
});
