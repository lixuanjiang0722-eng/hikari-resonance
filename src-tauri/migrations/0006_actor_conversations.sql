-- 0005 is preserved byte-for-byte for PR11 saves. Legacy rows are never reattributed.
CREATE TABLE npc_conversations (
    id TEXT PRIMARY KEY NOT NULL,
    world_id TEXT NOT NULL REFERENCES worlds(world_id),
    npc_id TEXT NOT NULL CHECK(npc_id NOT IN ('hikari', 'narrator') AND length(npc_id) > 0),
    profile_version TEXT NOT NULL,
    UNIQUE(world_id, npc_id, profile_version)
);
CREATE TABLE actor_turns (
    id TEXT PRIMARY KEY NOT NULL,
    conversation_id TEXT NOT NULL REFERENCES npc_conversations(id),
    actor_id TEXT NOT NULL,
    actor_kind TEXT NOT NULL CHECK(actor_kind IN ('player','npc','narrator')),
    origin TEXT NOT NULL,
    content TEXT NOT NULL CHECK(length(trim(content)) BETWEEN 1 AND 16000),
    created_at TEXT NOT NULL,
    world_timestamp TEXT NOT NULL,
    reply_to TEXT UNIQUE REFERENCES actor_turns(id),
    CHECK((actor_kind='player' AND actor_id='hikari' AND origin='human_input' AND reply_to IS NULL)
       OR (actor_kind='npc' AND actor_id NOT IN ('hikari','narrator') AND origin='npc_model' AND reply_to IS NOT NULL)
       OR (actor_kind='narrator' AND actor_id='narrator' AND origin='world_engine' AND reply_to IS NOT NULL))
);
CREATE TRIGGER actor_turn_scope BEFORE INSERT ON actor_turns BEGIN
    SELECT CASE WHEN NEW.actor_kind='npc' AND NEW.actor_id !=
        (SELECT npc_id FROM npc_conversations WHERE id=NEW.conversation_id)
        THEN RAISE(ABORT,'NPC identity mismatch') END;
    SELECT CASE WHEN NEW.reply_to IS NOT NULL AND NOT EXISTS
        (SELECT 1 FROM actor_turns p WHERE p.id=NEW.reply_to AND p.actor_kind='player' AND p.conversation_id=NEW.conversation_id)
        THEN RAISE(ABORT,'Reply scope mismatch') END;
END;
CREATE INDEX actor_turns_conversation ON actor_turns(conversation_id, created_at);
UPDATE database_metadata SET value='6' WHERE key='schema_version';
