import type { LexiconEntry } from './schema';

type Entry = Pick<LexiconEntry, 'id' | 'lemma' | 'reading' | 'kanji'>;
type Objective = { id: string; dimension?: string; modality: string };
type EntryObjectiveIds = { meaning: string; form: string; kanji?: string; listening?: string };

/** Add the authored revision to the template's existing revision, preserving every old default. */
export const contentEntryTaskRevision = (entryRevision = 1, templateRevision = 1) => entryRevision + templateRevision - 1;

/** One contract for validation and projection; an alias can reuse a subset of a richer canonical item. */
export function contentEntryObjectiveIds(entry: Entry, hasListening = false, canonicalObjectives?: Objective[]): EntryObjectiveIds {
  const spec: Array<[keyof EntryObjectiveIds, string, string]> = [
    ['meaning', 'lexical-meaning-retrieval', 'reading'],
    ['form', 'written-form-production', 'written-production'],
  ];
  if (entry.kanji.some(value => value.role === 'recognition') && entry.lemma !== entry.reading)
    spec.push(['kanji', 'kana-structure-retrieval', 'reading']);
  if (hasListening) spec.push(['listening', 'listening-comprehension', 'listening']);
  if (!canonicalObjectives) return Object.fromEntries(spec.map(([key, dimension]) => [key, `obj.${entry.id}.${dimension}`])) as EntryObjectiveIds;
  const unique = [...new Map(canonicalObjectives.map(objective => [objective.id, objective])).values()];
  return Object.fromEntries(spec.map(([key, dimension, modality]) => {
    const matches = unique.filter(objective => objective.dimension === dimension && objective.modality === modality);
    if (matches.length !== 1) throw new Error(`${entry.id}: el objetivo ${dimension}/${modality} no está representado unívocamente por el canónico; quite reusesCanonicalItemId y use una fila propia.`);
    return [key, matches[0].id];
  })) as EntryObjectiveIds;
}
