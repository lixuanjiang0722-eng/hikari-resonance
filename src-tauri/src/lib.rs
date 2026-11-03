mod canon;
mod chat;
mod commands;
mod database;
mod repositories;
mod world;

use chrono::Utc;
use database::Database;
use tauri::Manager;
use world::WorldEngine;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let database_path = app.path().app_data_dir()?.join("hikari-resonance.sqlite3");
            let database = tauri::async_runtime::block_on(Database::open(database_path))?;
            let world_engine = WorldEngine::load_default();
            tauri::async_runtime::block_on(world_engine.initialize(&database, Utc::now()))?;
            app.manage(database);
            app.manage(world_engine);
            app.manage(chat::ChatService::from_env());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            chat::list_messages,
            chat::create_message,
            chat::get_chat_clock,
            commands::get_app_settings,
            commands::update_app_settings,
            commands::get_world_snapshot,
            commands::get_world_status,
            commands::append_world_event,
            commands::record_reality_event,
            commands::list_player_reality_records,
            commands::list_reality_tasks,
            commands::create_reality_task,
            commands::complete_reality_task,
            commands::list_approved_npcs,
            commands::create_npc_thread,
            commands::append_player_npc_turn,
            commands::list_visible_npc_turns
        ])
        .run(tauri::generate_context!())
        .expect("error while running Hikari Resonance");
}
