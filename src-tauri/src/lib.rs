mod canon;
mod commands;
mod database;
mod game_saves;
mod repositories;
mod world;

use chrono::Utc;
use database::Database;
use tauri::Manager;
use world::WorldEngine;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _, _| {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
    }));

    builder
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            let database_path = data_dir.join("hikari-resonance.sqlite3");
            let database = tauri::async_runtime::block_on(Database::open(database_path))?;
            let world_engine = WorldEngine::load_default();
            tauri::async_runtime::block_on(world_engine.initialize(&database, Utc::now()))?;
            let saves = tauri::async_runtime::block_on(game_saves::GameSaves::open(
                &data_dir.join("hikari-game-saves.sqlite3"),
            ))
            .map_err(|error| std::io::Error::other(error.to_string()))?;
            app.manage(saves);
            app.manage(database);
            app.manage(world_engine);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            game_saves::commands::room_interaction,
            game_saves::commands::list_game_saves,
            game_saves::commands::get_game_practice_log,
            game_saves::commands::perform_game_action,
            game_saves::commands::create_game_save,
            game_saves::commands::load_game_save,
            game_saves::commands::checkpoint_game_save,
            game_saves::commands::delete_game_save,
            commands::get_app_settings,
            commands::update_app_settings,
            commands::get_world_snapshot,
            commands::get_world_status,
            commands::append_world_event,
            commands::record_reality_event,
            commands::list_player_reality_records,
            commands::list_reality_tasks,
            commands::create_reality_task,
            commands::complete_reality_task
        ])
        .run(tauri::generate_context!())
        .expect("error while running Hikari Resonance");
}
