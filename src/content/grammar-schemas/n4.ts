import {
  GRAMMAR_SCHEMAS,
  type GrammarTeachingSchema
} from '../../course/grammar-schemas';

export type { GrammarTeachingSchema as GrammarSchema } from '../../course/grammar-schemas';

const N4_IDS = ['ikitai', 'node', 'tekara', 'to-omoimasu'] as const;

export const N4_GRAMMAR_SCHEMAS: Readonly<Record<string, GrammarTeachingSchema>> =
  Object.fromEntries(
    N4_IDS.filter((id) => id in GRAMMAR_SCHEMAS).map((id) => [id, GRAMMAR_SCHEMAS[id]!])
  );
