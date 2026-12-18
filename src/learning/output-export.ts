import outputRubricsData from '../course/output-rubrics.json';

export type OutputBand = 'F' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type OutputMode = 'writing' | 'speaking';
export type OutputCriterionId =
  | 'pragmatic_register'
  | 'grammar_particles'
  | 'lexical_precision'
  | 'cohesion';

export interface OutputQualitativeLevels {
  logrado: string;
  enProceso: string;
  requiereApoyo: string;
}

export interface OutputRubricCriterion {
  id: OutputCriterionId;
  labelEs: string;
  descriptorEs: string;
  evidenceFocusEs: string[];
  qualitativeLevelsEs: OutputQualitativeLevels;
}

export interface OutputRubricBand {
  band: OutputBand;
  cefrLevel: string;
  jfLabelEs: string;
  summaryEs: string;
  criteria: OutputRubricCriterion[];
}

export interface OutputPrompt {
  id: string;
  band: OutputBand;
  mode: OutputMode;
  registerEs: string;
  scenarioEs: string;
  promptEs: string;
  minCriteria: OutputCriterionId[];
}

export interface OutputRubricCatalog {
  schemaVersion: string;
  framework: string;
  disclaimerEs: string;
  sourceNoteEs: string;
  criteria: Array<{ id: OutputCriterionId; labelEs: string }>;
  bands: OutputRubricBand[];
  prompts: OutputPrompt[];
}

export interface OutputSubmission {
  id: string;
  prompt: OutputPrompt;
  writtenResponse: string;
  submittedAt: string;
  hasAudio: boolean;
  audioMimeType?: string | null;
  audioSizeBytes?: number | null;
  learnerNoteEs?: string;
}

export interface OutputExportPayload {
  schemaVersion: string;
  framework: string;
  reviewNotice: string;
  reviewRequired: true;
  automaticScoring: false;
  mutatesProgress: false;
  prompt: OutputPrompt;
  submission: {
    id: string;
    band: OutputBand;
    mode: OutputMode;
    registerEs: string;
    writtenResponse: string;
    submittedAt: string;
    learnerNoteEs?: string;
  };
  metadata: {
    submittedAt: string;
    charCount: number;
    hasAudioAttachment: boolean;
    audioMimeType?: string;
    audioSizeBytes?: number;
  };
  rubric: OutputRubricBand;
}

export const MANUAL_REVIEW_NOTICE_ES =
  'Requiere revisión externa o autoevaluación — Shirube no asigna puntuación automática';

export const OUTPUT_BANDS: readonly OutputBand[] = [
  'F',
  'N5',
  'N4',
  'N3',
  'N2',
  'N1'
];

export const OUTPUT_CRITERION_IDS: readonly OutputCriterionId[] = [
  'pragmatic_register',
  'grammar_particles',
  'lexical_precision',
  'cohesion'
];

export const OUTPUT_RUBRICS = outputRubricsData as OutputRubricCatalog;

export function getOutputRubricBand(band: OutputBand): OutputRubricBand {
  const found = OUTPUT_RUBRICS.bands.find((entry) => entry.band === band);
  if (!found) {
    throw new RangeError(`No existe rúbrica configurada para la banda ${band}.`);
  }
  return found;
}

export function getPromptsForBand(band: OutputBand): OutputPrompt[] {
  return OUTPUT_RUBRICS.prompts.filter((prompt) => prompt.band === band);
}

function countCharacters(text: string): number {
  return Array.from(text).length;
}

function buildPayload(
  submission: OutputSubmission,
  rubric: OutputRubricBand
): OutputExportPayload {
  const normalizedText = submission.writtenResponse;
  const metadata: OutputExportPayload['metadata'] = {
    submittedAt: submission.submittedAt,
    charCount: countCharacters(normalizedText),
    hasAudioAttachment: submission.hasAudio
  };

  if (submission.hasAudio && submission.audioMimeType) {
    metadata.audioMimeType = submission.audioMimeType;
  }
  if (
    submission.hasAudio &&
    typeof submission.audioSizeBytes === 'number' &&
    Number.isFinite(submission.audioSizeBytes) &&
    submission.audioSizeBytes >= 0
  ) {
    metadata.audioSizeBytes = submission.audioSizeBytes;
  }

  const submissionBlock: OutputExportPayload['submission'] = {
    id: submission.id,
    band: submission.prompt.band,
    mode: submission.prompt.mode,
    registerEs: submission.prompt.registerEs,
    writtenResponse: normalizedText,
    submittedAt: submission.submittedAt
  };

  if (submission.learnerNoteEs && submission.learnerNoteEs.trim().length > 0) {
    submissionBlock.learnerNoteEs = submission.learnerNoteEs.trim();
  }

  return {
    schemaVersion: OUTPUT_RUBRICS.schemaVersion,
    framework: OUTPUT_RUBRICS.framework,
    reviewNotice: MANUAL_REVIEW_NOTICE_ES,
    reviewRequired: true,
    automaticScoring: false,
    mutatesProgress: false,
    prompt: {
      ...submission.prompt,
      minCriteria: [...submission.prompt.minCriteria]
    },
    submission: submissionBlock,
    metadata,
    rubric: {
      ...rubric,
      criteria: rubric.criteria.map((criterion) => ({
        ...criterion,
        evidenceFocusEs: [...criterion.evidenceFocusEs],
        qualitativeLevelsEs: { ...criterion.qualitativeLevelsEs }
      }))
    }
  };
}

