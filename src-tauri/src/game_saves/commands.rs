use super::{practice::PracticeLog, GameSaves, SaveOverview};
use tauri::State;

#[tauri::command]
pub(crate) async fn list_game_saves(store: State<'_, GameSaves>) -> Result<SaveOverview, String> {
    store.overview().await.map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) async fn create_game_save(
    store: State<'_, GameSaves>,
    id: String,
    name: String,
    restart_from: Option<String>,
) -> Result<(), String> {
    store
        .create(&id, &name, restart_from.as_deref())
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) async fn load_game_save(store: State<'_, GameSaves>, id: String) -> Result<(), String> {
    store.load(&id).await.map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) async fn checkpoint_game_save(
    store: State<'_, GameSaves>,
    id: String,
) -> Result<(), String> {
    store.save(&id).await.map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) async fn delete_game_save(
    store: State<'_, GameSaves>,
    id: String,
    confirmed: bool,
) -> Result<(), String> {
    if !confirmed {
        return Err("请先确认删除".into());
    }
    store.delete(&id).await.map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) async fn perform_game_action(
    store: State<'_, GameSaves>,
    id: String,
    request: String,
    revision: i64,
    action: super::actions::Action,
) -> Result<(), String> {
    store
        .perform(&id, &request, revision, action)
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) async fn get_game_practice_log(
    store: State<'_, GameSaves>,
) -> Result<Option<PracticeLog>, String> {
    store
        .practice_log()
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) async fn room_interaction(
    store: State<'_, GameSaves>,
    id: String,
    request: String,
    revision: i64,
    mode: super::social::Mode,
    text: String,
) -> Result<(), String> {
    store.interact(&id, &request, revision, mode, &text).await
}
