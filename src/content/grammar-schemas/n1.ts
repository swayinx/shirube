import {
  GRAMMAR_SCHEMAS,
  type FormulaSegment,
  type GrammarTeachingSchema,
  type InterlinearExample,
  type InterlinearToken
} from '../../course/grammar-schemas';
import n2n1Grammar from '../grammar/n2-n1-grammar.json';

export type { GrammarTeachingSchema as GrammarSchema } from '../../course/grammar-schemas';

interface RawGrammarExample {
  id: string;
  ja: string;
  reading: string;
  es: string;
}

interface RawGrammarPattern {
  id: string;
  level: string;
  pattern: string;
  reading: string;
  functionEs: string;
  structure: string;
  contrastNoteEs?: string;
  examples: RawGrammarExample[];
}

function cleanPatternSurface(pattern: string): string {
  const firstVariant = pattern.split('／')[0] ?? pattern;
  return firstVariant
    .replace(/～/g, '')
    .replace(/（[^）]*）/g, '')
    .trim();
}

function buildFormulaSegments(entry: RawGrammarPattern): FormulaSegment[] {
  const needle = cleanPatternSurface(entry.pattern);
  const parts = entry.structure
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return [
      {
        labelEs: entry.pattern,
        role: 'connector',
        sampleJp: needle || entry.pattern,
        sampleReading: entry.reading
      }
    ];
  }

  let connectorAssigned = false;
  return parts.map((labelEs, index) => {
    const matchesPattern =
      !connectorAssigned && (needle.length > 0 && labelEs.includes(needle));
    const isFallbackLast = !connectorAssigned && index === parts.length - 1;
    if (matchesPattern || isFallbackLast) {
      connectorAssigned = true;
      return {
        labelEs,
        role: 'connector' as const,
        sampleJp: needle || entry.pattern,
        sampleReading: entry.reading
      };
    }
    return {
      labelEs,
      role: index === 0 ? ('context' as const) : ('modifier' as const)
    };
  });
}

function buildExamples(entry: RawGrammarPattern): InterlinearExample[] {
  const needle = cleanPatternSurface(entry.pattern);
  return entry.examples.map((ex) => {
    const idx = needle.length > 0 ? ex.ja.indexOf(needle) : -1;
    let tokens: InterlinearToken[];
    if (idx >= 0) {
      const pre = ex.ja.slice(0, idx);
      const post = ex.ja.slice(idx + needle.length);
      tokens = [];
      if (pre) {
        tokens.push({
          jp: pre,
          reading: '',
          glossEs: '',
          roleTagEs: 'CONTEXTO',
          role: 'context'
        });
      }
      tokens.push({
        jp: needle,
        reading: entry.reading,
        glossEs: entry.functionEs,
        roleTagEs: 'PATRÓN',
        role: 'connector'
      });
      if (post) {
        tokens.push({
          jp: post,
          reading: '',
          glossEs: '',
          roleTagEs: 'CIERRE',
          role: 'verb'
        });
      }
    } else {
      tokens = [
        {
          jp: ex.ja,
          reading: ex.reading,
          glossEs: entry.functionEs,
          roleTagEs: 'EJEMPLO',
          role: 'context'
        }
      ];
    }

    return {
      tokens,
      translationEs: ex.es,
      ...(entry.contrastNoteEs ? { noteEs: entry.contrastNoteEs } : {})
    };
  });
}

function mapRawPatternToSchema(entry: RawGrammarPattern): GrammarTeachingSchema {
  return {
    itemId: entry.id,
    badgeTypeEs: 'Conector',
    categoryLabelEs: `Patrón gramatical ${entry.level}`,
    oneLineCoreEs: entry.functionEs,
    formulaSegments: buildFormulaSegments(entry),
    examples: buildExamples(entry)
  };
}

const N1_BASE_IDS = ['yoginakusareru', 'kiwamarinai'] as const;

const baseEntries: Array<[string, GrammarTeachingSchema]> = N1_BASE_IDS.filter(
  (id) => id in GRAMMAR_SCHEMAS
).map((id) => [id, GRAMMAR_SCHEMAS[id]!]);

const catalogEntries: Array<[string, GrammarTeachingSchema]> = (
  n2n1Grammar.patterns as RawGrammarPattern[]
)
  .filter((pattern) => pattern.level === 'N1')
  .map((pattern) => [pattern.id, mapRawPatternToSchema(pattern)]);

export const N1_GRAMMAR_SCHEMAS: Readonly<Record<string, GrammarTeachingSchema>> =
  Object.fromEntries([...baseEntries, ...catalogEntries]);