/**
 * Empaqueta la entrega y su rúbrica analítica JF/MCER en JSON listo para revisión externa.
 * No asigna puntuación automática ni muta el historial FSRS.
 */
export function buildOutputExportJson(
  submission: OutputSubmission,
  rubric: OutputRubricBand
): string {
  return JSON.stringify(buildPayload(submission, rubric), null, 2);
}

function formatModeEs(mode: OutputMode): string {
  return mode === 'speaking' ? 'Producción oral (habla)' : 'Producción escrita';
}

/**
 * Empaqueta la entrega y su rúbrica analítica JF/MCER en Markdown legible para revisión humana o externa.
 */
export function buildOutputExportMarkdown(
  submission: OutputSubmission,
  rubric: OutputRubricBand
): string {
  const payload = buildPayload(submission, rubric);
  const { prompt, metadata } = payload;

  const lines: string[] = [
    `# Producción libre guiada — Banda ${rubric.band} (${rubric.cefrLevel})`,
    '',
    `> **Aviso:** ${MANUAL_REVIEW_NOTICE_ES}.`,
    `> Esta entrega es independiente del motor de repetición espaciada (FSRS) y no modifica el progreso del estudiante.`,
    '',
    '## Consigna',
    '',
    `- **ID de consigna:** \`${prompt.id}\``,
    `- **Banda / Nivel de referencia:** ${rubric.band} (${rubric.jfLabelEs})`,
    `- **Modalidad:** ${formatModeEs(prompt.mode)}`,
    `- **Registro esperado:** ${prompt.registerEs}`,
    `- **Escenario:** ${prompt.scenarioEs}`,
    `- **Tarea:** ${prompt.promptEs}`,
    '',
    '## Metadatos de la entrega',
    '',
    `- **ID de entrega:** \`${payload.submission.id}\``,
    `- **Fecha (ISO):** ${metadata.submittedAt}`,
    `- **Longitud en caracteres:** ${metadata.charCount}`,
    `- **Audio local adjunto:** ${metadata.hasAudioAttachment ? 'Sí' : 'No'}`
  ];

  if (metadata.hasAudioAttachment) {
    if (metadata.audioMimeType) {
      lines.push(`- **Formato de audio:** \`${metadata.audioMimeType}\``);
    }
    if (typeof metadata.audioSizeBytes === 'number') {
      lines.push(`- **Tamaño de audio (bytes):** ${metadata.audioSizeBytes}`);
    }
    lines.push(
      '- **Nota sobre el audio:** El archivo se descarga localmente desde el navegador; adjúntalo junto con este documento si solicitas revisión externa.'
    );
  }

  lines.push('', '## Respuesta escrita', '');

  if (payload.submission.writtenResponse.trim().length > 0) {
    lines.push(payload.submission.writtenResponse);
  } else {
    lines.push('*(Sin texto escrito adjunto.)*');
  }

  if (payload.submission.learnerNoteEs) {
    lines.push('', '## Nota del estudiante', '', payload.submission.learnerNoteEs);
  }

  lines.push(
    '',
    `## Rúbrica analítica — ${rubric.jfLabelEs}`,
    '',
    `Marco: ${OUTPUT_RUBRICS.framework}.`,
    '',
    rubric.summaryEs,
    ''
  );

  for (const criterion of rubric.criteria) {
    lines.push(
      `### ${criterion.labelEs} (\`${criterion.id}\`)`,
      '',
      criterion.descriptorEs,
      '',
      '**Focos de observación:**'
    );
    for (const focus of criterion.evidenceFocusEs) {
      lines.push(`- ${focus}`);
    }
    lines.push(
      '',
      '**Valoración cualitativa (uso manual del revisor o autoevaluación):**',
      `- [ ] Logrado: ${criterion.qualitativeLevelsEs.logrado}`,
      `- [ ] En proceso: ${criterion.qualitativeLevelsEs.enProceso}`,
      `- [ ] Requiere apoyo: ${criterion.qualitativeLevelsEs.requiereApoyo}`,
      '',
      'Observaciones:',
      ''
    );
  }

  lines.push(
    '---',
    '',
    OUTPUT_RUBRICS.sourceNoteEs,
    '',
    `Estado de revisión: ${MANUAL_REVIEW_NOTICE_ES}.`
  );

  return lines.join('\n');
}

function canTriggerBrowserDownload(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof document.createElement === 'function' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function' &&
    typeof URL.revokeObjectURL === 'function'
  );
}

/**
 * Descarga un archivo binario (`Blob`) en el navegador.
 * Devuelve `false` de forma segura en entornos SSR/Node sin DOM.
 */
export function downloadBlobFile(filename: string, blob: Blob): boolean {
  if (!canTriggerBrowserDownload() || !document.body) {
    return false;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
    return true;
  } finally {
    anchor.remove();
    URL.revokeObjectURL(url);
  }
}

/**
 * Descarga contenido textual (Markdown, JSON, texto plano) en el navegador.
 * Devuelve `false` de forma segura en entornos SSR/Node sin DOM.
 */
export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8'
): boolean {
  if (!canTriggerBrowserDownload()) {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  return downloadBlobFile(filename, blob);
}
