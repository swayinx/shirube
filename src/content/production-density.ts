import policy from './production-policy.json';
import type { ContentLevel, LexiconEntry } from './schema';

export const productionLessonKinds: readonly string[] = policy.lessonKinds;
export const productionEntryRoles: readonly string[] = policy.entryRoles.all;
export function densityEntryRoleIssue(entry: ProductionDensityInput['entries'][number] & { supportJustificationEs?: string }): string | undefined {
  if (entry.densityRole !== undefined && !productionEntryRoles.includes(entry.densityRole)) return 'rol de densidad desconocido';
  if (entry.densityRole === 'support' && (typeof entry.supportJustificationEs !== 'string' || !entry.supportJustificationEs.trim())) return 'support requiere justificación explícita no vacía';
  if (entry.densityRole === 'reuse' && (typeof entry.reusesCanonicalItemId !== 'string' || !entry.reusesCanonicalItemId.trim())) return 'reuse requiere reusesCanonicalItemId canónico';
  if (entry.densityRole === 'new-lemma' && entry.reusesCanonicalItemId) return 'new-lemma no puede reutilizar un ítem canónico';
  if (entry.supportJustificationEs !== undefined && entry.densityRole !== 'support') return 'solo se permite para densityRole support';
}
export type ProductionDensityInput = {
  level: ContentLevel;
  kind?: string;
  entries: Pick<LexiconEntry, 'lemma' | 'reading' | 'reusesCanonicalItemId' | 'densityRole'>[];
  patternCount: number;
};

export function newLemmaCount(entries: ProductionDensityInput['entries']): number {
  return new Set(entries.filter(entry => !entry.reusesCanonicalItemId && !policy.entryRoles.support.includes(entry.densityRole ?? 'new-lemma') && !policy.entryRoles.reuse.includes(entry.densityRole ?? 'new-lemma'))
    .map(entry => typeof entry.lemma === 'string' && typeof entry.reading === 'string'
      ? JSON.stringify([entry.lemma.normalize('NFC').trim(), entry.reading.normalize('NFC').trim()]) : '')
    .filter(key => key !== '')).size;
}

export function productionDensityIssues(input: ProductionDensityInput): string[] {
  const lemmas = newLemmaCount(input.entries);
  const inferredKind = lemmas ? policy.inference.withNewLemmas : input.patternCount ? policy.inference.withNewPatterns : policy.inference.empty;
  const issues: string[] = [];
  if (input.kind && !(input.kind === 'reading' && inferredKind !== 'review') && input.kind !== inferredKind)
    issues.push(`clasificación ${input.kind} contradictoria; el contenido corresponde a ${inferredKind}`);
  const range = ['N3', 'N2', 'N1'].includes(input.level) ? policy.lexicalLessons['N3-N1'] : policy.lexicalLessons['F-N4'];
  if (lemmas > range.maximum) issues.push(`lemas nuevos distintos ${lemmas}; máximo permitido ${range.maximum}`);
  if (inferredKind === 'lexical' && lemmas < range.minimum) {
    issues.push(`lemas nuevos distintos ${lemmas}; mínimo permitido ${range.minimum} (objetivo ${range.targetMinimum}–${range.targetMaximum})`);
  }
  if (input.patternCount > policy.grammarPatterns.maximum || (inferredKind === policy.inference.withNewPatterns && input.patternCount < policy.grammarPatterns.minimum))
    issues.push(`patrones nuevos ${input.patternCount}; ${inferredKind === policy.inference.withNewPatterns ? `margen permitido ${policy.grammarPatterns.minimum}–` : 'máximo permitido '}${policy.grammarPatterns.maximum}`);
  return issues;
}
