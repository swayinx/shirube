CREATE TABLE learning_events (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
  received_at TEXT NOT NULL,
  UNIQUE (owner_id, event_id)
);
CREATE INDEX learning_events_owner_sequence ON learning_events(owner_id, sequence);
-- The check and insert share the database transaction, including concurrent requests.
CREATE TRIGGER learning_events_conflict BEFORE INSERT ON learning_events
WHEN EXISTS (
  SELECT 1 FROM learning_events WHERE owner_id = NEW.owner_id AND event_id = NEW.event_id
  AND (event_type != NEW.event_type OR occurred_at != NEW.occurred_at OR payload_json != NEW.payload_json)
)
BEGIN
  SELECT RAISE(ABORT, 'EVENT_ID_CONFLICT');
END;
CREATE TRIGGER learning_events_no_update BEFORE UPDATE ON learning_events
BEGIN
  SELECT RAISE(ABORT, 'IMMUTABLE_EVENT');
END;
