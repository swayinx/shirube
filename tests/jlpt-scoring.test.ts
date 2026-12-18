import { describe, expect, it } from 'vitest';
import {
  flattenExamQuestions,
  hasPlayableQuestionAudio,
  validateJlptExam,
  type JlptExam,
  type JlptMondaiFormat
} from '../src/jlpt/exam-schema';
import {
  JLPT_DISCLAIMER_ES,
  PASS_SECTION_MIN,
  SECTION_MAX_SCORE,
  TOTAL_MAX_SCORE,
  TOTAL_PASS_MIN_BY_LEVEL,
  computeScaledSectionScore,
  scoreJlptExam
} from '../src/jlpt/exam-scoring';
import n5Sample from '../src/jlpt/exams/n5-sample.json';
import n4Sample from '../src/jlpt/exams/n4-sample.json';
import n3Sample from '../src/jlpt/exams/n3-sample.json';

const EXAMS: JlptExam[] = [
  n5Sample as unknown as JlptExam,
  n4Sample as unknown as JlptExam,
  n3Sample as unknown as JlptExam
];

const REQUIRED_MONDAI: JlptMondaiFormat[] = [
  'kanji-reading',
  'orthography',
  'context-vocab',
  'paraphrase',
  'grammar-choice',
  'star-reorder',
  'reading-short',
  'reading-info',
  'listening-immediate',
  'listening-task'
];

describe('JLPT sample banks schema & integrity', () => {
  it('all 3 sample banks pass validateJlptExam with zero issues', () => {
    for (const exam of EXAMS) {
      const issues = validateJlptExam(exam);
      expect(issues, `Issues in ${exam.id}: ${JSON.stringify(issues)}`).toEqual([]);
    }
  });

  it('has unique question IDs across all 3 exams and covers every core Mondai', () => {
    const globalIds = new Set<string>();
    for (const exam of EXAMS) {
      const questions = flattenExamQuestions(exam);
      expect(questions.length).toBeGreaterThanOrEqual(8);

      const seenMondai = new Set<JlptMondaiFormat>();
      for (const q of questions) {
        expect(globalIds.has(q.id)).toBe(false);
        globalIds.add(q.id);
        seenMondai.add(q.mondai);
      }

      for (const mondai of REQUIRED_MONDAI) {
        expect(seenMondai.has(mondai), `${exam.id} missing ${mondai}`).toBe(true);
      }
    }
  });

  it('has specific non-empty whyWrongEs on every distractor and consistent star-reorder', () => {
    for (const exam of EXAMS) {
      for (const q of flattenExamQuestions(exam)) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);

        const seenReasons = new Set<string>();
        q.options.forEach((opt, idx) => {
          if (idx !== q.correctIndex) {
            const reason = opt.whyWrongEs?.trim() ?? '';
            expect(reason.length, `${q.id} option ${opt.id} missing whyWrongEs`).toBeGreaterThan(8);
            expect(seenReasons.has(reason), `${q.id} duplicate whyWrongEs`).toBe(false);
            seenReasons.add(reason);
          }
        });

        if (q.mondai === 'star-reorder') {
          expect(q.starReorder).toBeDefined();
          const spec = q.starReorder!;
          const sortedOrder = [...spec.correctOrder].sort((a, b) => a - b);
          expect(sortedOrder).toEqual([0, 1, 2, 3]);
          const expectedStarText = spec.fragments[spec.correctOrder[spec.starPosition]];
          expect(q.options[q.correctIndex].text).toBe(expectedStarText);
        }
      }
    }
  });

  it('honestly flags listening items without fake URLs when manifest asset is absent', () => {
    for (const exam of EXAMS) {
      const listening = flattenExamQuestions(exam).filter((q) => q.section === 'listening');
      expect(listening.length).toBeGreaterThanOrEqual(2);
      for (const q of listening) {
        if (!hasPlayableQuestionAudio(q)) {
          expect(q.audioAssetId).toBeNull();
          expect(q.audioNoteEs).toContain('build-multivoice-audio.py');
          expect(q.transcriptJp?.trim().length ?? 0).toBeGreaterThan(0);
        }
      }
    }
  });

  it('validateJlptExam detects missing whyWrongEs, bad star-reorder, and unknown audioAssetId', () => {
    const broken: JlptExam = structuredClone(EXAMS[0]);
    const vocabQ = broken.sections[0].questions[0];
    vocabQ.options[0].whyWrongEs = '';
    const starQ = broken.sections[1].questions.find((q) => q.mondai === 'star-reorder')!;
    starQ.starReorder!.starPosition = 0;
    const listenQ = broken.sections[2].questions[0];
    listenQ.audioAssetId = 'non-existent-jlpt-audio-id';

    const issues = validateJlptExam(broken);
    expect(issues.some((i) => i.message.includes('whyWrongEs'))).toBe(true);
    expect(issues.some((i) => i.path.includes('starReorder'))).toBe(true);
    expect(issues.some((i) => i.path.includes('audioAssetId'))).toBe(true);
  });
});

