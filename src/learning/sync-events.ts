import { catalogVersion, lessonById } from '../course/catalog-runtime';
import { activeAttempt, decodeSession, freshSession, type Attempt, type Presentation, type Session } from '../course/session';
import { canonicalJson, limits, parseEventBatch, type LearningEvent } from '../../worker/protocol';

const MEMORY_TIMESTAMP_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/;

export function isValidMemoryTimestamp(value: string): boolean {
  const match = MEMORY_TIMESTAMP_RE.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day, hour, minute, second, zone, offsetHour, offsetMinute] = match;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const daysInMonth = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth[m - 1]! &&
    Number(hour) <= 23 && Number(minute) <= 59 && Number(second) <= 59 &&
    (zone === 'Z' || (Number(offsetHour) <= 23 && Number(offsetMinute) <= 59));
}

export type { LearningEvent };
export type ReceivedEvent = LearningEvent & { cursor: number; receivedAt: string };
type Completion = { id: string; lessonId: string };
type SyncPayload = { schema: 1; catalogVersion: string; record: Attempt | Presentation | Completion; timestampSource: 'record' | 'legacy-record' | 'completion-observation' };
const jsonValue = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export const sameEventValue = (a: unknown, b: unknown) => canonicalJson(jsonValue(a)) === canonicalJson(jsonValue(b));

export class SyncConflictError extends Error {}
export class CourseVersionError extends Error {}

async function wireId(type: LearningEvent['type'], id: string): Promise<string> {
  const plain = `${type}:${id}`;
  if (plain.length <= limits.maxIdLength && !/[\u0000-\u001f]/u.test(plain)) return plain;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(plain));
  return `${type}:sha256:${Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')}`;
}

/** Legacy dates stay identical even when the same backup is imported twice. */
async function envelope(type: LearningEvent['type'], value: Attempt | Presentation | Completion, observedAt: string): Promise<LearningEvent> {
  const record = jsonValue(value);
  const originalAt = 'at' in record ? record.at : undefined;
  const hasExactDate = originalAt !== undefined && isValidMemoryTimestamp(originalAt);
  return { id: await wireId(type, record.id), type, occurredAt: originalAt ?? observedAt,
    payload: { schema: 1, catalogVersion, record, timestampSource: originalAt === undefined ? 'completion-observation' : hasExactDate ? 'record' : 'legacy-record' } };
}

/** Called before the write transaction; the transaction rechecks the revision. */
export async function sessionEventDelta(profileId: string, previous: Session | undefined, next: Session, observedAt: string): Promise<LearningEvent[]> {
  if (!isValidMemoryTimestamp(observedAt)) throw new TypeError('Invalid sync observation date');
  const events = await Promise.all([
    ...next.attempts.slice(previous?.attempts.length ?? 0).map(value => envelope('attempt', value, observedAt)),
    ...(next.presentations ?? []).slice(previous?.presentations?.length ?? 0).map(value => envelope('presentation', value, observedAt)),
    ...next.completed.filter(id => !previous?.completed.includes(id)).map(lessonId => envelope('completion', { id: `${profileId}:${lessonId}`, lessonId }, observedAt)),
  ]);
  // Validate individually: importing 20k events is not a 20k-event HTTP request.
  for (const event of events) parseEventBatch({ version: limits.version, events: [event] });
  return events;
}

export async function decodeLearningEvent(event: LearningEvent): Promise<SyncPayload> {
  parseEventBatch({ version: limits.version, events: [event] });
  const value = event.payload as unknown as SyncPayload;
  if (value.schema !== 1 || value.catalogVersion !== catalogVersion) throw new CourseVersionError('Actualiza el curso antes de sincronizar estos eventos.');
  if (!value.record || typeof value.record !== 'object' || typeof value.record.id !== 'string' || !value.record.id) throw new TypeError('Invalid learning event record');
  if (event.id !== await wireId(event.type, value.record.id)) throw new TypeError('Learning event identity mismatch');
  const expected = await envelope(event.type, value.record, event.occurredAt);
  if (!sameEventValue(event, expected)) throw new TypeError('Learning event envelope mismatch');
  if (event.type === 'attempt') decodeSession({ ...freshSession(), attempts: [value.record] });
  else if (event.type === 'presentation') decodeSession({ ...freshSession(), presentations: [value.record] });
  else if (!('lessonId' in value.record) || !lessonById.has(value.record.lessonId)) throw new TypeError('Invalid completion event');
  return value;
}

/** Append raw history; only the separate projection order follows server receipts. */
export async function mergeReceivedEvents(session: Session, events: readonly ReceivedEvent[]): Promise<Session> {
  const attempts = [...session.attempts], presentations = [...(session.presentations ?? [])], completed = [...session.completed];
  const attemptIndex = new Map(attempts.map(record => [record.id, record]));
  const presentationIndex = new Map(presentations.map(record => [record.id, record]));
  const order = [...(session.syncAttemptOrder ?? [])], ordered = new Set(order);
  let previousCursor = -1;
  for (const event of events) {
    if (!Number.isSafeInteger(event.cursor) || event.cursor <= previousCursor || !isValidMemoryTimestamp(event.receivedAt)) throw new TypeError('Invalid receipt order');
    previousCursor = event.cursor;
    const payload = await decodeLearningEvent({id:event.id,type:event.type,occurredAt:event.occurredAt,payload:event.payload});
    if (event.type === 'attempt') {
      const record = payload.record as Attempt, existing = attemptIndex.get(record.id);
      if (existing && !sameEventValue(existing, record)) throw new SyncConflictError(`Conflicto de intento: ${record.id}`);
      if (!existing) { attempts.push(record); attemptIndex.set(record.id, record); }
      if (!ordered.has(record.id)) { order.push(record.id); ordered.add(record.id); }
    } else if (event.type === 'presentation') {
      const record = payload.record as Presentation, existing = presentationIndex.get(record.id);
      if (existing && !sameEventValue(existing, record)) throw new SyncConflictError(`Conflicto de presentación: ${record.id}`);
      if (!existing) { presentations.push(record); presentationIndex.set(record.id, record); }
    } else {
      const id = (payload.record as Completion).lessonId;
      if (!completed.includes(id)) completed.push(id);
    }
  }
  const feedbackAttempt = session.feedback !== null ? activeAttempt(session)?.id : undefined;
  return decodeSession({ ...session, attempts, presentations, completed, syncAttemptOrder: order,
    ...(feedbackAttempt ? { activeAttemptId: feedbackAttempt } : {}) });
}
