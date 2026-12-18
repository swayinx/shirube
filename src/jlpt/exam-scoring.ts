import {
  JLPT_MONDAI_LABELS_ES,
  JLPT_SECTION_LABELS_ES,
  type JlptExam,
  type JlptLevel,
  type JlptMondaiFormat,
  type JlptSectionId
} from './exam-schema';

export const PASS_SECTION_MIN = 19;
export const SECTION_MAX_SCORE = 60;
export const TOTAL_MAX_SCORE = 180;

export const TOTAL_PASS_MIN_BY_LEVEL: Readonly<Record<JlptLevel, number>> = {
  N5: 80,
  N4: 90,
  N3: 95
};

export const JLPT_DISCLAIMER_ES =
  'Estimación interna lineal sobre un banco de muestra (0–60 por sección, suma 0–180). ' +
  'No equivale a la puntuación IRT escalada oficial de JEES/Japan Foundation ni modifica tu progreso FSRS diario. ' +
  'En el examen oficial N5/N4, Vocabulario, Gramática y Lectura se califican en un solo bloque de 120 puntos (corte 38/120); aquí se separan en 0–60 para facilitar el diagnóstico.';

export interface JlptSectionScore {
  sectionId: JlptSectionId;
  labelEs: string;
  correct: number;
  total: number;
  unanswered: number;
  scaledScore: number;
  maxScore: number;
  passMin: number;
  passedSection: boolean;
}

export interface JlptMondaiBreakdown {
  mondai: JlptMondaiFormat;
  section: JlptSectionId;
  labelEs: string;
  correct: number;
  total: number;
  accuracy: number;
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
  mondai: JlptMondaiFormat;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  isUnanswered: boolean;
  selectedWhyWrongEs: string | null;
  explanationEs: string;
  distractorNotes: JlptDistractorNote[];
}

export type JlptFailureReason = 'none' | 'section_cutoff' | 'total_below_min' | 'both';

export interface JlptExamScoreReport {
  examId: string;
  level: JlptLevel;
  sectionScores: JlptSectionScore[];
  totalScaledScore: number;
  totalMaxScore: number;
  totalPassMin: number;
  passSectionMin: number;
  failedSections: JlptSectionId[];
  passedTotal: boolean;
  passed: boolean;
  failureReason: JlptFailureReason;
  totalCorrect: number;
  totalQuestions: number;
  totalUnanswered: number;
  mondaiBreakdown: JlptMondaiBreakdown[];
  questionReviews: JlptQuestionReview[];
  disclaimerEs: string;
}

export function computeScaledSectionScore(correct: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const clampedCorrect = Math.max(0, Math.min(total, correct));
  return Math.round((clampedCorrect / total) * SECTION_MAX_SCORE);
}

export function scoreJlptExam(
  exam: JlptExam,
  answers: Readonly<Record<string, number | null | undefined>>
): JlptExamScoreReport {
  const sectionScores: JlptSectionScore[] = [];
  const mondaiMap = new Map<
    JlptMondaiFormat,
    { section: JlptSectionId; correct: number; total: number }
  >();
  const questionReviews: JlptQuestionReview[] = [];

  let totalCorrect = 0;
  let totalQuestions = 0;
  let totalUnanswered = 0;

  for (const section of exam.sections) {
    let secCorrect = 0;
    let secUnanswered = 0;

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

      const prevMondai = mondaiMap.get(q.mondai) ?? {
        section: q.section,
        correct: 0,
        total: 0
      };
      prevMondai.total += 1;
      if (isCorrect) prevMondai.correct += 1;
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

    const scaledScore = computeScaledSectionScore(secCorrect, section.questions.length);
    sectionScores.push({
      sectionId: section.id,
      labelEs: JLPT_SECTION_LABELS_ES[section.id],
      correct: secCorrect,
      total: section.questions.length,
      unanswered: secUnanswered,
      scaledScore,
      maxScore: SECTION_MAX_SCORE,
      passMin: PASS_SECTION_MIN,
      passedSection: scaledScore >= PASS_SECTION_MIN
    });
  }

  const totalScaledScore = sectionScores.reduce((acc, s) => acc + s.scaledScore, 0);
  const totalPassMin = TOTAL_PASS_MIN_BY_LEVEL[exam.level];
  const failedSections = sectionScores
    .filter((s) => !s.passedSection)
    .map((s) => s.sectionId);
  const passedTotal = totalScaledScore >= totalPassMin;
  const passed = passedTotal && failedSections.length === 0;

  let failureReason: JlptFailureReason = 'none';
  if (!passedTotal && failedSections.length > 0) {
    failureReason = 'both';
  } else if (failedSections.length > 0) {
    failureReason = 'section_cutoff';
  } else if (!passedTotal) {
    failureReason = 'total_below_min';
  }

  const mondaiBreakdown: JlptMondaiBreakdown[] = Array.from(mondaiMap.entries()).map(
    ([mondai, stats]) => ({
      mondai,
      section: stats.section,
      labelEs: JLPT_MONDAI_LABELS_ES[mondai],
      correct: stats.correct,
      total: stats.total,
      accuracy: stats.total > 0 ? stats.correct / stats.total : 0
    })
  );

  return {
    examId: exam.id,
    level: exam.level,
    sectionScores,
    totalScaledScore,
    totalMaxScore: TOTAL_MAX_SCORE,
    totalPassMin,
    passSectionMin: PASS_SECTION_MIN,
    failedSections,
    passedTotal,
    passed,
    failureReason,
    totalCorrect,
    totalQuestions,
    totalUnanswered,
    mondaiBreakdown,
    questionReviews,
    disclaimerEs: JLPT_DISCLAIMER_ES
  };
}
