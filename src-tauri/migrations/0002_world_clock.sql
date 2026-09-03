CREATE TABLE world_clock_state (
    world_id TEXT PRIMARY KEY NOT NULL REFERENCES worlds(world_id) ON DELETE CASCADE,
    canon_world_id TEXT NOT NULL,
    timezone_name TEXT NOT NULL,
    utc_offset_minutes INTEGER NOT NULL CHECK(utc_offset_minutes BETWEEN -840 AND 840),
    clock_mode TEXT NOT NULL CHECK(clock_mode IN ('RUNNING', 'PAUSED')),
    clock_rate REAL NOT NULL CHECK(clock_rate > 0),
    debug_time_shift_seconds INTEGER NOT NULL DEFAULT 0,
    anchor_system_timestamp TEXT NOT NULL,
    anchor_world_timestamp TEXT NOT NULL,
    previous_open_system_timestamp TEXT,
    last_open_system_timestamp TEXT NOT NULL,
    last_simulated_world_timestamp TEXT NOT NULL
);
