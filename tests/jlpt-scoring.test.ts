import { describe, expect, it } from 'vitest';
import {
  JLPT_LEVELS,
  JLPT_OFFICIAL_SPECS,
  flattenExamQuestions,
  getQuestionScoringBlock,
  hasPlayableQuestionAudio,
  validateJlptExam,
  type JlptExam,
  type JlptLevel,
  type JlptMondaiFormat,
  type JlptQuestion
} from '../src/jlpt/exam-schema';
import {
  JLPT_DIAGNOSTIC_DISCLAIMER_ES,
  JLPT_SCALED_DISCLAIMER_ES,
  PASS_SECTION_MIN,
  PASS_UNIFIED_LANG_READING_MIN,
  SECTION_MAX_SCORE,
  TOTAL_MAX_SCORE,
  TOTAL_PASS_MIN_BY_LEVEL,
  UNIFIED_LANG_READING_MAX_SCORE,
  canPauseInMode,
  classifyPacingStatus,
  computeScaledSectionScore,
  getOfficialStructure,
  scoreJlptExam
} from '../src/jlpt/exam-scoring';
import n5Sample from '../src/jlpt/exams/n5-sample.json';
import n4Sample from '../src/jlpt/exams/n4-sample.json';
import n3Sample from '../src/jlpt/exams/n3-sample.json';
import n2Sample from '../src/jlpt/exams/n2-sample.json';
import n1Sample from '../src/jlpt/exams/n1-sample.json';

const EXAMS: JlptExam[] = [
  n5Sample as unknown as JlptExam,
  n4Sample as unknown as JlptExam,
  n3Sample as unknown as JlptExam,
  n2Sample as unknown as JlptExam,
  n1Sample as unknown as JlptExam
];

const CORE_MONDAI: JlptMondaiFormat[] = [
  'kanji-reading',
  'context-vocab',
  'paraphrase',
  'grammar-choice',
  'star-reorder',
  'text-grammar',
  'reading-short',
  'reading-medium',
  'reading-info',
  'listening-immediate',
  'listening-task',
  'listening-point'
];

function makeDummyQuestion(
  id: string,
  section: 'vocabulary' | 'grammar_reading' | 'listening',
  mondai: JlptMondaiFormat
): JlptQuestion {
  const base: JlptQuestion = {
    id,
    section,
    mondai,
    promptEs: 'Pregunta de prueba',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B', whyWrongEs: 'Distractor B no aplica en esta prueba.' },
      { id: 'c', text: 'C', whyWrongEs: 'Distractor C no aplica en esta prueba.' }
    ],
    correctIndex: 0,
    explanationEs: 'Explicación de prueba.'
  };
  if (section === 'listening') {
    base.transcriptJp = 'はい、わかりました。';
    base.audioAssetId = null;
    base.audioNoteEs = 'Sin audio (build-multivoice-audio.py).';
  }
  if (mondai.startsWith('reading-') || mondai === 'text-grammar') {
    base.passageJp = 'テストの文章です。';
  }
  return base;
}

function makeFullLengthSyntheticExam(
  level: JlptLevel,
  counts: { vocab: number; grammar: number; reading: number; listening: number }
): JlptExam {
  const vocabQs = Array.from({ length: counts.vocab }, (_, i) =>
    makeDummyQuestion(`${level}-v-${i}`, 'vocabulary', 'kanji-reading')
  );
  const grammarQs = Array.from({ length: counts.grammar }, (_, i) =>
    makeDummyQuestion(`${level}-g-${i}`, 'grammar_reading', 'grammar-choice')
  );
  const readingQs = Array.from({ length: counts.reading }, (_, i) =>
    makeDummyQuestion(`${level}-r-${i}`, 'grammar_reading', 'reading-short')
  );
  const listeningQs = Array.from({ length: counts.listening }, (_, i) =>
    makeDummyQuestion(`${level}-l-${i}`, 'listening', 'listening-immediate')
  );
  const total = counts.vocab + counts.grammar + counts.reading + counts.listening;

  return {
    schemaVersion: '1.0',
    id: `jlpt-${level.toLowerCase()}-calibrated-test`,
    level,
    titleEs: `Calibrado ${level}`,
    subtitleEs: 'Prueba sintética completa',
    isSample: false,
    officialItemCount: total,
    strictExamMode: true,
    sourceNoteEs: 'Solo pruebas automatizadas.',
    sections: [
      {
        id: 'vocabulary',
        titleEs: 'Vocabulario y kanji',
        titleJp: '文字・語彙',
        timeLimitSeconds: 600,
        officialDurationMinutes: 30,
        instructionsEs: 'Test',
        questions: vocabQs
      },
      {
        id: 'grammar_reading',
        titleEs: 'Gramática y lectura',
        titleJp: '文法・読解',
        timeLimitSeconds: 1200,
        officialDurationMinutes: 60,
        instructionsEs: 'Test',
        questions: [...grammarQs, ...readingQs]
      },
      {
        id: 'listening',
        titleEs: 'Comprensión auditiva',
        titleJp: '聴解',
        timeLimitSeconds: 900,
        officialDurationMinutes: 40,
        instructionsEs: 'Test',
        questions: listeningQs
      }
    ]
  };
}

