PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS schema_metadata (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS world_events (event_id TEXT PRIMARY KEY NOT NULL, device_id TEXT NOT NULL, occurred_at TEXT NOT NULL, recorded_at TEXT NOT NULL, origin TEXT NOT NULL, kind TEXT NOT NULL, schema_version INTEGER NOT NULL, payload_json TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_world_events_occurred_at ON world_events(occurred_at);
CREATE TABLE IF NOT EXISTS reality_records (record_id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('task','practice','study','calendar')), occurred_at TEXT NOT NULL, summary TEXT NOT NULL, visibility TEXT NOT NULL CHECK(visibility IN ('PLAYER','DISCOVERED','SEALED','DEVELOPER_SECRET')), created_event_id TEXT NOT NULL REFERENCES world_events(event_id));
