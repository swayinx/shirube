import { describe, expect, it } from 'vitest';
import { createServer } from 'vite';

describe('motivos de medios en la elegibilidad de lección', () => {
  it('agrega motivos de audio concretos sin bloquear tareas no auditivas', async () => {
    const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
    try {
      const catalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
      const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
      const media = await server.ssrLoadModule('/src/course/media.ts');
      const eligibility = await server.ssrLoadModule('/src/course/eligibility.ts');
      const id = 'fixture.lesson-media-reasons';
      const listeningObjective = {
        id: `${id}.listening`, itemId: 'kana.a', unitId: 'fixture', modality: 'listening',
        dimension: 'listening-comprehension', status: 'draft', prerequisites: [], review: { status: 'draft', note: 'fixture' },
      };
      const readingObjective = {
        id: `${id}.reading`, itemId: 'kana.a', unitId: 'fixture', modality: 'reading',
        dimension: 'lexical-meaning-retrieval', status: 'draft', prerequisites: [], review: { status: 'draft', note: 'fixture' },
      };
      const audioRef = 'audio.fixture.lesson-media-reasons.missing-file';
      const readingTask = {
        id: `${id}.reading-task`, itemId: 'kana.a', kind: 'meaning', mode: 'independent', objectiveId: readingObjective.id,
        responseSpec: { language: 'es', system: 'free-text' },
      };
      const listeningTask = {
        id: `${id}.listening-task`, itemId: 'kana.a', kind: 'short-answer', mode: 'independent', objectiveId: listeningObjective.id,
        responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' }, audioRef,
      };
      const d12Task = { ...listeningTask, id: `${id}.d12-listening-task`, audioRef: 'audio.n5.d12.text.directions.question-south' };
      const lesson = { id, review: false, introducedObjectiveIds: [], tasks: [readingTask, listeningTask, d12Task, { ...listeningTask, id: `${id}.listening-duplicate` }] };
      catalog.objectives.push(listeningObjective, readingObjective);
      catalog.objectiveById.set(listeningObjective.id, listeningObjective);
      catalog.objectiveById.set(readingObjective.id, readingObjective);
      catalog.lessons.push(lesson);
      catalog.lessonById.set(id, lesson);
      const d12Audio = media.mediaResources.find((resource: { id: string }) => resource.id === 'audio.n5.d12.text.directions.question-south');
      const fixtureAudio = structuredClone(d12Audio);
      fixtureAudio.id = audioRef;
      fixtureAudio.file = undefined;
      fixtureAudio.plannedReason = 'Fixture: archivo de audio ausente.';
      media.mediaResources.push(fixtureAudio);
      try {
        const empty = sessionApi.freshSession();
        const preview = { access: 'preview' as const };
        const audio = media.mediaResources.find((resource: { id: string }) => resource.id === audioRef);
        expect(audio).toBeDefined();
        expect(audio.status).toBe('available');
        expect(d12Audio.status).toBe('available');

        const reading = eligibility.eligibilityForTask(readingTask, empty, preview);
        const listening = eligibility.eligibilityForTask(listeningTask, empty, preview);
        const availableD12Listening = eligibility.eligibilityForTask(d12Task, empty, preview);
        const aggregate = eligibility.eligibilityForLesson(id, empty, preview);
        const audioReason = listening.reasons.find((reason: string) => reason.includes(audioRef));

        expect(reading.eligible).toBe(true);
        expect(reading.reasons.join(' ')).not.toContain('Escucha bloqueada');
        expect(availableD12Listening.eligible).toBe(true);
        expect(availableD12Listening.reasons.join(' ')).not.toContain(d12Audio.plannedReason);
        expect(listening.eligible).toBe(false);
        expect(audioReason).toContain(audioRef);
        expect(audioReason).toContain(audio.plannedReason);
        expect(aggregate.eligible).toBe(false);
        expect(aggregate.reasons).toContain(audioReason);
        expect(aggregate.reasons.filter((reason: string) => reason === audioReason)).toHaveLength(1);
      } finally {
        media.mediaResources.splice(media.mediaResources.indexOf(fixtureAudio), 1);
        catalog.lessonById.delete(id);
        catalog.lessons.splice(catalog.lessons.indexOf(lesson), 1);
        catalog.objectiveById.delete(listeningObjective.id);
        catalog.objectiveById.delete(readingObjective.id);
        catalog.objectives.splice(catalog.objectives.indexOf(listeningObjective), 1);
        catalog.objectives.splice(catalog.objectives.indexOf(readingObjective), 1);
      }
    } finally {
      await server.close();
    }
  }, 15000);
});
