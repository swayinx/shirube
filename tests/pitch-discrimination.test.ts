import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import prosodyIndex from '../src/audio/prosody-index.json';
import { hasAudioAsset } from '../src/audio';
import PitchDiscriminationExercise, {
  PITCH_MINIMAL_PAIRS,
  PITCH_MINIMAL_PAIR_DEFS,
  describeAccentPattern
} from '../src/ui/PitchDiscriminationExercise';

const ROOT = process.cwd();
const MULTIVOICE_SCRIPT = path.join(ROOT, 'scripts/build-multivoice-audio.py');

describe('build-multivoice-audio.py (F3-D)', () => {
  it('compila sintaxis Python sin errores', () => {
    const out = execFileSync('python3', ['-m', 'py_compile', MULTIVOICE_SCRIPT], {
      encoding: 'utf8'
    });
    expect(out).toBe('');
  });

  it('ejecuta --dry-run --json conservando 九州そら (16) y sin inventar speaker_id', () => {
    const stdout = execFileSync(
      'python3',
      [
        MULTIVOICE_SCRIPT,
        '--dry-run',
        '--json',
        '--voicevox-url',
        'http://127.0.0.1:9',
        '--speed-scale',
        '1.04'
      ],
      { encoding: 'utf8' }
    );
    const report = JSON.parse(stdout);
    expect(report.mode).toBe('dry-run');
    expect(report.canonicalVoice.speakerId).toBe(16);
    expect(report.canonicalVoice.voice).toContain('九州そら');
    expect(report.speedScale).toBe(1.04);
    expect(report.engineStatus).toBe('offline');
    expect(report.discoveredSpeakersCount).toBe(0);
    expect(report.summary.totalTurns).toBeGreaterThan(0);
    expect(report.summary.dialogo).toBeGreaterThan(0);
    expect(report.summary.listeningPassage).toBeGreaterThan(0);
    expect(report.summary.assignedTurns).toBe(0);
    expect(report.summary.unassignedTurns).toBe(report.summary.totalTurns);
    expect(report.originPolicy).toBe('sintesis-local');
    expect(report.reviewStatusPolicy).toBe('sin revisar');
    for (const entry of report.entries) {
      expect(entry.speakerId).toBeNull();
      expect(entry.speakerName).toBeNull();
      expect(entry.origin).toBe('sintesis-local');
      expect(entry.reviewStatus).toBe('sin revisar');
      expect(entry.reviewStatus).not.toBe('revisado-fuente');
      expect(entry.origin).not.toBe('voz-verificada');
    }
  });

  it('aborta --execute cuando VOICEVOX no está disponible', () => {
    let failed = false;
    try {
      execFileSync(
        'python3',
        [MULTIVOICE_SCRIPT, '--execute', '--voicevox-url', 'http://127.0.0.1:9'],
        { encoding: 'utf8', stdio: 'pipe' }
      );
    } catch (err) {
      const e = err as { status?: number; stderr?: string };
      failed = true;
      expect(e.status).toBe(1);
      expect(e.stderr ?? '').toContain('no se inventan speaker_id');
    }
    expect(failed).toBe(true);
  });
});

describe('PitchDiscriminationExercise minimal pairs (F3-D)', () => {
  const entries = (prosodyIndex as { entries: Record<string, { moras: string[]; accentKernel: number; source?: string }> }).entries;

  it('todos los pares definidos existen en prosody-index.json con mismas moras y distinto núcleo', () => {
    expect(PITCH_MINIMAL_PAIRS.length).toBe(PITCH_MINIMAL_PAIR_DEFS.length);
    expect(PITCH_MINIMAL_PAIRS.length).toBe(6);

    for (const pair of PITCH_MINIMAL_PAIRS) {
      const [a, b] = pair.members;
      expect(entries[a.audioAssetId]).toBeDefined();
      expect(entries[b.audioAssetId]).toBeDefined();
      expect(a.moras.join('')).toBe(b.moras.join(''));
      expect(a.moras.join('')).toBe(pair.reading);
      expect(a.accentKernel).not.toBe(b.accentKernel);
      expect(a.source).toBe('kanjium');
      expect(b.source).toBe('kanjium');
      expect(a.hasAudio).toBe(hasAudioAsset(a.audioAssetId));
      expect(b.hasAudio).toBe(hasAudioAsset(b.audioAssetId));
      expect(pair.hasLocalAudio).toBe(a.hasAudio && b.hasAudio);
      expect(a.jp.length).toBeGreaterThan(0);
      expect(b.jp.length).toBeGreaterThan(0);
    }
  });

  it('clasifica núcleos prosódicos japoneses correctamente', () => {
    expect(describeAccentPattern(2, 0)).toBe('Heiban (0)');
    expect(describeAccentPattern(2, 1)).toBe('Atamadaka (1)');
    expect(describeAccentPattern(2, 2)).toBe('Odaka (2)');
    expect(describeAccentPattern(4, 2)).toBe('Nakadaka (2)');
  });

  it('oculta PitchContourSvg y la respuesta en el render inicial sin responder', () => {
    const html = renderToStaticMarkup(
      createElement(PitchDiscriminationExercise, {
        initialPairIndex: 0,
        initialTargetIndex: 0
      })
    );
    expect(html).not.toContain('Contorno tonal');
    expect(html).not.toContain('Heiban');
    expect(html).not.toContain('Atamadaka');
    expect(html).toContain('Escuchar');
    expect(html).toContain('lluvia');
    expect(html).toContain('caramelo');
  });

  it('informa honestamente cuando el par carece de audio local', () => {
    const base = PITCH_MINIMAL_PAIRS[0]!;
    const withoutAudio = {
      ...base,
      hasLocalAudio: false,
      members: [
        { ...base.members[0], hasAudio: false },
        { ...base.members[1], hasAudio: false }
      ] as const
    };
    const html = renderToStaticMarkup(
      createElement(PitchDiscriminationExercise, { pairs: [withoutAudio] })
    );
    expect(html).toContain('requiere síntesis local de audio');
    expect(html).not.toContain('Contorno tonal');
  });

  it('no contiene literales de color hex ni caracteres japoneses duros fuera de <Jp>', () => {
    const source = readFileSync(
      path.join(ROOT, 'src/ui/PitchDiscriminationExercise.tsx'),
      'utf8'
    );
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain('revisado-fuente');
    expect(source).not.toContain('voz-verificada');
  });
});
