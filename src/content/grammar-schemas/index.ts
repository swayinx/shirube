import type { GrammarTeachingSchema } from '../../course/grammar-schemas';

export type { GrammarTeachingSchema as GrammarSchema } from '../../course/grammar-schemas';

export type GrammarBand = 'F-N5' | 'N4' | 'N3' | 'N2' | 'N1';

export type GrammarTargetBand = 'N4' | 'N3' | 'N2' | 'N1';

export const GRAMMAR_TARGETS_BY_BAND: Readonly<Record<GrammarTargetBand, number>> = {
  N4: 110,
  N3: 130,
  N2: 140,
  N1: 140
};

export async function loadGrammarSchemasByBand(
  band: GrammarBand
): Promise<Readonly<Record<string, GrammarTeachingSchema>>> {
  switch (band) {
    case 'F-N5': {
      const mod = await import('./f-n5');
      return mod.F_N5_GRAMMAR_SCHEMAS;
    }
    case 'N4': {
      const mod = await import('./n4');
      return mod.N4_GRAMMAR_SCHEMAS;
    }
    case 'N3': {
      const mod = await import('./n3');
      return mod.N3_GRAMMAR_SCHEMAS;
    }
    case 'N2': {
      const mod = await import('./n2');
      return mod.N2_GRAMMAR_SCHEMAS;
    }
    case 'N1': {
      const mod = await import('./n1');
      return mod.N1_GRAMMAR_SCHEMAS;
    }
  }
}
