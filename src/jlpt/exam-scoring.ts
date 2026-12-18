import {
  JLPT_MONDAI_LABELS_ES,
  JLPT_OFFICIAL_SPECS,
  JLPT_SECTION_LABELS_ES,
  getQuestionScoringBlock,
  type JlptExam,
  type JlptLevel,
  type JlptMondaiFormat,
  type JlptOfficialLevelSpec,
  type JlptScoringBlockId,
  type JlptSectionId
} from './exam-schema';

export const PASS_SECTION_MIN = 19;
export const PASS_UNIFIED_LANG_READING_MIN = 38;
export const SECTION_MAX_SCORE = 60;
export const UNIFIED_LANG_READING_MAX_SCORE = 120;
export const TOTAL_MAX_SCORE = 180;

export const TOTAL_PASS_MIN_BY_LEVEL: Readonly<Record<JlptLevel, number>> = {
  N5: JLPT_OFFICIAL_SPECS.N5.totalPassMin,
  N4: JLPT_OFFICIAL_SPECS.N4.totalPassMin,
  N3: JLPT_OFFICIAL_SPECS.N3.totalPassMin,
  N2: JLPT_OFFICIAL_SPECS.N2.totalPassMin,
  N1: JLPT_OFFICIAL_SPECS.N1.totalPassMin
};

export const JLPT_DIAGNOSTIC_DISCLAIMER_ES =
  'Modo diagnóstico de muestra: este banco contiene menos reactivos que un examen oficial completo. ' +
  'No se emite veredicto de Aprobado/Reprobado ni puntuación escalada 0–180 porque una muestra corta carece de calibración IRT (JEES/Japan Foundation) y de fiabilidad psicométrica suficiente. ' +
  'Usa la precisión por formato Mondai y el ritmo por sección para orientar tu repaso.';

export const JLPT_SCALED_DISCLAIMER_ES =
  'Estimación interna lineal según la estructura oficial de bloques y cortes del nivel (N5/N4: bloque unificado 0–120 con corte 38 + escucha 0–60 con corte 19; N3/N2/N1: 3 bloques 0–60 con corte 19). ' +
  'No equivale a la puntuación IRT escalada oficial de JEES/Japan Foundation ni modifica tu progreso FSRS diario.';

export const JLPT_DISCLAIMER_ES = JLPT_SCALED_DISCLAIMER_ES;

export type JlptEvaluationMode = 'diagnostic_sample' | 'scaled_exam';
export type JlptExamRunMode = 'guided_practice' | 'strict_exam';
export type JlptPacingStatus = 'under_pace' | 'on_pace' | 'over_time' | 'untracked';
export type JlptFailureReason =
  | 'none'
  | 'section_cutoff'
  | 'total_below_min'
  | 'both'
  | 'not_applicable';

export interface JlptSectionScore {
  sectionId: JlptSectionId;
  labelEs: string;
  correct: number;
  total: number;
  unanswered: number;
  accuracy: number;
  scaledScore: number | null;
  maxScore: number;
  passMin: number | null;
  passedSection: boolean | null;
}

export interface JlptScoringBlockScore {
  blockId: JlptScoringBlockId;
  labelEs: string;
  correct: number;
  total: number;
  unanswered: number;
  accuracy: number;
  scaledScore: number | null;
  maxScore: number;
  passMin: number;
  passedBlock: boolean | null;
}

export interface JlptSectionTimeMetric {
  sectionId: JlptSectionId;
  labelEs: string;
  elapsedSeconds: number | null;
  targetSeconds: number;
  utilizationRatio: number | null;
  averageSecondsPerQuestion: number | null;
  targetSecondsPerQuestion: number;
  pacingStatus: JlptPacingStatus;
}

export interface JlptMondaiBreakdown {
  mondai: JlptMondaiFormat;
  section: JlptSectionId;
  labelEs: string;
  correct: number;
  total: number;
  unanswered: number;
  accuracy: number;
  accuracyPct: number;
}

export interface JlptDistractorNote {
  optionId: string;
  text: string;
  textLang: 'ja' | 'es';
  whyWrongEs: string;
  wasSelected: boolean;
}

export interface JlptQuestionReview {
  questionId: string;
  section: JlptSectionId;
  scoringBlock: JlptScoringBlockId;
  mondai: JlptMondaiFormat;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  isUnanswered: boolean;
  selectedWhyWrongEs: string | null;
  explanationEs: string;
  distractorNotes: JlptDistractorNote[];
}

