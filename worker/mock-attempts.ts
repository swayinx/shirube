import { type EventDatabase } from './events';
import { ApiError, limits } from './protocol';

export type MockLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type MockRunMode = 'strict_exam' | 'guided_practice';
export type MockEvaluationMode = 'scaled_exam' | 'diagnostic_sample';
export type MockErrorTag = 'A' | 'B' | 'C';
export type MockErrorTagsMap = Record<string, MockErrorTag>;

export interface MockAttemptInput {
  attemptId: string;
  examId: string;
  level: MockLevel;
  runMode: MockRunMode;
  evaluationMode: MockEvaluationMode;
  startedAt: string;
  completedAt: string;
  scoreTotal: number | null;
  passed: boolean | null;
  report: Record<string, unknown>;
  errorTags: MockErrorTagsMap;
}

export interface MockAttemptRecord extends MockAttemptInput {
  createdAt: string;
}

interface MockAttemptsStatement {
  bind(...values: (string | number | null)[]): MockAttemptsStatement;
  all<T>(): Promise<{ results: T[] }>;
}

interface MockAttemptsDatabase {
  prepare(sql: string): MockAttemptsStatement;
}

interface MockAttemptRow {
  attempt_id: string;
  exam_id: string;
  level: MockLevel;
  run_mode: MockRunMode;
  evaluation_mode: MockEvaluationMode;
  started_at: string;
  completed_at: string;
  score_total: number | null;
  passed: number | null;
  report_json: string;
  error_tags_json: string;
  created_at: string;
}

export const DEFAULT_MOCK_LIST_LIMIT = 20;
export const MAX_MOCK_LIST_LIMIT = 100;
export const MAX_MOCK_BODY_BYTES = 512 * 1024;
export const MAX_ERROR_TAGS = 300;

const VALID_LEVELS = new Set<string>(['N5', 'N4', 'N3', 'N2', 'N1']);
const VALID_RUN_MODES = new Set<string>(['strict_exam', 'guided_practice']);
const VALID_EVAL_MODES = new Set<string>(['scaled_exam', 'diagnostic_sample']);
const VALID_ERROR_TAGS = new Set<string>(['A', 'B', 'C']);

const ALLOWED_ATTEMPT_KEYS = new Set<string>([
  'attemptId',
  'examId',
  'level',
  'runMode',
  'evaluationMode',
  'startedAt',
  'completedAt',
  'scoreTotal',
  'passed',
  'report',
  'errorTags',
]);

const INSERT_MOCK_ATTEMPT_SQL =
  'INSERT INTO mock_attempts (attempt_id,owner_id,exam_id,level,run_mode,evaluation_mode,started_at,completed_at,score_total,passed,report_json,error_tags_json,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,attempt_id) DO NOTHING';
const LIST_MOCK_ATTEMPTS_SQL =
  'SELECT attempt_id,exam_id,level,run_mode,evaluation_mode,started_at,completed_at,score_total,passed,report_json,error_tags_json,created_at FROM mock_attempts WHERE owner_id = ? ORDER BY completed_at DESC LIMIT ?';
const CHECK_MOCK_ATTEMPT_SQL =
  'SELECT attempt_id FROM mock_attempts WHERE owner_id = ? AND attempt_id = ? LIMIT 1';
const UPDATE_MOCK_TAGS_SQL =
  'UPDATE mock_attempts SET error_tags_json = ? WHERE owner_id = ? AND attempt_id = ?';

const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

function asMockAttemptsDb(db: EventDatabase): MockAttemptsDatabase {
  return db as unknown as MockAttemptsDatabase;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= limits.maxIdLength &&
    !/[\u0000-\u001f]/u.test(value)
  );
}

function isValidIsoDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/u.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

function parseErrorTagsMap(value: unknown): MockErrorTagsMap | null {
  if (!isPlainRecord(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > MAX_ERROR_TAGS) return null;
  const result: MockErrorTagsMap = {};
  for (const [key, rawTag] of entries) {
    if (!isValidId(key) || typeof rawTag !== 'string' || !VALID_ERROR_TAGS.has(rawTag)) {
      return null;
    }
    result[key] = rawTag as MockErrorTag;
  }
  return result;
}

async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ApiError(415, 'JSON_REQUIRED');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, 'INVALID_MOCK_PAYLOAD');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, 'BODY_TOO_LARGE');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(utf8Decoder.decode(bytes));
  } catch {
    throw new ApiError(400, 'INVALID_MOCK_PAYLOAD');
  }
}

