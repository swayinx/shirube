export function contentEntryObjectiveIds(entry, hasListening = false, canonicalObjectives) {
  const spec = [
    ['meaning', 'lexical-meaning-retrieval', 'reading'],
    ['form', 'written-form-production', 'written-production'],
    ...(entry.kanji.some(value => value.role === 'recognition') && entry.lemma !== entry.reading
      ? [['kanji', 'kana-structure-retrieval', 'reading']]
      : []),
    ...(hasListening ? [['listening', 'listening-comprehension', 'listening']] : []),
  ];
  if (canonicalObjectives) {
    const uniqueObjectives = [...new Map(canonicalObjectives.map(objective => [objective.id, objective])).values()];
    const existing = uniqueObjectives.map(({ id, dimension, modality }) => ({ id, dimension, modality }))
      .sort((a, b) => a.dimension.localeCompare(b.dimension) || a.modality.localeCompare(b.modality));
    const required = spec.map(([, dimension, modality]) => ({ dimension, modality }))
      .sort((a, b) => a.dimension.localeCompare(b.dimension) || a.modality.localeCompare(b.modality));
    if (JSON.stringify(existing.map(({ dimension, modality }) => ({ dimension, modality }))) !== JSON.stringify(required)) {
      throw new Error(`${entry.id}: el alias requiere objetivos/modalidades distintos del ítem canónico; quite reusesCanonicalItemId y use una fila propia.`);
    }
    return Object.fromEntries(spec.map(([key, dimension, modality]) => {
      const objective = existing.find(value => value.dimension === dimension && value.modality === modality);
      return [key, objective.id];
    }));
  }
  return {
    ...Object.fromEntries(spec.map(([key, dimension]) => [key, `obj.${entry.id}.${dimension}`])),
  };
}
