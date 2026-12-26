import { describe, expect, it } from 'vitest';
import { computeLexicalCoverage, evaluatePassageReadiness } from './texts-loader';

describe('WAVE 1 A-01: evaluatePassageReadiness y cobertura i+1', () => {
  const samplePassage = {
    kind: 'reading' as const,
    body: 'あした学校へいきます。',
    turns: [],
    itemId: 'word-ashita'
  };

  it('bloquea pasajes sin exposición previa', () => {
    const coverage = computeLexicalCoverage(samplePassage, {}, [
      { id: 'kana.a', jp: 'あ', form: 'あ', reading: 'あ' }
    ]);
    expect(evaluatePassageReadiness(coverage).status).toBe('locked');
  });

  it('evita que un kana aislado infle cobertura o desbloquee una palabra desconocida', () => {
    const coverage = computeLexicalCoverage(samplePassage, { 'kana.a': true }, [
      { id: 'kana.a', jp: 'あ', form: 'あ', reading: 'あ' }
    ]);
    expect(coverage.coveragePercent).toBe(0);
    expect(evaluatePassageReadiness(coverage).status).toBe('locked');
  });

  it('marca comfortable solo si supera umbral y el ítem objetivo fue expuesto', () => {
    const coverage = computeLexicalCoverage(
      { kind: 'reading', body: 'あした', turns: [], itemId: 'word-ashita' },
      { 'word-ashita': true },
      [{ id: 'word-ashita', jp: 'あした', form: 'あした', reading: 'あした' }]
    );
    expect(coverage.coveragePercent).toBe(100);
    expect(evaluatePassageReadiness(coverage).status).toBe('comfortable');
  });
});
