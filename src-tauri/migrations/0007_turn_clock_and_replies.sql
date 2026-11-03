-- Extend PR19's actor-safe schema; never replace either historical 0005 or 0006.
-- Null timestamps identify pre-upgrade turns whose world time was not captured.
ALTER TABLE npc_threads ADD COLUMN profile_version TEXT;
ALTER TABLE npc_turns ADD COLUMN world_timestamp TEXT;
ALTER TABLE npc_turns ADD COLUMN reply_to TEXT REFERENCES npc_turns(turn_id);
CREATE UNIQUE INDEX npc_turns_one_reply ON npc_turns(reply_to) WHERE reply_to IS NOT NULL;
CREATE TRIGGER npc_turn_reply_scope BEFORE INSERT ON npc_turns
WHEN NEW.reply_to IS NOT NULL
BEGIN
    SELECT CASE WHEN NEW.actor_kind='PLAYER' OR NOT EXISTS
        (SELECT 1 FROM npc_turns p WHERE p.turn_id=NEW.reply_to
         AND p.actor_kind='PLAYER' AND p.thread_id=NEW.thread_id)
        THEN RAISE(ABORT,'Reply scope mismatch') END;
END;
UPDATE database_metadata SET value='7' WHERE key='schema_version';
