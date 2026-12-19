import { describe, expect, it } from 'vitest';
import rawCatalog from '../src/content/grammar-contrasts.json';
import {
  findGuidedContrastForGrammarItem,
  GRAMMAR_CONTRAST_BLANK,
  splitSentenceAtBlank,
  type GrammarContrastCatalog
} from '../src/ui/GrammarContrastCard';
import {
  evaluateBlockOrder,
  isValidPermutation
} from '../src/ui/SentenceBuilderExercise';

const catalog = rawCatalog as GrammarContrastCatalog;
const VALID_LEVELS = new Set(['Fundamentos', 'N5', 'N4', 'N3', 'N2', 'N1']);
const RAW_SLASH_RE = /(?:^|\s)\/[^/\s][^/]*\/(?:\s|$|[.,;:])/;

describe('grammar-contrasts.json', () => {
  it('tiene esquema válido, mínimo 16 conjuntos y cubre N5–N1', () => {
    expect(catalog.schema).toBe('shirube.grammar-contrasts/v1');
    expect(Array.isArray(catalog.contrasts)).toBe(true);
    expect(catalog.contrasts.length).toBeGreaterThanOrEqual(16);

    const levels = new Set(catalog.contrasts.map((c) => c.level));
    for (const lvl of VALID_LEVELS) {
      expect(levels.has(lvl as 'N5' | 'N4' | 'N3' | 'N2' | 'N1')).toBe(true);
    }
  });

  it('mantiene IDs únicos en conjuntos e ítems', () => {
    const contrastIds = new Set<string>();
    const itemIds = new Set<string>();

    for (const contrast of catalog.contrasts) {
      expect(contrast.id.trim().length).toBeGreaterThan(0);
      expect(contrastIds.has(contrast.id)).toBe(false);
      contrastIds.add(contrast.id);

      expect(contrast.items.length).toBeGreaterThanOrEqual(2);
      for (const item of contrast.items) {
        expect(item.id.trim().length).toBeGreaterThan(0);
        expect(itemIds.has(item.id)).toBe(false);
        itemIds.add(item.id);
      }
    }
  });

  it('valida opciones (2–4), inclusión de correctOption y ausencia de fugas o marcas crudas', () => {
    for (const contrast of catalog.contrasts) {
      expect(VALID_LEVELS.has(contrast.level)).toBe(true);
      expect(contrast.options.length).toBeGreaterThanOrEqual(2);
      expect(contrast.options.length).toBeLessThanOrEqual(4);
      expect(new Set(contrast.options).size).toBe(contrast.options.length);

      expect(contrast.titleEs).not.toMatch(/[«»]/);
      expect(contrast.titleEs).not.toMatch(RAW_SLASH_RE);

      for (const opt of contrast.options) {
        expect(opt.trim().length).toBeGreaterThan(0);
      }

      for (const item of contrast.items) {
        expect(contrast.options).toContain(item.correctOption);

        const blankCount = item.sentenceWithBlank.split(GRAMMAR_CONTRAST_BLANK).length - 1;
        expect(blankCount).toBe(1);

        // El hueco no debe contener la respuesta ni la traducción debe filtrar la opción correcta
        const { before, after, hasBlank } = splitSentenceAtBlank(item.sentenceWithBlank);
        expect(hasBlank).toBe(true);
        expect(before + after).not.toContain(GRAMMAR_CONTRAST_BLANK);
        expect(item.translationEs.trim().length).toBeGreaterThan(0);
        expect(item.translationEs).not.toContain(item.correctOption);

        expect(item.translationEs).not.toMatch(/[«»]/);
        expect(item.translationEs).not.toMatch(RAW_SLASH_RE);
        expect(item.contrastReasonEs.trim().length).toBeGreaterThan(10);
        expect(item.contrastReasonEs.length).toBeLessThanOrEqual(170);
        expect(item.contrastReasonEs).not.toMatch(/[«»]/);
        expect(item.contrastReasonEs).not.toMatch(RAW_SLASH_RE);
      }
    }
  });

  it('valida integridad y no-trivialidad de todos los ejercicios buildBlocks', () => {
    const withBlocks = catalog.contrasts.filter((c) => c.buildBlocks !== undefined);
    expect(withBlocks.length).toBeGreaterThanOrEqual(12);

    for (const contrast of withBlocks) {
      const bb = contrast.buildBlocks!;
      const n = bb.orderedBlocks.length;
      const canonical = Array.from({ length: n }, (_, i) => i);

      expect(n).toBeGreaterThanOrEqual(3);
      for (const block of bb.orderedBlocks) {
        expect(block.trim().length).toBeGreaterThan(0);
      }

      expect(isValidPermutation(bb.shuffledOrder, n)).toBe(true);
      expect(bb.shuffledOrder).not.toEqual(canonical);

      expect(bb.translationEs.trim().length).toBeGreaterThan(0);
      expect(bb.translationEs).not.toMatch(/[«»]/);
      expect(bb.translationEs).not.toMatch(RAW_SLASH_RE);

      if (bb.starIndex !== undefined) {
        expect(Number.isInteger(bb.starIndex)).toBe(true);
        expect(bb.starIndex).toBeGreaterThanOrEqual(0);
        expect(bb.starIndex).toBeLessThan(n);
      }

      if (bb.acceptedOrders) {
        for (const alt of bb.acceptedOrders) {
          expect(isValidPermutation(alt, n)).toBe(true);
          expect(alt).not.toEqual(canonical);
        }
      }

      if (bb.syntaxNoteEs) {
        expect(bb.syntaxNoteEs).not.toMatch(/[«»]/);
        expect(bb.syntaxNoteEs).not.toMatch(RAW_SLASH_RE);
      }
    }
  });
});