export interface JlptScoreOptions {
  sectionElapsedSeconds?: Readonly<Partial<Record<JlptSectionId, number>>>;
  runMode?: JlptExamRunMode;
}

export interface JlptExamScoreReport {
  examId: string;
  level: JlptLevel;
  runMode: JlptExamRunMode;
  evaluationMode: JlptEvaluationMode;
  isSample: boolean;
  officialItemCount: number;
  officialStructure: JlptOfficialLevelSpec;
  scoringBlocks: JlptScoringBlockScore[];
  sectionScores: JlptSectionScore[];
  timeManagement: JlptSectionTimeMetric[];
  totalElapsedSeconds: number | null;
  totalTargetSeconds: number;
  totalScaledScore: number | null;
  totalMaxScore: number;
  totalPassMin: number;
  passSectionMin: number;
  failedSections: JlptSectionId[];
  failedBlocks: JlptScoringBlockId[];
  passedTotal: boolean | null;
  passed: boolean | null;
  failureReason: JlptFailureReason;
  totalCorrect: number;
  totalQuestions: number;
  totalUnanswered: number;
  overallAccuracy: number;
  mondaiBreakdown: JlptMondaiBreakdown[];
  questionReviews: JlptQuestionReview[];
  disclaimerEs: string;
}

export function computeScaledSectionScore(
  correct: number,
  total: number,
  maxScore: number = SECTION_MAX_SCORE
): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  if (!Number.isFinite(maxScore) || maxScore <= 0) return 0;
  const clampedCorrect = Math.max(0, Math.min(total, correct));
  return Math.round((clampedCorrect / total) * maxScore);
}

export function getOfficialStructure(level: JlptLevel): JlptOfficialLevelSpec {
  return JLPT_OFFICIAL_SPECS[level];
}

export function canPauseInMode(runMode: JlptExamRunMode): boolean {
  return runMode === 'guided_practice';
}

export function classifyPacingStatus(
  elapsedSeconds: number | null,
  targetSeconds: number
): JlptPacingStatus {
  if (elapsedSeconds === null || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
    return 'untracked';
  }
  if (!Number.isFinite(targetSeconds) || targetSeconds <= 0) {
    return 'untracked';
  }
  if (elapsedSeconds > targetSeconds) return 'over_time';
  const ratio = elapsedSeconds / targetSeconds;
  if (ratio < 0.7) return 'under_pace';
  return 'on_pace';
}

