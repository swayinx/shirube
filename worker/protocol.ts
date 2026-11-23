import limits from './protocol.json' with { type: 'json' };
export { limits };
export type LearningEvent = {
  id: string;
  type: 'attempt' | 'presentation' | 'completion';
  occurredAt: string;
  payload: Record<string, unknown>;
};
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}
const invalid = () => new ApiError(400, 'INVALID_EVENT_BATCH');
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
function keysExactly(value: Record<string, unknown>, keys: string[]) {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}
function validEventDate(value: unknown, payload: unknown): value is string {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return false;
  if (/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/u.test(value)) return true;
  // Explicit legacy precision is immutable too; never manufacture an import hour.
  return record(payload) && payload.timestampSource === 'legacy-record' &&
    record(payload.record) && payload.record.at === value;
}
/** JSON wire identity: object order is irrelevant; array order and all values are immutable. */
export function canonicalJson(value: unknown, depth = 0): string {
  if (depth > limits.maxJsonDepth) throw invalid();
  if (value === null || typeof value === 'boolean' || typeof value === 'string' ||
      typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(child => canonicalJson(child, depth + 1)).join(',')}]`;
  if (record(value)) return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key], depth + 1)}`).join(',')}}`;
  throw invalid();
}
const textEncoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

export function parseEventBatch(value: unknown): LearningEvent[] {
  if (!record(value) || !keysExactly(value, ['version', 'events']) || value.version !== limits.version ||
      !Array.isArray(value.events) || !value.events.length || value.events.length > limits.maxBatchEvents) throw invalid();
  return value.events.map(event => {
    if (!record(event) || !keysExactly(event, ['id', 'type', 'occurredAt', 'payload']) ||
        typeof event.id !== 'string' || !event.id.trim() || event.id.length > limits.maxIdLength ||
        /[\u0000-\u001f]/u.test(event.id) || typeof event.type !== 'string' || !limits.eventTypes.includes(event.type) ||
        !validEventDate(event.occurredAt, event.payload) || !record(event.payload) ||
        textEncoder.encode(canonicalJson(event.payload)).byteLength > limits.maxPayloadBytes) throw invalid();
    return event as LearningEvent;
  });
}
/** Bound streamed input too: Content-Length alone is neither required nor trusted. */
export async function readEventBatch(request: Request): Promise<LearningEvent[]> {
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw new ApiError(415, 'JSON_REQUIRED');
  const reader = request.body?.getReader();
  if (!reader) throw invalid();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limits.maxBodyBytes) { await reader.cancel(); throw new ApiError(413, 'BODY_TOO_LARGE'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  let value: unknown;
  try { value = JSON.parse(utf8Decoder.decode(bytes)); } catch { throw invalid(); }
  return parseEventBatch(value);
}
