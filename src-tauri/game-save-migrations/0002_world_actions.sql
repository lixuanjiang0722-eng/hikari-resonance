ALTER TABLE game_state ADD COLUMN revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0);
ALTER TABLE game_plans ADD COLUMN completed_at TEXT;
ALTER TABLE game_events ADD COLUMN request_json TEXT;
ALTER TABLE game_events ADD COLUMN label TEXT;
ALTER TABLE game_events ADD COLUMN start_time TEXT;
ALTER TABLE game_events ADD COLUMN cost_minor INTEGER CHECK (cost_minor >= 0);

CREATE TABLE game_pending_events (
    save_id TEXT NOT NULL REFERENCES game_saves(id),
    id TEXT NOT NULL,
    due_at_epoch INTEGER NOT NULL,
    label TEXT NOT NULL,
    resolved_at TEXT,
    PRIMARY KEY (save_id, id)
);
CREATE INDEX game_pending_due ON game_pending_events(save_id, due_at_epoch) WHERE resolved_at IS NULL;

UPDATE game_saves SET version = 2 WHERE version = 1 AND profile_version = '2.0.0' AND character_id = 'player_hikari';
