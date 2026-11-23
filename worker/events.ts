import { ApiError, canonicalJson, limits, type LearningEvent } from './protocol';
// Minimal structural binding contract; Workers supplies D1, tests use its local runtime.
export interface EventStatement {
  bind(...values: (string | number)[]): EventStatement;
  all<T>(): Promise<{ results: T[] }>;
}
export interface EventDatabase {
  prepare(sql: string): EventStatement;
  batch(statements: EventStatement[]): Promise<unknown[]>;
}
type EventRow = { sequence: number; event_id: string; event_type: LearningEvent['type']; occurred_at: string; payload_json: string; received_at: string };
const INSERT_EVENT_SQL =
  'INSERT INTO learning_events (owner_id,event_id,event_type,occurred_at,payload_json,received_at) VALUES (?,?,?,?,?,?) ON CONFLICT(owner_id,event_id) DO NOTHING';
const READ_EVENTS_SQL =
  'SELECT sequence,event_id,event_type,occurred_at,payload_json,received_at FROM learning_events WHERE owner_id = ? AND sequence > ? ORDER BY sequence LIMIT ?';

export async function appendEvents(db: EventDatabase, ownerId: string, events: LearningEvent[]) {
  if (events.length === 0) {
    return { version: limits.version, acknowledgedIds: [] };
  }
  const receivedAt = new Date().toISOString();
  const statement = db.prepare(INSERT_EVENT_SQL);
  try {
    await db.batch(
      events.map(event =>
        statement.bind(ownerId, event.id, event.type, event.occurredAt, canonicalJson(event.payload), receivedAt),
      ),
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes('EVENT_ID_CONFLICT')) throw new ApiError(409, 'EVENT_ID_CONFLICT');
    throw new ApiError(503, 'STORAGE_UNAVAILABLE');
  }
  return { version: limits.version, acknowledgedIds: [...new Set(events.map(event => event.id))] };
}
export async function readEvents(db: EventDatabase, ownerId: string, after: number) {
  const { results } = await db.prepare(READ_EVENTS_SQL).bind(ownerId, after, limits.pageSize + 1).all<EventRow>();
  const hasMore = results.length > limits.pageSize;
  const rows = hasMore ? results.slice(0, limits.pageSize) : results;
  return {
    version: limits.version,
    events: rows.map(row => ({ id: row.event_id, type: row.event_type, occurredAt: row.occurred_at,
      payload: JSON.parse(row.payload_json) as Record<string, unknown>, cursor: row.sequence, receivedAt: row.received_at })),
    nextCursor: rows.at(-1)?.sequence ?? after,
    hasMore,
  };
}
