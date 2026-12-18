import {
  GRAMMAR_SCHEMAS,
  type GrammarTeachingSchema
} from '../../course/grammar-schemas';

export type { GrammarTeachingSchema as GrammarSchema } from '../../course/grammar-schemas';

const F_N5_IDS = [
  'wa-particle',
  'wo-particle',
  'he-particle',
  'no-particle',
  'desu-copula'
] as const;

export const F_N5_GRAMMAR_SCHEMAS: Readonly<Record<string, GrammarTeachingSchema>> =
  Object.fromEntries(
    F_N5_IDS.filter((id) => id in GRAMMAR_SCHEMAS).map((id) => [id, GRAMMAR_SCHEMAS[id]!])
  );
