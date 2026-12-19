BEGIN IMMEDIATE;
CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data))
);
CREATE TABLE audit (
  seq INTEGER PRIMARY KEY,
  at TEXT NOT NULL,
  report_id TEXT NOT NULL REFERENCES reports(id),
  event TEXT NOT NULL,
  actor TEXT NOT NULL,
  detail TEXT NOT NULL CHECK (json_valid(detail))
);
CREATE INDEX by_report ON audit(report_id,seq);
PRAGMA user_version=1;
COMMIT;
