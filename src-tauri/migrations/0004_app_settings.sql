CREATE TABLE app_settings (
    id TEXT PRIMARY KEY NOT NULL CHECK(id = 'app'),
    startup_page TEXT NOT NULL CHECK(startup_page IN ('home', 'tasks')),
    time_format TEXT NOT NULL CHECK(time_format IN ('24h', '12h')),
    reduce_motion INTEGER NOT NULL CHECK(reduce_motion IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

INSERT INTO app_settings(id, startup_page, time_format, reduce_motion, created_at, updated_at)
VALUES ('app', 'home', '24h', 0,
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

UPDATE database_metadata SET value = '4' WHERE key = 'schema_version';