describe('JLPT scoring & elimination cutoffs', () => {
  it('computes 0–60 scaled scores cleanly', () => {
    expect(computeScaledSectionScore(0, 4)).toBe(0);
    expect(computeScaledSectionScore(2, 4)).toBe(30);
    expect(computeScaledSectionScore(4, 4)).toBe(SECTION_MAX_SCORE);
    expect(computeScaledSectionScore(0, 0)).toBe(0);
    expect(PASS_SECTION_MIN).toBe(19);
    expect(TOTAL_MAX_SCORE).toBe(180);
    expect(TOTAL_PASS_MIN_BY_LEVEL).toEqual({ N5: 80, N4: 90, N3: 95 });
  });

  it('scores a perfect exam as 180/180 and passed with official disclaimer', () => {
    const exam = EXAMS[0];
    const answers: Record<string, number> = {};
    for (const q of flattenExamQuestions(exam)) {
      answers[q.id] = q.correctIndex;
    }

    const report = scoreJlptExam(exam, answers);
    expect(report.totalScaledScore).toBe(180);
    expect(report.passed).toBe(true);
    expect(report.failureReason).toBe('none');
    expect(report.failedSections).toEqual([]);
    expect(report.totalCorrect).toBe(report.totalQuestions);
    expect(report.totalUnanswered).toBe(0);
    expect(report.disclaimerEs).toBe(JLPT_DISCLAIMER_ES);
    expect(report.disclaimerEs).toMatch(/estimaci[oó]n interna/i);
    expect(report.disclaimerEs).toMatch(/IRT.*oficial/i);
    expect(report.disclaimerEs).toMatch(/JEES/i);

    const mondaiSum = report.mondaiBreakdown.reduce((acc, m) => acc + m.total, 0);
    expect(mondaiSum).toBe(report.totalQuestions);
  });

  it('fails when any section is below 19/60 even if total score exceeds the level minimum', () => {
    const n5Exam = EXAMS[0];
    const answers: Record<string, number> = {};
    for (const sec of n5Exam.sections) {
      if (sec.id !== 'listening') {
        for (const q of sec.questions) {
          answers[q.id] = q.correctIndex;
        }
      }
      // listening left unanswered => 0/60
    }

    const report = scoreJlptExam(n5Exam, answers);
    expect(report.totalScaledScore).toBe(120);
    expect(report.totalScaledScore).toBeGreaterThanOrEqual(TOTAL_PASS_MIN_BY_LEVEL.N5);
    expect(report.passedTotal).toBe(true);
    expect(report.failedSections).toEqual(['listening']);
    expect(report.passed).toBe(false);
    expect(report.failureReason).toBe('section_cutoff');
  });

  it('fails a 18/60 section cutoff while accepting 19/60', () => {
    const synthExam: JlptExam = {
      schemaVersion: '1.0',
      id: 'jlpt-cutoff-boundary',
      level: 'N5',
      titleEs: 'Boundary Test',
      subtitleEs: 'Cutoff 18 vs 19',
      isSample: true,
      sourceNoteEs: 'Test only',
      sections: [
        {
          id: 'vocabulary',
          titleEs: 'Vocab',
          titleJp: '語彙',
          timeLimitSeconds: 60,
          officialDurationMinutes: 20,
          instructionsEs: 'Test',
          questions: Array.from({ length: 60 }, (_, idx) => ({
            id: `v-${idx}`,
            section: 'vocabulary' as const,
            mondai: 'kanji-reading' as const,
            promptEs: 'Q',
            options: [
              { id: 'a', text: 'A' },
              { id: 'b', text: 'B', whyWrongEs: 'No' },
              { id: 'c', text: 'C', whyWrongEs: 'No' }
            ],
            correctIndex: 0,
            explanationEs: 'Ok'
          }))
        },
        {
          id: 'grammar_reading',
          titleEs: 'Grammar',
          titleJp: '文法',
          timeLimitSeconds: 60,
          officialDurationMinutes: 40,
          instructionsEs: 'Test',
          questions: [
            {
              id: 'g-0',
              section: 'grammar_reading',
              mondai: 'grammar-choice',
              promptEs: 'Q',
              options: [
                { id: 'a', text: 'A' },
                { id: 'b', text: 'B', whyWrongEs: 'No' },
                { id: 'c', text: 'C', whyWrongEs: 'No' }
              ],
              correctIndex: 0,
              explanationEs: 'Ok'
            }
          ]
        },
        {
          id: 'listening',
          titleEs: 'Listening',
          titleJp: '聴解',
          timeLimitSeconds: 60,
          officialDurationMinutes: 30,
          instructionsEs: 'Test',
          questions: [
            {
              id: 'l-0',
              section: 'listening',
              mondai: 'listening-immediate',
              promptEs: 'Q',
              transcriptJp: 'はい',
              audioAssetId: null,
              audioNoteEs: 'Sin audio (build-multivoice-audio.py)',
              options: [
                { id: 'a', text: 'A' },
                { id: 'b', text: 'B', whyWrongEs: 'No' },
                { id: 'c', text: 'C', whyWrongEs: 'No' }
              ],
              correctIndex: 0,
              explanationEs: 'Ok'
            }
          ]
        }
      ]
    };

    const answers18: Record<string, number> = { 'g-0': 0, 'l-0': 0 };
    for (let i = 0; i < 18; i++) answers18[`v-${i}`] = 0;
    const r18 = scoreJlptExam(synthExam, answers18);
    expect(r18.totalScaledScore).toBe(138);
    expect(r18.passed).toBe(false);
    expect(r18.failureReason).toBe('section_cutoff');
    expect(r18.failedSections).toEqual(['vocabulary']);

    const answers19 = { ...answers18, 'v-18': 0 };
    const r19 = scoreJlptExam(synthExam, answers19);
    expect(r19.totalScaledScore).toBe(139);
    expect(r19.passed).toBe(true);
    expect(r19.failureReason).toBe('none');
  });

  it('detects total_below_min when every section passes >=19/60', () => {
    const n3Exam = EXAMS[2];
    const answers: Record<string, number> = {};
    // 2/4 vocab (30/60), 2/4 grammar_reading (30/60), 1/2 listening (30/60) => total 90 < 95
    answers['n3-v-01'] = n3Exam.sections[0].questions[0].correctIndex;
    answers['n3-v-02'] = n3Exam.sections[0].questions[1].correctIndex;
    answers['n3-g-01'] = n3Exam.sections[1].questions[0].correctIndex;
    answers['n3-g-02'] = n3Exam.sections[1].questions[1].correctIndex;
    answers['n3-l-01'] = n3Exam.sections[2].questions[0].correctIndex;

    const report = scoreJlptExam(n3Exam, answers);
    expect(report.totalScaledScore).toBe(90);
    expect(report.totalPassMin).toBe(95);
    expect(report.failedSections).toEqual([]);
    expect(report.passedTotal).toBe(false);
    expect(report.passed).toBe(false);
    expect(report.failureReason).toBe('total_below_min');
  });

  it('populates selectedWhyWrongEs when a wrong distractor is chosen', () => {
    const n5Exam = EXAMS[0];
    const q = n5Exam.sections[0].questions[0];
    const wrongIdx = 0; // でんき
    const report = scoreJlptExam(n5Exam, { [q.id]: wrongIdx });
    const rev = report.questionReviews.find((r) => r.questionId === q.id)!;
    expect(rev.isCorrect).toBe(false);
    expect(rev.selectedWhyWrongEs).toBe(q.options[wrongIdx].whyWrongEs);
  });

  it('reports blank exam as both cutoff and total failure', () => {
    const report = scoreJlptExam(EXAMS[1], {});
    expect(report.totalScaledScore).toBe(0);
    expect(report.passed).toBe(false);
    expect(report.failureReason).toBe('both');
    expect(report.failedSections).toEqual(['vocabulary', 'grammar_reading', 'listening']);
  });
});
