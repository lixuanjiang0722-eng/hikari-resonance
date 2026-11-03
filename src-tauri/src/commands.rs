use crate::{
    database::Database,
    repositories::{
        AppSettings, AppendEventResult, CreateTaskInput, PlayerRealityRecord, RealityRecordInput,
        RealityTask, SqliteRepository, TimelineEvent, UpdateAppSettingsInput, WorldSnapshot,
        ApprovedNpcSummary, NpcThread, VisibleNpcTurn,
    },
    world::{WorldEngine, WorldStatus},
};
use chrono::Utc;
use tauri::State;

type CommandResult<T> = Result<T, String>;

#[tauri::command]
pub async fn get_app_settings(database: State<'_, Database>) -> CommandResult<AppSettings> {
    SqliteRepository::new(&database)
        .get_app_settings()
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn update_app_settings(
    database: State<'_, Database>,
    input: UpdateAppSettingsInput,
) -> CommandResult<AppSettings> {
    SqliteRepository::new(&database)
        .update_app_settings(input)
        .await
        .map_err(|error| error.to_string())
}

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

#[tauri::command]
pub async fn list_reality_tasks(database: State<'_, Database>) -> CommandResult<Vec<RealityTask>> {
    SqliteRepository::new(&database)
        .list_reality_tasks()
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn create_reality_task(
    database: State<'_, Database>,
    input: CreateTaskInput,
) -> CommandResult<RealityTask> {
    SqliteRepository::new(&database)
        .create_reality_task(input)
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn complete_reality_task(
    database: State<'_, Database>,
    task_id: String,
) -> CommandResult<RealityTask> {
    SqliteRepository::new(&database)
        .complete_reality_task(&task_id)
        .await
        .map_err(|error| error.to_string())
}


// No Tauri command can insert approved NPC profiles or append NPC-model speech.
// Those operations require a separate approved canon loader / validated AI engine.
#[tauri::command]
pub async fn list_approved_npcs(database: State<'_, Database>) -> CommandResult<Vec<ApprovedNpcSummary>> {
    SqliteRepository::new(&database).approved_npcs().await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn create_npc_thread(
    database: State<'_, Database>,
    npc_id: String,
) -> CommandResult<NpcThread> {
    SqliteRepository::new(&database).create_npc_thread(&npc_id).await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn append_player_npc_turn(
    database: State<'_, Database>,
    thread_id: String,
    request_id: String,
    content: String,
) -> CommandResult<VisibleNpcTurn> {
    SqliteRepository::new(&database).append_player_turn(&thread_id, &request_id, &content).await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn list_visible_npc_turns(
    database: State<'_, Database>,
    thread_id: String,
) -> CommandResult<Vec<VisibleNpcTurn>> {
    SqliteRepository::new(&database).visible_npc_turns(&thread_id).await
        .map_err(|error| error.to_string())
}
