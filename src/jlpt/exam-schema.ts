import { hasAudioAsset } from '../audio/index';

export type JlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export type JlptSectionId = 'vocabulary' | 'grammar_reading' | 'listening';

export type JlptScoringBlockId =
  | 'language_reading'
  | 'language_knowledge'
  | 'reading'
  | 'listening';

export type JlptMondaiFormat =
  | 'kanji-reading'
  | 'orthography'
  | 'word-formation'
  | 'context-vocab'
  | 'paraphrase'
  | 'usage'
  | 'grammar-choice'
  | 'star-reorder'
  | 'text-grammar'
  | 'reading-short'
  | 'reading-medium'
  | 'reading-long'
  | 'reading-integrated'
  | 'reading-info'
  | 'listening-task'
  | 'listening-point'
  | 'listening-gist'
  | 'listening-utterance'
  | 'listening-immediate'
  | 'listening-integrated';

export const JLPT_LEVELS: readonly JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

export const JLPT_SECTION_IDS: readonly JlptSectionId[] = [
  'vocabulary',
  'grammar_reading',
  'listening'
];

export const JLPT_SECTION_LABELS_ES: Readonly<Record<JlptSectionId, string>> = {
  vocabulary: 'Vocabulario y kanji',
  grammar_reading: 'Gramática y lectura',
  listening: 'Comprensión auditiva'
};

export const JLPT_SCORING_BLOCK_LABELS_ES: Readonly<Record<JlptScoringBlockId, string>> = {
  language_reading: 'Conocimiento lingüístico y lectura',
  language_knowledge: 'Conocimiento lingüístico (vocabulario y gramática)',
  reading: 'Comprensión lectora',
  listening: 'Comprensión auditiva'
};

export const JLPT_MONDAI_LABELS_ES: Readonly<Record<JlptMondaiFormat, string>> = {
  'kanji-reading': 'Lectura de kanji',
  orthography: 'Ortografía en kanji',
  'word-formation': 'Formación de palabras',
  'context-vocab': 'Léxico en contexto',
  paraphrase: 'Paráfrasis cercana',
  usage: 'Uso contextual',
  'grammar-choice': 'Elección gramatical',
  'star-reorder': 'Orden sintáctico',
  'text-grammar': 'Gramática en texto',
  'reading-short': 'Lectura breve',
  'reading-medium': 'Lectura media',
  'reading-long': 'Lectura extensa',
  'reading-integrated': 'Lectura comparada',
  'reading-info': 'Localización de información',
  'listening-task': 'Comprensión de tarea',
  'listening-point': 'Puntos clave',
  'listening-gist': 'Comprensión global',
  'listening-utterance': 'Expresión adecuada',
  'listening-immediate': 'Respuesta inmediata',
  'listening-integrated': 'Comprensión integrada'
};

export const JLPT_MONDAI_SECTION: Readonly<Record<JlptMondaiFormat, JlptSectionId>> = {
  'kanji-reading': 'vocabulary',
  orthography: 'vocabulary',
  'word-formation': 'vocabulary',
  'context-vocab': 'vocabulary',
  paraphrase: 'vocabulary',
  usage: 'vocabulary',
  'grammar-choice': 'grammar_reading',
  'star-reorder': 'grammar_reading',
  'text-grammar': 'grammar_reading',
  'reading-short': 'grammar_reading',
  'reading-medium': 'grammar_reading',
  'reading-long': 'grammar_reading',
  'reading-integrated': 'grammar_reading',
  'reading-info': 'grammar_reading',
  'listening-task': 'listening',
  'listening-point': 'listening',
  'listening-gist': 'listening',
  'listening-utterance': 'listening',
  'listening-immediate': 'listening',
  'listening-integrated': 'listening'
};

export const JLPT_READING_MONDAI: ReadonlySet<JlptMondaiFormat> = new Set([
  'text-grammar',
  'reading-short',
  'reading-medium',
  'reading-long',
  'reading-integrated',
  'reading-info'
]);

export const JLPT_READING_SCORING_MONDAI: ReadonlySet<JlptMondaiFormat> = new Set([
  'reading-short',
  'reading-medium',
  'reading-long',
  'reading-integrated',
  'reading-info'
]);

export const DEFAULT_POST_REPEAT_PAUSE_MS = 7000;

export const BLANK_LISTENING_CANVAS_MONDAI: ReadonlySet<JlptMondaiFormat> = new Set([
  'listening-gist',
  'listening-immediate'
]);

export interface JlptOfficialLevelSpec {
  level: JlptLevel;
  structureType: 'two_block_unified' | 'three_block';
  totalMaxScore: number;
  totalPassMin: number;
  officialItemCount: number;
  officialTotalMinutes: number;
  blocks: ReadonlyArray<{
    id: JlptScoringBlockId;
    labelEs: string;
    maxScore: number;
    passMin: number;
  }>;
}

