-- AI answers people reported from the app. Only the reported text, never who sent it.
CREATE TABLE IF NOT EXISTS ai_reports (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL,
  reason TEXT NOT NULL,
  answer TEXT NOT NULL,
  note TEXT NOT NULL
);