describe('JLPT sample banks schema & integrity (N5–N1)', () => {
  it('supports all 5 levels and passes validateJlptExam with zero issues', () => {
    expect(JLPT_LEVELS).toEqual(['N5', 'N4', 'N3', 'N2', 'N1']);
    expect(EXAMS.map((e) => e.level)).toEqual(['N5', 'N4', 'N3', 'N2', 'N1']);
    for (const exam of EXAMS) {
      expect(exam.isSample).toBe(true);
      expect(exam.strictExamMode).toBe(true);
      expect(exam.officialItemCount).toBe(JLPT_OFFICIAL_SPECS[exam.level].officialItemCount);
      const issues = validateJlptExam(exam);
      expect(issues, `Issues in ${exam.id}: ${JSON.stringify(issues)}`).toEqual([]);
    }
  });

  it('has unique question IDs across all 5 exams and covers expanded Mondai formats', () => {
    const globalIds = new Set<string>();
    const allSeenMondai = new Set<JlptMondaiFormat>();

    for (const exam of EXAMS) {
      const questions = flattenExamQuestions(exam);
      expect(questions.length).toBeGreaterThanOrEqual(14);

      const seenMondai = new Set<JlptMondaiFormat>();
      for (const q of questions) {
        expect(globalIds.has(q.id), `Duplicate id ${q.id}`).toBe(false);
        globalIds.add(q.id);
        seenMondai.add(q.mondai);
        allSeenMondai.add(q.mondai);
      }

      for (const mondai of CORE_MONDAI) {
        expect(seenMondai.has(mondai), `${exam.id} missing ${mondai}`).toBe(true);
      }
    }

    const expectedExtended: JlptMondaiFormat[] = [
      'word-formation',
      'usage',
      'text-grammar',
      'reading-medium',
      'reading-long',
      'reading-integrated',
      'listening-point',
      'listening-gist',
      'listening-utterance',
      'listening-integrated'
    ];
    for (const m of expectedExtended) {
      expect(allSeenMondai.has(m), `Missing extended Mondai ${m} across bank`).toBe(true);
    }
  });

  it('has unique non-empty whyWrongEs on every distractor and consistent star-reorder', () => {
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
      expect(listening.length).toBeGreaterThanOrEqual(4);
      for (const q of listening) {
        expect(q.transcriptJp?.trim().length ?? 0).toBeGreaterThan(0);
        if (!hasPlayableQuestionAudio(q)) {
          expect(q.audioAssetId).toBeNull();
          expect(q.audioNoteEs).toContain('build-multivoice-audio.py');
        }
      }
    }
  });

  it('validateJlptExam detects missing whyWrongEs, bad star-reorder, unknown audio, missing passage, and under-length non-sample', () => {
    const broken: JlptExam = structuredClone(EXAMS[3]); // N2
    broken.isSample = false;
    broken.sections[0].questions[0].options[1].whyWrongEs = '';
    const starQ = broken.sections[1].questions.find((q) => q.mondai === 'star-reorder')!;
    starQ.starReorder!.starPosition = 0;
    const longQ = broken.sections[1].questions.find((q) => q.mondai === 'reading-long')!;
    longQ.passageJp = '';
    broken.sections[2].questions[0].audioAssetId = 'non-existent-jlpt-audio-id';

    const issues = validateJlptExam(broken);
    expect(issues.some((i) => i.message.includes('whyWrongEs'))).toBe(true);
    expect(issues.some((i) => i.path.includes('starReorder'))).toBe(true);
    expect(issues.some((i) => i.path.includes('audioAssetId'))).toBe(true);
    expect(issues.some((i) => i.path.includes('passageJp'))).toBe(true);
    expect(issues.some((i) => i.path.includes('isSample'))).toBe(true);
  });
});