export function scoreJlptExam(
  exam: JlptExam,
  answers: Readonly<Record<string, number | null | undefined>>,
  options: JlptScoreOptions = {}
): JlptExamScoreReport {
  const officialStructure = getOfficialStructure(exam.level);
  const runMode: JlptExamRunMode = options.runMode ?? 'guided_practice';
  const sectionElapsedInput = options.sectionElapsedSeconds;

  const sectionScores: JlptSectionScore[] = [];
  const timeManagement: JlptSectionTimeMetric[] = [];
  const mondaiMap = new Map<
    JlptMondaiFormat,
    { section: JlptSectionId; correct: number; total: number; unanswered: number }
  >();
  const blockMap = new Map<
    JlptScoringBlockId,
    { correct: number; total: number; unanswered: number }
  >();
  for (const b of officialStructure.blocks) {
    blockMap.set(b.id, { correct: 0, total: 0, unanswered: 0 });
  }

  const questionReviews: JlptQuestionReview[] = [];

  let totalCorrect = 0;
  let totalQuestions = 0;
  let totalUnanswered = 0;
  let totalTargetSeconds = 0;
  let trackedElapsedCount = 0;
  let trackedElapsedSum = 0;

  for (const section of exam.sections) {
    let secCorrect = 0;
    let secUnanswered = 0;
    const secTotal = section.questions.length;

    for (const q of section.questions) {
      totalQuestions += 1;
      const rawSelected = answers[q.id];
      const hasValidSelection =
        typeof rawSelected === 'number' &&
        Number.isInteger(rawSelected) &&
        rawSelected >= 0 &&
        rawSelected < q.options.length;
      const selectedIndex = hasValidSelection ? rawSelected : null;
      const isUnanswered = selectedIndex === null;
      const isCorrect = selectedIndex === q.correctIndex;

      if (isUnanswered) {
        secUnanswered += 1;
        totalUnanswered += 1;
      } else if (isCorrect) {
        secCorrect += 1;
        totalCorrect += 1;
      }

      const scoringBlock = getQuestionScoringBlock(exam.level, q);
      const prevBlock = blockMap.get(scoringBlock) ?? { correct: 0, total: 0, unanswered: 0 };
      prevBlock.total += 1;
      if (isUnanswered) prevBlock.unanswered += 1;
      else if (isCorrect) prevBlock.correct += 1;
      blockMap.set(scoringBlock, prevBlock);

      const prevMondai = mondaiMap.get(q.mondai) ?? {
        section: q.section,
        correct: 0,
        total: 0,
        unanswered: 0
      };
      prevMondai.total += 1;
      if (isUnanswered) prevMondai.unanswered += 1;
      else if (isCorrect) prevMondai.correct += 1;
      mondaiMap.set(q.mondai, prevMondai);

      const distractorNotes: JlptDistractorNote[] = [];
      let selectedWhyWrongEs: string | null = null;

      q.options.forEach((opt, idx) => {
        if (idx === q.correctIndex) return;
        const wasSelected = selectedIndex === idx;
        const whyWrongEs = opt.whyWrongEs?.trim() ?? '';
        if (wasSelected) {
          selectedWhyWrongEs = whyWrongEs || null;
        }
        distractorNotes.push({
          optionId: opt.id,
          text: opt.text,
          textLang: opt.textLang ?? 'ja',
          whyWrongEs,
          wasSelected
        });
      });

      questionReviews.push({
        questionId: q.id,
        section: q.section,
        scoringBlock,
        mondai: q.mondai,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        isUnanswered,
        selectedWhyWrongEs,
        explanationEs: q.explanationEs,
        distractorNotes
      });
    }

    const rawElapsed = sectionElapsedInput?.[section.id];
    const elapsedSeconds =
      typeof rawElapsed === 'number' && Number.isFinite(rawElapsed) && rawElapsed >= 0
        ? Math.round(rawElapsed)
        : null;
    totalTargetSeconds += section.timeLimitSeconds;
    if (elapsedSeconds !== null) {
      trackedElapsedCount += 1;
      trackedElapsedSum += elapsedSeconds;
    }

    timeManagement.push({
      sectionId: section.id,
      labelEs: JLPT_SECTION_LABELS_ES[section.id],
      elapsedSeconds,
      targetSeconds: section.timeLimitSeconds,
      utilizationRatio:
        elapsedSeconds !== null && section.timeLimitSeconds > 0
          ? elapsedSeconds / section.timeLimitSeconds
          : null,
      averageSecondsPerQuestion:
        elapsedSeconds !== null && secTotal > 0 ? Math.round(elapsedSeconds / secTotal) : null,
      targetSecondsPerQuestion: secTotal > 0 ? Math.round(section.timeLimitSeconds / secTotal) : 0,
      pacingStatus: classifyPacingStatus(elapsedSeconds, section.timeLimitSeconds)
    });

    sectionScores.push({
      sectionId: section.id,
      labelEs: JLPT_SECTION_LABELS_ES[section.id],
      correct: secCorrect,
      total: secTotal,
      unanswered: secUnanswered,
      accuracy: secTotal > 0 ? secCorrect / secTotal : 0,
      scaledScore: null,
      maxScore: SECTION_MAX_SCORE,
      passMin: null,
      passedSection: null
    });
  }

  const effectiveOfficialItemCount =
    Number.isInteger(exam.officialItemCount) && exam.officialItemCount > 0
      ? exam.officialItemCount
      : officialStructure.officialItemCount;

  const isUnderLength = totalQuestions < effectiveOfficialItemCount;
  const evaluationMode: JlptEvaluationMode =
    exam.isSample || isUnderLength ? 'diagnostic_sample' : 'scaled_exam';

  const scoringBlocks: JlptScoringBlockScore[] = officialStructure.blocks.map((blockDef) => {
    const stats = blockMap.get(blockDef.id) ?? { correct: 0, total: 0, unanswered: 0 };
    const accuracy = stats.total > 0 ? stats.correct / stats.total : 0;
    if (evaluationMode === 'diagnostic_sample') {
      return {
        blockId: blockDef.id,
        labelEs: blockDef.labelEs,
        correct: stats.correct,
        total: stats.total,
        unanswered: stats.unanswered,
        accuracy,
        scaledScore: null,
        maxScore: blockDef.maxScore,
        passMin: blockDef.passMin,
        passedBlock: null
      };
    }

    const scaledScore = computeScaledSectionScore(stats.correct, stats.total, blockDef.maxScore);
    return {
      blockId: blockDef.id,
      labelEs: blockDef.labelEs,
      correct: stats.correct,
      total: stats.total,
      unanswered: stats.unanswered,
      accuracy,
      scaledScore,
      maxScore: blockDef.maxScore,
      passMin: blockDef.passMin,
      passedBlock: scaledScore >= blockDef.passMin
    };
  });

  let totalScaledScore: number | null = null;
  let passedTotal: boolean | null = null;
  let passed: boolean | null = null;
  let failureReason: JlptFailureReason = 'not_applicable';
  let failedSections: JlptSectionId[] = [];
  let failedBlocks: JlptScoringBlockId[] = [];

  if (evaluationMode === 'scaled_exam') {
    for (const sec of sectionScores) {
      const scaledScore = computeScaledSectionScore(sec.correct, sec.total, SECTION_MAX_SCORE);
      sec.scaledScore = scaledScore;
      sec.passMin =
        officialStructure.structureType === 'three_block' ? PASS_SECTION_MIN : null;
      sec.passedSection =
        officialStructure.structureType === 'three_block'
          ? scaledScore >= PASS_SECTION_MIN
          : null;
    }

    totalScaledScore = scoringBlocks.reduce((acc, b) => acc + (b.scaledScore ?? 0), 0);
    failedBlocks = scoringBlocks.filter((b) => b.passedBlock === false).map((b) => b.blockId);

    // Map failed official blocks back to affected exam section IDs
    const failedSectionSet = new Set<JlptSectionId>();
    for (const blockId of failedBlocks) {
      if (blockId === 'listening') {
        failedSectionSet.add('listening');
      } else if (blockId === 'language_reading') {
        failedSectionSet.add('vocabulary');
        failedSectionSet.add('grammar_reading');
      } else if (blockId === 'language_knowledge') {
        failedSectionSet.add('vocabulary');
        failedSectionSet.add('grammar_reading');
      } else if (blockId === 'reading') {
        failedSectionSet.add('grammar_reading');
      }
    }
    failedSections = Array.from(failedSectionSet);

    passedTotal = totalScaledScore >= officialStructure.totalPassMin;
    passed = passedTotal && failedBlocks.length === 0;

    if (!passedTotal && failedBlocks.length > 0) {
      failureReason = 'both';
    } else if (failedBlocks.length > 0) {
      failureReason = 'section_cutoff';
    } else if (!passedTotal) {
      failureReason = 'total_below_min';
    } else {
      failureReason = 'none';
    }
  }

  const mondaiBreakdown: JlptMondaiBreakdown[] = Array.from(mondaiMap.entries()).map(
    ([mondai, stats]) => {
      const accuracy = stats.total > 0 ? stats.correct / stats.total : 0;
      return {
        mondai,
        section: stats.section,
        labelEs: JLPT_MONDAI_LABELS_ES[mondai],
        correct: stats.correct,
        total: stats.total,
        unanswered: stats.unanswered,
        accuracy,
        accuracyPct: Math.round(accuracy * 100)
      };
    }
  );

  return {
    examId: exam.id,
    level: exam.level,
    runMode,
    evaluationMode,
    isSample: exam.isSample,
    officialItemCount: effectiveOfficialItemCount,
    officialStructure,
    scoringBlocks,
    sectionScores,
    timeManagement,
    totalElapsedSeconds: trackedElapsedCount > 0 ? trackedElapsedSum : null,
    totalTargetSeconds,
    totalScaledScore,
    totalMaxScore: officialStructure.totalMaxScore,
    totalPassMin: officialStructure.totalPassMin,
    passSectionMin: PASS_SECTION_MIN,
    failedSections,
    failedBlocks,
    passedTotal,
    passed,
    failureReason,
    totalCorrect,
    totalQuestions,
    totalUnanswered,
    overallAccuracy: totalQuestions > 0 ? totalCorrect / totalQuestions : 0,
    mondaiBreakdown,
    questionReviews,
    disclaimerEs:
      evaluationMode === 'diagnostic_sample'
        ? JLPT_DIAGNOSTIC_DISCLAIMER_ES
        : JLPT_SCALED_DISCLAIMER_ES
  };
}
