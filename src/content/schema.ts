import { sameLexicalDecision, validateLexicalResolution } from './lexical-resolution';
import { contentEntryObjectiveIds } from './entry-objectives';
import { densityEntryRoleIssue, productionDensityIssues, productionLessonKinds } from './production-density';

export type ContentStatus = 'generado' | 'validado' | 'revisado' | 'usado';
export type ContentLevel = 'F' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type RegisterBand = 'consenso-registros' | 'sesgo-escrito' | 'sesgo-conversacional' | 'funcional-n5';
export type EditorialReview = {
  status: 'draft' | 'checked';
  note: string;
  reviewer?: string;
  reviewedAt?: string;
  scope?: string;
};
export type ContentLesson = { id: string; editorialId: string; title: string; description: string; intro: string; densityKind?: string };
export type ContentExample = { id: string; ja: string; reading: string; segments: string[]; es: string; retrievalTarget?: string; audioRef?: string; alternateAnswersEs?: string[]; evidenceRevision?: number };
export type LexiconEntry = {
  id: string;
  lessonId: string;
  lemma: string;
  reading: string;
  romaji: string;
  meaningEs: string;
  acceptedMeaningsEs: string[];
  contextAcceptedMeaningsEs?: string[];
  pos: string;
  level: ContentLevel;
  listeningMode?: 'practice' | 'resource-only';
  practiceDepth?: 'standard' | 'compact';
  editorialIds: string[];
  kanji: Array<{ char: string; role: 'recognition' | 'exposure'; readingInWord: string }>;
  prerequisiteItemIds: string[];
  registerBand: RegisterBand;
  contextNoteEs: string;
  examples: ContentExample[];
  audioRef?: string;
  source: { lexicon: string; url: string; accessedAt: string; examplesAuthor: string };
  license: { lexicon: string; examples: string };
  status: ContentStatus;
  review: EditorialReview;
  reusesCanonicalItemId?: string;
  densityRole?: 'new-lemma' | 'support' | 'reuse';
  supportJustificationEs?: string;
  evidenceRevision?: number;
  lexicalResolution?: LexicalResolution;
};
export type LexicalResolution = {
  decisionId: string;
  jmdictId?: number;
  senseIds?: string[];
  exception?: {
    kind: 'transparent-compound';
    justification: string;
    components: Array<{ form: string; reading: string; jmdictId: number; senseIds: string[] }>;
  };
};
export type LexiconBatch = {
  schema: 1;
  domainId: string;
  level: ContentLevel;
  unitId: string;
  unitTitle: string;
  unitDescription: string;
  coverTone: 'foundation' | 'vocabulary' | 'pattern' | 'application' | 'mixed';
  editorialIds: string[];
  lessons: ContentLesson[];
  entries: LexiconEntry[];
};
export type GrammarDrill = {
  id: string;
  mode: 'guided' | 'independent';
  evidenceRevision?: number;
  kind: 'short-answer';
  modality: 'written-production';
  dimension: 'written-structure-retrieval';
  prompt: string;
  stimulus: string;
  responseSpec: { language: 'ja' | 'es'; system: 'hiragana' | 'katakana' | 'romaji' | 'free-text'; input: 'keyboard' };
  acceptedAnswers: string[];
};
export type GrammarPattern = {
  id: string;
  /** A contextual application of an earlier construction is not a new pattern. */
  reusesPatternId?: string;
  lessonId: string;
  teachingLessonId?: string;
  editorialIds: string[];
  pattern: string;
  reading: string;
  functionEs: string;
  structure: string;
  level: ContentLevel;
  prerequisiteIds: string[];
  explanationEs: string[];
  contrastNoteEs: string;
  examples: ContentExample[];
  drills: GrammarDrill[];
  audioRef?: string;
  source: { reference: string; accessedAt: string; author: string };
  license: string;
  status: ContentStatus;
  review: EditorialReview;
};
export type GrammarBatch = { schema: 1; domainId: string; level: ContentLevel; unitId: string; patterns: GrammarPattern[] };
export type TextBatch = { schema: 1; domainId: string; batchId: string; level: ContentLevel; passages: Array<Record<string, unknown>> };
export type ContentBatchFile = { file: string; data: unknown };
export type CatalogSnapshot = {
  items: Array<{ contentRole?: 'phonetic-stimulus'; id: string; form: string; forms?: string[]; reading?: string; readings?: string[] }>;
  objectiveIds?: string[];
  lessonIds: string[];
  unitIds: string[];
  taughtKanaSupportItemIds: string[];
  lexicalCandidates?: Array<{ word: string; reading: string; jmdictId: number; senseIds: string[] }>;
  canonicalObjectives?: Array<{ id: string; itemId: string; modality: string; dimension?: string }>;
};
export type KanaPrerequisiteResolution = {
  canonicalItemIds: string[];
  missingCanonicalForms: Array<{ form: string; candidateItemIds: string[] }>;
  symbolRequirements: Array<{ symbol: string; candidateItemIds: string[] }>;
};
export type ContentIssue = { file: string; path: string; message: string };

type JsonRecord = Record<string, unknown>;
const isRecord = (value: unknown): value is JsonRecord => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const statuses = new Set<ContentStatus>(['generado', 'validado', 'revisado', 'usado']);
const registerBands = new Set<RegisterBand>(['consenso-registros', 'sesgo-escrito', 'sesgo-conversacional', 'funcional-n5']);
const coverTones = new Set(['foundation', 'vocabulary', 'pattern', 'application', 'mixed']);
const levels = new Set<ContentLevel>(['F', 'N5', 'N4', 'N3', 'N2', 'N1']);
const kanaPattern = /^[\u3041-\u3096\u30a1-\u30fa\u30fc・\s]+$/u;
function normalizeKana(value: string): string {
  return [...value].map(char => /[\u30a1-\u30f6]/u.test(char)
    ? String.fromCharCode(char.charCodeAt(0) - 0x60)
    : char).join('');
}

