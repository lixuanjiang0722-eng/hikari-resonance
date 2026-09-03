CREATE TABLE IF NOT EXISTS database_metadata (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS worlds (
    world_id TEXT PRIMARY KEY NOT NULL,
    canon_version TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS world_events (
    event_id TEXT PRIMARY KEY NOT NULL,
    world_id TEXT NOT NULL REFERENCES worlds(world_id),
    device_id TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    recorded_at TEXT NOT NULL,
    applied_at TEXT NOT NULL,
    origin TEXT NOT NULL,
    kind TEXT NOT NULL,
    schema_version INTEGER NOT NULL,
    payload_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_world_events_world_occurred_at
    ON world_events(world_id, occurred_at);

CREATE TABLE IF NOT EXISTS reality_records (
    record_id TEXT PRIMARY KEY NOT NULL,
    world_id TEXT NOT NULL REFERENCES worlds(world_id),
    kind TEXT NOT NULL CHECK(kind IN ('task', 'practice', 'study', 'calendar')),
    occurred_at TEXT NOT NULL,
    summary TEXT NOT NULL,
    visibility TEXT NOT NULL CHECK(visibility IN ('PLAYER', 'DISCOVERED', 'SEALED', 'DEVELOPER_SECRET')),
    created_event_id TEXT NOT NULL UNIQUE REFERENCES world_events(event_id)
);

CREATE INDEX IF NOT EXISTS idx_reality_records_player_view
    ON reality_records(world_id, occurred_at)
    WHERE visibility IN ('PLAYER', 'DISCOVERED');

INSERT OR IGNORE INTO database_metadata(key, value) VALUES
    ('application_id', 'hikari-resonance'),
    ('database_format_version', '1'),
    ('schema_version', '1'),
    ('created_at', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO worlds(world_id, canon_version, created_at, updated_at)
SELECT
    'world_' || lower(hex(randomblob(16))),
    '0.1.0',
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM worlds);

INSERT OR IGNORE INTO database_metadata(key, value)
SELECT 'active_world_id', world_id
FROM worlds
ORDER BY created_at, world_id
LIMIT 1;

