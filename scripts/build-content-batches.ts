#!/usr/bin/env node
import { versionTeachingPlans } from './lib/content-teaching-revisions.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTeachingSourceServer } from './lib/teaching-source-server.ts';
import { contentEntryObjectiveIds, contentEntryTaskRevision } from './lib/content-entry-objectives.ts';
import { preserveContentTaskPrefix } from './lib/content-task-order.ts';
import { indexFrequencyCandidates, lessonSelectionFrequency } from './lib/lesson-frequency.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artifactPath = path.join(root, 'src/course/content-batches.generated.json');
const coverPlanPath = path.join(root, 'src/course/cover-plan.json');
const catalogOrderPath = path.join(root, 'src/course/catalog-order.json');
const checkOnly = process.argv.includes('--check');
const selfCheck = process.argv.includes('--self-check');
const artifactOutputArg = process.argv.indexOf('--artifact-output');
const artifactOutputPath = artifactOutputArg < 0 ? null : path.resolve(root, process.argv[artifactOutputArg + 1] ?? '');
const hash = value => createHash('sha256').update(value).digest('hex').slice(0, 12);
const pretty = value => `${JSON.stringify(value, null, 2)}\n`;
const isRecord = value => typeof value === 'object' && value !== null && !Array.isArray(value);

async function readJson(file) {
  return JSON.parse(await readFile(path.join(root, file), 'utf8'));
}

