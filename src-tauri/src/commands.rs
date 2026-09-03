use crate::{
    database::Database,
    repositories::{
        AppendEventResult, PlayerRealityRecord, RealityRecordInput, SqliteRepository,
        TimelineEvent, WorldSnapshot,
    },
    world::{WorldEngine, WorldStatus},
};
use chrono::Utc;
use tauri::State;

type CommandResult<T> = Result<T, String>;

#[tauri::command]
pub async fn get_world_snapshot(database: State<'_, Database>) -> CommandResult<WorldSnapshot> {
    SqliteRepository::new(&database)
        .world_snapshot()
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn get_world_status(
    database: State<'_, Database>,
    world_engine: State<'_, WorldEngine>,
) -> CommandResult<WorldStatus> {
    world_engine
        .status(&database, Utc::now())
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn append_world_event(
    database: State<'_, Database>,
    event: TimelineEvent,
) -> CommandResult<AppendEventResult> {
    SqliteRepository::new(&database)
        .append_world_event(&event)
        .await
        .map(|applied| AppendEventResult { applied })
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn record_reality_event(
    database: State<'_, Database>,
    event: TimelineEvent,
    record: RealityRecordInput,
) -> CommandResult<AppendEventResult> {
    SqliteRepository::new(&database)
        .record_reality_event(&event, &record)
        .await
        .map(|applied| AppendEventResult { applied })
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn list_player_reality_records(
    database: State<'_, Database>,
) -> CommandResult<Vec<PlayerRealityRecord>> {
    SqliteRepository::new(&database)
        .player_reality_records()
        .await
        .map_err(|error| error.to_string())
}
