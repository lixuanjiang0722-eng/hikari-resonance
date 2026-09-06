CREATE TABLE reality_tasks (
    id TEXT PRIMARY KEY NOT NULL,
    world_id TEXT NOT NULL REFERENCES worlds(world_id),
    title TEXT NOT NULL CHECK(length(trim(title)) > 0),
    description TEXT,
    status TEXT NOT NULL CHECK(status IN ('pending', 'completed', 'archived')),
    priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high')),
    category TEXT NOT NULL CHECK(category IN ('practice', 'study', 'life', 'finance', 'health', 'other')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    completed_at TEXT,
    CHECK(status != 'pending' OR completed_at IS NULL),
    CHECK(status != 'completed' OR completed_at IS NOT NULL)
);

CREATE INDEX idx_reality_tasks_world_created_at
    ON reality_tasks(world_id, created_at DESC, id);

INSERT OR IGNORE INTO database_metadata(key, value)
VALUES ('device_id', 'device_' || lower(hex(randomblob(16))));

UPDATE database_metadata SET value = '3' WHERE key = 'schema_version';
