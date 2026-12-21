CREATE TABLE mock_attempts (
  attempt_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  exam_id TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  run_mode TEXT NOT NULL CHECK (run_mode IN ('strict_exam', 'guided_practice')),
  evaluation_mode TEXT NOT NULL CHECK (evaluation_mode IN ('scaled_exam', 'diagnostic_sample')),
  started_at TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  score_total INTEGER,
  passed INTEGER CHECK (passed IS NULL OR passed IN (0, 1)),
  report_json TEXT NOT NULL CHECK (json_valid(report_json)),
  error_tags_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(error_tags_json)),
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, attempt_id)
);
CREATE INDEX mock_attempts_owner_completed ON mock_attempts(owner_id, completed_at DESC);
