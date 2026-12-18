import {
  GRAMMAR_SCHEMAS,
  type GrammarTeachingSchema
} from '../../course/grammar-schemas';

export type { GrammarTeachingSchema as GrammarSchema } from '../../course/grammar-schemas';

const N3_IDS = ['okagede', 'nikanshite'] as const;

export const N3_GRAMMAR_SCHEMAS: Readonly<Record<string, GrammarTeachingSchema>> =
  Object.fromEntries(
    N3_IDS.filter((id) => id in GRAMMAR_SCHEMAS).map((id) => [id, GRAMMAR_SCHEMAS[id]!])
  );
