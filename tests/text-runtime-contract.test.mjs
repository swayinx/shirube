import { describe, expect, it } from 'vitest';
import { buildTextCharacterProviders, missingPresentedCharacters, textVoiceIssues } from '../scripts/lib/text-runtime-contract.mjs';

const payload = (objectives = [], items = [], steps = [], review = false) => ({
  ...(review ? { review: true } : {}), objectives, items, teachingPlan: { steps },
});

describe('text runtime teaching and voice contracts', () => {
  it('does not credit vocabulary found only in the global review bank', () => {
    const path = ['lesson.earlier', 'lesson.text', 'review.all-introduced'];
    const payloadByLesson = new Map([
      ['lesson.earlier', payload()], ['lesson.text', payload()],
      ['review.all-introduced', payload([{ id: 'obj.word.future.read', itemId: 'word.future', modality: 'reading' }],
        [{ id: 'word.future', form: '揺れる' }], [{ introducedObjectiveIds: ['obj.word.future.read'] }], true)],
    ]);
    const providers = buildTextCharacterProviders(path, payloadByLesson);
    expect(missingPresentedCharacters({ id: 'text.earlier', body: '揺。' }, 0, providers)).toContain('揺');
  });

  it('credits only explicit reading objectives and rejects absent archaic kana', () => {
    const path = ['lesson.intro', 'lesson.text'];
    const payloadByLesson = new Map([
      ['lesson.intro', payload(
        [{ id: 'obj.kana.a.read', itemId: 'kana.a', modality: 'reading' }, { id: 'obj.word.example.write', itemId: 'word.example', modality: 'written-production' }],
        [{ id: 'kana.a', form: 'あ' }, { id: 'word.example', form: '𛀁' }],
        [{ introducedObjectiveIds: ['obj.kana.a.read'] }],
      )], ['lesson.text', payload()],
    ]);
    const providers = buildTextCharacterProviders(path, payloadByLesson);
    expect(missingPresentedCharacters({ id: 'text.kana', body: '𛀁。' }, 1, providers)).toContain('𛀁');
    expect(missingPresentedCharacters({ id: 'text.ok', body: 'あ。' }, 1, providers)).toEqual([]);
  });

  it('rejects unknown voices and shared audioRefs assigned to different voices across passages', () => {
    const tables = [
      [{ id: 'text.one', turns: [{ audioRef: 'audio.shared', voiceId: '2' }, { audioRef: 'audio.unknown', voiceId: '999' }] }],
      [{ id: 'text.two', turns: [{ audioRef: 'audio.shared', voiceId: '13' }] }],
    ];
    const passages = tables.flat();
    const issues = textVoiceIssues(passages, ['2', '13']);
    expect(issues).toHaveLength(2);
    expect(issues.join('\n')).toContain('voiceId 999');
    expect(issues.join('\n')).toContain('audio.shared declara voces 2 y 13');
  });

  it('accepts planned voice intent without requiring production, file, or license fields', () => {
    const passages = [{ id: 'text.planned', turns: [{ audioRef: 'audio.planned', voiceId: '2' }, { audioRef: 'audio.other', voiceId: '13' }] }];
    expect(textVoiceIssues(passages, ['2', '13'])).toEqual([]);
  });

  it('does not treat an accepted spelling variant as a displayed introduction', () => {
    const providers=buildTextCharacterProviders(['lesson.intro'],new Map([['lesson.intro',payload(
      [{id:'obj.word.read',itemId:'word.known',modality:'reading'}],
      [{id:'word.known',form:'あ',reading:'あ',forms:['揺']}],[{introducedObjectiveIds:['obj.word.read']}])]]));
    expect(missingPresentedCharacters({body:'揺。'},0,providers)).toEqual(['揺']);
  });
});
