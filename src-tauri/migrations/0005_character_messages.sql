CREATE TABLE character_messages (
    id TEXT PRIMARY KEY NOT NULL,
    world_id TEXT NOT NULL REFERENCES worlds(world_id),
    character_id TEXT NOT NULL CHECK(character_id = 'hikari'),
    role TEXT NOT NULL CHECK(role IN ('player', 'character')),
    content TEXT NOT NULL CHECK(length(trim(content)) > 0),
    created_at TEXT NOT NULL,
    reply_to TEXT UNIQUE REFERENCES character_messages(id),
    CHECK((role = 'player' AND reply_to IS NULL) OR
          (role = 'character' AND reply_to IS NOT NULL))
);
CREATE INDEX idx_character_messages_world ON character_messages(world_id, character_id);
UPDATE database_metadata SET value = '5' WHERE key = 'schema_version';
