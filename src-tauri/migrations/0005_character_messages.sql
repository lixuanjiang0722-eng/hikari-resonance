CREATE TABLE conversation_messages (
    id TEXT PRIMARY KEY NOT NULL,
    character_id TEXT NOT NULL CHECK(character_id = 'hikari'),
    role TEXT NOT NULL CHECK(role IN ('player', 'character')),
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX idx_conversation_messages_character_time
    ON conversation_messages(character_id, created_at, id);

UPDATE database_metadata SET value = '5' WHERE key = 'schema_version';