export function resolveKanaPrerequisites(reading: string, catalog: CatalogSnapshot): KanaPrerequisiteResolution {
  const canonicalForms = catalog.items
    .filter(item => item.id.startsWith('kana.'))
    .flatMap(item => [item.form, ...(item.forms ?? [])].filter(Boolean).map(form => ({ id: item.id, form, normalized: normalizeKana(form) })))
    .sort((a, b) => b.normalized.length - a.normalized.length || a.id.localeCompare(b.id));
  const taught = new Set(catalog.taughtKanaSupportItemIds);
  const canonicalItemIds = new Set<string>();
  const missingCanonicalForms = new Map<string, Set<string>>();
  const symbolRequirements = new Map<string, Set<string>>();
  const supportForms = catalog.items
    .filter(item => taught.has(item.id))
    .map(item => ({ id: item.id, forms: [item.form, ...(item.forms ?? [])].filter(Boolean).map(normalizeKana) }));
  const normalizedReading = normalizeKana(reading);
  const chars = [...normalizedReading];
  const sourceChars = [...reading];
  const structuralKana = new Set(['っ', 'ゃ', 'ゅ', 'ょ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ゎ', 'ゕ', 'ゖ', 'ー']);
  let offset = 0;
  while (offset < chars.length) {
    const char = chars[offset];
    if (/\s|・/u.test(char)) {
      offset += 1;
      continue;
    }
    const match = canonicalForms.find(candidate => normalizedReading.startsWith(candidate.normalized, offset));
    if (match) {
      const matchingIds = canonicalForms
        .filter(candidate => candidate.normalized.length === match.normalized.length && normalizedReading.startsWith(candidate.normalized, offset))
        .map(candidate => candidate.id);
      const rawForm = sourceChars.slice(offset, offset + [...match.normalized].length).join('');
      const exactIds = canonicalForms
        .filter(candidate => candidate.form === rawForm && candidate.normalized.length === match.normalized.length)
        .map(candidate => candidate.id);
      const candidateIds = exactIds.length ? exactIds : matchingIds;
      const taughtIds = candidateIds.filter(id => taught.has(id));
      if (taughtIds.length) for (const id of taughtIds) canonicalItemIds.add(id);
      else for (const id of candidateIds) {
        const ids = missingCanonicalForms.get(match.normalized) ?? new Set<string>();
        ids.add(id);
        missingCanonicalForms.set(match.normalized, ids);
      }
      offset += [...match.normalized].length;
      continue;
    }
    if (!structuralKana.has(char)) {
      const ids = canonicalForms.filter(candidate => candidate.normalized.includes(char)).map(candidate => candidate.id);
      const missing = missingCanonicalForms.get(char) ?? new Set<string>();
      for (const id of ids) missing.add(id);
      missingCanonicalForms.set(char, missing);
      offset += 1;
      continue;
    }
    const candidates = supportForms.filter(item => item.forms.some(form => form.includes(char))).map(item => item.id);
    const ids = symbolRequirements.get(char) ?? new Set<string>();
    for (const id of candidates) ids.add(id);
    symbolRequirements.set(char, ids);
    offset += 1;
  }
  return {
    canonicalItemIds: [...canonicalItemIds],
    missingCanonicalForms: [...missingCanonicalForms].map(([form, ids]) => ({ form, candidateItemIds: [...ids] })),
    symbolRequirements: [...symbolRequirements].map(([symbol, ids]) => ({ symbol, candidateItemIds: [...ids] })),
  };
}

function issue(issues: ContentIssue[], file: string, path: string, message: string): void {
  issues.push({ file, path, message });
}

function requiredText(value: unknown, file: string, path: string, issues: ContentIssue[]): string {
  if (!isText(value)) issue(issues, file, path, 'debe ser texto no vacío');
  return isText(value) ? value.trim() : '';
}

function textList(value: unknown, file: string, path: string, issues: ContentIssue[], minimum = 1): string[] {
  if (!Array.isArray(value) || value.length < minimum) {
    issue(issues, file, path, `debe ser una lista con al menos ${minimum} elemento(s)`);
    return [];
  }
  const result = value.map((item, index) => requiredText(item, file, `${path}[${index}]`, issues));
  if (new Set(result).size !== result.length) issue(issues, file, path, 'contiene valores duplicados');
  return result;
}

function checkReview(value: unknown, status: unknown, file: string, path: string, issues: ContentIssue[]): void {
  if (!isRecord(value)) {
    issue(issues, file, path, 'requiere metadatos de revisión');
    return;
  }
  if (value.status !== 'draft' && value.status !== 'checked') issue(issues, file, `${path}.status`, 'debe ser draft o checked');
  requiredText(value.note, file, `${path}.note`, issues);
  if (status === 'revisado' || status === 'usado') {
    if (value.status !== 'checked') issue(issues, file, path, `${String(status)} requiere revisión checked`);
  }
  if (value.status === 'checked') {
    requiredText(value.reviewer, file, `${path}.reviewer`, issues);
    requiredText(value.scope, file, `${path}.scope`, issues);
    const reviewedAt = requiredText(value.reviewedAt, file, `${path}.reviewedAt`, issues);
    if (reviewedAt && !isIsoDate(reviewedAt)) issue(issues, file, `${path}.reviewedAt`, 'debe ser una fecha ISO válida');
  }
}

