-- Task 005 vNext: player Hikari / independently authored NPC conversations.
-- The PR #11 0005_character_messages.sql remains byte-for-byte intact for SQLx checksum
-- compatibility. character_messages is legacy/misattributed data and is never imported.
-- No NPC, fictional history or first encounter is seeded by this migration.

CREATE TABLE approved_npcs (
    world_id TEXT NOT NULL REFERENCES worlds(world_id),
    npc_id TEXT NOT NULL CHECK(
        length(trim(npc_id)) BETWEEN 2 AND 100
        AND npc_id NOT IN ('hikari', 'narrator')
    ),
    display_name TEXT NOT NULL CHECK(length(trim(display_name)) BETWEEN 1 AND 120),
    canon_version TEXT NOT NULL CHECK(length(trim(canon_version)) > 0),
    profile_json TEXT NOT NULL CHECK(json_valid(profile_json)),
    approved_at TEXT NOT NULL,
    discovered_by_player INTEGER NOT NULL DEFAULT 0 CHECK(discovered_by_player IN (0, 1)),
    PRIMARY KEY(world_id, npc_id)
);

CREATE TABLE npc_threads (
    thread_id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(thread_id)) BETWEEN 1 AND 128),
    world_id TEXT NOT NULL,
    npc_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(world_id, npc_id) REFERENCES approved_npcs(world_id, npc_id)
);

CREATE INDEX idx_npc_threads_world_npc ON npc_threads(world_id, npc_id, created_at);

CREATE TABLE npc_turns (
    turn_id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(turn_id)) BETWEEN 1 AND 128),
    thread_id TEXT NOT NULL REFERENCES npc_threads(thread_id),
    actor_kind TEXT NOT NULL CHECK(actor_kind IN ('PLAYER', 'NPC', 'NARRATOR')),
    actor_id TEXT NOT NULL,
    origin TEXT NOT NULL CHECK(origin IN ('human_input', 'npc_model', 'world_engine')),
    content TEXT NOT NULL CHECK(length(trim(content)) BETWEEN 1 AND 4000),
    visibility TEXT NOT NULL CHECK(visibility IN ('PLAYER', 'DISCOVERED', 'SEALED', 'DEVELOPER_SECRET')),
    created_at TEXT NOT NULL,
    client_request_id TEXT,
    CHECK(
        (actor_kind = 'PLAYER' AND actor_id = 'hikari' AND origin = 'human_input'
         AND visibility = 'PLAYER' AND client_request_id IS NOT NULL)
        OR
        (actor_kind = 'NPC' AND actor_id NOT IN ('hikari', 'narrator')
         AND origin = 'npc_model' AND client_request_id IS NULL)
        OR
        (actor_kind = 'NARRATOR' AND actor_id = 'narrator'
         AND origin = 'world_engine' AND client_request_id IS NULL)
    ),
    UNIQUE(thread_id, client_request_id)
);

CREATE INDEX idx_npc_turns_thread_created ON npc_turns(thread_id, created_at, turn_id);

-- SQL CHECK cannot look up another table; trigger binds NPC speech to its approved thread.
CREATE TRIGGER npc_turns_match_thread_npc
BEFORE INSERT ON npc_turns
WHEN NEW.actor_kind = 'NPC'
BEGIN
    SELECT CASE
        WHEN (SELECT npc_id FROM npc_threads WHERE thread_id = NEW.thread_id)
                 IS NOT NEW.actor_id
        THEN RAISE(ABORT, 'NPC actor does not match the thread')
    END;
END;

-- Conversation histories are append-only to avoid silent retroactive world rewriting.
-- Future player-directed deletion/privacy flows must be explicit, audited operations.
CREATE TRIGGER npc_turns_no_implicit_rewrite
BEFORE UPDATE ON npc_turns
BEGIN
    SELECT RAISE(ABORT, 'NPC conversation history cannot be silently rewritten');
END;

UPDATE database_metadata SET value = '6' WHERE key = 'schema_version';