async function readBatchFiles(directory) {
  let entries;
  try {
    entries = await readdir(path.join(root, directory), { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const files: Array<{ file: string; data: Record<string, any> }> = [];
  for (const entry of entries.filter(item => item.isFile() && item.name.endsWith('.json')).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = path.posix.join(directory, entry.name);
    files.push({ file, data: await readJson(file) });
  }
  return files;
}

function sourceSnapshot(catalog, additionalObjectives = []) {
  const objectives = new Map<string, Record<string, any>>(catalog.objectives.map(objective => [objective.id, objective]));
  const taughtKanaSupportItemIds = new Set<string>();
  for (const lesson of catalog.lessons) {
    if (lesson.review) continue;
    const taskObjectives = new Set(lesson.tasks.filter(task => task.mode !== 'review').map(task => task.objectiveId));
    for (const objectiveId of lesson.introducedObjectiveIds) {
      const objective = objectives.get(objectiveId);
      if (objective?.modality === 'reading' && ['kana-decoding', 'kana-structure-retrieval'].includes(objective.dimension) && taskObjectives.has(objectiveId)) taughtKanaSupportItemIds.add(objective.itemId);
    }
  }
  return {
    items: catalog.items.map(({ id, form, forms, reading, readings, contentRole }) => ({ id, form, forms, reading, readings, ...(contentRole ? {contentRole} : {}) })),
    objectiveIds: catalog.objectives.map(objective => objective.id),
    lessonIds: catalog.lessons.map(lesson => lesson.id),
    unitIds: catalog.didacticUnits.map(unit => unit.id),
    taughtKanaSupportItemIds: [...taughtKanaSupportItemIds],
    canonicalObjectives: [...new Map([...catalog.objectives, ...additionalObjectives]
      .map(objective => [objective.id, objective])).values()]
      .map(({ id, itemId, modality, dimension }) => ({ id, itemId, modality, dimension })),
  };
}

function sourceRefFor(title, url, accessedAt, claim) {
  return { id: `source.content.${hash(`${url}|${accessedAt}`)}`, title, url, accessedAt, claims: [claim] };
}

function examplesForTeaching(examples, itemId) {
  return examples.map(example => ({
    id: example.id,
    itemId,
    context: example.ja,
    ...(example.es ? { note: example.es } : {}),
    segments: example.segments,
  }));
}

function audioTasksForEntry(entry) {
  if (entry.listeningMode === 'resource-only') return [];
  const tasks: Array<Record<string, any>> = [];
  if (entry.audioRef) tasks.push({ suffix: 'word', audioRef: entry.audioRef, prompt: 'Escucha la palabra y escribe su significado en español.', acceptedAnswers: entry.acceptedMeaningsEs });
  for (const example of entry.examples ?? []) if (example.audioRef) tasks.push({ suffix: `example.${example.id}`, audioRef: example.audioRef, prompt: 'Escucha la oración y escribe su significado en español.', acceptedAnswers: [...new Set([example.es, ...(example.alternateAnswersEs ?? [])])], ...(example.evidenceRevision !== undefined ? { evidenceRevision: example.evidenceRevision } : {}) });
  return [...new Map(tasks.map(task => [task.audioRef, task])).values()];
}

function audioTasksForPattern(pattern) {
  const tasks: Array<Record<string, any>> = [];
  if (pattern.audioRef) tasks.push({ suffix: 'pattern', audioRef: pattern.audioRef, prompt: 'Escucha el patrón y escribe qué expresa en español.', acceptedAnswers: [pattern.functionEs] });
  for (const example of pattern.examples ?? []) if (example.audioRef) tasks.push({ suffix: `example.${example.id}`, audioRef: example.audioRef, prompt: 'Escucha la oración y escribe su significado en español.', acceptedAnswers: [...new Set([example.es, ...(example.alternateAnswersEs ?? [])])], ...(example.evidenceRevision !== undefined ? { evidenceRevision: example.evidenceRevision } : {}) });
  return [...new Map(tasks.map(task => [task.audioRef, task])).values()];
}

function formSystemForReading(entry) {
  const readingHasHiragana = /[\u3041-\u3096]/u.test(entry.reading);
  const readingHasKatakana = /[\u30a1-\u30fa]/u.test(entry.reading);
  if (readingHasHiragana && readingHasKatakana) throw new Error(`${entry.id}: la lectura mezcla hiragana y katakana; bloquea la proyección hasta disponer de una alternativa kana de un solo sistema.`);
  return readingHasKatakana || (!readingHasHiragana && entry.reading.includes('ー')) ? 'katakana' : 'hiragana';
}

function sourceHrefFor(editorialId, editorialIndex) {
  const chapter = editorialIndex.find(entry => entry.subtopics?.includes(editorialId));
  if (!chapter) throw new Error(`${editorialId}: no existe en src/generated/curriculum-index.json`);
  return `${chapter.source}#${chapter.id.replaceAll('.', '-')}`;
}

function buildProjection(lexiconFiles: Array<{ file: string; data: Record<string, any> }>, grammarFiles: Array<{ file: string; data: Record<string, any> }>, catalog: Record<string, any>, editorialIndex: Array<Record<string, any>>, coverPlan: Record<string, any>, schema: Record<string, any>, currentArtifact: Record<string, any>, textFiles: Array<{ file: string; data: Record<string, any> }> = [], lexiconPool?: Record<string, any>) {
  const frequencyCandidates = indexFrequencyCandidates(lexiconPool?.candidatesByBand);
  for (const { data } of lexiconFiles) for (const entry of data.entries) {
    if (!entry.reusesCanonicalItemId) formSystemForReading(entry);
  }
  const generatedItemIds = new Set(currentArtifact.items.map(item => item.id));
  const generatedObjectiveIds = new Set(currentArtifact.objectives.map(objective => objective.id));
  const generatedLessonIds = new Set(currentArtifact.lessons.map(lesson => lesson.id));
  const generatedUnitIds = new Set(currentArtifact.units.map(unit => unit.id));
  const selectedCoversByTarget = new Map<string, Record<string, any>>(coverPlan.covers
    .filter(cover => cover.status === 'selected')
    .map(cover => [cover.targetId, cover]));
  const selectedCover = targetId => selectedCoversByTarget.get(targetId);
  const coverMediaId = targetId => {
    const cover = selectedCover(targetId);
    return cover ? `cover.reference.${cover.id}` : undefined;
  };
  for (const unitId of generatedUnitIds) generatedLessonIds.add(`review.unit.${unitId}`);
  const baselineCatalog = {
    ...catalog,
    items: catalog.items.filter(item => !generatedItemIds.has(item.id)),
    objectives: catalog.objectives.filter(objective => !generatedObjectiveIds.has(objective.id)),
    lessons: catalog.lessons.filter(lesson => !generatedLessonIds.has(lesson.id)),
    didacticUnits: catalog.didacticUnits.filter(unit => !generatedUnitIds.has(unit.id)),
  };
  const baseline = {
    ...sourceSnapshot(baselineCatalog, currentArtifact.objectives),
    lexicalCandidates: Object.values(lexiconPool?.candidatesByBand ?? {}).flat()
      .map(({ word, reading, jmdictId, senseIds }) => ({ word, reading, jmdictId, senseIds })),
  };
  const issues = schema.validateContentBatchSet(lexiconFiles, grammarFiles, baseline, textFiles);
  if (issues.length) throw new Error(issues.map(value => `${value.file}:${value.path}: ${value.message}`).join('\n'));

  const lexicons = new Map<string, { file: string; batch: Record<string, any> }>(lexiconFiles.map(({ file, data }) => [data.domainId, { file, batch: data }]));
  const grammars = new Map<string, { file: string; batch: Record<string, any> }>(grammarFiles.map(({ file, data }) => [data.domainId, { file, batch: data }]));
  const texts = new Map<string, { file: string; batch: Record<string, any> }>(textFiles.map(({ file, data }) => [data.domainId, { file, batch: data }]));
  for (const [domainId, { file, batch: textBatch }] of texts) {
    const grammar = grammars.get(domainId)?.batch;
    if (!grammar || textBatch.level !== grammar.level) throw new Error(`${file}: falta lote gramatical del mismo nivel para ${domainId}.`);
    for (const passage of textBatch.passages ?? []) {
      const pattern = grammar.patterns.find(value => value.id === passage.itemId);
      if (!pattern || pattern.lessonId !== passage.lessonId) throw new Error(`${file}:${passage.id}: lesson/item no coinciden con la fuente gramatical.`);
    }
  }
  for (const { file, batch } of texts.values()) {
    if (batch.schema !== 1 || !Array.isArray(batch.passages)) throw new Error(`${file}: tabla texts requiere schema 1 y passages.`);
    for (const passage of batch.passages) {
      if (!passage.id || !passage.lessonId || !passage.itemId || !['reading', 'listening'].includes(passage.kind) || !Array.isArray(passage.tasks) || passage.tasks.length < 2) throw new Error(`${file}: pasaje incompleto o con menos de dos tareas: ${passage.id ?? 'sin ID'}`);
    }
  }
  const prerequisiteLessonById = new Map([
    ...lexiconFiles.flatMap(({ data }) => data.entries.map(entry => [entry.id, entry.lessonId])),
    ...grammarFiles.flatMap(({ data }) => data.patterns.map(pattern => [pattern.id, pattern.lessonId])),
  ]);
  const catalogItems = new Map(baselineCatalog.items.map(item => [item.id, item]));
  const catalogObjectives = baselineCatalog.objectives;
  const aliases = new Map<string, Record<string, any>>();
  const itemRows: Array<Record<string, any>> = [];
  const objectiveRows: Array<Record<string, any>> = [];
  const objectiveForItem = new Map<string, Record<string, any>>();
  const objectiveForPattern = new Map<string, string>();
  const listeningObjectiveForPattern = new Map<string, string>();
  const lessonRows: Array<Record<string, any>> = [];
  const unitRows: Array<Record<string, any>> = [];
  const teachingPlans: Array<Record<string, any>> = [];
  const learningPathLessonIds: string[] = [];
  const batchRows: Array<Record<string, any>> = [];

  for (const [domainId, { batch }] of lexicons) {
    const grammarEntry = grammars.get(domainId);
    if (!grammarEntry) throw new Error(`Falta gramática para dominio ${domainId}`);
    const grammar = grammarEntry.batch;
    const lexiconFile = lexicons.get(domainId)?.file ?? '';
    batchRows.push({ domainId, batch, grammar });
    for (const entry of batch.entries) {
      const audioTasks = audioTasksForEntry(entry);
      if (entry.reusesCanonicalItemId && audioTasks.length) throw new Error(`${lexiconFile}: ${entry.id}: los audios y objetivos de escucha pertenecen a la fila canónica, no a un alias.`);
      if (audioTasks.length === 1) throw new Error(`${lexiconFile}: ${entry.id}: una tarea de escucha requiere al menos dos audioRef distintos para ofrecer dos recuperaciones independientes.`);
      const itemId = entry.reusesCanonicalItemId ?? entry.id;
      if (entry.reusesCanonicalItemId) aliases.set(entry.id, entry.reusesCanonicalItemId);
      else itemRows.push({
        id: entry.id,
        form: entry.lemma,
        reading: entry.reading,
        meaning: entry.meaningEs,
        meanings: entry.acceptedMeaningsEs,
        ...(entry.lemma !== entry.reading ? { forms: [entry.reading] } : {}),
        context: entry.contextNoteEs,
        source: `${entry.source.lexicon} (${entry.source.url})`,
        review: { status: 'draft', note: 'Borrador generado desde tabla; revisión del catálogo pendiente.' },
        payloadLoading: 'deferred',
      });
      const canonicalObjectives = entry.reusesCanonicalItemId
        ? baseline.canonicalObjectives.filter(objective => objective.itemId === itemId)
        : undefined;
      if (entry.densityRole === 'support') continue;
      objectiveForItem.set(entry.id, {
        ...contentEntryObjectiveIds(entry, audioTasks.length > 0, canonicalObjectives),
        itemId,
        entry,
      });
    }
    for (const pattern of grammar.patterns) {
      const audioTasks = audioTasksForPattern(pattern);
      if (audioTasks.length === 1) throw new Error(`${grammarEntry.file}: ${pattern.id}: una tarea de escucha requiere al menos dos audioRef distintos para ofrecer dos recuperaciones independientes.`);
      const objectiveId = `obj.${pattern.id}.written-structure-retrieval`;
      objectiveForPattern.set(pattern.id, objectiveId);
      if (audioTasks.length) listeningObjectiveForPattern.set(pattern.id, `obj.${pattern.id}.listening-comprehension`);
      itemRows.push({
        id: pattern.id,
        form: pattern.pattern,
        reading: pattern.reading,
        meaning: pattern.functionEs,
        context: pattern.structure,
        source: pattern.source.reference,
        review: { status: 'draft', note: 'Borrador generado desde tabla; revisión del catálogo pendiente.' },
        payloadLoading: 'deferred',
      });
    }
  }

  const allObjectivesById = new Map<string, Record<string, any>>(catalogObjectives.map(objective => [objective.id, objective]));
  for (const ids of objectiveForItem.values()) {
    allObjectivesById.set(ids.meaning, { id: ids.meaning, itemId: ids.itemId, modality: 'reading' });
    allObjectivesById.set(ids.form, { id: ids.form, itemId: ids.itemId, modality: 'written-production' });
    if (ids.kanji) allObjectivesById.set(ids.kanji, { id: ids.kanji, itemId: ids.itemId, modality: 'reading' });
    if (ids.listening) allObjectivesById.set(ids.listening, { id: ids.listening, itemId: ids.itemId, modality: 'listening' });
  }
  for (const [itemId, id] of objectiveForPattern) allObjectivesById.set(id, { id, itemId, modality: 'written-production' });
  for (const [itemId, id] of listeningObjectiveForPattern) allObjectivesById.set(id, { id, itemId, modality: 'listening' });
  const objectiveRefForItem = (sourceId, file, pathValue, preferredDimension) => {
    const canonicalId = aliases.get(sourceId) ?? sourceId;
    const generated = objectiveForItem.get(sourceId) ?? objectiveForItem.get(canonicalId);
    if (generated) return { id: generated.meaning, itemId: generated.itemId };
    const candidates = catalogObjectives.filter(objective => objective.itemId === canonicalId);
    const chosen = (preferredDimension && candidates.find(objective => objective.dimension === preferredDimension))
      ?? candidates.find(objective => objective.dimension === 'lexical-meaning-retrieval')
      ?? candidates.find(objective => objective.dimension === 'kana-decoding')
      ?? candidates[0];
    if (!chosen) throw new Error(`${file}:${pathValue}: no hay objetivo canónico para ${sourceId}`);
    return { id: chosen.id, itemId: chosen.itemId };
  };
  const prerequisiteEdges = (ids, file, pathValue, target, targetLessonId, structureSupportIds = new Set()) => {
    const edges: Array<Record<string, any>> = [];
    const seen = new Set<string>();
    for (const sourceId of ids) {
      const patternObjective = objectiveForPattern.get(sourceId);
      const source = patternObjective
        ? { id: patternObjective }
        : objectiveRefForItem(sourceId, file, pathValue, structureSupportIds.has(sourceId) ? 'kana-structure-retrieval' : undefined);
      const objective = allObjectivesById.get(source.id);
      if (!objective) throw new Error(`${file}:${pathValue}: objetivo prerrequisito no proyectado: ${source.id}`);
      if (seen.has(source.id)) continue;
      seen.add(source.id);
      const introducedBeforePractice = prerequisiteLessonById.get(aliases.get(sourceId) ?? sourceId) === targetLessonId;
      edges.push({
        objectiveId: source.id,
        modality: objective.modality,
        relation: introducedBeforePractice ? 'introduced' : 'independent-recall',
        reason: introducedBeforePractice
          ? `Presentar ${'itemId' in source ? (source.itemId ?? objective.itemId ?? sourceId) : (objective.itemId ?? sourceId)} antes de ${target}.`
          : `Recuperar ${'itemId' in source ? (source.itemId ?? objective.itemId ?? sourceId) : (objective.itemId ?? sourceId)} antes de ${target}.`,
      });
    }
    return edges;
  };

  const sourceItemMap = new Map(itemRows.map(item => [item.id, item]));
  for (const { domainId, batch, grammar } of batchRows) {
    const unitObjectiveIds: string[] = [];
    const objectivesByEntry = new Map<string, Record<string, any>>();
    for (const entry of batch.entries) {
      const ids = objectiveForItem.get(entry.id);
      if (!ids) continue;
      const kanaResolution = schema.resolveKanaPrerequisites(entry.reading, baseline);
      const kanaPrerequisites = kanaResolution.canonicalItemIds;
      const prerequisiteItemIds = [...new Set([...entry.prerequisiteItemIds, ...kanaPrerequisites])];
      const explicitStructureSupportIds = new Set(kanaResolution.symbolRequirements.flatMap(requirement => requirement.candidateItemIds).filter(id => entry.prerequisiteItemIds.includes(id)));
      const meaning = {
        id: ids.meaning,
        itemId: ids.itemId,
        unitId: batch.unitId,
        modality: 'reading',
        dimension: 'lexical-meaning-retrieval',
        status: 'draft',
        prerequisites: prerequisiteEdges(prerequisiteItemIds, lexicons.get(domainId)?.file ?? '', `entries.${entry.id}.prerequisiteItemIds`, entry.id, entry.lessonId, explicitStructureSupportIds),
        review: { status: 'draft', note: 'Objetivo generado; contenido y prerrequisitos requieren revisión.' },
      };
      const form = {
        id: ids.form,
        itemId: ids.itemId,
        unitId: batch.unitId,
        modality: 'written-production',
        dimension: 'written-form-production',
        status: 'draft',
        prerequisites: [{ objectiveId: ids.meaning, modality: 'reading', relation: 'introduced', reason: `Presentar el significado de ${entry.lemma} antes de pedir su forma.` }],
        review: { status: 'draft', note: 'Objetivo generado; contenido y prerrequisitos requieren revisión.' },
      };
      const objectives = [meaning, form];
      const kanji = ids.kanji ? {
        id: ids.kanji,
        itemId: ids.itemId,
        unitId: batch.unitId,
        modality: 'reading',
        dimension: 'kana-structure-retrieval',
        status: 'draft',
        prerequisites: prerequisiteEdges(prerequisiteItemIds, lexicons.get(domainId)?.file ?? '', `entries.${entry.id}.prerequisiteItemIds`, entry.id, entry.lessonId, explicitStructureSupportIds),
        review: { status: 'draft', note: 'Objetivo de lectura generado; reconocimiento de kanji pendiente de revisión.' },
      } : undefined;
      if (kanji) objectives.push(kanji);
      const listening = ids.listening ? {
        id: ids.listening,
        itemId: ids.itemId,
        unitId: batch.unitId,
        modality: 'listening',
        dimension: 'listening-comprehension',
        status: 'draft',
        prerequisites: [{ objectiveId: meaning.id, modality: 'reading', relation: 'introduced', reason: `Presentar el significado escrito de ${entry.lemma} antes de recuperar su comprensión auditiva.` }],
        review: { status: 'draft', note: 'Objetivo auditivo generado; audio y pronunciación requieren revisión.' },
      } : undefined;
      if (listening) objectives.push(listening);
      if (!entry.reusesCanonicalItemId) {
        objectiveRows.push(...objectives);
        unitObjectiveIds.push(...objectives.map(objective => objective.id));
      }
      objectivesByEntry.set(entry.id, { meaning, form, kanji, listening });
    }
    for (const pattern of grammar.patterns) {
      const id = objectiveForPattern.get(pattern.id);
      const objective = {
        id,
        itemId: pattern.id,
        unitId: batch.unitId,
        modality: 'written-production',
        dimension: 'written-structure-retrieval',
        status: 'draft',
        prerequisites: prerequisiteEdges(pattern.prerequisiteIds, grammars.get(domainId)?.file ?? '', `patterns.${pattern.id}.prerequisiteIds`, pattern.id, pattern.lessonId),
        review: { status: 'draft', note: 'Objetivo gramatical generado; explicación, ejemplos y requisitos requieren revisión.' },
      };
      objectiveRows.push(objective);
      if (id) unitObjectiveIds.push(id);
      const listeningObjectiveId = listeningObjectiveForPattern.get(pattern.id);
      if (listeningObjectiveId) {
        const listeningObjective = {
          id: listeningObjectiveId,
          itemId: pattern.id,
          unitId: batch.unitId,
          modality: 'listening',
          dimension: 'listening-comprehension',
          status: 'draft',
          prerequisites: [{ objectiveId: id, modality: 'written-production', relation: 'introduced', reason: `Presentar la estructura de ${pattern.pattern} antes de recuperar su comprensión auditiva.` }],
          review: { status: 'draft', note: 'Objetivo auditivo generado; audio y pronunciación requieren revisión.' },
        };
        objectiveRows.push(listeningObjective);
        unitObjectiveIds.push(listeningObjectiveId);
      }
      const readingPassages = (texts.get(domainId)?.batch.passages ?? []).filter(passage => passage.kind === 'reading' && passage.itemId === pattern.id);
      if (readingPassages.length) {
        const inferentialId = `obj.${pattern.id}.inferential-comprehension`;
        objectiveRows.push({
          id: inferentialId, itemId: pattern.id, unitId: batch.unitId, modality: 'reading', dimension: 'inferential-comprehension',
          status: 'draft', prerequisites: [{ objectiveId: id, modality: 'written-production', relation: 'introduced', reason: `Presentar ${pattern.pattern} antes de interpretar un pasaje asociado.` }],
          review: { status: 'draft', note: 'Objetivo inferencial generado desde texto; lectura y respuesta requieren revisión humana.' },
        });
        unitObjectiveIds.push(inferentialId);
      }
    }

    const unitLessonIds = batch.lessons.map(lesson => lesson.id);
    const unitParts = batch.editorialIds.map(editorialId => {
      const directlyLinkedLessons = batch.lessons.filter(lesson => lesson.editorialId === editorialId);
      const directLessonIds = new Set(directlyLinkedLessons.map(lesson => lesson.id));
      const partEntries = batch.entries.filter(entry => directLessonIds.has(entry.lessonId) || entry.editorialIds.includes(editorialId));
      const partPatterns = grammar.patterns.filter(pattern => directLessonIds.has(pattern.lessonId) || directLessonIds.has(pattern.teachingLessonId ?? pattern.lessonId) || pattern.editorialIds.includes(editorialId));
      const partPassages = (texts.get(domainId)?.batch.passages ?? []).filter(passage => passage.editorialIds.includes(editorialId));
      const linkedLessons = [...new Set([
        ...directlyLinkedLessons.map(lesson => lesson.id),
        ...partEntries.map(entry => entry.lessonId),
        ...partPatterns.map(pattern => pattern.lessonId),
        ...partPatterns.map(pattern => pattern.teachingLessonId ?? pattern.lessonId),
        ...partPassages.map(passage => passage.lessonId),
      ])];
      const independentTasks = partEntries.filter(entry => entry.densityRole !== 'support').reduce((count, entry) => count + (entry.practiceDepth === 'compact' ? 2 : 4) + (entry.kanji.some(value => value.role === 'recognition') ? 2 : 0) + audioTasksForEntry(entry).length, 0)
        + partPatterns.reduce((count, pattern) => count + pattern.drills.filter(drill => drill.mode === 'independent').length + audioTasksForPattern(pattern).length, 0)
        + partPassages.reduce((count, passage) => count + passage.tasks.filter(task => task.mode === 'independent').length, 0);
      const implemented = linkedLessons.length > 0 && independentTasks >= 2;
      return {
        id: `part.${batch.unitId}.${editorialId}`,
        editorialId,
        sourceHref: sourceHrefFor(editorialId, editorialIndex),
        scope: `Selección implementada; revisión editorial pendiente. No declara cubierto todo el apartado: ${editorialId} (${batch.unitTitle}).`,
        status: implemented ? 'implemented' : linkedLessons.length ? 'partial' : 'planned',
        lessonIds: linkedLessons,
      };
    });
    unitRows.push({
      id: batch.unitId,
      title: batch.unitTitle,
      description: batch.unitDescription,
      coverTone: batch.coverTone,
      status: 'draft',
      editorialIds: batch.editorialIds,
      parts: unitParts,
      lessons: unitLessonIds,
      objectiveIds: [...new Set(unitObjectiveIds)],
      payloadLoading: 'deferred',
      requirements: [
        { modality: 'reading', status: unitObjectiveIds.some(id => allObjectivesById.get(id)?.modality === 'reading') ? 'present-demo' : 'not-applicable', basis: 'La lectura comprende recuperación escrita de significado o kana; el contenido sigue en borrador.' },
        { modality: 'listening', status: unitObjectiveIds.some(id => allObjectivesById.get(id)?.modality === 'listening') ? 'present-demo' : 'proposed', basis: unitObjectiveIds.some(id => allObjectivesById.get(id)?.modality === 'listening') ? 'Tareas con audioRef y objetivo de comprensión auditiva; acceso sujeto al contrato de medios.' : 'La escucha requiere medios y contrato de F2-T4; no se infiere desde texto.' },
        { modality: 'keyboard', status: 'proposed', basis: 'El teclado es el medio de entrada, no un objetivo de dominio separado en este lote.' },
        { modality: 'handwriting', status: 'not-applicable', basis: 'Este lote no evalúa trazo manual.' },
        { modality: 'written-production', status: unitObjectiveIds.some(id => allObjectivesById.get(id)?.modality === 'written-production') ? 'present-demo' : 'not-applicable', basis: 'El lote declara producción escrita solo cuando tiene objetivos y tareas compatibles; su revisión editorial sigue pendiente.' },
        { modality: 'speaking', status: 'not-applicable', basis: 'Este lote no incluye evaluación oral.' },
      ],
      cover: selectedCover(batch.unitId)
        ? { status: 'selected-preview', unique: true, mediaId: coverMediaId(batch.unitId), note: selectedCover(batch.unitId)?.note }
        : { status: 'pending-selection', unique: true, note: `Portada propia pendiente para ${batch.unitTitle}; sin relleno ni reutilización.` },
      review: { status: 'draft', note: 'Unidad generada desde tabla; cobertura, revisión humana y derechos pendientes.' },
    });

    const tasksByLesson = new Map<string, Array<Record<string, any>>>(batch.lessons.map(lesson => [lesson.id, []]));
    const itemIdsByLesson = new Map<string, Set<string>>(batch.lessons.map(lesson => [lesson.id, new Set()]));
    const introducedByLesson = new Map<string, string[]>(batch.lessons.map(lesson => [lesson.id, []]));
    const requiredByLesson = new Map<string, string[]>(batch.lessons.map(lesson => [lesson.id, []]));
    const addTask = task => {
      tasksByLesson.get(task.lessonId)?.push(task);
      itemIdsByLesson.get(task.lessonId)?.add(task.itemId);
    };
    for (const entry of batch.entries) {
      const itemId = entry.reusesCanonicalItemId ?? entry.id;
      itemIdsByLesson.get(entry.lessonId)?.add(itemId);
      const objectiveSet = objectivesByEntry.get(entry.id);
      if (!objectiveSet) continue;
      const { meaning, form, kanji, listening } = objectiveSet;
      introducedByLesson.get(entry.lessonId)?.push(meaning.id, form.id, ...(kanji ? [kanji.id] : []), ...(listening ? [listening.id] : []));
      const addEntryTask = task => {
        const evidenceRevision=contentEntryTaskRevision(entry.evidenceRevision,task.evidenceRevision);
        addTask({...task,...(evidenceRevision===1?{}:{evidenceRevision})});
      };
      const formSystem = formSystemForReading(entry);
      const firstExample = entry.examples[0];
      const retrievalTarget = firstExample.retrievalTarget ?? entry.lemma;
      const hidesTarget = Boolean(retrievalTarget && firstExample.ja.includes(retrievalTarget));
      const formContextStimulus = hidesTarget
        ? firstExample.ja.split(retrievalTarget).join('＿＿')
        : firstExample.ja;
      const includeGuidedTasks = entry.practiceDepth !== 'compact';
      if (includeGuidedTasks) addEntryTask({ lessonId: entry.lessonId, id: `content.${entry.id}.meaning.guided`, itemId, kind: 'meaning', mode: 'guided', objectiveId: meaning.id,
        responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' }, prompt: `Observa ${entry.lemma} y escribe su significado.`, stimulus: entry.lemma, payloadLoading: 'deferred' });
      addEntryTask({ lessonId: entry.lessonId, id: `content.${entry.id}.meaning.isolated`, itemId, kind: 'meaning', mode: 'independent', objectiveId: meaning.id,
        responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' }, prompt: `Escribe el significado de ${entry.lemma}.`, stimulus: entry.lemma, payloadLoading: 'deferred' });
      addEntryTask({ lessonId: entry.lessonId, id: `content.${entry.id}.meaning.context`, itemId, kind: 'meaning', mode: 'independent', objectiveId: meaning.id,
        responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' }, prompt: `Escribe en español qué significa «${entry.lemma}» en esta oración.`, stimulus: firstExample.ja,
        ...(entry.contextAcceptedMeaningsEs?{acceptedAnswers:[...entry.contextAcceptedMeaningsEs]}:{}), evidenceRevision: 2, payloadLoading: 'deferred' });
      addEntryTask({ lessonId: entry.lessonId, id: `content.${entry.id}.form.gloss`, itemId, kind: 'writing', mode: 'independent', objectiveId: form.id,
        responseSpec: { language: 'ja', system: formSystem, input: 'keyboard' }, prompt: 'Escribe la forma japonesa correspondiente al significado.', stimulus: entry.meaningEs, payloadLoading: 'deferred' });
      addEntryTask({ lessonId: entry.lessonId, id: `content.${entry.id}.form.context`, itemId, kind: 'writing', mode: 'independent', objectiveId: form.id,
        responseSpec: { language: 'ja', system: formSystem, input: 'keyboard' }, prompt: `Escribe en japonés la forma de diccionario que corresponde a «${entry.meaningEs}» según este contexto.`, stimulus: formContextStimulus, evidenceRevision: hidesTarget ? 3 : 2, payloadLoading: 'deferred' });
      if (kanji) {
        for (const [mode, suffix, stimulus] of [
          ['guided', 'guided', entry.lemma],
          ['independent', 'isolated', entry.lemma],
          ['independent', 'context', firstExample.ja],
        ]) addEntryTask({ lessonId: entry.lessonId, id: `content.${entry.id}.reading.${suffix}`, itemId, kind: 'short-answer', mode, objectiveId: kanji.id,
          responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }, prompt: `Escribe en hiragana la lectura de diccionario de «${entry.lemma}» en el contexto.`, stimulus, ...(suffix === 'context' ? { evidenceRevision: 2 } : {}), acceptedAnswers: [entry.reading], payloadLoading: 'deferred' });
      }
      if (listening) for (const audioTask of audioTasksForEntry(entry)) addEntryTask({
        lessonId: entry.lessonId,
        id: `content.${entry.id}.listening.${audioTask.suffix}`,
        itemId,
        kind: 'short-answer',
        mode: 'independent',
        objectiveId: listening.id,
        audioRef: audioTask.audioRef,
        responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' },
        prompt: audioTask.prompt,
        acceptedAnswers: audioTask.acceptedAnswers,
        ...(audioTask.evidenceRevision !== undefined ? { evidenceRevision: audioTask.evidenceRevision } : {}),
        payloadLoading: 'deferred',
      });
    }
    for (const pattern of grammar.patterns) {
      const itemId = pattern.id;
      itemIdsByLesson.get(pattern.lessonId)?.add(itemId);
      const teachingLessonId = pattern.teachingLessonId ?? pattern.lessonId;
      itemIdsByLesson.get(teachingLessonId)?.add(itemId);
      const objectiveId = objectiveForPattern.get(pattern.id);
      if (objectiveId) {
        if (teachingLessonId === pattern.lessonId) introducedByLesson.get(teachingLessonId)?.push(objectiveId);
        else {
          introducedByLesson.get(teachingLessonId)?.push(objectiveId);
          requiredByLesson.get(pattern.lessonId)?.push(objectiveId);
        }
      }
      for (const drill of pattern.drills) addTask({ lessonId: pattern.lessonId, id: drill.id, itemId, kind: 'short-answer', mode: drill.mode, objectiveId,
        responseSpec: drill.responseSpec, prompt: drill.prompt, stimulus: drill.stimulus, acceptedAnswers: drill.acceptedAnswers, ...(drill.evidenceRevision !== undefined ? { evidenceRevision: drill.evidenceRevision } : {}), payloadLoading: 'deferred' });
      const listeningObjectiveId = listeningObjectiveForPattern.get(pattern.id);
      if (listeningObjectiveId) for (const audioTask of audioTasksForPattern(pattern)) addTask({
        lessonId: pattern.lessonId,
        id: `content.${pattern.id}.listening.${audioTask.suffix}`,
        itemId,
        kind: 'short-answer',
        mode: 'independent',
        objectiveId: listeningObjectiveId,
        audioRef: audioTask.audioRef,
        responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' },
        prompt: audioTask.prompt,
        acceptedAnswers: audioTask.acceptedAnswers,
        ...(audioTask.evidenceRevision !== undefined ? { evidenceRevision: audioTask.evidenceRevision } : {}),
        payloadLoading: 'deferred',
      });
      for (const { batch: textBatch } of texts.values()) for (const passage of textBatch.passages.filter(value => value.lessonId === pattern.lessonId && value.itemId === pattern.id)) {
        const textObjectiveId = passage.kind === 'reading' ? `obj.${pattern.id}.inferential-comprehension` : listeningObjectiveId;
        if (!textObjectiveId) throw new Error(`${passage.id}: el texto auditivo requiere un objetivo listening-comprehension con dos referencias de audio.`);
        const textFile = [...texts.values()].find(value => value.batch.passages.includes(passage))?.file ?? 'src/content/texts';
        if (passage.kind === 'listening' && (!Array.isArray(passage.turns) || passage.turns.length < 2)) throw new Error(`${textFile}:${passage.id}: un diálogo requiere dos turnos con audio.`);
        if (passage.kind === 'reading' && typeof passage.body !== 'string' || !passage.source || !passage.license) throw new Error(`${textFile}:${passage.id}: falta texto o procedencia/licencia.`);
        const independentTasks = passage.tasks.filter(task => task.mode === 'independent');
        if (independentTasks.length < 2) throw new Error(`${textFile}:${passage.id}: requiere dos tareas independent.`);
        if (passage.kind === 'listening' && passage.tasks.some(task => task.kind !== 'short-answer')) throw new Error(`${textFile}:${passage.id}: la escucha requiere tareas short-answer.`);
        if (passage.kind === 'reading' && passage.tasks.some(task => task.kind !== 'open-response')) throw new Error(`${textFile}:${passage.id}: la lectura inferencial requiere open-response.`);
        if (passage.kind === 'reading') {
          const teachingLessonId = pattern.teachingLessonId ?? pattern.lessonId;
          introducedByLesson.get(teachingLessonId)?.push(textObjectiveId);
          if (teachingLessonId !== pattern.lessonId) requiredByLesson.get(pattern.lessonId)?.push(textObjectiveId);
        }
        for (const textTask of passage.tasks) addTask({
          lessonId: pattern.lessonId, id: textTask.id, itemId: pattern.id, kind: textTask.kind, mode: textTask.mode, objectiveId: textObjectiveId,
          responseSpec: passage.kind === 'reading' ? { language: 'ja', system: 'free-text', input: 'keyboard' } : { language: 'es', system: 'free-text', input: 'keyboard' },
          prompt: textTask.prompt, ...(passage.kind === 'reading' ? { stimulus: passage.body } : {}), acceptedAnswers: textTask.acceptedAnswers,
          ...(textTask.evidenceRevision !== undefined ? { evidenceRevision: textTask.evidenceRevision } : {}),
          ...(textTask.rubricRef ? { rubricRef: textTask.rubricRef, modelAnswer: textTask.modelAnswer, selfCheckCriteria: textTask.selfCheckCriteria } : {}),
          textRef: passage.id, payloadLoading: 'deferred',
        });
      }
    }

    const sourceItem = id => sourceItemMap.get(id) ?? catalogItems.get(id);
    for (const lesson of batch.lessons) {
      const entryRows = batch.entries.filter(entry => entry.lessonId === lesson.id);
      const itemIds = [...(itemIdsByLesson.get(lesson.id) ?? [])];
      const items = itemIds.map(sourceItem);
      if (items.some(item => !item)) throw new Error(`${lesson.id}: referencia a Item que no pudo resolverse.`);
      const tasks = tasksByLesson.get(lesson.id) ?? [];
      const introducedObjectiveIds = [...new Set(introducedByLesson.get(lesson.id) ?? [])];
      const selectionFrequency = lessonSelectionFrequency(entryRows, frequencyCandidates);
      if (!tasks.length || !introducedObjectiveIds.length) throw new Error(`${lesson.id}: una lección curricular generada debe introducir objetivos y tareas.`);
      lessonRows.push({
        id: lesson.id,
        reference: lesson.editorialId,
        title: lesson.title,
        description: lesson.description,
        intro: lesson.intro,
        note: 'Contenido generado desde tablas schema:1; revisión editorial pendiente.',
        coverStatus: selectedCover(lesson.id) ? 'selected-preview' : 'pending-selection',
        ...(coverMediaId(lesson.id) ? { coverMediaId: coverMediaId(lesson.id) } : {}),
        payloadLoading: 'deferred',
        introducedObjectiveIds,
        ...((requiredByLesson.get(lesson.id) ?? []).length ? { requiredIntroducedObjectiveIds: [...new Set(requiredByLesson.get(lesson.id) ?? [])] } : {}),
        ...(selectionFrequency ? { selectionFrequency } : {}),
        coverTone: batch.coverTone,
        items,
        tasks: tasks.map(({ lessonId: _lessonId, ...task }) => task),
      });
      learningPathLessonIds.push(lesson.id);

      const steps: Array<Record<string, any>> = [];
      if (entryRows.length) {
        const midpoint = Math.ceil(entryRows.length / 2);
        for (const [index, group] of [entryRows.slice(0, midpoint), entryRows.slice(midpoint)].entries()) {
          if (!group.length) continue;
          const groupItemIds = group.map(entry => entry.reusesCanonicalItemId ?? entry.id);
          const groupObjectives = group.flatMap(entry => {
            const objectives = objectivesByEntry.get(entry.id);
            return objectives ? [objectives.meaning, objectives.form, objectives.kanji, objectives.listening].filter(Boolean).map(objective => objective.id) : [];
          });
          steps.push({
            id: `teach.${lesson.id}.lexicon.${index + 1}`,
            kind: index === 0 ? 'model' : 'application',
            title: index === 0 ? 'Observa las palabras y sus sentidos' : 'Aplica las palabras en contexto',
            paragraphs: group.map(entry => entry.contextNoteEs),
            itemIds: groupItemIds,
            introducedObjectiveIds: groupObjectives,
            examples: group.flatMap(entry => examplesForTeaching(entry.examples, entry.reusesCanonicalItemId ?? entry.id)),
          });
        }
      }
      const teachingPatterns = grammar.patterns.filter(pattern => (pattern.teachingLessonId ?? pattern.lessonId) === lesson.id);
      const reviewPatterns = grammar.patterns.filter(pattern => pattern.lessonId === lesson.id && (pattern.teachingLessonId ?? pattern.lessonId) !== lesson.id);
      for (const pattern of [...teachingPatterns, ...reviewPatterns]) steps.push({
        id: `teach.${lesson.id}.grammar.${pattern.id}`,
        kind: 'explanation',
        title: teachingPatterns.includes(pattern) ? pattern.pattern : `Repaso: ${pattern.pattern}`,
        paragraphs: [...pattern.explanationEs, pattern.contrastNoteEs],
        itemIds: [pattern.id],
        introducedObjectiveIds: teachingPatterns.includes(pattern)
          ? [objectiveForPattern.get(pattern.id), ...objectiveRows.filter(objective => objective.itemId === pattern.id && objective.dimension === 'inferential-comprehension').map(objective => objective.id)]
          : [],
        examples: examplesForTeaching(pattern.examples.map(example => lesson.id === pattern.lessonId ? example : { ...example, id: `${example.id}.teaching.${lesson.id}` }), pattern.id),
      });
      const sourceRefsByUrl = new Map<string, Record<string, any>>();
      const addSourceRef = ref => {
        const key = `${ref.url}\0${ref.accessedAt}`;
        const existing = sourceRefsByUrl.get(key);
        if (existing) existing.claims = [...new Set([...existing.claims, ...ref.claims])];
        else sourceRefsByUrl.set(key, ref);
      };
      for (const entry of entryRows) {
      const ref = sourceRefFor(entry.source.lexicon, entry.source.url, entry.source.accessedAt, `Fuente declarada para ${entry.lemma}; la tabla mantiene pendiente la aprobación lingüística.`);
        addSourceRef(ref);
      }
      for (const pattern of grammar.patterns.filter(pattern => [pattern.lessonId, pattern.teachingLessonId ?? pattern.lessonId].includes(lesson.id))) {
      const ref = sourceRefFor(pattern.source.reference, pattern.source.reference, pattern.source.accessedAt, `Referencia declarada para ${pattern.id}; el patrón sigue pendiente de revisión editorial.`);
        addSourceRef(ref);
      }
      teachingPlans.push({
        lessonId: lesson.id,
        review: { status: 'draft', note: 'Plan generado; enseñanza y fuentes pendientes de revisión humana.' },
        sourceRefs: [...sourceRefsByUrl.values()],
        steps,
      });
    }
  }

  // Reused objectives keep their canonical owner; support does not inflate a unit's denominator.
  const publishedObjectiveOrder = new Map<string, number>(catalog.objectives.map((objective, index) => [objective.id, index]));
  const projectedObjectiveOwners = new Map<string, string>([...catalogObjectives, ...objectiveRows].map(objective => [objective.id, objective.unitId]));
  for (const unit of unitRows) {
    unit.objectiveIds.sort((a,b)=>(publishedObjectiveOrder.get(a)??Infinity)-(publishedObjectiveOrder.get(b)??Infinity));
    const reused = [...new Set(lessonRows.filter(lesson => unit.lessons.includes(lesson.id))
      .flatMap(lesson => [...lesson.introducedObjectiveIds, ...lesson.tasks.map(task => task.objectiveId)])
      .filter(id => projectedObjectiveOwners.has(id) && projectedObjectiveOwners.get(id) !== unit.id))];
    if (reused.length) unit.supportObjectiveIds = reused;
  }

  const existingTargets = new Set(coverPlan.covers.map(cover => cover.targetId));
  const pendingCovers: Array<Record<string, any>> = [];
  for (const unit of [...catalog.didacticUnits, ...unitRows]) for (const targetId of [unit.id, ...unit.lessons]) {
    if (existingTargets.has(targetId)) continue;
    existingTargets.add(targetId);
    pendingCovers.push({
      id: `thematic.${targetId}`,
      targetId,
      status: 'pending',
      note: `Portada propia pendiente; definirla desde el contenido real de ${targetId}, sin relleno.`,
    });
  }
  const artifact = {
    artifact: {
      schema: 1,
      items: itemRows,
      objectives: objectiveRows,
      lessons: lessonRows,
      units: unitRows,
      teachingPlans,
      learningPathLessonIds,
      coverAssignments: coverPlan.covers
        .filter(cover => cover.status === 'selected')
        .map(({ id, targetId, note }) => ({ targetId, mediaId: `cover.reference.${id}`, note })),
    },
    coverPlan: { ...coverPlan, covers: [...coverPlan.covers, ...pendingCovers] },
  };
  preserveContentTaskPrefix(currentArtifact, artifact.artifact);
  return artifact;
}

function fixtureFiles() {
  const domainId = 'fixture-content-domain';
  const lessonId = 'lesson.fixture.content';
  const editorialId = 'N5.01.1';
  const chars = [
    ['家','いえ','ie',['kana.i','kana.e']], ['い','い','i',['kana.i']], ['う','う','u',['kana.u']],
    ['キャッシュ','キャッシュ','kyasshu',['kana.kya','kana.shu','pattern.f07.sokuon']],
    ['コーヒー','コーヒー','koohii',['kana.katakana.ko','kana.katakana.hi','word.f07.kohi'],'audio.fixture.coffee','audio.fixture.coffee.example'],
    ['消しゴム','けしごむ','keshigomu',['kana.ke','kana.shi','kana.go','kana.mu']],
  ];
  const entries = chars.map(([lemma, reading, romaji, prerequisiteItemIds, audioRef, exampleAudioRef], index) => ({
    id: `word.fixture.${index + 1}`, lessonId, lemma, reading, romaji,
    meaningEs: `significado ${index + 1}`, acceptedMeaningsEs: [`significado ${index + 1}`], pos: 'noun', level: 'N5',
    editorialIds: [editorialId], kanji: index === 0 ? [{ char: '家', role: 'recognition', readingInWord: 'いえ' }] : [], prerequisiteItemIds, registerBand: 'consenso-registros',
    contextNoteEs: `Contexto de fixture ${index + 1}.`, examples: [{ id: `example.fixture.${index + 1}`, ja: `${lemma}です。`, reading, segments: [lemma, 'です。'], es: `significado ${index + 1}`, ...(exampleAudioRef ? { audioRef: exampleAudioRef, alternateAnswersEs: [`otra expresión ${index + 1}`], evidenceRevision: 2 } : {}) }],
    ...(audioRef ? { audioRef } : {}),
    source: { lexicon: 'Fixture', url: 'https://example.org/fixture', accessedAt: '2026-10-19', examplesAuthor: 'Fixture' },
    license: { lexicon: 'Fixture-1.0', examples: 'Fixture-1.0' }, status: 'generado', review: { status: 'draft', note: 'Fixture estructural.' },
  }));
  return {
    lexiconFiles: [{ file: `src/content/lexicon/${domainId}.json`, data: {
      schema: 1, domainId, level: 'N5', unitId: 'ud.fixture.content', unitTitle: 'Unidad fixture',
      unitDescription: 'Unidad de integración estructural.', coverTone: 'vocabulary', editorialIds: [editorialId],
      lessons: [{ id: lessonId, editorialId, title: 'Lección fixture', description: 'Descripción fixture.', intro: 'Introducción fixture.' }], entries,
    } }],
    grammarFiles: [{ file: `src/content/grammar/${domainId}.json`, data: {
      schema: 1, domainId, level: 'N5', unitId: 'ud.fixture.content', patterns: [{
        id: 'pattern.fixture.content', lessonId, editorialIds: [editorialId], pattern: 'あ', reading: 'あ', functionEs: 'Patrón fixture.',
        structure: 'Estructura fixture.', level: 'N5', prerequisiteIds: ['word.fixture.1', 'kana.a'], explanationEs: ['Explicación fixture.'],
        contrastNoteEs: 'Contraste fixture.', examples: [{ id: 'example.pattern.fixture', ja: 'あ', reading: 'あ', segments: ['あ'], es: 'significado 1' }],
        drills: [
          { id: 'drill.fixture.guided', mode: 'guided', kind: 'short-answer', modality: 'written-production', dimension: 'written-structure-retrieval', prompt: 'Responde fixture.', stimulus: 'Fixture.', responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }, acceptedAnswers: ['あ'] },
          { id: 'drill.fixture.independent.1', mode: 'independent', kind: 'short-answer', modality: 'written-production', dimension: 'written-structure-retrieval', prompt: 'Responde fixture.', stimulus: 'Fixture.', responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }, acceptedAnswers: ['あ'] },
          { id: 'drill.fixture.independent.2', mode: 'independent', kind: 'short-answer', modality: 'written-production', dimension: 'written-structure-retrieval', prompt: 'Responde fixture.', stimulus: 'Fixture.', responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }, acceptedAnswers: ['あ'] },
        ],
        source: { reference: 'temario-test.md#TEST', accessedAt: '2026-10-19', author: 'Fixture' },
        license: 'Fixture-1.0', status: 'generado', review: { status: 'draft', note: 'Fixture estructural.' },
      }],
    } }],
    textFiles: [{ file: `src/content/texts/${domainId}.json`, data: {
      schema: 1, domainId, batchId: domainId, level: 'N5', passages: [{
        id: 'text.fixture.content', kind: 'reading', lessonId, itemId: 'pattern.fixture.content', genre: 'aviso fixture', editorialIds: [editorialId],
        source: { author: 'Fixture', reference: 'temario-test.md#TEST', accessedAt: '2026-10-19' }, license: 'Fixture-1.0', status: 'validado',
        review: { status: 'draft', note: 'Fixture estructural.' }, body: 'あ。', tasks: [
          { id: 'text.task.fixture.content.1', kind: 'open-response', mode: 'independent', prompt: 'Pregunta fixture.', rubricRef: 'rubric.fixture.v1', modelAnswer: 'あ。', selfCheckCriteria: ['Uno.', 'Dos.', 'Tres.'], evidenceRevision: 2 },
          { id: 'text.task.fixture.content.2', kind: 'open-response', mode: 'independent', prompt: 'Pregunta fixture.', rubricRef: 'rubric.fixture.v1', modelAnswer: 'あ。', selfCheckCriteria: ['Uno.', 'Dos.', 'Tres.'] },
        ],
      }],
    } }],
  };
}

async function runIntegrationSelfCheck(schema, catalog, editorialIndex, coverPlan, catalogOrder, orderTools) {
  const fixture: Record<string, any> = fixtureFiles();
  fixture.lexiconFiles[0].data.entries[0].acceptedMeaningsEs.push('sentido alternativo');
  fixture.lexiconFiles[0].data.entries[0].contextAcceptedMeaningsEs = ['significado 1'];
  fixture.lexiconFiles[0].data.entries[0].practiceDepth = 'compact';
  const emptyArtifact = { items: [], objectives: [], lessons: [], units: [] };
  const projection = buildProjection(fixture.lexiconFiles, fixture.grammarFiles, catalog, editorialIndex, coverPlan, schema, emptyArtifact, fixture.textFiles);
  const generated = projection.artifact;
  const fourLemmaFixture=structuredClone(fixture);
  fourLemmaFixture.lexiconFiles[0].data.entries=fourLemmaFixture.lexiconFiles[0].data.entries.slice(0,4);
  assert.doesNotThrow(()=>buildProjection(fourLemmaFixture.lexiconFiles,fourLemmaFixture.grammarFiles,catalog,editorialIndex,coverPlan,schema,emptyArtifact,fourLemmaFixture.textFiles),'El generador acepta el mínimo D14 de cuatro lemas N5.');
  const supportFixture=structuredClone(fixture);
  Object.assign(supportFixture.lexiconFiles[0].data.entries[1],{densityRole:'support',supportJustificationEs:'Forma de apoyo, sin objetivo principal.'});
  const supportProjection=buildProjection(supportFixture.lexiconFiles,supportFixture.grammarFiles,catalog,editorialIndex,coverPlan,schema,emptyArtifact,supportFixture.textFiles).artifact;
  assert.ok(supportProjection.items.some(item=>item.id==='word.fixture.2'));
  assert.ok(!supportProjection.objectives.some(objective=>objective.itemId==='word.fixture.2'));
  assert.ok(!supportProjection.lessons[0].tasks.some(task=>task.itemId==='word.fixture.2'));
  const simulatedOrder = orderTools.appendCatalogOrder(catalogOrder, {
    itemIds: generated.items.map(item => item.id),
    objectiveIds: generated.objectives.map(objective => objective.id),
    lessonIds: [...generated.lessons.map(lesson => lesson.id), ...generated.units.map(unit => `review.unit.${unit.id}`)],
  });
  orderTools.assertCatalogPrefix(catalogOrder.itemIds, simulatedOrder.itemIds, 'item');
  orderTools.assertCatalogPrefix(catalogOrder.objectiveIds, simulatedOrder.objectiveIds, 'objective');
  orderTools.assertCatalogPrefix(catalogOrder.lessonIds, simulatedOrder.lessonIds, 'lesson');
  assert.equal(simulatedOrder.lessonIds.at(-1), 'review.unit.ud.fixture.content', 'una generación sintética anexa su banco al final del orden existente.');
  assert.equal(generated.items.length, 7, '6 lexemas y 1 patrón deben generar siete ítems.');
  assert.equal(generated.objectives.length, 16, 'dos objetivos por cada lexema, más kanji, escucha, gramática y lectura del fixture.');
  assert.equal(generated.lessons.length, 1);
  assert.equal(generated.units.length, 1);
  assert.equal(generated.teachingPlans[0].steps.length, 3, 'dos pasos léxicos y uno gramatical.');
  assert(generated.objectives.some(objective => objective.dimension === 'kana-structure-retrieval'));
  const cacheMeaning = generated.objectives.find(objective => objective.id === 'obj.word.fixture.4.lexical-meaning-retrieval');
  assert.ok(cacheMeaning);
  assert(cacheMeaning.prerequisites.some(edge => edge.objectiveId === 'obj.kana.kya.kana-decoding'), 'el yōon debe resolverse como unidad canónica enseñada');
  assert(cacheMeaning.prerequisites.some(edge => edge.objectiveId === 'obj.kana.shu.kana-decoding'), 'el segundo yōon debe resolverse como unidad canónica enseñada');
  assert(cacheMeaning.prerequisites.some(edge => edge.objectiveId === 'obj.pattern.f07.sokuon.kana-structure-retrieval'), 'el sokuon debe proyectar su objetivo de estructura');
  const coffeeMeaning = generated.objectives.find(objective => objective.id === 'obj.word.fixture.5.lexical-meaning-retrieval');
  assert.ok(coffeeMeaning);
  assert(coffeeMeaning.prerequisites.some(edge => edge.objectiveId === 'obj.word.f07.kohi.kana-structure-retrieval'), 'la marca larga debe proyectar un soporte de estructura enseñado');
  const coffeeListening = generated.objectives.find(objective => objective.id === 'obj.word.fixture.5.listening-comprehension');
  assert.ok(coffeeListening);
  assert.equal(coffeeListening.modality, 'listening');
  assert(generated.lessons[0].tasks.some(task => task.objectiveId === coffeeListening.id && task.audioRef === 'audio.fixture.coffee'));
  const coffeeExampleListening = generated.lessons[0].tasks.find(task => task.objectiveId === coffeeListening.id && task.audioRef === 'audio.fixture.coffee.example');
  assert.deepEqual(coffeeExampleListening.acceptedAnswers, ['significado 5', 'otra expresión 5'], 'la tabla puede declarar equivalentes para la respuesta auditiva en español.');
  assert.equal(coffeeExampleListening.evidenceRevision, 2, 'las respuestas aceptadas de una tarea auditiva conservan atribución separada.');
  const revisedTextTask = generated.lessons[0].tasks.find(task => task.id === 'text.task.fixture.content.1');
  assert.equal(revisedTextTask.evidenceRevision, 2, 'la revisión de una respuesta abierta se propaga desde su tabla de texto.');
  const hiddenFormContext = generated.lessons[0].tasks.find(task => task.id === 'content.word.fixture.1.form.context');
  assert.equal(hiddenFormContext.stimulus, '＿＿です。', 'la producción contextual no muestra el lema que se acepta como respuesta.');
  assert.equal(hiddenFormContext.mode, 'independent', 'la tarea contextual conserva su oportunidad independiente.');
  assert.match(hiddenFormContext.prompt, /significado 1/u, 'el cloze contextual identifica el significado que debe recuperarse.');
  assert.equal(hiddenFormContext.evidenceRevision, 3, 'el estímulo y la pista nuevos separan intentos históricos de la nueva atribución.');
  assert.notEqual(hiddenFormContext.stimulus, 'significado 1', 'la forma contextual usa el ejemplo enmascarado, no la misma pista de la glosa.');
  const alternateSurfaceFixture = structuredClone(fixture.lexiconFiles);
  alternateSurfaceFixture[0].data.entries[0].prerequisiteItemIds.push('word.ie');
  Object.assign(alternateSurfaceFixture[0].data.entries[0].examples[0], {
    ja: 'いえです。', segments: ['いえ', 'です。'], retrievalTarget: 'いえ',
  });
  const alternateSurface = buildProjection(alternateSurfaceFixture, fixture.grammarFiles, catalog, editorialIndex, coverPlan, schema, emptyArtifact, fixture.textFiles).artifact;
  assert.equal(alternateSurface.lessons[0].tasks.find(task => task.id === 'content.word.fixture.1.form.context')?.stimulus, '＿＿です。', 'la superficie declarada oculta también la respuesta escrita sin kanji o flexionada');
  const contextualMeaning = generated.lessons[0].tasks.find(task => task.id === 'content.word.fixture.1.meaning.context');
  assert.deepEqual(contextualMeaning.acceptedAnswers, ['significado 1'], 'el contexto conserva su selección declarada sin quitar variantes de la entrada aislada');
  assert(generated.items.find(item=>item.id==='word.fixture.1')?.meanings.includes('sentido alternativo'));
  assert.match(contextualMeaning.prompt, /家/u, 'la pregunta contextual identifica el lema cuyo significado se recupera.');
  assert.equal(contextualMeaning.evidenceRevision, 2, 'el nuevo objetivo contextual queda versionado.');
  assert.notEqual(contextualMeaning.stimulus, '家', 'el significado contextual usa el ejemplo, no el lema aislado.');
  assert.equal(generated.lessons[0].tasks.some(task => task.id === 'content.word.fixture.1.meaning.guided'), false, 'compact reduce la tarea guiada sin omitir contextos independientes.');
  const legacyTasks = generated.lessons[0].tasks.filter(task => ['content.word.fixture.1.meaning.isolated', 'content.word.fixture.1.form.gloss'].includes(task.id));
  const legacyProjection = buildProjection(fixture.lexiconFiles, fixture.grammarFiles, catalog, editorialIndex, coverPlan, schema,
    { ...emptyArtifact, lessons: [{ ...generated.lessons[0], tasks: legacyTasks }] }, fixture.textFiles).artifact;
  assert.deepEqual(legacyProjection.lessons[0].tasks.slice(0, legacyTasks.length).map(task => task.id), legacyTasks.map(task => task.id), 'las tareas previas siguen como prefijo para cursores legacy; contextos nuevos se anexan.');
  const contextualReading = generated.lessons[0].tasks.find(task => task.id === 'content.word.fixture.1.reading.context');
  assert.match(contextualReading.prompt, /家/u, 'la pregunta contextual identifica la palabra cuya lectura se recupera.');
  assert.match(contextualReading.prompt, /diccionario/u, 'la lectura de una forma flexionada queda definida como lectura del lema.');
  assert.equal(contextualReading.evidenceRevision, 2, 'la lectura contextual con nuevo alcance queda versionada.');
  const mixedScriptItem = generated.items.find(item => item.id === 'word.fixture.6');
  assert.ok(mixedScriptItem);
  assert(mixedScriptItem.forms.includes('けしごむ'), 'la lectura kana debe quedar aceptada para una forma con grafía mixta.');
  const mixedScriptTask = generated.lessons[0].tasks.find(task => task.id === 'content.word.fixture.6.form.gloss');
  assert.equal(mixedScriptTask.responseSpec.system, 'hiragana', 'el convertidor debe seguir la escritura de la lectura aceptada, no la mezcla ortográfica del lema.');
  const mixedKanaFixture = structuredClone(fixture.lexiconFiles);
  mixedKanaFixture[0].data.entries.find(entry => entry.id === 'word.fixture.6').reading = 'けしゴム';
  assert.throws(() => buildProjection(mixedKanaFixture, fixture.grammarFiles, catalog, editorialIndex, coverPlan, schema, emptyArtifact), /la lectura mezcla hiragana y katakana/u,
    'una lectura kana mixta sin convertidor compatible debe bloquear la proyección.');
  assert(generated.lessons[0].tasks.filter(task => task.mode === 'independent').length >= generated.objectives.length * 2);
  assert.equal(projection.coverPlan.covers.filter(cover => ['ud.fixture.content', 'lesson.fixture.content'].includes(cover.targetId)).length, 2);
  for (const selected of coverPlan.covers.filter(cover => cover.status === 'selected')) {
    assert.deepEqual(projection.coverPlan.covers.find(cover => cover.targetId === selected.targetId), selected,
      `regenerar debe conservar la portada seleccionada ${selected.targetId}`);
  }
  assert.deepEqual(projection.artifact.coverAssignments, coverPlan.covers
    .filter(cover => cover.status === 'selected')
    .map(({ id, targetId, note }) => ({ targetId, mediaId: `cover.reference.${id}`, note })));

  const originalArtifact = await readFile(artifactPath, 'utf8');
  const originalCoverPlan = await readFile(coverPlanPath, 'utf8');
  try {
    await writeFile(artifactPath, pretty(generated));
    await writeFile(coverPlanPath, pretty(projection.coverPlan));
    const sourceServer = await createTeachingSourceServer(root, 'content-batches-self-check');
    const { server } = sourceServer;
    try {
      const [fixtureCatalog, teaching, reviewCatalog, coverChecker, mediaChecker, mediaCatalog] = await Promise.all([
        server.ssrLoadModule('/src/course/catalog.ts'),
        server.ssrLoadModule('/src/course/teaching.ts'),
        server.ssrLoadModule('/src/course/review-catalog.ts'),
        import('./check-semantic-covers.ts'),
        import('./check-course-media.ts'),
        readJson('src/course/media-catalog.json'),
      ]);
      sourceServer.assertSourceBoundary();
      const courseReport = fixtureCatalog.validateCatalog();
      assert.equal(courseReport.valid, true, JSON.stringify(courseReport.errors ?? courseReport.checks.filter(check => !check.passed)));
      const teachingReport = teaching.validateTeaching();
      assert.equal(teachingReport.valid, true, teachingReport.errors.join('\n'));
      const unitReview = fixtureCatalog.lessons.find(lesson => lesson.id === 'review.unit.ud.fixture.content');
      const reviewableFixtureObjectives = generated.objectives.filter(objective => !['listening-comprehension', 'inferential-comprehension'].includes(objective.dimension));
      assert.equal(unitReview?.tasks.length, reviewableFixtureObjectives.length, 'la escucha y la comprensión inferencial quedan exentas mientras no haya una plantilla compatible.');
      const globalReview = fixtureCatalog.lessons.find(lesson => lesson.id === 'review.all-introduced');
      assert(reviewableFixtureObjectives.every(objective => globalReview.tasks.some(task => task.objectiveId === objective.id)));
      const fixtureItemIds = new Set(fixtureCatalog.items.map(item => item.id));
      const fixtureMediaCatalog = { ...mediaCatalog, resources: mediaCatalog.resources.filter(media =>
        (media.kind !== 'audio' || (media.itemIds ?? []).every(id => fixtureItemIds.has(id))) &&
        (!media.semantic || (media.semantic.itemIds ?? []).every(id => fixtureItemIds.has(id)))) };
      for (const id of ['audio.fixture.coffee', 'audio.fixture.coffee.example']) fixtureMediaCatalog.resources.push({ id, kind: 'audio', status: 'planned', source: { proposal: 'fixture' }, license: null,
        itemIds: ['word.fixture.5'], uses: ['listening-practice-unverified'], reviews: { asset: { status: 'pending' }, didactic: { status: 'pending' }, pronunciation: { status: 'pending' } } });
      assert.deepEqual(mediaChecker.validateCourseReferences(fixtureCatalog, fixtureMediaCatalog), []);
      const regeneratedReviews = reviewCatalog.buildUnitReviews(fixtureCatalog.didacticUnits, fixtureCatalog.lessons, fixtureCatalog.objectives, fixtureCatalog.items);
      assert.equal(regeneratedReviews.length, fixtureCatalog.didacticUnits.length + 1);
      const mergeById = (base, fixture) => {
        const ids = new Set(base.map(item => item.id));
        return [...base, ...fixture.filter(item => !ids.has(item.id))];
      };
      const semanticCatalog = {
        ...fixtureCatalog,
        items: mergeById(catalog.items, fixtureCatalog.items),
        didacticUnits: mergeById(catalog.didacticUnits, fixtureCatalog.didacticUnits),
        lessons: mergeById(catalog.lessons, fixtureCatalog.lessons),
      };
      const errors = coverChecker.validateSemanticCovers(semanticCatalog, projection.coverPlan, mediaCatalog.resources);
      assert.deepEqual(errors, [], errors.join('\n'));
      process.stdout.write('Generador fixture: catálogo, enseñanza, repasos y destinos de portada integrados.\n');
    } finally {
      await sourceServer.close();
    }
  } finally {
    await writeFile(artifactPath, originalArtifact);
    await writeFile(coverPlanPath, originalCoverPlan);
  }
}

const sourceServer = await createTeachingSourceServer(root, 'content-batches');
const { server } = sourceServer;
try {
  const [schema, catalog, editorialIndex, coverPlan, lexiconFiles, grammarFiles, textFiles, catalogOrder, orderTools, lexiconPool] = await Promise.all([
    server.ssrLoadModule('/src/content/schema.ts'),
    server.ssrLoadModule('/src/course/catalog.ts'),
    readJson('src/generated/curriculum-index.json'),
    readJson('src/course/cover-plan.json'),
    readBatchFiles('src/content/lexicon'),
    readBatchFiles('src/content/grammar'),
    readBatchFiles('src/content/texts'),
    readJson('src/course/catalog-order.json'),
    server.ssrLoadModule('/src/course/catalog-order.ts'),
    readJson('src/content/lexicon-pool.generated.json'),
  ]);
  const currentArtifact = await readJson('src/course/content-batches.generated.json');
  const projection = buildProjection(lexiconFiles, grammarFiles, catalog, editorialIndex, coverPlan, schema, currentArtifact, textFiles, lexiconPool);
  versionTeachingPlans(currentArtifact, projection.artifact);
  const nextOrder = orderTools.appendCatalogOrder(catalogOrder, {
    itemIds: [...catalog.items.map(item => item.id), ...projection.artifact.items.map(item => item.id)],
    objectiveIds: [...catalog.objectives.map(objective => objective.id), ...projection.artifact.objectives.map(objective => objective.id)],
    lessonIds: [...catalog.lessons.map(lesson => lesson.id), ...projection.artifact.lessons.map(lesson => lesson.id), ...projection.artifact.units.map(unit => `review.unit.${unit.id}`)],
  });
  if (artifactOutputArg >= 0 && !process.argv[artifactOutputArg + 1]) throw new Error('--artifact-output requiere una ruta.');
  const outputs = artifactOutputPath
    ? new Map([[artifactOutputPath, pretty(projection.artifact)]])
    : new Map([
      [artifactPath, pretty(projection.artifact)],
      [coverPlanPath, pretty(projection.coverPlan)],
      [catalogOrderPath, pretty(nextOrder)],
    ]);
  if (selfCheck) await runIntegrationSelfCheck(schema, catalog, editorialIndex, coverPlan, nextOrder, orderTools);

  const stale: string[] = [];
  if (!checkOnly) await mkdir(path.dirname(artifactOutputPath ?? artifactPath), { recursive: true });
  for (const [file, content] of outputs) {
    let existing = '';
    try { existing = await readFile(file, 'utf8'); } catch { /* generated file is missing */ }
    if (checkOnly) {
      if (existing !== content) stale.push(path.relative(root, file));
    } else if (existing !== content) await writeFile(file, content);
  }
  if (checkOnly && stale.length) throw new Error(`Artefactos de contenido ausentes/obsoletos: ${stale.join(', ')}. Ejecuta node scripts/build-content-batches.ts.`);
  if (stale.length) process.exitCode = 1;
  if (!process.exitCode) process.stdout.write(`Contenido proyectado: ${projection.artifact.items.length} ítems, ${projection.artifact.objectives.length} objetivos, ${projection.artifact.lessons.length} lecciones; ${projection.coverPlan.covers.length} destinos de portada.\n`);
} catch (error) {
  process.stderr.write(`${error.stack ?? error}\n`);
  process.exitCode = 1;
} finally {
  await sourceServer.close();
}
