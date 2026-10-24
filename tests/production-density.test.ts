import { describe, expect, it } from 'vitest';
import { densityEntryRoleIssue, newLemmaCount, productionDensityIssues } from '../src/content/production-density';

const entries = (lemmas: string[]) => lemmas.map((lemma, index) => ({ lemma, reading: lemma, densityRole: 'new-lemma' as 'new-lemma' | 'support' | 'reuse', reusesCanonicalItemId: undefined as string | undefined, id: String(index), lessonId: 'l', romaji: '', meaningEs: '', acceptedMeaningsEs: [], pos: '', level: 'N4' as const, editorialIds: [], kanji: [], prerequisiteItemIds: [], registerBand: 'consenso-registros' as const, contextNoteEs: '', examples: [], source: { lexicon: '', url: '', accessedAt: '', examplesAuthor: '' }, license: { lexicon: '', examples: '' }, status: 'generado' as const, review: { status: 'draft' as const, note: '' } }));

describe('D14 production density', () => {
  it('accepts lexical lower bounds and rejects below them by distinct lemma', () => {
    expect(productionDensityIssues({ level: 'N4', kind: 'lexical', entries: entries(['a','b','c','d']), patternCount: 0 })).toEqual([]);
    expect(productionDensityIssues({ level: 'N4', kind: 'lexical', entries: entries(['a','b','c']), patternCount: 0 })[0]).toContain('3');
    expect(productionDensityIssues({ level: 'N3', kind: 'lexical', entries: entries(['a','b','c','d','e','f']), patternCount: 0 })).toEqual([]);
    expect(productionDensityIssues({ level: 'N3', kind: 'lexical', entries: entries(['a','b','c','d','e']), patternCount: 0 })[0]).toContain('5');
    expect(productionDensityIssues({ level: 'N1', kind: 'lexical', entries: entries(Array.from({ length: 11 }, (_, i) => String(i))), patternCount: 0 })[0]).toContain('11');
  });

  it('rejects three grammar patterns, deduplicates lemmas and excludes aliases/support', () => {
    expect(productionDensityIssues({ level: 'N4', kind: 'grammar', entries: [], patternCount: 3 })[0]).toContain('3');
    expect(productionDensityIssues({ level: 'N5', kind: 'lexical', entries: entries(['a','b','c','d']), patternCount: 3 })[0]).toContain('3');
    const distinct = entries(['same', 'same', 'other']);
    distinct[2].densityRole = 'support';
    distinct[1].reusesCanonicalItemId = 'canonical.same';
    expect(newLemmaCount(distinct)).toBe(1);
    expect(productionDensityIssues({ level: 'N4', kind: 'lexical', entries: distinct, patternCount: 0 })[0]).toContain('1');
  });

  it('does not treat a complete 56-task bank as a density input', () => {
    expect(productionDensityIssues({ level: 'N4', kind: 'lexical', entries: entries(['a','b','c','d','e','f','g']), patternCount: 1 })).toEqual([]);
  });

  it('infers missing classifications and still enforces reading/review ceilings', () => {
    expect(productionDensityIssues({ level: 'N4', entries: entries(['a','b','c']), patternCount: 0 })[0]).toContain('mínimo permitido 4');
    expect(productionDensityIssues({ level: 'N4', kind: 'reading', entries: entries(Array.from({ length: 9 }, (_, i) => String(i))), patternCount: 0 }).join(' ')).toContain('máximo permitido 8');
    expect(productionDensityIssues({ level: 'N4', kind: 'review', entries: [], patternCount: 3 }).join(' ')).toContain('patrones nuevos 3');
    expect(productionDensityIssues({ level: 'N4', kind: 'review', entries: entries(['a','b','c','d']), patternCount: 0 })[0]).toContain('contradictoria');
  });

  it('requires evidence for support and canonical linkage for reuse roles', () => {
    const [support, reuse] = entries(['support', 'reuse']);
    support.densityRole = 'support';
    reuse.densityRole = 'reuse';
    expect(densityEntryRoleIssue(support)).toContain('justificación');
    expect(densityEntryRoleIssue(reuse)).toContain('reusesCanonicalItemId');
    expect(densityEntryRoleIssue({ ...support, supportJustificationEs: 'Contexto contextual, no objetivo principal.' })).toBeUndefined();
    expect(densityEntryRoleIssue({ ...reuse, reusesCanonicalItemId: 'canonical.id' })).toBeUndefined();
    expect(densityEntryRoleIssue({ ...reuse, densityRole: 'new-lemma', reusesCanonicalItemId: 'canonical.id' })).toContain('no puede reutilizar');
  });

  it('counts a lexical form and reading pair and safely rejects malformed role fields', () => {
    const homographs = entries(['同形', '同形']);
    homographs[1].reading = 'べつよみ';
    expect(newLemmaCount(homographs)).toBe(2);
    expect(() => densityEntryRoleIssue({ ...homographs[0], densityRole: 'support', supportJustificationEs: 7 as unknown as string })).not.toThrow();
    expect(densityEntryRoleIssue({ ...homographs[0], densityRole: 'support', supportJustificationEs: 7 as unknown as string })).toContain('justificación');
    expect(() => densityEntryRoleIssue({ ...homographs[0], densityRole: 'reuse', reusesCanonicalItemId: {} as unknown as string })).not.toThrow();
  });
});
