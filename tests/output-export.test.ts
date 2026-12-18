import { describe, expect, it } from 'vitest';
import outputRubrics from '../src/course/output-rubrics.json';
import {
  MANUAL_REVIEW_NOTICE_ES,
  OUTPUT_BANDS,
  OUTPUT_CRITERION_IDS,
  buildOutputExportJson,
  buildOutputExportMarkdown,
  downloadBlobFile,
  downloadTextFile,
  getOutputRubricBand,
  getPromptsForBand,
  type OutputBand,
  type OutputSubmission
} from '../src/learning/output-export';

const FORBIDDEN_AUTO_SCORE_KEYS = new Set([
  'autoScore',
  'autoscore',
  'score',
  'grade',
  'numericScore',
  'automaticGrade',
  'points'
]);

function collectObjectKeys(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collectObjectKeys(item, out);
    return out;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      out.add(key);
      collectObjectKeys(nested, out);
    }
  }
  return out;
}

describe('output-rubrics.json integridad analítica JF/MCER', () => {
  it('incluye las 6 bandas exactas F..N1 sin duplicados', () => {
    const bandNames = outputRubrics.bands.map((entry) => entry.band);
    expect(bandNames).toEqual(OUTPUT_BANDS);
    expect(new Set(bandNames).size).toBe(6);
  });

  it('define los 4 criterios requeridos con descriptores cualitativos en español en cada banda', () => {
    for (const bandEntry of outputRubrics.bands) {
      const ids = bandEntry.criteria.map((c) => c.id);
      expect(ids).toEqual(OUTPUT_CRITERION_IDS);
      expect(bandEntry.cefrLevel.trim().length).toBeGreaterThan(0);
      expect(bandEntry.jfLabelEs.trim().length).toBeGreaterThan(0);

      for (const criterion of bandEntry.criteria) {
        expect(criterion.labelEs.trim().length).toBeGreaterThan(0);
        expect(criterion.descriptorEs.trim().length).toBeGreaterThan(0);
        expect(criterion.evidenceFocusEs.length).toBeGreaterThan(0);
        expect(criterion.qualitativeLevelsEs.logrado.trim().length).toBeGreaterThan(0);
        expect(criterion.qualitativeLevelsEs.enProceso.trim().length).toBeGreaterThan(0);
        expect(criterion.qualitativeLevelsEs.requiereApoyo.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('incluye al menos 1–2 consignas válidas y sin IDs duplicados por banda', () => {
    const allIds = outputRubrics.prompts.map((p) => p.id);
    expect(new Set(allIds).size).toBe(allIds.length);

    for (const band of OUTPUT_BANDS) {
      const bandPrompts = getPromptsForBand(band as OutputBand);
      expect(bandPrompts.length).toBeGreaterThanOrEqual(2);
      for (const prompt of bandPrompts) {
        expect(['writing', 'speaking']).toContain(prompt.mode);
        expect(prompt.registerEs.trim().length).toBeGreaterThan(0);
        expect(prompt.scenarioEs.trim().length).toBeGreaterThan(0);
        expect(prompt.promptEs.trim().length).toBeGreaterThan(0);
        expect(prompt.minCriteria.length).toBeGreaterThan(0);
        for (const criterionId of prompt.minCriteria) {
          expect(OUTPUT_CRITERION_IDS).toContain(criterionId);
        }
      }
    }
  });

  it('no incluye claves de puntuación automática ficticia en el catálogo', () => {
    const keys = collectObjectKeys(outputRubrics);
    for (const forbidden of FORBIDDEN_AUTO_SCORE_KEYS) {
      expect(keys.has(forbidden)).toBe(false);
    }
  });
});

describe('buildOutputExportJson y buildOutputExportMarkdown', () => {
  const prompt = getPromptsForBand('N5')[0];
  const rubric = getOutputRubricBand('N5');
  const submission: OutputSubmission = {
    id: 'out-test-001',
    prompt,
    writtenResponse: '毎朝七時に起きます。コーヒーを飲みます。',
    submittedAt: '2026-12-18T12:00:00.000Z',
    hasAudio: true,
    audioMimeType: 'audio/webm',
    audioSizeBytes: 24576,
    learnerNoteEs: 'Duda con la partícula de hora.'
  };

  it('exporta JSON válido con consigna, respuesta, metadatos, rúbrica completa y aviso sin autoScore', () => {
    const raw = buildOutputExportJson(submission, rubric);
    const parsed = JSON.parse(raw);

    expect(parsed.reviewNotice).toBe(MANUAL_REVIEW_NOTICE_ES);
    expect(parsed.reviewRequired).toBe(true);
    expect(parsed.automaticScoring).toBe(false);
    expect(parsed.mutatesProgress).toBe(false);

    expect(parsed.prompt.id).toBe(prompt.id);
    expect(parsed.submission.registerEs).toBe(prompt.registerEs);
    expect(parsed.submission.writtenResponse).toBe(submission.writtenResponse);
    expect(parsed.submission.learnerNoteEs).toBe(submission.learnerNoteEs);

    expect(parsed.metadata).toEqual({
      submittedAt: '2026-12-18T12:00:00.000Z',
      charCount: Array.from(submission.writtenResponse).length,
      hasAudioAttachment: true,
      audioMimeType: 'audio/webm',
      audioSizeBytes: 24576
    });

    expect(parsed.rubric.criteria.map((c: { id: string }) => c.id)).toEqual(
      OUTPUT_CRITERION_IDS
    );

    const keys = collectObjectKeys(parsed);
    for (const forbidden of FORBIDDEN_AUTO_SCORE_KEYS) {
      expect(keys.has(forbidden)).toBe(false);
    }
    expect(raw.toLowerCase()).not.toContain('autoscore');
  });

  it('omite metadatos de audio cuando hasAudio es false', () => {
    const textOnly: OutputSubmission = {
      id: 'out-test-002',
      prompt,
      writtenResponse: 'こんにちは。',
      submittedAt: '2026-12-18T12:05:00.000Z',
      hasAudio: false
    };
    const parsed = JSON.parse(buildOutputExportJson(textOnly, rubric));
    expect(parsed.metadata.hasAudioAttachment).toBe(false);
    expect(parsed.metadata.audioMimeType).toBeUndefined();
    expect(parsed.metadata.audioSizeBytes).toBeUndefined();
  });

  it('exporta Markdown con aviso obligatorio, metadatos, respuesta y todos los criterios', () => {
    const md = buildOutputExportMarkdown(submission, rubric);

    expect(md).toContain(MANUAL_REVIEW_NOTICE_ES);
    expect(md).toContain(prompt.id);
    expect(md).toContain(prompt.registerEs);
    expect(md).toContain(prompt.scenarioEs);
    expect(md).toContain(submission.writtenResponse);
    expect(md).toContain('2026-12-18T12:00:00.000Z');
    expect(md).toContain(String(Array.from(submission.writtenResponse).length));
    expect(md).toContain('Audio local adjunto:** Sí');
    expect(md).toContain('audio/webm');
    expect(md).toContain(submission.learnerNoteEs ?? '');

    for (const criterion of rubric.criteria) {
      expect(md).toContain(criterion.id);
      expect(md).toContain(criterion.labelEs);
      expect(md).toContain(criterion.descriptorEs);
    }

    expect(md.toLowerCase()).not.toContain('autoscore');
  });

  it('maneja descarga de texto y Blob de forma segura sin DOM (SSR/Node)', () => {
    expect(downloadTextFile('test.md', '# prueba')).toBe(false);
    expect(downloadBlobFile('test.bin', new Blob(['hola']))).toBe(false);
  });
});
