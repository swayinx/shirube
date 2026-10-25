import { readFileSync } from 'node:fs';
import { validateTaskContract as validateSourceTaskContract } from '../src/course/catalog';
import { expect, it } from 'vitest';
import { openResponseSupported, responseFormatLabel, responseLanguageTag, shortAnswerResponseSupported } from '../src/course/response-contract';
import { itemFor, lessons, objectiveForTask, validateTaskContract as validateRuntimeTaskContract } from '../src/course/catalog-runtime';
import { decodeSession, freshSession, independent, recordAnswer } from '../src/course/session';

it('describes the declared answer format independently of listening', () => {
  const latin = { language: 'ja', system: 'romaji', input: 'keyboard' as const };
  const spanish = { language: 'es', system: 'free-text', input: 'keyboard' as const };
  expect(shortAnswerResponseSupported(latin)).toBe(true);
  expect(responseFormatLabel(latin)).toBe('letras latinas');
  expect(responseLanguageTag(latin)).toBe('ja-Latn');
  expect(responseFormatLabel(spanish)).toBe('español');
  expect(openResponseSupported(spanish)).toBe(true);
  expect(openResponseSupported({ ...spanish, input: 'speech' })).toBe(false);
  expect(() => responseFormatLabel({ ...spanish, system: 'unknown' })).toThrow();
});

it('keeps a Spanish listening interpretation ungraded after saving and replay', () => {
  const lesson = lessons.find(lesson => lesson.tasks.some(task => task.kind === 'open-response'
    && task.responseSpec.language === 'es' && objectiveForTask(task).dimension === 'listening-comprehension'));
  expect(lesson).toBeDefined();
  const taskIndex = lesson!.tasks.findIndex(task => task.kind === 'open-response');
  const task = lesson!.tasks[taskIndex];
  for (const answer of ['Una interpretación contextual.', 'Otra interpretación diferente.']) {
    const session = { ...freshSession(), started: true, phase: 'practice' as const,
      lessonIndex: lessons.indexOf(lesson!), taskIndex, answer };
    const submitted = recordAnswer(session, false, itemFor(task.itemId), task);
    const replayed = decodeSession(JSON.parse(JSON.stringify(submitted)));
    expect(replayed.attempts.at(-1)?.outcome).toBe('submitted-for-review');
    expect(replayed.attempts.at(-1)?.answer).toBe(answer);
    expect(independent(replayed.attempts.at(-1)!)).toBe(false);
    expect(replayed.attempts.at(-1)?.evaluationVersion).toBeUndefined();
  }
});

it('validates hydrated listening tasks identically in source and runtime', () => {
  const f01 = JSON.parse(readFileSync('src/course/f01-batch.json','utf8'));
  const f08 = JSON.parse(readFileSync('src/course/f08-batch.json','utf8'));
  const f10 = JSON.parse(readFileSync('src/course/f10-batch.json','utf8'));
  const tasks = [f01.lessons[0].tasks[0], f08.lessons[0].tasks[0], f10.lessons.flatMap((lesson: any) => lesson.tasks).find((task: any) => task.kind === 'open-response')];
  for (const task of tasks) {
    const hydrated = {...task, payloadLoading: undefined};
    expect(() => validateSourceTaskContract(hydrated)).not.toThrow();
    expect(() => validateRuntimeTaskContract(hydrated)).not.toThrow();
    if (hydrated.kind === 'open-response') {
      const scored = {...hydrated,acceptedAnswers:['clave ficticia']};
      expect(() => validateSourceTaskContract(scored)).toThrow();
      expect(() => validateRuntimeTaskContract(scored)).toThrow();
    }
  }
});