/**
 * Official JLPT scoring structure published by JEES / Japan Foundation.
 * Item counts are typical reference totals (official forms vary slightly by sitting).
 */
export const JLPT_OFFICIAL_SPECS: Readonly<Record<JlptLevel, JlptOfficialLevelSpec>> = {
  N5: {
    level: 'N5',
    structureType: 'two_block_unified',
    totalMaxScore: 180,
    totalPassMin: 80,
    officialItemCount: 67,
    officialTotalMinutes: 90,
    blocks: [
      {
        id: 'language_reading',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.language_reading,
        maxScore: 120,
        passMin: 38
      },
      {
        id: 'listening',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.listening,
        maxScore: 60,
        passMin: 19
      }
    ]
  },
  N4: {
    level: 'N4',
    structureType: 'two_block_unified',
    totalMaxScore: 180,
    totalPassMin: 90,
    officialItemCount: 85,
    officialTotalMinutes: 115,
    blocks: [
      {
        id: 'language_reading',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.language_reading,
        maxScore: 120,
        passMin: 38
      },
      {
        id: 'listening',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.listening,
        maxScore: 60,
        passMin: 19
      }
    ]
  },
  N3: {
    level: 'N3',
    structureType: 'three_block',
    totalMaxScore: 180,
    totalPassMin: 95,
    officialItemCount: 101,
    officialTotalMinutes: 140,
    blocks: [
      {
        id: 'language_knowledge',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.language_knowledge,
        maxScore: 60,
        passMin: 19
      },
      {
        id: 'reading',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.reading,
        maxScore: 60,
        passMin: 19
      },
      {
        id: 'listening',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.listening,
        maxScore: 60,
        passMin: 19
      }
    ]
  },
  N2: {
    level: 'N2',
    structureType: 'three_block',
    totalMaxScore: 180,
    totalPassMin: 90,
    officialItemCount: 105,
    officialTotalMinutes: 155,
    blocks: [
      {
        id: 'language_knowledge',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.language_knowledge,
        maxScore: 60,
        passMin: 19
      },
      {
        id: 'reading',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.reading,
        maxScore: 60,
        passMin: 19
      },
      {
        id: 'listening',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.listening,
        maxScore: 60,
        passMin: 19
      }
    ]
  },
  N1: {
    level: 'N1',
    structureType: 'three_block',
    totalMaxScore: 180,
    totalPassMin: 100,
    officialItemCount: 105,
    officialTotalMinutes: 165,
    blocks: [
      {
        id: 'language_knowledge',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.language_knowledge,
        maxScore: 60,
        passMin: 19
      },
      {
        id: 'reading',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.reading,
        maxScore: 60,
        passMin: 19
      },
      {
        id: 'listening',
        labelEs: JLPT_SCORING_BLOCK_LABELS_ES.listening,
        maxScore: 60,
        passMin: 19
      }
    ]
  }
};

export interface JlptOption {
  id: string;
  text: string;
  textLang?: 'ja' | 'es';
  whyWrongEs?: string;
}

export interface JlptStarReorderSpec {
  prefix: string;
  suffix: string;
  fragments: [string, string, string, string];
  starPosition: 0 | 1 | 2 | 3;
  correctOrder: [number, number, number, number];
}

export interface JlptQuestion {
  id: string;
  section: JlptSectionId;
  mondai: JlptMondaiFormat;
  promptEs: string;
  promptJp?: string;
  passageTitleJp?: string;
  passageJp?: string;
  transcriptJp?: string;
  audioAssetId?: string | null;
  audioNoteEs?: string;
  postRepeatPauseMs?: number;
  starReorder?: JlptStarReorderSpec;
  options: JlptOption[];
  correctIndex: number;
  explanationEs: string;
}

export interface JlptExamSection {
  id: JlptSectionId;
  titleEs: string;
  titleJp: string;
  timeLimitSeconds: number;
  officialDurationMinutes: number;
  instructionsEs: string;
  questions: JlptQuestion[];
}

export interface JlptExam {
  schemaVersion: '1.0';
  id: string;
  level: JlptLevel;
  titleEs: string;
  subtitleEs: string;
  isSample: boolean;
  officialItemCount: number;
  strictExamMode: boolean;
  sourceNoteEs: string;
  sections: JlptExamSection[];
}

export interface JlptValidationIssue {
  path: string;
  message: string;
}

export function getQuestionScoringBlock(
  level: JlptLevel,
  question: Pick<JlptQuestion, 'section' | 'mondai'>
): JlptScoringBlockId {
  if (question.section === 'listening') return 'listening';
  const spec = JLPT_OFFICIAL_SPECS[level];
  if (spec.structureType === 'two_block_unified') {
    return 'language_reading';
  }
  return JLPT_READING_SCORING_MONDAI.has(question.mondai) ? 'reading' : 'language_knowledge';
}

