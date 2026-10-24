import policy from './production-policy.json';
import type { ContentLevel, LexiconEntry } from './schema';

export type ProductionLessonKind = 'lexical' | 'grammar' | 'reading' | 'review';
export type ProductionDensityInput = {
  level: ContentLevel;
  kind?: ProductionLessonKind;
  entries: Pick<LexiconEntry, 'lemma' | 'reusesCanonicalItemId' | 'densityRole'>[];
  patternCount: number;
};

export function newLemmaCount(entries: ProductionDensityInput['entries']): number {
  return new Set(entries.filter(entry => !entry.reusesCanonicalItemId && (entry.densityRole ?? 'new-lemma') === 'new-lemma').map(entry => entry.lemma.trim()).filter(Boolean)).size;
}

export function productionDensityIssues(input: ProductionDensityInput): string[] {
  const lemmas = newLemmaCount(input.entries);
  const kind = input.kind ?? (lemmas ? 'lexical' : input.patternCount ? 'grammar' : 'review');
  const issues: string[] = [];
  if (kind === 'lexical') {
    const range = ['N3', 'N2', 'N1'].includes(input.level) ? policy.lexicalLessons['N3-N1'] : policy.lexicalLessons['F-N4'];
    if (lemmas < range.minimum || lemmas > range.maximum) issues.push(`lemas nuevos distintos ${lemmas}; margen permitido ${range.minimum}–${range.maximum} (objetivo ${range.targetMinimum}–${range.targetMaximum})`);
  }
  if ((kind === 'grammar' && input.patternCount < policy.grammarPatterns.minimum) ||
      (['lexical', 'grammar'].includes(kind) && input.patternCount > policy.grammarPatterns.maximum))
    issues.push(`patrones nuevos ${input.patternCount}; margen permitido ${policy.grammarPatterns.minimum}–${policy.grammarPatterns.maximum}`);
  return issues;
}
