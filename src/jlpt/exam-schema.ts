import { hasAudioAsset } from '../audio/index';

export type JlptLevel = 'N5' | 'N4' | 'N3';

export type JlptSectionId = 'vocabulary' | 'grammar_reading' | 'listening';

export type JlptMondaiFormat =
  | 'kanji-reading'
  | 'orthography'
  | 'context-vocab'
  | 'paraphrase'
  | 'grammar-choice'
  | 'star-reorder'
  | 'reading-short'
  | 'reading-info'
  | 'listening-immediate'
  | 'listening-task';

export const JLPT_LEVELS: readonly JlptLevel[] = ['N5', 'N4', 'N3'];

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

export const JLPT_MONDAI_LABELS_ES: Readonly<Record<JlptMondaiFormat, string>> = {
  'kanji-reading': 'Lectura de kanji',
  orthography: 'Ortografía en kanji',
  'context-vocab': 'Léxico en contexto',
  paraphrase: 'Paráfrasis cercana',
  'grammar-choice': 'Elección gramatical',
  'star-reorder': 'Orden sintáctico',
  'reading-short': 'Lectura breve',
  'reading-info': 'Localización de información',
  'listening-immediate': 'Respuesta inmediata',
  'listening-task': 'Comprensión de tarea'
};

export const JLPT_MONDAI_SECTION: Readonly<Record<JlptMondaiFormat, JlptSectionId>> = {
  'kanji-reading': 'vocabulary',
  orthography: 'vocabulary',
  'context-vocab': 'vocabulary',
  paraphrase: 'vocabulary',
  'grammar-choice': 'grammar_reading',
  'star-reorder': 'grammar_reading',
  'reading-short': 'grammar_reading',
  'reading-info': 'grammar_reading',
  'listening-immediate': 'listening',
  'listening-task': 'listening'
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
  sourceNoteEs: string;
  sections: JlptExamSection[];
}

export interface JlptValidationIssue {
  path: string;
  message: string;
}

export function hasPlayableQuestionAudio(question: Pick<JlptQuestion, 'audioAssetId'>): boolean {
  if (!question.audioAssetId) return false;
  return hasAudioAsset(question.audioAssetId);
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

  const seenSectionIds = new Set<string>();
  const seenQuestionIds = new Set<string>();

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

      if (q.mondai === 'reading-short' || q.mondai === 'reading-info') {
        if (!q.passageJp || !q.passageJp.trim()) {
          issues.push({
            path: `${qPath}.passageJp`,
            message: 'Las preguntas de lectura requieren passageJp.'
          });
        }
      }

      if (q.section === 'listening') {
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

  return issues;
}
