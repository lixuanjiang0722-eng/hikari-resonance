CREATE TABLE game_saves (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    version INTEGER NOT NULL CHECK (version > 0),
    profile_version TEXT NOT NULL,
    opening_id TEXT NOT NULL,
    character_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    restarted_from TEXT REFERENCES game_saves(id),
    deleted_at TEXT
);

CREATE TABLE game_state (
    save_id TEXT PRIMARY KEY NOT NULL REFERENCES game_saves(id),
    world_time TEXT NOT NULL,
    timezone TEXT NOT NULL,
    location_id TEXT NOT NULL,
    location_name TEXT NOT NULL,
    weather TEXT NOT NULL,
    dorm_id TEXT NOT NULL,
    awakening TEXT NOT NULL,
    wallet_minor INTEGER NOT NULL CHECK (wallet_minor >= 0),
    currency TEXT NOT NULL
);

CREATE TABLE game_items (
    save_id TEXT NOT NULL REFERENCES game_saves(id),
    id TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (save_id, id)
);

CREATE TABLE game_plans (
    save_id TEXT NOT NULL REFERENCES game_saves(id),
    id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('todo', 'allowance', 'course')),
    details_json TEXT NOT NULL CHECK (json_valid(details_json)),
    PRIMARY KEY (save_id, id)
);

CREATE TABLE game_events (
    save_id TEXT NOT NULL REFERENCES game_saves(id),
    id TEXT NOT NULL,
    world_time TEXT NOT NULL,
    kind TEXT NOT NULL,
    PRIMARY KEY (save_id, id)
);

CREATE TABLE active_game (
    singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
    save_id TEXT REFERENCES game_saves(id)
);
INSERT INTO active_game VALUES (1, NULL);
