mod commands;
mod database;
mod repositories;

use database::Database;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let database_path = app
                .path()
                .app_data_dir()?
                .join("hikari-resonance.sqlite3");
            let database = tauri::async_runtime::block_on(Database::open(database_path))?;
            app.manage(database);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_world_snapshot,
            commands::append_world_event,
            commands::record_reality_event,
            commands::list_player_reality_records
        ])
        .run(tauri::generate_context!())
        .expect("error while running Hikari Resonance");
}