function isIsoDate(value: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/u.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

function isIsoDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function checkStatus(value: unknown, file: string, path: string, issues: ContentIssue[]): void {
  if (!statuses.has(value as ContentStatus)) issue(issues, file, path, 'debe ser generado, validado, revisado o usado');
}

function checkExamples(value: unknown, file: string, path: string, issues: ContentIssue[]): void {
  if (!Array.isArray(value) || value.length === 0) {
    issue(issues, file, path, 'requiere al menos un ejemplo');
    return;
  }
  for (const [index, example] of value.entries()) {
    const p = `${path}[${index}]`;
    if (!isRecord(example)) {
      issue(issues, file, p, 'debe ser un objeto');
      continue;
    }
    requiredText(example.id, file, `${p}.id`, issues);
    requiredText(example.ja, file, `${p}.ja`, issues);
    requiredText(example.reading, file, `${p}.reading`, issues);
    requiredText(example.es, file, `${p}.es`, issues);
    if (example.retrievalTarget !== undefined && (!isText(example.retrievalTarget) || !isText(example.ja) || !example.ja.includes(example.retrievalTarget)))
      issue(issues, file, `${p}.retrievalTarget`, 'debe señalar un fragmento no vacío del ejemplo para ocultarlo al recuperar');
    textList(example.segments, file, `${p}.segments`, issues);
    if (example.audioRef !== undefined && !isText(example.audioRef)) issue(issues, file, `${p}.audioRef`, 'si se declara, debe ser texto no vacío');
    if (example.alternateAnswersEs !== undefined) {
      if (!example.audioRef) issue(issues, file, `${p}.alternateAnswersEs`, 'solo se permite con un audioRef');
      textList(example.alternateAnswersEs, file, `${p}.alternateAnswersEs`, issues);
    }
    if (example.evidenceRevision !== undefined) {
      if (!example.audioRef) issue(issues, file, `${p}.evidenceRevision`, 'solo se permite con un audioRef');
      if (typeof example.evidenceRevision !== 'number' || !Number.isSafeInteger(example.evidenceRevision) || example.evidenceRevision < 1) issue(issues, file, `${p}.evidenceRevision`, 'debe ser un entero positivo');
    }
  }
}

function checkEditorialIds(value: unknown, allowed: Set<string>, file: string, path: string, issues: ContentIssue[]): void {
  for (const id of textList(value, file, path, issues)) {
    if (!allowed.has(id)) issue(issues, file, path, `ID editorial fuera del lote: ${id}`);
  }
}

function checkLexiconBatch(value: unknown, file: string, issues: ContentIssue[]): void {
  if (!isRecord(value)) {
    issue(issues, file, '$', 'la tabla debe ser un objeto JSON');
    return;
  }
  if (value.schema !== 1) issue(issues, file, '$.schema', 'debe ser 1');
  const domainId = requiredText(value.domainId, file, '$.domainId', issues);
  if (domainId && file.split('/').at(-1) !== `${domainId}.json`) issue(issues, file, '$.domainId', 'debe coincidir con el nombre del archivo');
  if (!levels.has(value.level as ContentLevel)) issue(issues, file, '$.level', 'nivel curricular desconocido');
  requiredText(value.unitId, file, '$.unitId', issues);
  requiredText(value.unitTitle, file, '$.unitTitle', issues);
  requiredText(value.unitDescription, file, '$.unitDescription', issues);
  if (!coverTones.has(String(value.coverTone))) issue(issues, file, '$.coverTone', 'rol de portada desconocido');
  const editorialIds = new Set(textList(value.editorialIds, file, '$.editorialIds', issues));

  if (!Array.isArray(value.lessons) || value.lessons.length === 0) issue(issues, file, '$.lessons', 'requiere al menos una lección');
  const lessonIds: string[] = [];
  for (const [index, lesson] of (Array.isArray(value.lessons) ? value.lessons : []).entries()) {
    const path = `$.lessons[${index}]`;
    if (!isRecord(lesson)) {
      issue(issues, file, path, 'debe ser un objeto');
      continue;
    }
    lessonIds.push(requiredText(lesson.id, file, `${path}.id`, issues));
    const editorialId = requiredText(lesson.editorialId, file, `${path}.editorialId`, issues);
    if (editorialId && !editorialIds.has(editorialId)) issue(issues, file, `${path}.editorialId`, 'debe estar declarado en editorialIds');
    requiredText(lesson.title, file, `${path}.title`, issues);
    requiredText(lesson.description, file, `${path}.description`, issues);
    requiredText(lesson.intro, file, `${path}.intro`, issues);
  }
  if (new Set(lessonIds).size !== lessonIds.length) issue(issues, file, '$.lessons', 'IDs de lección duplicados');
  const lessonSet = new Set(lessonIds);

  if (!Array.isArray(value.entries) || value.entries.length === 0) issue(issues, file, '$.entries', 'requiere al menos una entrada léxica');
  const entryIds: string[] = [];
  for (const [index, entry] of (Array.isArray(value.entries) ? value.entries : []).entries()) {
    const path = `$.entries[${index}]`;
    if (!isRecord(entry)) {
      issue(issues, file, path, 'debe ser un objeto');
      continue;
    }
    entryIds.push(requiredText(entry.id, file, `${path}.id`, issues));
    const lessonId = requiredText(entry.lessonId, file, `${path}.lessonId`, issues);
    if (lessonId && !lessonSet.has(lessonId)) issue(issues, file, `${path}.lessonId`, 'no existe en lessons');
    const lemma = requiredText(entry.lemma, file, `${path}.lemma`, issues);
    const reading = requiredText(entry.reading, file, `${path}.reading`, issues);
    if (reading && !kanaPattern.test(reading)) issue(issues, file, `${path}.reading`, 'debe usar kana japoneses');
    requiredText(entry.romaji, file, `${path}.romaji`, issues);
    requiredText(entry.meaningEs, file, `${path}.meaningEs`, issues);
    textList(entry.acceptedMeaningsEs, file, `${path}.acceptedMeaningsEs`, issues);
    if (entry.contextAcceptedMeaningsEs !== undefined) {
      textList(entry.contextAcceptedMeaningsEs, file, `${path}.contextAcceptedMeaningsEs`, issues);
      if (Array.isArray(entry.contextAcceptedMeaningsEs) && entry.contextAcceptedMeaningsEs.some(value => !Array.isArray(entry.acceptedMeaningsEs) || !entry.acceptedMeaningsEs.includes(value)))
        issue(issues, file, `${path}.contextAcceptedMeaningsEs`, 'debe ser un subconjunto de los sentidos aceptados de la entrada');
    }
    requiredText(entry.pos, file, `${path}.pos`, issues);
    if (entry.level !== value.level) issue(issues, file, `${path}.level`, 'debe coincidir con el nivel del lote');
    if (entry.listeningMode !== undefined && !['practice', 'resource-only'].includes(entry.listeningMode as string)) issue(issues, file, `${path}.listeningMode`, 'debe ser practice o resource-only');
    if (entry.practiceDepth !== undefined && !['standard', 'compact'].includes(entry.practiceDepth as string)) issue(issues, file, `${path}.practiceDepth`, 'debe ser standard o compact');
    checkEditorialIds(entry.editorialIds, editorialIds, file, `${path}.editorialIds`, issues);
    textList(entry.prerequisiteItemIds, file, `${path}.prerequisiteItemIds`, issues, 0);
    requiredText(entry.contextNoteEs, file, `${path}.contextNoteEs`, issues);
    if (!registerBands.has(entry.registerBand as RegisterBand)) issue(issues, file, `${path}.registerBand`, 'banda de registro desconocida');
    if (!Array.isArray(entry.kanji)) issue(issues, file, `${path}.kanji`, 'debe ser una lista');
    for (const [kanjiIndex, kanji] of (Array.isArray(entry.kanji) ? entry.kanji : []).entries()) {
      const p = `${path}.kanji[${kanjiIndex}]`;
      if (!isRecord(kanji)) {
        issue(issues, file, p, 'debe ser un objeto');
        continue;
      }
      const char = requiredText(kanji.char, file, `${p}.char`, issues);
      if (char && [...char].length !== 1) issue(issues, file, `${p}.char`, 'debe ser un carácter');
      if (kanji.role !== 'recognition' && kanji.role !== 'exposure') issue(issues, file, `${p}.role`, 'debe ser recognition o exposure');
      const readingInWord = requiredText(kanji.readingInWord, file, `${p}.readingInWord`, issues);
      if (readingInWord && reading && !reading.includes(readingInWord)) issue(issues, file, `${p}.readingInWord`, 'no aparece en la lectura de la entrada');
      if (char && lemma && !lemma.includes(char)) issue(issues, file, `${p}.char`, 'no aparece en lemma');
    }
    checkExamples(entry.examples, file, `${path}.examples`, issues);
    if (entry.audioRef !== undefined && !isText(entry.audioRef)) issue(issues, file, `${path}.audioRef`, 'si se declara, debe ser texto no vacío');
    if (!isRecord(entry.source)) issue(issues, file, `${path}.source`, 'requiere fuente');
    else {
      requiredText(entry.source.lexicon, file, `${path}.source.lexicon`, issues);
      const accessedAt = requiredText(entry.source.accessedAt, file, `${path}.source.accessedAt`, issues);
      if (accessedAt && !isIsoDay(accessedAt)) issue(issues, file, `${path}.source.accessedAt`, 'debe ser una fecha ISO YYYY-MM-DD');
      const url = requiredText(entry.source.url, file, `${path}.source.url`, issues);
      try { if (new URL(url).protocol !== 'https:') issue(issues, file, `${path}.source.url`, 'debe usar HTTPS'); }
      catch { if (url) issue(issues, file, `${path}.source.url`, 'debe ser una URL válida'); }
      requiredText(entry.source.examplesAuthor, file, `${path}.source.examplesAuthor`, issues);
    }
    if (!isRecord(entry.license)) issue(issues, file, `${path}.license`, 'requiere licencias de léxico y ejemplos');
    else {
      requiredText(entry.license.lexicon, file, `${path}.license.lexicon`, issues);
      requiredText(entry.license.examples, file, `${path}.license.examples`, issues);
    }
    checkStatus(entry.status, file, `${path}.status`, issues);
    checkReview(entry.review, entry.status, file, `${path}.review`, issues);
    if (entry.reusesCanonicalItemId !== undefined) requiredText(entry.reusesCanonicalItemId, file, `${path}.reusesCanonicalItemId`, issues);
  }
  if (new Set(entryIds).size !== entryIds.length) issue(issues, file, '$.entries', 'IDs léxicos duplicados');
}

function checkGrammarBatch(value: unknown, file: string, issues: ContentIssue[]): void {
  if (!isRecord(value)) {
    issue(issues, file, '$', 'la tabla debe ser un objeto JSON');
    return;
  }
  if (value.schema !== 1) issue(issues, file, '$.schema', 'debe ser 1');
  const domainId = requiredText(value.domainId, file, '$.domainId', issues);
  if (domainId && file.split('/').at(-1) !== `${domainId}.json`) issue(issues, file, '$.domainId', 'debe coincidir con el nombre del archivo');
  if (!levels.has(value.level as ContentLevel)) issue(issues, file, '$.level', 'nivel curricular desconocido');
  requiredText(value.unitId, file, '$.unitId', issues);
  if (!Array.isArray(value.patterns) || value.patterns.length === 0) issue(issues, file, '$.patterns', 'requiere al menos un patrón');
  const patternIds: string[] = [];
  for (const [index, pattern] of (Array.isArray(value.patterns) ? value.patterns : []).entries()) {
    const path = `$.patterns[${index}]`;
    if (!isRecord(pattern)) {
      issue(issues, file, path, 'debe ser un objeto');
      continue;
    }
    patternIds.push(requiredText(pattern.id, file, `${path}.id`, issues));
    requiredText(pattern.lessonId, file, `${path}.lessonId`, issues);
    textList(pattern.editorialIds, file, `${path}.editorialIds`, issues);
    requiredText(pattern.pattern, file, `${path}.pattern`, issues);
    const reading = requiredText(pattern.reading, file, `${path}.reading`, issues);
    if (reading && !kanaPattern.test(reading)) issue(issues, file, `${path}.reading`, 'debe usar kana japoneses');
    requiredText(pattern.functionEs, file, `${path}.functionEs`, issues);
    requiredText(pattern.structure, file, `${path}.structure`, issues);
    if (pattern.level !== value.level) issue(issues, file, `${path}.level`, 'debe coincidir con el nivel del lote');
    textList(pattern.prerequisiteIds, file, `${path}.prerequisiteIds`, issues, 0);
    if (pattern.reusesPatternId !== undefined) {
      requiredText(pattern.reusesPatternId, file, `${path}.reusesPatternId`, issues);
      if (!Array.isArray(pattern.prerequisiteIds) || !pattern.prerequisiteIds.includes(pattern.reusesPatternId))
        issue(issues, file, `${path}.reusesPatternId`, 'la construcción reutilizada debe ser un prerrequisito explícito');
    }
    const explanations = textList(pattern.explanationEs, file, `${path}.explanationEs`, issues);
    if (explanations.length > 3) issue(issues, file, `${path}.explanationEs`, 'admite como máximo 3 párrafos');
    requiredText(pattern.contrastNoteEs, file, `${path}.contrastNoteEs`, issues);
    checkExamples(pattern.examples, file, `${path}.examples`, issues);
    if (!Array.isArray(pattern.drills) || pattern.drills.length === 0) issue(issues, file, `${path}.drills`, 'requiere tareas declaradas');
    else {
      let guided = 0;
      let independent = 0;
      for (const [drillIndex, drill] of pattern.drills.entries()) {
        const p = `${path}.drills[${drillIndex}]`;
        if (!isRecord(drill)) {
          issue(issues, file, p, 'debe ser un objeto');
          continue;
        }
        requiredText(drill.id, file, `${p}.id`, issues);
        if (drill.evidenceRevision !== undefined && (typeof drill.evidenceRevision !== 'number' || !Number.isSafeInteger(drill.evidenceRevision) || drill.evidenceRevision < 1)) issue(issues, file, `${p}.evidenceRevision`, 'debe ser un entero positivo');
        if (drill.mode === 'guided') guided++;
        else if (drill.mode === 'independent') independent++;
        else issue(issues, file, `${p}.mode`, 'debe ser guided o independent');
        if (drill.kind !== 'short-answer') issue(issues, file, `${p}.kind`, 'debe ser short-answer para written-structure-retrieval');
        if (drill.modality !== 'written-production') issue(issues, file, `${p}.modality`, 'debe ser written-production');
        if (drill.dimension !== 'written-structure-retrieval') issue(issues, file, `${p}.dimension`, 'debe ser written-structure-retrieval');
        requiredText(drill.prompt, file, `${p}.prompt`, issues);
        requiredText(drill.stimulus, file, `${p}.stimulus`, issues);
        if (!isRecord(drill.responseSpec)) issue(issues, file, `${p}.responseSpec`, 'requiere contrato de respuesta');
        else {
          if (drill.responseSpec.language !== 'ja' && drill.responseSpec.language !== 'es') issue(issues, file, `${p}.responseSpec.language`, 'debe ser ja o es');
          if (!['hiragana', 'katakana', 'romaji', 'free-text'].includes(String(drill.responseSpec.system))) issue(issues, file, `${p}.responseSpec.system`, 'sistema de respuesta desconocido');
          if (drill.responseSpec.input !== 'keyboard') issue(issues, file, `${p}.responseSpec.input`, 'debe ser keyboard para las tareas de texto actuales');
        }
        textList(drill.acceptedAnswers, file, `${p}.acceptedAnswers`, issues);
      }
      if (guided < 1) issue(issues, file, `${path}.drills`, 'requiere al menos una tarea guided');
      if (independent < 2) issue(issues, file, `${path}.drills`, 'requiere al menos dos tareas independent');
    }
    if (pattern.audioRef !== undefined && !isText(pattern.audioRef)) issue(issues, file, `${path}.audioRef`, 'si se declara, debe ser texto no vacío');
    if (!isRecord(pattern.source)) issue(issues, file, `${path}.source`, 'requiere fuente');
    else {
      requiredText(pattern.source.reference, file, `${path}.source.reference`, issues);
      const accessedAt = requiredText(pattern.source.accessedAt, file, `${path}.source.accessedAt`, issues);
      if (accessedAt && !isIsoDay(accessedAt)) issue(issues, file, `${path}.source.accessedAt`, 'debe ser una fecha ISO YYYY-MM-DD');
      requiredText(pattern.source.author, file, `${path}.source.author`, issues);
    }
    requiredText(pattern.license, file, `${path}.license`, issues);
    checkStatus(pattern.status, file, `${path}.status`, issues);
    checkReview(pattern.review, pattern.status, file, `${path}.review`, issues);
  }
  if (new Set(patternIds).size !== patternIds.length) issue(issues, file, '$.patterns', 'IDs de patrón duplicados');
}

function checkTextBatch(value: unknown, file: string, issues: ContentIssue[]): void {
  if (!isRecord(value)) {
    issue(issues, file, '$', 'la tabla debe ser un objeto JSON');
    return;
  }
  if (value.schema !== 1) issue(issues, file, '$.schema', 'debe ser 1');
  const domainId = requiredText(value.domainId, file, '$.domainId', issues);
  if (value.batchId !== domainId) issue(issues, file, '$.batchId', 'debe coincidir con domainId');
  if (!levels.has(value.level as ContentLevel)) issue(issues, file, '$.level', 'nivel curricular desconocido');
  if (!Array.isArray(value.passages) || value.passages.length === 0) issue(issues, file, '$.passages', 'requiere al menos un pasaje');
  const ids: string[] = [];
  for (const [index, passage] of (Array.isArray(value.passages) ? value.passages : []).entries()) {
    const p = `$.passages[${index}]`;
    if (!isRecord(passage)) { issue(issues, file, p, 'debe ser un objeto'); continue; }
    const id = requiredText(passage.id, file, `${p}.id`, issues);
    ids.push(id);
    if (id && !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/u.test(id)) issue(issues, file, `${p}.id`, 'formato de ID no válido');
    if (passage.kind !== 'reading' && passage.kind !== 'listening') issue(issues, file, `${p}.kind`, 'debe ser reading o listening');
    requiredText(passage.lessonId, file, `${p}.lessonId`, issues);
    requiredText(passage.itemId, file, `${p}.itemId`, issues);
    requiredText(passage.genre, file, `${p}.genre`, issues);
    textList(passage.editorialIds, file, `${p}.editorialIds`, issues);
    if (!isRecord(passage.source)) issue(issues, file, `${p}.source`, 'requiere procedencia');
    else {
      requiredText(passage.source.author, file, `${p}.source.author`, issues);
      requiredText(passage.source.reference, file, `${p}.source.reference`, issues);
      const accessedAt = requiredText(passage.source.accessedAt, file, `${p}.source.accessedAt`, issues);
      if (accessedAt && !isIsoDay(accessedAt)) issue(issues, file, `${p}.source.accessedAt`, 'debe ser una fecha ISO YYYY-MM-DD');
    }
    requiredText(passage.license, file, `${p}.license`, issues);
    if (passage.status !== 'validado' && passage.status !== 'revisado' && passage.status !== 'usado') issue(issues, file, `${p}.status`, 'un pasaje migrado debe estar validado o en un estado posterior');
    checkReview(passage.review, passage.status ?? 'generado', file, `${p}.review`, issues);
    if (!Array.isArray(passage.tasks) || passage.tasks.length < 2) issue(issues, file, `${p}.tasks`, 'requiere al menos dos preguntas/tareas');
    else for (const [taskIndex, task] of passage.tasks.entries()) {
      const t = `${p}.tasks[${taskIndex}]`;
      if (!isRecord(task)) { issue(issues, file, t, 'debe ser un objeto'); continue; }
      requiredText(task.id, file, `${t}.id`, issues);
      requiredText(task.prompt, file, `${t}.prompt`, issues);
      if (task.evidenceRevision !== undefined && (typeof task.evidenceRevision !== 'number' || !Number.isSafeInteger(task.evidenceRevision) || task.evidenceRevision < 1)) issue(issues, file, `${t}.evidenceRevision`, 'debe ser un entero positivo');
      if (task.mode !== 'independent') issue(issues, file, `${t}.mode`, 'debe ser independent');
      if (passage.kind === 'reading') {
        if (task.kind === 'short-answer') {
          textList(task.acceptedAnswers, file, `${t}.acceptedAnswers`, issues);
        } else if (task.kind === 'open-response') {
          requiredText(task.rubricRef, file, `${t}.rubricRef`, issues);
          requiredText(task.modelAnswer, file, `${t}.modelAnswer`, issues);
          const criteria = textList(task.selfCheckCriteria, file, `${t}.selfCheckCriteria`, issues, 3);
          if (Array.isArray(task.selfCheckCriteria) && criteria.length !== 3) issue(issues, file, `${t}.selfCheckCriteria`, 'debe declarar exactamente tres criterios');
          if (task.acceptedAnswers !== undefined) issue(issues, file, `${t}.acceptedAnswers`, 'open-response no admite respuestas cerradas');
        } else {
          issue(issues, file, `${t}.kind`, 'reading requiere open-response o short-answer');
        }
      } else {
        if (task.kind !== 'short-answer') issue(issues, file, `${t}.kind`, 'listening requiere short-answer');
        textList(task.acceptedAnswers, file, `${t}.acceptedAnswers`, issues);
      }
    }
    if (passage.kind === 'reading') {
      requiredText(passage.body, file, `${p}.body`, issues);
      if (passage.turns !== undefined) issue(issues, file, `${p}.turns`, 'reading no admite turnos');
    } else {
      if (!Array.isArray(passage.turns) || passage.turns.length < 2) issue(issues, file, `${p}.turns`, 'listening requiere al menos dos turnos');
      for (const [turnIndex, turn] of (Array.isArray(passage.turns) ? passage.turns : []).entries()) {
        const t = `${p}.turns[${turnIndex}]`;
        if (!isRecord(turn)) { issue(issues, file, t, 'debe ser un objeto'); continue; }
        requiredText(turn.audioRef, file, `${t}.audioRef`, issues);
        requiredText(turn.voiceId, file, `${t}.voiceId`, issues);
        requiredText(turn.transcript, file, `${t}.transcript`, issues);
        requiredText(turn.audioText, file, `${t}.audioText`, issues);
      }
    }
  }
  if (new Set(ids).size !== ids.length) issue(issues, file, '$.passages', 'IDs de pasaje duplicados');
}

export function validateContentBatchSet(
  lexiconFiles: ContentBatchFile[],
  grammarFiles: ContentBatchFile[],
  catalog: CatalogSnapshot,
  textFiles: ContentBatchFile[] = [],
  selectedFiles?: ReadonlySet<string>,
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const selected = (file: string): boolean => !selectedFiles || selectedFiles.has(file);
  const report = (file: string, path: string, message: string): void => {
    if (selected(file)) issue(issues, file, path, message);
  };
  lexiconFiles.forEach(({ file, data }) => { if (selected(file)) checkLexiconBatch(data, file, issues); });
  grammarFiles.forEach(({ file, data }) => { if (selected(file)) checkGrammarBatch(data, file, issues); });
  textFiles.forEach(({ file, data }) => { if (selected(file)) checkTextBatch(data, file, issues); });

  const lexicons = lexiconFiles.filter(({ data }) => isRecord(data)).map(({ file, data }) => ({ file, batch: data as unknown as LexiconBatch }));
  const grammars = grammarFiles.filter(({ data }) => isRecord(data)).map(({ file, data }) => ({ file, batch: data as unknown as GrammarBatch }));
  const lexByDomain = new Map<string, typeof lexicons[number]>();
  const grammarByDomain = new Map<string, typeof grammars[number]>();
  const texts = textFiles.filter(({ data }) => isRecord(data)).map(({ file, data }) => ({ file, batch: data as unknown as TextBatch }));
  for (const source of lexicons) {
    const previous = lexByDomain.get(source.batch.domainId);
    if (previous) report(selected(source.file) ? source.file : previous.file, '$.domainId', `lote léxico duplicado: ${source.batch.domainId}`);
    else lexByDomain.set(source.batch.domainId, source);
  }
  for (const source of grammars) {
    const previous = grammarByDomain.get(source.batch.domainId);
    if (previous) report(selected(source.file) ? source.file : previous.file, '$.domainId', `lote gramatical duplicado: ${source.batch.domainId}`);
    else grammarByDomain.set(source.batch.domainId, source);
  }
  for (const [domainId, source] of lexByDomain) {
    const paired = grammarByDomain.get(domainId);
    if (!paired) report(source.file, '$.domainId', `falta src/content/grammar/${domainId}.json`);
    else {
      if (source.batch.unitId !== paired.batch.unitId) report(selected(paired.file) ? paired.file : source.file, '$.unitId', 'debe coincidir con el lote léxico del dominio');
      if (source.batch.level !== paired.batch.level) report(selected(paired.file) ? paired.file : source.file, '$.level', 'debe coincidir con el lote léxico del dominio');
    }
  }
  for (const [domainId, source] of grammarByDomain) {
    if (!lexByDomain.has(domainId)) report(source.file, '$.domainId', `falta src/content/lexicon/${domainId}.json`);
  }

  for (const { file, batch } of lexicons) {
    const grammar = grammarByDomain.get(batch.domainId)?.batch;
    for (const [index, lesson] of (Array.isArray(batch.lessons) ? batch.lessons : []).entries()) {
      if (!isRecord(lesson)) continue;
      const entries = (Array.isArray(batch.entries) ? batch.entries : []).filter(entry => isRecord(entry) && entry.lessonId === lesson.id) as LexiconEntry[];
      const patterns = (grammar && Array.isArray(grammar.patterns) ? grammar.patterns : []).filter(pattern => isRecord(pattern) && (pattern.teachingLessonId ?? pattern.lessonId) === lesson.id);
      if (lesson.densityKind !== undefined && !productionLessonKinds.includes(String(lesson.densityKind)))
        report(file, `$.lessons[${index}].densityKind`, 'debe ser lexical, grammar, reading o review');
      for (const [entryIndex, entry] of entries.entries()) {
        const roleIssue = densityEntryRoleIssue(entry);
        if (roleIssue) report(file, `$.entries[${entryIndex}].densityRole`, roleIssue);
      }
      for (const message of productionDensityIssues({ level: batch.level, kind: typeof lesson.densityKind === 'string' ? lesson.densityKind : undefined, entries, patternCount: patterns.length }))
        report(file, `$.lessons[${index}]`, message);
    }
  }

  const catalogItems = new Map(catalog.items.map(item => [item.id, item]));
  const canonicalIds = new Set([...catalog.items.map(item => item.id), ...(catalog.objectiveIds ?? []), ...catalog.lessonIds, ...catalog.unitIds]);
  const itemForms = new Map<string, string[]>();
  for (const item of catalog.items) {
    if (item.contentRole === 'phonetic-stimulus') continue;
    for (const form of [item.form, ...(item.forms ?? [])]) if (form) itemForms.set(form, [...(itemForms.get(form) ?? []), item.id]);
  }
  const domainOrder = new Map([...lexByDomain.keys()].map((id, index) => [id, index]));
  const domainUnits = new Map<string, string>();
  const lexEntries = new Map<string, { file: string; domainId: string; entry: LexiconEntry; lessonOrder: number }>();
  const patterns = new Map<string, { file: string; domainId: string; pattern: GrammarPattern; lessonOrder: number; patternOrder: number }>();
  const allIds = new Map<string, string>();
  const lexicalDecisionIds = new Map<string, string>();
  const registerId = (id: unknown, file: string, path: string): void => {
    if (!isText(id)) return;
    const previous = allIds.get(id);
    if (canonicalIds.has(id) || previous) report(selected(file) ? file : (previous ?? file), path, `ID duplicado o reservado${previous ? ` con ${previous}` : ' en el catálogo'}: ${id}`);
    else allIds.set(id, file);
  };

  for (const { file, batch } of lexicons) {
    const domainId = batch.domainId;
    const lessons = Array.isArray(batch.lessons) ? batch.lessons : [];
    const lessonOrder = new Map(lessons.map((lesson, index) => [lesson?.id, index]));
    if (canonicalIds.has(batch.unitId)) report(file, '$.unitId', `colisiona con ID del catálogo: ${batch.unitId}`);
    const existingUnitDomain = domainUnits.get(batch.unitId);
    if (existingUnitDomain && existingUnitDomain !== domainId) report(selected(file) ? file : lexByDomain.get(existingUnitDomain)?.file ?? file, '$.unitId', `unidad duplicada entre dominios ${existingUnitDomain} y ${domainId}`);
    else domainUnits.set(batch.unitId, domainId);
    for (const [index, lesson] of lessons.entries()) {
      if (!isRecord(lesson)) continue;
      const path = `$.lessons[${index}].id`;
      registerId(lesson.id, file, path);
    }
    for (const [index, raw] of (Array.isArray(batch.entries) ? batch.entries : []).entries()) {
      if (!isRecord(raw)) continue;
      const entry = raw as unknown as LexiconEntry;
      const path = `$.entries[${index}]`;
      registerId(entry.id, file, `${path}.id`);
      for (const example of Array.isArray(entry.examples) ? entry.examples : []) registerId(example?.id, file, `${path}.examples[].id`);
      if (entry.id) lexEntries.set(entry.id, { file, domainId, entry, lessonOrder: lessonOrder.get(entry.lessonId) ?? -1 });
      if (selected(file) && entry.evidenceRevision !== undefined && (!Number.isSafeInteger(entry.evidenceRevision) || entry.evidenceRevision < 1))
        report(file, `${path}.evidenceRevision`, 'debe ser un entero positivo');
      if (['N4', 'N3', 'N2', 'N1'].includes(String(batch.level)) && selected(file)) {
        const resolution = entry.lexicalResolution;
        const resolutionIssue = validateLexicalResolution(resolution, entry.lemma, entry.reading, catalog.lexicalCandidates ?? []);
        if (resolutionIssue) report(file, `entries.${entry.id}.lexicalResolution`, resolutionIssue);
        if (resolution?.decisionId) {
          const previous = lexicalDecisionIds.get(resolution.decisionId);
          if (previous) report(file, `entries.${entry.id}.lexicalResolution.decisionId`, `decisionId duplicado con ${previous}: ${resolution.decisionId}`);
          else lexicalDecisionIds.set(resolution.decisionId, `${file}:${entry.id}`);
        }
      }
    }
  }
  for (const { file, batch } of grammars) {
    const domainId = batch.domainId;
    const lessons = lexByDomain.get(domainId)?.batch.lessons ?? [];
    const lessonOrder = new Map(lessons.map((lesson, index) => [lesson.id, index]));
    const lessonIds = new Set(lessons.map(lesson => lesson.id));
    const allowedEditorialIds = new Set(lexByDomain.get(domainId)?.batch.editorialIds ?? []);
    for (const [index, raw] of (Array.isArray(batch.patterns) ? batch.patterns : []).entries()) {
      if (!isRecord(raw)) continue;
      const pattern = raw as unknown as GrammarPattern;
      const path = `$.patterns[${index}]`;
      registerId(pattern.id, file, `${path}.id`);
      if (!lessonIds.has(pattern.lessonId)) report(file, `${path}.lessonId`, 'no existe en lessons del lote léxico emparejado');
      const teachingLessonId = pattern.teachingLessonId ?? pattern.lessonId;
      if (pattern.teachingLessonId !== undefined && !isText(pattern.teachingLessonId)) report(file, `${path}.teachingLessonId`, 'debe ser un ID de lección no vacío');
      if (!lessonIds.has(teachingLessonId)) report(file, `${path}.teachingLessonId`, 'no existe en lessons del lote léxico emparejado');
      else if (lessonOrder.has(pattern.lessonId) && lessonOrder.get(teachingLessonId)! > lessonOrder.get(pattern.lessonId)!) report(file, `${path}.teachingLessonId`, 'la enseñanza no puede ocurrir después de la lección que contiene el banco de práctica');
      for (const editorialId of pattern.editorialIds ?? []) if (!allowedEditorialIds.has(editorialId)) report(file, `${path}.editorialIds`, `ID editorial fuera del lote: ${editorialId}`);
      for (const example of Array.isArray(pattern.examples) ? pattern.examples : []) registerId(example?.id, file, `${path}.examples[].id`);
      for (const drill of Array.isArray(pattern.drills) ? pattern.drills : []) registerId(drill?.id, file, `${path}.drills[].id`);
      if (pattern.id) patterns.set(pattern.id, { file, domainId, pattern, lessonOrder: lessonOrder.get(pattern.lessonId) ?? -1, patternOrder: index });
    }
  }
  for (const { file, batch } of texts) {
    for (const [index, passage] of (batch.passages ?? []).entries()) {
      registerId(passage.id, file, `$.passages[${index}].id`);
      for (const [taskIndex, task] of (Array.isArray(passage.tasks) ? passage.tasks : []).entries()) registerId(task?.id, file, `$.passages[${index}].tasks[${taskIndex}].id`);
    }
    const lexicon = lexByDomain.get(batch.domainId);
    const grammar = grammarByDomain.get(batch.domainId);
    if (!lexicon || !grammar) report(file, '$.domainId', `falta el lote léxico/gramatical de ${batch.domainId}`);
    else {
      if (batch.level !== lexicon.batch.level || batch.level !== grammar.batch.level) report(file, '$.level', 'debe coincidir con los lotes léxico y gramatical');
      const patternsById = new Map(grammar.batch.patterns.map(pattern => [pattern.id, pattern]));
      const lessonIds = new Set(lexicon.batch.lessons.map(lesson => lesson.id));
      for (const [index, passage] of (batch.passages ?? []).entries()) {
        const pattern = patternsById.get(passage.itemId as string);
        if (!pattern || pattern.lessonId !== passage.lessonId) report(file, `$.passages[${index}]`, 'itemId/lessonId deben corresponder al patrón gramatical dueño');
        if (!lessonIds.has(passage.lessonId as string)) report(file, `$.passages[${index}].lessonId`, 'la lección no existe en el lote del dominio');
        const editorialIds = new Set(lexicon.batch.editorialIds);
        for (const editorialId of Array.isArray(passage.editorialIds) ? passage.editorialIds : []) if (!editorialIds.has(editorialId as string)) report(file, `$.passages[${index}].editorialIds`, `ID editorial fuera del lote: ${String(editorialId)}`);
      }
    }
  }

  const knownItems = new Set([...catalogItems.keys(), ...[...lexEntries.values()].filter(({ entry }) => !entry.reusesCanonicalItemId).map(({ entry }) => entry.id)]);
  const knownPrerequisites = new Set([...knownItems, ...patterns.keys()]);
  const formIds = (form: string): string[] => itemForms.get(form) ?? [...lexEntries.values()].filter(({ entry }) => entry.lemma === form).map(({ entry }) => entry.id);
  const dependencyGraph = new Map<string, string[]>();
  for (const { file, domainId, entry, lessonOrder } of lexEntries.values()) {
    const prerequisites = new Set(entry.prerequisiteItemIds ?? []);
    if (selected(file)) for (const id of prerequisites) {
      const dependency = lexEntries.get(id);
      if (!knownItems.has(id)) report(file, `entries.${entry.id}.prerequisiteItemIds`, `prerrequisito desconocido: ${id}`);
      else if (dependency && (domainOrder.get(dependency.domainId)! > domainOrder.get(domainId)! || (dependency.domainId === domainId && dependency.lessonOrder >= lessonOrder))) {
        report(file, `entries.${entry.id}.prerequisiteItemIds`, `${id} debe pertenecer a un dominio o lección anterior`);
      }
    }
    dependencyGraph.set(entry.id, [...prerequisites].filter(id => lexEntries.has(id)));
    if (!selected(file)) continue;
    const kanaResolution = resolveKanaPrerequisites(entry.reading, catalog);
    for (const { form, candidateItemIds } of kanaResolution.missingCanonicalForms) {
      report(file, `entries.${entry.id}.reading`, `unidad de kana sin ítem canónico enseñado previamente: ${form} (${candidateItemIds.join(', ')})`);
    }
    for (const itemId of kanaResolution.canonicalItemIds) {
      if (!prerequisites.has(itemId)) report(file, `entries.${entry.id}.prerequisiteItemIds`, `falta el prerrequisito de kana enseñado para ${itemId}`);
    }
    for (const { symbol, candidateItemIds } of kanaResolution.symbolRequirements) {
      if (candidateItemIds.length === 0) report(file, `entries.${entry.id}.reading`, `símbolo de lectura sin soporte enseñado: ${symbol}`);
      else if (!candidateItemIds.some(id => prerequisites.has(id))) report(file, `entries.${entry.id}.prerequisiteItemIds`, `falta el prerrequisito explícito de estructura para ${symbol} (uno de: ${candidateItemIds.join(', ')})`);
    }
    for (const example of entry.examples ?? []) for (const segment of example.segments ?? []) {
      if (segment === entry.lemma) continue;
      const supportIds = formIds(segment).filter(id => knownItems.has(id));
      if (supportIds.length && !supportIds.some(id => prerequisites.has(id))) report(file, `entries.${entry.id}.examples.${example.id}`, `el segmento de apoyo ${segment} requiere uno de estos prerrequisitos: ${supportIds.join(', ')}`);
    }
    if (entry.reusesCanonicalItemId) {
      const canonicalCatalogItem = catalogItems.get(entry.reusesCanonicalItemId);
      const canonicalEntry = lexEntries.get(entry.reusesCanonicalItemId)?.entry;
      const canonical = canonicalCatalogItem ?? (canonicalEntry ? {
        form: canonicalEntry.lemma,
        forms: [] as string[],
        reading: canonicalEntry.reading,
        readings: [] as string[],
      } : undefined);
      if (!canonical) report(file, `entries.${entry.id}.reusesCanonicalItemId`, 'debe apuntar a un ítem canónico existente');
      else if (!(canonical.form === entry.lemma || canonical.forms?.includes(entry.lemma)) || !(canonical.reading === entry.reading || canonical.readings?.includes(entry.reading))) {
        report(file, `entries.${entry.id}.reusesCanonicalItemId`, 'la forma y lectura deben coincidir exactamente con el ítem canónico; el generador no debe crear objetivos nuevos para esta entrada');
      }
      else {
        const canonicalResolution = canonicalEntry?.lexicalResolution;
        if (['N4', 'N3', 'N2', 'N1'].includes(String(lexByDomain.get(domainId)?.batch.level)) && !sameLexicalDecision(entry.lexicalResolution, canonicalResolution)) {
          report(file, `entries.${entry.id}.reusesCanonicalItemId`, `sentido/decisión incompatible o no documentada frente a ${entry.reusesCanonicalItemId}; use una fila propia si cambia el sentido`);
        }
        const canonicalObjectives = [...new Map((catalog.canonicalObjectives ?? [])
          .filter(objective => objective.itemId === entry.reusesCanonicalItemId)
          .map(objective => [objective.id, objective])).values()];
        const hasListening=entry.listeningMode !== 'resource-only' && !!(entry.audioRef || entry.examples?.some(example => example.audioRef));
        try { contentEntryObjectiveIds(entry,hasListening,canonicalObjectives); }
        catch(error) { report(file, `entries.${entry.id}.reusesCanonicalItemId`, (error as Error).message); }
      }
    }
  }
  for (const { file, domainId, pattern, lessonOrder, patternOrder } of patterns.values()) {
    const prerequisites = new Set(pattern.prerequisiteIds ?? []);
    dependencyGraph.set(pattern.id, [...prerequisites].filter(id => lexEntries.has(id) || patterns.has(id)));
    if (!selected(file)) continue;
    if (pattern.reusesPatternId && !patterns.has(pattern.reusesPatternId) && !catalog.canonicalObjectives?.some(objective => objective.itemId === pattern.reusesPatternId && objective.dimension === 'written-structure-retrieval'))
      report(file, `patterns.${pattern.id}.reusesPatternId`, 'debe enlazar una construcción gramatical existente');
    for (const id of prerequisites) {
      if (!knownPrerequisites.has(id)) report(file, `patterns.${pattern.id}.prerequisiteIds`, `prerrequisito desconocido: ${id}`);
      const item = lexEntries.get(id);
      const priorPattern = patterns.get(id);
      if (item && (domainOrder.get(item.domainId)! > domainOrder.get(domainId)! || (item.domainId === domainId && item.lessonOrder > lessonOrder))) {
        report(file, `patterns.${pattern.id}.prerequisiteIds`, `${id} pertenece a un dominio o lección posterior`);
      }
      if (priorPattern && (domainOrder.get(priorPattern.domainId)! > domainOrder.get(domainId)! || (priorPattern.domainId === domainId && (priorPattern.lessonOrder > lessonOrder || (priorPattern.lessonOrder === lessonOrder && priorPattern.patternOrder >= patternOrder))))) {
        report(file, `patterns.${pattern.id}.prerequisiteIds`, `${id} debe aparecer antes en su dominio`);
      }
    }
    for (const example of pattern.examples ?? []) for (const segment of example.segments ?? []) {
      const supportIds = formIds(segment).filter(id => knownItems.has(id));
      if (supportIds.length && !supportIds.some(id => prerequisites.has(id))) report(file, `patterns.${pattern.id}.examples.${example.id}`, `el segmento de apoyo ${segment} requiere uno de estos prerrequisitos: ${supportIds.join(', ')}`);
    }
  }

  const state = new Map<string, 0 | 1 | 2>();
  const visit = (id: string, stack: string[], selectedRootFile: string): void => {
    const current = state.get(id) ?? 0;
    if (current === 2) return;
    if (current === 1) {
      const cycle = [...stack.slice(stack.indexOf(id)), id].join(' → ');
      const cycleFiles = [...stack.slice(stack.indexOf(id)), id].map(cycleId => lexEntries.get(cycleId)?.file ?? patterns.get(cycleId)?.file ?? '');
      const file = cycleFiles.find(selected) ?? selectedRootFile;
      report(file, 'prerequisites', `ciclo detectado: ${cycle}`);
      return;
    }
    state.set(id, 1);
    for (const dependency of dependencyGraph.get(id) ?? []) visit(dependency, [...stack, id], selectedRootFile);
    state.set(id, 2);
  };
  for (const id of dependencyGraph.keys()) {
    const file = lexEntries.get(id)?.file ?? patterns.get(id)?.file ?? '';
    if (selected(file)) visit(id, [], file);
  }
  return issues;
}