export function hasPlayableQuestionAudio(question: Pick<JlptQuestion, 'audioAssetId'>): boolean {
  if (!question.audioAssetId) return false;
  return hasAudioAsset(question.audioAssetId);
}

export function shouldUseBlankListeningCanvas(
  mondaiFormat: JlptMondaiFormat,
  runMode: 'strict_exam' | 'guided_practice'
): boolean {
  return runMode === 'strict_exam' && BLANK_LISTENING_CANVAS_MONDAI.has(mondaiFormat);
}

export function getListeningPauseMs(
  question: Pick<JlptQuestion, 'postRepeatPauseMs'>
): number {
  const value = question.postRepeatPauseMs;
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  return DEFAULT_POST_REPEAT_PAUSE_MS;
}

export function flattenExamQuestions(exam: JlptExam): JlptQuestion[] {
  return exam.sections.flatMap((section) => section.questions);
}

export function validateJlptExam(exam: JlptExam): JlptValidationIssue[] {
  const issues: JlptValidationIssue[] = [];

  if (exam.schemaVersion !== '1.0') {
    issues.push({
      path: `${exam.id}.schemaVersion`,
      message: `Versión de esquema no soportada: ${String(exam.schemaVersion)}`
    });
  }

  if (!JLPT_LEVELS.includes(exam.level)) {
    issues.push({
      path: `${exam.id}.level`,
      message: `Nivel JLPT no válido: ${String(exam.level)}`
    });
  }

  if (!Number.isInteger(exam.officialItemCount) || exam.officialItemCount <= 0) {
    issues.push({
      path: `${exam.id}.officialItemCount`,
      message: 'officialItemCount debe ser un entero positivo.'
    });
  }

  if (typeof exam.strictExamMode !== 'boolean') {
    issues.push({
      path: `${exam.id}.strictExamMode`,
      message: 'strictExamMode debe ser un booleano.'
    });
  }

  const seenSectionIds = new Set<string>();
  const seenQuestionIds = new Set<string>();
  let totalQuestions = 0;

  for (const section of exam.sections) {
    if (!JLPT_SECTION_IDS.includes(section.id)) {
      issues.push({
        path: `${exam.id}.sections.${section.id}`,
        message: `Sección no válida: ${String(section.id)}`
      });
    }
    if (seenSectionIds.has(section.id)) {
      issues.push({
        path: `${exam.id}.sections.${section.id}`,
        message: `Sección duplicada: ${section.id}`
      });
    }
    seenSectionIds.add(section.id);

    if (!Number.isFinite(section.timeLimitSeconds) || section.timeLimitSeconds <= 0) {
      issues.push({
        path: `${exam.id}.sections.${section.id}.timeLimitSeconds`,
        message: 'timeLimitSeconds debe ser un número positivo.'
      });
    }

    if (section.questions.length === 0) {
      issues.push({
        path: `${exam.id}.sections.${section.id}.questions`,
        message: 'La sección debe incluir al menos una pregunta.'
      });
    }

    for (const q of section.questions) {
      totalQuestions += 1;
      const qPath = `${exam.id}.${q.id}`;

      if (!q.id || !q.id.trim()) {
        issues.push({ path: qPath, message: 'ID de pregunta vacío.' });
      } else if (seenQuestionIds.has(q.id)) {
        issues.push({ path: qPath, message: `ID de pregunta duplicado: ${q.id}` });
      }
      seenQuestionIds.add(q.id);

      if (q.section !== section.id) {
        issues.push({
          path: `${qPath}.section`,
          message: `La pregunta declara section="${q.section}" dentro de "${section.id}".`
        });
      }

      const expectedSection = JLPT_MONDAI_SECTION[q.mondai];
      if (!expectedSection) {
        issues.push({
          path: `${qPath}.mondai`,
          message: `Formato Mondai desconocido: ${String(q.mondai)}`
        });
      } else if (expectedSection !== q.section) {
        issues.push({
          path: `${qPath}.mondai`,
          message: `Mondai "${q.mondai}" pertenece a "${expectedSection}", no a "${q.section}".`
        });
      }

      if (!q.promptEs || !q.promptEs.trim()) {
        issues.push({ path: `${qPath}.promptEs`, message: 'Falta enunciado en español.' });
      }

      if (!q.explanationEs || !q.explanationEs.trim()) {
        issues.push({
          path: `${qPath}.explanationEs`,
          message: 'Falta explicación post-examen.'
        });
      }

      if (q.options.length < 3) {
        issues.push({
          path: `${qPath}.options`,
          message: `Se esperan al menos 3 opciones (hay ${q.options.length}).`
        });
      }

      if (
        !Number.isInteger(q.correctIndex) ||
        q.correctIndex < 0 ||
        q.correctIndex >= q.options.length
      ) {
        issues.push({
          path: `${qPath}.correctIndex`,
          message: `correctIndex fuera de rango: ${q.correctIndex}`
        });
      }

      const seenOptionIds = new Set<string>();
      q.options.forEach((opt, idx) => {
        if (!opt.id || seenOptionIds.has(opt.id)) {
          issues.push({
            path: `${qPath}.options[${idx}].id`,
            message: `ID de opción vacío o duplicado: ${opt.id}`
          });
        }
        seenOptionIds.add(opt.id);

        if (!opt.text || !opt.text.trim()) {
          issues.push({
            path: `${qPath}.options[${idx}].text`,
            message: 'Texto de opción vacío.'
          });
        }

        if (idx !== q.correctIndex) {
          if (!opt.whyWrongEs || !opt.whyWrongEs.trim()) {
            issues.push({
              path: `${qPath}.options[${idx}].whyWrongEs`,
              message: `El distractor "${opt.id}" requiere whyWrongEs no vacío.`
            });
          }
        }
      });

      if (q.mondai === 'star-reorder') {
        if (!q.starReorder) {
          issues.push({
            path: `${qPath}.starReorder`,
            message: 'Una pregunta star-reorder requiere metadatos starReorder.'
          });
        } else {
          const { fragments, starPosition, correctOrder } = q.starReorder;
          if (fragments.length !== 4 || correctOrder.length !== 4) {
            issues.push({
              path: `${qPath}.starReorder`,
              message: 'starReorder debe tener exactamente 4 fragmentos y 4 índices.'
            });
          } else {
            const sorted = [...correctOrder].sort((a, b) => a - b);
            const isPerm = sorted.every((val, i) => val === i);
            if (!isPerm) {
              issues.push({
                path: `${qPath}.starReorder.correctOrder`,
                message: `correctOrder debe ser permutación de [0, 1, 2, 3]: ${JSON.stringify(correctOrder)}`
              });
            } else if (starPosition < 0 || starPosition > 3) {
              issues.push({
                path: `${qPath}.starReorder.starPosition`,
                message: `starPosition fuera de rango: ${starPosition}`
              });
            } else {
              const starFragment = fragments[correctOrder[starPosition]];
              const correctOpt = q.options[q.correctIndex];
              if (!correctOpt || correctOpt.text !== starFragment) {
                issues.push({
                  path: `${qPath}.starReorder`,
                  message: `La opción correcta ("${correctOpt?.text ?? ''}") no coincide con el fragmento en ★ ("${starFragment}").`
                });
              }
            }
          }
        }
      }

      if (JLPT_READING_MONDAI.has(q.mondai)) {
        if (!q.passageJp || !q.passageJp.trim()) {
          issues.push({
            path: `${qPath}.passageJp`,
            message: `El formato "${q.mondai}" requiere passageJp.`
          });
        }
      }

      if (q.section === 'listening') {
        if (
          q.postRepeatPauseMs !== undefined &&
          (typeof q.postRepeatPauseMs !== 'number' ||
            !Number.isFinite(q.postRepeatPauseMs) ||
            q.postRepeatPauseMs <= 0)
        ) {
          issues.push({
            path: `${qPath}.postRepeatPauseMs`,
            message: 'postRepeatPauseMs debe ser un número positivo en milisegundos.'
          });
        }
        if (!q.transcriptJp || !q.transcriptJp.trim()) {
          issues.push({
            path: `${qPath}.transcriptJp`,
            message: 'Las preguntas de escucha requieren transcriptJp para revisión post-examen.'
          });
        }
        if (q.audioAssetId) {
          if (!hasAudioAsset(q.audioAssetId)) {
            issues.push({
              path: `${qPath}.audioAssetId`,
              message: `El audioAssetId "${q.audioAssetId}" no existe en src/audio/manifest.json.`
            });
          }
        } else if (!q.audioNoteEs || !q.audioNoteEs.trim()) {
          issues.push({
            path: `${qPath}.audioNoteEs`,
            message: 'Cuando audioAssetId es null se requiere audioNoteEs explicando la ausencia de audio.'
          });
        }
      }
    }
  }

  for (const requiredSection of JLPT_SECTION_IDS) {
    if (!seenSectionIds.has(requiredSection)) {
      issues.push({
        path: `${exam.id}.sections`,
        message: `Falta la sección obligatoria "${requiredSection}".`
      });
    }
  }

  if (
    exam.isSample === false &&
    Number.isInteger(exam.officialItemCount) &&
    exam.officialItemCount > 0 &&
    totalQuestions < exam.officialItemCount
  ) {
    issues.push({
      path: `${exam.id}.isSample`,
      message: `Un examen no declarado como muestra requiere al menos ${exam.officialItemCount} reactivos (tiene ${totalQuestions}).`
    });
  }

  return issues;
}