export async function readMockAttemptPayload(request: Request): Promise<MockAttemptInput> {
  const value = await readJsonBody(request, MAX_MOCK_BODY_BYTES);
  if (!isPlainRecord(value) || Object.hasOwn(value, 'ownerId')) {
    throw new ApiError(400, 'INVALID_MOCK_ATTEMPT');
  }
  for (const key of Object.keys(value)) {
    if (!ALLOWED_ATTEMPT_KEYS.has(key)) {
      throw new ApiError(400, 'INVALID_MOCK_ATTEMPT');
    }
  }

  const {
    attemptId,
    examId,
    level,
    runMode,
    evaluationMode,
    startedAt,
    completedAt,
    scoreTotal,
    passed,
    report,
    errorTags,
  } = value;

  if (
    !isValidId(attemptId) ||
    !isValidId(examId) ||
    typeof level !== 'string' || !VALID_LEVELS.has(level) ||
    typeof runMode !== 'string' || !VALID_RUN_MODES.has(runMode) ||
    typeof evaluationMode !== 'string' || !VALID_EVAL_MODES.has(evaluationMode) ||
    !isValidIsoDate(startedAt) ||
    !isValidIsoDate(completedAt) ||
    !(scoreTotal === null || (typeof scoreTotal === 'number' && Number.isInteger(scoreTotal) && scoreTotal >= 0)) ||
    !(passed === null || typeof passed === 'boolean') ||
    !isPlainRecord(report)
  ) {
    throw new ApiError(400, 'INVALID_MOCK_ATTEMPT');
  }

  const parsedTags = errorTags === undefined ? {} : parseErrorTagsMap(errorTags);
  if (!parsedTags) {
    throw new ApiError(400, 'INVALID_MOCK_ATTEMPT');
  }

  return {
    attemptId,
    examId,
    level: level as MockLevel,
    runMode: runMode as MockRunMode,
    evaluationMode: evaluationMode as MockEvaluationMode,
    startedAt,
    completedAt,
    scoreTotal,
    passed,
    report,
    errorTags: parsedTags,
  };
}

export async function readMockTagsPayload(request: Request): Promise<MockErrorTagsMap> {
  const value = await readJsonBody(request, limits.maxPayloadBytes);
  if (!isPlainRecord(value) || Object.keys(value).length !== 1 || !Object.hasOwn(value, 'errorTags')) {
    throw new ApiError(400, 'INVALID_ERROR_TAGS');
  }
  const parsed = parseErrorTagsMap(value.errorTags);
  if (!parsed) {
    throw new ApiError(400, 'INVALID_ERROR_TAGS');
  }
  return parsed;
}

export function parseMockListLimit(url: URL): number {
  const keys = [...url.searchParams.keys()];
  if (keys.some(key => key !== 'limit') || url.searchParams.getAll('limit').length > 1) {
    throw new ApiError(400, 'INVALID_LIMIT');
  }
  const raw = url.searchParams.get('limit');
  if (raw === null) return DEFAULT_MOCK_LIST_LIMIT;
  if (!/^\d+$/u.test(raw)) throw new ApiError(400, 'INVALID_LIMIT');
  const limit = Number(raw);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_MOCK_LIST_LIMIT) {
    throw new ApiError(400, 'INVALID_LIMIT');
  }
  return limit;
}

export async function listMockAttempts(
  db: EventDatabase,
  ownerId: string,
  limit: number = DEFAULT_MOCK_LIST_LIMIT
): Promise<{ version: number; attempts: MockAttemptRecord[] }> {
  const mockDb = asMockAttemptsDb(db);
  const { results } = await mockDb.prepare(LIST_MOCK_ATTEMPTS_SQL).bind(ownerId, limit).all<MockAttemptRow>();
  const attempts: MockAttemptRecord[] = results.map(row => ({
    attemptId: row.attempt_id,
    examId: row.exam_id,
    level: row.level,
    runMode: row.run_mode,
    evaluationMode: row.evaluation_mode,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    scoreTotal: row.score_total,
    passed: row.passed === null ? null : row.passed === 1,
    report: JSON.parse(row.report_json) as Record<string, unknown>,
    errorTags: JSON.parse(row.error_tags_json) as MockErrorTagsMap,
    createdAt: row.created_at,
  }));
  return { version: limits.version, attempts };
}

export async function saveMockAttempt(
  db: EventDatabase,
  ownerId: string,
  input: MockAttemptInput
): Promise<{ version: number; attemptId: string; saved: true }> {
  const mockDb = asMockAttemptsDb(db);
  const createdAt = new Date().toISOString();
  const passedInt = input.passed === null ? null : input.passed ? 1 : 0;
  try {
    await mockDb
      .prepare(INSERT_MOCK_ATTEMPT_SQL)
      .bind(
        input.attemptId,
        ownerId,
        input.examId,
        input.level,
        input.runMode,
        input.evaluationMode,
        input.startedAt,
        input.completedAt,
        input.scoreTotal,
        passedInt,
        JSON.stringify(input.report),
        JSON.stringify(input.errorTags),
        createdAt
      )
      .all();
  } catch {
    throw new ApiError(503, 'STORAGE_UNAVAILABLE');
  }
  return { version: limits.version, attemptId: input.attemptId, saved: true };
}

export async function updateMockAttemptTags(
  db: EventDatabase,
  ownerId: string,
  attemptId: string,
  errorTags: MockErrorTagsMap
): Promise<{ version: number; attemptId: string; errorTags: MockErrorTagsMap }> {
  if (!isValidId(attemptId)) {
    throw new ApiError(400, 'INVALID_ATTEMPT_ID');
  }
  const mockDb = asMockAttemptsDb(db);
  const { results } = await mockDb
    .prepare(CHECK_MOCK_ATTEMPT_SQL)
    .bind(ownerId, attemptId)
    .all<{ attempt_id: string }>();
  if (results.length === 0) {
    throw new ApiError(404, 'MOCK_ATTEMPT_NOT_FOUND');
  }
  try {
    await mockDb
      .prepare(UPDATE_MOCK_TAGS_SQL)
      .bind(JSON.stringify(errorTags), ownerId, attemptId)
      .all();
  } catch {
    throw new ApiError(503, 'STORAGE_UNAVAILABLE');
  }
  return { version: limits.version, attemptId, errorTags };
}