describe('lógica pura de bloques y huecos', () => {
  it('splitSentenceAtBlank divide exactamente en el hueco', () => {
    const res = splitSentenceAtBlank(`私${GRAMMAR_CONTRAST_BLANK}学生です。`);
    expect(res).toEqual({ before: '私', after: '学生です。', hasBlank: true });

    const missing = splitSentenceAtBlank('私は学生です。');
    expect(missing).toEqual({ before: '私は学生です。', after: '', hasBlank: false });
  });

  it('evaluateBlockOrder acepta orden canónico, alternativas declaradas y rechaza desorden/incompletos', () => {
    const withAlt = catalog.contrasts.find((c) => c.id === 'n5-ni-vs-de')!.buildBlocks!;

    const canonical = evaluateBlockOrder(withAlt, [0, 1, 2, 3]);
    expect(canonical.isComplete).toBe(true);
    expect(canonical.isCorrect).toBe(true);
    expect(canonical.starMatches).toBe(true);
    expect(canonical.expectedSentence).toBe(withAlt.orderedBlocks.join(''));

    const alt = evaluateBlockOrder(withAlt, [0, 2, 1, 3]);
    expect(alt.isComplete).toBe(true);
    expect(alt.isCorrect).toBe(true);
    expect(alt.starMatches).toBe(true);

    const wrong = evaluateBlockOrder(withAlt, [1, 0, 2, 3]);
    expect(wrong.isComplete).toBe(true);
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.starMatches).toBe(false);

    const incomplete = evaluateBlockOrder(withAlt, [0, 1]);
    expect(incomplete.isComplete).toBe(false);
    expect(incomplete.isCorrect).toBe(false);
    expect(incomplete.starMatches).toBeNull();

    const duplicate = evaluateBlockOrder(withAlt, [0, 0, 2, 3]);
    expect(duplicate.isComplete).toBe(false);
    expect(duplicate.isCorrect).toBe(false);
  });

  it('isValidPermutation detecta índices fuera de rango, negativos y duplicados', () => {
    expect(isValidPermutation([2, 0, 1], 3)).toBe(true);
    expect(isValidPermutation([0, 1], 3)).toBe(false);
    expect(isValidPermutation([0, 1, 3], 3)).toBe(false);
    expect(isValidPermutation([-1, 0, 1], 3)).toBe(false);
    expect(isValidPermutation([1, 1, 0], 3)).toBe(false);
  });

  it('f12-wa-topic, f12-e-direction y f12-o-object pertenecen a Fundamentos en kana puro y resuelven con prioridad exacta', () => {
    const f12Ids = ['f12-wa-topic', 'f12-e-direction', 'f12-o-object'] as const;
    const nonHiraganaJpRe = /[\u3400-\u9fff\u30a0-\u30ff]/u;

    for (const id of f12Ids) {
      const set = catalog.contrasts.find((c) => c.id === id);
      expect(set).toBeDefined();
      expect(set!.stage).toBe('Fundamentos');
      expect(set!.options.some((o) => o === 'が' || o === 'に' || o === 'で')).toBe(false);
      for (const item of set!.items) {
        expect(nonHiraganaJpRe.test(item.sentenceWithBlank)).toBe(false);
      }
    }

    // Conservar n5-wo-vs-ni y además contar con n5-wo-object en N5
    expect(catalog.contrasts.some((c) => c.id === 'n5-wo-vs-ni')).toBe(true);
    expect(catalog.contrasts.some((c) => c.id === 'n5-wo-object' && c.level === 'N5')).toBe(true);

    // pattern.f12.particle-o debe resolver f12-o-object y NO n5-wo-vs-ni
    const resolvedO = findGuidedContrastForGrammarItem(
      { kind: 'grammar', jp: 'を', stage: 'Fundamentos' },
      catalog.contrasts
    );
    expect(resolvedO?.id).toBe('f12-o-object');
    expect(resolvedO?.items.length).toBe(1);
    expect(resolvedO?.items[0]?.correctOption).toBe('を');

    const resolvedWa = findGuidedContrastForGrammarItem(
      { kind: 'grammar', jp: 'は', stage: 'Fundamentos' },
      catalog.contrasts
    );
    expect(resolvedWa?.id).toBe('f12-wa-topic');

    const resolvedE = findGuidedContrastForGrammarItem(
      { kind: 'grammar', jp: 'へ', stage: 'Fundamentos' },
      catalog.contrasts
    );
    expect(resolvedE?.id).toBe('f12-e-direction');
  });

  it('incluye los 8 contrastes de alta fricción N5 y N4 con opciones cubiertas y bloques válidos', () => {
    const expectedSets: Array<{
      id: string;
      level: 'N5' | 'N4';
      focusOption: string;
      minOptions: number;
    }> = [
      { id: 'n5-no-vs-wa', level: 'N5', focusOption: 'の', minOptions: 2 },
      { id: 'n5-mo-vs-wa', level: 'N5', focusOption: 'も', minOptions: 2 },
      { id: 'n5-to-vs-ya', level: 'N5', focusOption: 'と', minOptions: 2 },
      { id: 'n5-kara-vs-made', level: 'N5', focusOption: 'から', minOptions: 2 },
      { id: 'n4-temiru-vs-youtosuru', level: 'N4', focusOption: 'てみる', minOptions: 2 },
      { id: 'n4-kotoninaru-vs-kotonisuru', level: 'N4', focusOption: 'ことになる', minOptions: 2 },
      { id: 'n4-yasui-vs-nikui', level: 'N4', focusOption: 'やすい', minOptions: 2 },
      { id: 'n4-nagara-vs-aidani', level: 'N4', focusOption: 'ながら', minOptions: 2 }
    ];

    for (const spec of expectedSets) {
      const set = catalog.contrasts.find((c) => c.id === spec.id);
      expect(set).toBeDefined();
      expect(set!.level).toBe(spec.level);
      expect(set!.focusOption).toBe(spec.focusOption);
      expect(set!.options.length).toBeGreaterThanOrEqual(spec.minOptions);
      expect(set!.items.length).toBeGreaterThanOrEqual(3);

      // Cada opción declarada debe aparecer al menos una vez como respuesta correcta
      const coveredOptions = new Set(set!.items.map((item) => item.correctOption));
      for (const option of set!.options) {
        expect(coveredOptions.has(option)).toBe(true);
      }

      expect(set!.buildBlocks).toBeDefined();
      const canonical = set!.buildBlocks!.orderedBlocks.map((_, i) => i);
      expect(evaluateBlockOrder(set!.buildBlocks!, canonical).isCorrect).toBe(true);
    }

    // Prioridad de resolución guiada para las nuevas partículas N5 sin pisar Fundamentos
    expect(
      findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'の', stage: 'N5' },
        catalog.contrasts
      )?.id
    ).toBe('n5-no-vs-wa');
    expect(
      findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'も', stage: 'N5' },
        catalog.contrasts
      )?.id
    ).toBe('n5-mo-vs-wa');
    expect(
      findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'と', stage: 'N5' },
        catalog.contrasts
      )?.id
    ).toBe('n5-to-vs-ya');
    expect(
      findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'から', stage: 'N5' },
        catalog.contrasts
      )?.id
    ).toBe('n5-kara-vs-made');
    expect(
      findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'まで', stage: 'N5' },
        catalog.contrasts
      )?.id
    ).toBe('n5-kara-vs-made');
    expect(
      findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'は', stage: 'N5' },
        catalog.contrasts
      )?.id
    ).toBe('n5-wa-vs-ga');
    expect(
      findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'から', stage: 'N4' },
        catalog.contrasts
      )?.id
    ).toBe('n4-kara-vs-node');
  });
});