describe('JLPT official structure & diagnostic sample mode', () => {
  it('models unified 2-block structure for N5/N4 and 3-block structure for N3/N2/N1', () => {
    expect(TOTAL_MAX_SCORE).toBe(180);
    expect(PASS_SECTION_MIN).toBe(19);
    expect(PASS_UNIFIED_LANG_READING_MIN).toBe(38);
    expect(TOTAL_PASS_MIN_BY_LEVEL).toEqual({ N5: 80, N4: 90, N3: 95, N2: 90, N1: 100 });

    for (const lvl of ['N5', 'N4'] as const) {
      const spec = getOfficialStructure(lvl);
      expect(spec.structureType).toBe('two_block_unified');
      expect(spec.blocks.map((b) => [b.id, b.maxScore, b.passMin])).toEqual([
        ['language_reading', 120, 38],
        ['listening', 60, 19]
      ]);
      expect(getQuestionScoringBlock(lvl, { section: 'vocabulary', mondai: 'kanji-reading' })).toBe(
        'language_reading'
      );
      expect(
        getQuestionScoringBlock(lvl, { section: 'grammar_reading', mondai: 'reading-short' })
      ).toBe('language_reading');
      expect(
        getQuestionScoringBlock(lvl, { section: 'listening', mondai: 'listening-task' })
      ).toBe('listening');
    }

    for (const lvl of ['N3', 'N2', 'N1'] as const) {
      const spec = getOfficialStructure(lvl);
      expect(spec.structureType).toBe('three_block');
      expect(spec.blocks.map((b) => [b.id, b.maxScore, b.passMin])).toEqual([
        ['language_knowledge', 60, 19],
        ['reading', 60, 19],
        ['listening', 60, 19]
      ]);
      expect(getQuestionScoringBlock(lvl, { section: 'vocabulary', mondai: 'kanji-reading' })).toBe(
        'language_knowledge'
      );
      expect(
        getQuestionScoringBlock(lvl, { section: 'grammar_reading', mondai: 'grammar-choice' })
      ).toBe('language_knowledge');
      expect(
        getQuestionScoringBlock(lvl, { section: 'grammar_reading', mondai: 'text-grammar' })
      ).toBe('language_knowledge');
      expect(
        getQuestionScoringBlock(lvl, { section: 'grammar_reading', mondai: 'reading-long' })
      ).toBe('reading');
      expect(
        getQuestionScoringBlock(lvl, { section: 'listening', mondai: 'listening-gist' })
      ).toBe('listening');
    }
  });

  it('never emits binary pass/fail or 0–180 verdict for sample exams', () => {
    for (const exam of EXAMS) {
      const perfectAnswers: Record<string, number> = {};
      for (const q of flattenExamQuestions(exam)) {
        perfectAnswers[q.id] = q.correctIndex;
      }

      const report = scoreJlptExam(exam, perfectAnswers);
      expect(report.evaluationMode).toBe('diagnostic_sample');
      expect(report.isSample).toBe(true);
      expect(report.passed).toBeNull();
      expect(report.passedTotal).toBeNull();
      expect(report.totalScaledScore).toBeNull();
      expect(report.failureReason).toBe('not_applicable');
      expect(report.overallAccuracy).toBe(1);
      expect(report.disclaimerEs).toBe(JLPT_DIAGNOSTIC_DISCLAIMER_ES);
      expect(report.scoringBlocks.every((b) => b.scaledScore === null && b.passedBlock === null)).toBe(
        true
      );
      const mondaiSum = report.mondaiBreakdown.reduce((acc, m) => acc + m.total, 0);
      expect(mondaiSum).toBe(report.totalQuestions);
      expect(report.mondaiBreakdown.every((m) => m.accuracyPct === 100)).toBe(true);
    }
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
});

describe('JLPT scaled scoring & strict-mode timer logic', () => {
  it('computes linear scaled scores for 60-pt and 120-pt blocks', () => {
    expect(computeScaledSectionScore(0, 4)).toBe(0);
    expect(computeScaledSectionScore(2, 4)).toBe(30);
    expect(computeScaledSectionScore(4, 4)).toBe(SECTION_MAX_SCORE);
    expect(computeScaledSectionScore(60, 120, UNIFIED_LANG_READING_MAX_SCORE)).toBe(60);
    expect(computeScaledSectionScore(38, 120, UNIFIED_LANG_READING_MAX_SCORE)).toBe(38);
    expect(computeScaledSectionScore(0, 0)).toBe(0);
  });

  it('enforces unified 38/120 cutoff boundary on full-length N5 exam', () => {
    const n5Full = makeFullLengthSyntheticExam('N5', {
      vocab: 60,
      grammar: 30,
      reading: 30,
      listening: 60
    });
    expect(validateJlptExam(n5Full)).toEqual([]);

    const answers37: Record<string, number> = {};
    for (let i = 0; i < 37; i++) answers37[`N5-v-${i}`] = 0; // 37/120 unified block
    for (let i = 0; i < 60; i++) answers37[`N5-l-${i}`] = 0; // 60/60 listening

    const r37 = scoreJlptExam(n5Full, answers37);
    expect(r37.evaluationMode).toBe('scaled_exam');
    expect(r37.totalScaledScore).toBe(97); // above 80 total min
    expect(r37.passedTotal).toBe(true);
    expect(r37.failedBlocks).toEqual(['language_reading']);
    expect(r37.passed).toBe(false);
    expect(r37.failureReason).toBe('section_cutoff');
    expect(r37.disclaimerEs).toBe(JLPT_SCALED_DISCLAIMER_ES);

    const answers38 = { ...answers37, 'N5-v-37': 0 };
    const r38 = scoreJlptExam(n5Full, answers38);
    expect(r38.totalScaledScore).toBe(98);
    expect(r38.failedBlocks).toEqual([]);
    expect(r38.passed).toBe(true);
    expect(r38.failureReason).toBe('none');
  });

  it('enforces 18 vs 19 cutoff and total_below_min (99 vs 100) on full-length N1 exam', () => {
    const n1Full = makeFullLengthSyntheticExam('N1', {
      vocab: 30,
      grammar: 30,
      reading: 60,
      listening: 60
    });
    expect(validateJlptExam(n1Full)).toEqual([]);

    // 18/60 language_knowledge, 60/60 reading, 60/60 listening => 138 total but failed cutoff
    const answers18: Record<string, number> = {};
    for (let i = 0; i < 18; i++) answers18[`N1-v-${i}`] = 0;
    for (let i = 0; i < 60; i++) {
      answers18[`N1-r-${i}`] = 0;
      answers18[`N1-l-${i}`] = 0;
    }
    const r18 = scoreJlptExam(n1Full, answers18);
    expect(r18.totalScaledScore).toBe(138);
    expect(r18.failedBlocks).toEqual(['language_knowledge']);
    expect(r18.passed).toBe(false);
    expect(r18.failureReason).toBe('section_cutoff');

    // 33/60 lang, 33/60 reading, 33/60 listening => 99/180 (< 100 N1 pass min)
    const answers99: Record<string, number> = {};
    for (let i = 0; i < 30; i++) answers99[`N1-v-${i}`] = 0;
    for (let i = 0; i < 3; i++) answers99[`N1-g-${i}`] = 0;
    for (let i = 0; i < 33; i++) {
      answers99[`N1-r-${i}`] = 0;
      answers99[`N1-l-${i}`] = 0;
    }
    const r99 = scoreJlptExam(n1Full, answers99);
    expect(r99.totalScaledScore).toBe(99);
    expect(r99.failedBlocks).toEqual([]);
    expect(r99.passedTotal).toBe(false);
    expect(r99.passed).toBe(false);
    expect(r99.failureReason).toBe('total_below_min');

    const answers100 = { ...answers99, 'N1-r-33': 0 };
    const r100 = scoreJlptExam(n1Full, answers100);
    expect(r100.totalScaledScore).toBe(100);
    expect(r100.passed).toBe(true);
    expect(r100.failureReason).toBe('none');
  });

  it('reports blank full-length exam as both cutoff and total failure', () => {
    const n2Full = makeFullLengthSyntheticExam('N2', {
      vocab: 30,
      grammar: 25,
      reading: 25,
      listening: 30
    });
    const report = scoreJlptExam(n2Full, {});
    expect(report.totalScaledScore).toBe(0);
    expect(report.passed).toBe(false);
    expect(report.failureReason).toBe('both');
    expect(report.failedBlocks).toEqual(['language_knowledge', 'reading', 'listening']);
  });

  it('controls pause permission and tracks section pacing metrics cleanly', () => {
    expect(canPauseInMode('guided_practice')).toBe(true);
    expect(canPauseInMode('strict_exam')).toBe(false);

    expect(classifyPacingStatus(null, 300)).toBe('untracked');
    expect(classifyPacingStatus(100, 300)).toBe('under_pace');
    expect(classifyPacingStatus(250, 300)).toBe('on_pace');
    expect(classifyPacingStatus(301, 300)).toBe('over_time');

    const n5 = EXAMS[0];
    const report = scoreJlptExam(
      n5,
      {},
      {
        runMode: 'strict_exam',
        sectionElapsedSeconds: {
          vocabulary: 210, // target 240 => on_pace
          grammar_reading: 200, // target 480 => under_pace
          listening: 305 // target 300 => over_time
        }
      }
    );
    expect(report.runMode).toBe('strict_exam');
    expect(report.totalElapsedSeconds).toBe(715);
    expect(report.timeManagement.map((t) => t.pacingStatus)).toEqual([
      'on_pace',
      'under_pace',
      'over_time'
    ]);
    expect(report.timeManagement[0].averageSecondsPerQuestion).toBe(Math.round(210 / 4));
  });
});
