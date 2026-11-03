//! Run SQLx migration checks against an EXPLICIT disposable rehearsal copy, never a user save.
//!
//! Example:
//! cargo run --locked --manifest-path src-tauri/Cargo.toml --example rehearse_migrations -- \
//!   --rehearsal-copy "D:\\private\\formal.rehearsal.sqlite3"
//!
//! The tool refuses filenames without ".rehearsal.sqlite3" and never creates a DB.
//! It reports only table counts/integrity, not private row values.

use sqlx::{
    migrate::Migrator,
    sqlite::{SqliteConnectOptions, SqlitePoolOptions},
    SqlitePool,
};
use std::{error::Error, io, path::PathBuf};

static MIGRATOR: Migrator = sqlx::migrate!("./migrations");

fn invalid(message: &str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidInput, message)
}

async fn count_if_present(pool: &SqlitePool, table: &str) -> Result<Option<i64>, sqlx::Error> {
    let present: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name = ?",
    )
    .bind(table)
    .fetch_one(pool)
    .await?;
    if present == 0 {
        return Ok(None);
    }
    // Known built-in identifiers only, not SQL from outside this executable.
    let count_sql = format!("SELECT COUNT(*) FROM {table}");
    sqlx::query_scalar(&count_sql).fetch_one(pool).await.map(Some)
}

async fn run() -> Result<(), Box<dyn Error>> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.len() != 2 || args[0] != "--rehearsal-copy" {
        return Err(invalid("Use --rehearsal-copy path/to/name.rehearsal.sqlite3").into());
    }
    let path = PathBuf::from(&args[1]);
    if !path.is_file()
        || !path.file_name().and_then(|name| name.to_str())
            .is_some_and(|name| name.ends_with(".rehearsal.sqlite3"))
    {
        return Err(invalid("Refusing a missing file or non-rehearsal SQLite path").into());
    }

    let options = SqliteConnectOptions::new()
        .filename(&path)
        .create_if_missing(false)
        .foreign_keys(true);
    let pool = SqlitePoolOptions::new().max_connections(1).connect_with(options).await?;
    let original_world: String = sqlx::query_scalar(
        "SELECT value FROM database_metadata WHERE key = 'active_world_id'",
    ).fetch_one(&pool).await?;
    let tables = [
        "worlds", "world_events", "reality_records", "reality_tasks", "app_settings",
        "world_clock_state", "character_messages",
    ];
    let mut before = Vec::new();
    for table in tables {
        before.push((table, count_if_present(&pool, table).await?));
    }
    MIGRATOR.run(&pool).await?;
    for (table, previous) in before {
        let after = count_if_present(&pool, table).await?;
        if let Some(previous) = previous {
            if after != Some(previous) {
                return Err(invalid("Migration changed the count of a preexisting table").into());
            }
        }
        println!(
            "table={} before={} after={}",
            table,
            previous.map_or("absent".to_owned(), |x| x.to_string()),
            after.map_or("absent".to_owned(), |x| x.to_string()),
        );
    }
    let current_world: String = sqlx::query_scalar(
        "SELECT value FROM database_metadata WHERE key = 'active_world_id'",
    ).fetch_one(&pool).await?;
    if current_world != original_world {
        return Err(invalid("Migration unexpectedly changed active world identity").into());
    }
    for table in ["approved_npcs", "npc_threads", "npc_turns"] {
        if count_if_present(&pool, table).await? != Some(0) {
            return Err(invalid("Rehearsal unexpectedly seeded an NPC or conversation").into());
        }
    }
    let integrity: String = sqlx::query_scalar("PRAGMA integrity_check")
        .fetch_one(&pool).await?;
    let foreign_key_violations = sqlx::query("PRAGMA foreign_key_check")
        .fetch_all(&pool).await?;
    if integrity != "ok" || !foreign_key_violations.is_empty() {
        return Err(invalid("Rehearsal copy failed integrity or foreign-key checks").into());
    }
    let applied: Vec<i64> = sqlx::query_scalar(
        "SELECT version FROM _sqlx_migrations WHERE success=1 ORDER BY version",
    )
    .fetch_all(&pool).await?;
    println!("migrations={applied:?}; integrity=ok; fk_violations=0");
    println!("REHEARSAL ONLY: no real app-data file was accessed.");
    pool.close().await;
    Ok(())
}

fn main() {
    if let Err(error) = tauri::async_runtime::block_on(run()) {
        eprintln!("Copy-only migration rehearsal failed: {error}");
        std::process::exit(1);
    }
}
