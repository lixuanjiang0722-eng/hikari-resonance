use super::*;
use crate::{database::Database, repositories::CreateTaskInput, world::WorldEngine};
use serde_json::json;
use sqlx::{migrate::Migrator, sqlite::SqliteConnectOptions, SqlitePool};
use tempfile::TempDir;

async fn test_database() -> (TempDir, Database) {
    let directory = tempfile::tempdir().unwrap();
    let database = Database::open(directory.path().join("settings.sqlite3"))
        .await
        .unwrap();
    (directory, database)
}

fn preferences() -> UpdateAppSettingsInput {
    serde_json::from_value(json!({
        "startupPage": "tasks", "timeFormat": "12h", "reduceMotion": true
    }))
    .unwrap()
}

fn assert_defaults(settings: &AppSettings) {
    assert_eq!(settings.startup_page, StartupPage::Home);
    assert_eq!(settings.time_format, TimeFormat::TwentyFourHour);
    assert!(!settings.reduce_motion);
    for value in [&settings.created_at, &settings.updated_at] {
        let parsed = DateTime::parse_from_rfc3339(value).expect("valid UTC timestamp");
        assert_eq!(parsed.offset().local_minus_utc(), 0);
        assert!(value.ends_with('Z'));
    }
}

#[tokio::test]
async fn new_database_contains_one_default_settings_row() {
    let (_directory, database) = test_database().await;
    let settings = SqliteRepository::new(&database)
        .get_app_settings()
        .await
        .unwrap();
    assert_defaults(&settings);
    assert_eq!(settings.created_at, settings.updated_at);
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM app_settings")
        .fetch_one(database.pool())
        .await
        .unwrap();
    assert_eq!(count, 1);
    let serialized = serde_json::to_value(settings).unwrap();
    assert_eq!(serialized["startupPage"], "home");
    assert_eq!(serialized["timeFormat"], "24h");
    assert_eq!(serialized["reduceMotion"], false);
    assert!(serialized.get("createdAt").is_some());
    assert!(serialized.get("updatedAt").is_some());
}

#[tokio::test]
async fn all_preferences_persist_across_reopen_with_authoritative_timestamps() {
    let (directory, database) = test_database().await;
    sqlx::query("UPDATE app_settings SET created_at = '2020-01-01T00:00:00.000Z', updated_at = '2020-01-01T00:00:00.000Z'")
        .execute(database.pool()).await.unwrap();
    let repository = SqliteRepository::new(&database);
    let original = repository.get_app_settings().await.unwrap();
    let saved = repository.update_app_settings(preferences()).await.unwrap();
    assert_eq!(saved.startup_page, StartupPage::Tasks);
    assert_eq!(saved.time_format, TimeFormat::TwelveHour);
    assert!(saved.reduce_motion);
    assert_eq!(saved.created_at, original.created_at);
    assert!(saved.updated_at > original.updated_at);
    assert_eq!(saved, repository.get_app_settings().await.unwrap());
    database.close().await;

    let reopened = Database::open(directory.path().join("settings.sqlite3"))
        .await
        .unwrap();
    assert_eq!(
        saved,
        SqliteRepository::new(&reopened)
            .get_app_settings()
            .await
            .unwrap()
    );
    reopened.migrate().await.unwrap();
    assert_eq!(
        saved,
        SqliteRepository::new(&reopened)
            .get_app_settings()
            .await
            .unwrap()
    );
}

#[tokio::test]
async fn rust_input_and_database_constraints_reject_invalid_writes() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    let before = repository.get_app_settings().await.unwrap();
    for invalid in [
        json!({ "startupPage": "calendar", "timeFormat": "24h", "reduceMotion": false }),
        json!({ "startupPage": "home", "timeFormat": "13h", "reduceMotion": false }),
        json!({ "startupPage": "home", "timeFormat": "24h", "reduceMotion": 1 }),
        json!({ "startupPage": "home", "timeFormat": "24h" }),
        json!({ "startupPage": "home", "timeFormat": "24h", "reduceMotion": false, "updatedAt": "spoofed" }),
    ] {
        assert!(serde_json::from_value::<UpdateAppSettingsInput>(invalid).is_err());
    }
    for invalid_sql in [
        "UPDATE app_settings SET startup_page = 'calendar'",
        "UPDATE app_settings SET time_format = '13h'",
        "UPDATE app_settings SET reduce_motion = 2",
        "UPDATE app_settings SET id = 'another-app'",
    ] {
        assert!(sqlx::query(invalid_sql)
            .execute(database.pool())
            .await
            .is_err());
    }
    assert_eq!(before, repository.get_app_settings().await.unwrap());
}

#[tokio::test]
async fn corrupt_preferences_fall_back_independently_without_rewriting_the_row() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    repository.update_app_settings(preferences()).await.unwrap();
    sqlx::query("PRAGMA ignore_check_constraints = ON")
        .execute(database.pool())
        .await
        .unwrap();
    sqlx::query("UPDATE app_settings SET startup_page = 'removed-page'")
        .execute(database.pool())
        .await
        .unwrap();
    let fallback = repository.get_app_settings().await.unwrap();
    assert_eq!(fallback.startup_page, StartupPage::Home);
    assert_eq!(fallback.time_format, TimeFormat::TwelveHour);
    assert!(fallback.reduce_motion);
    let stored: String = sqlx::query_scalar("SELECT startup_page FROM app_settings")
        .fetch_one(database.pool())
        .await
        .unwrap();
    assert_eq!(stored, "removed-page");

    sqlx::query("UPDATE app_settings SET startup_page = 'tasks', time_format = 'invalid', reduce_motion = 7, created_at = 'bad-date', updated_at = 'bad-date'")
        .execute(database.pool()).await.unwrap();
    let fallback = repository.get_app_settings().await.unwrap();
    assert_eq!(fallback.startup_page, StartupPage::Tasks);
    assert_eq!(fallback.time_format, TimeFormat::TwentyFourHour);
    assert!(!fallback.reduce_motion);
    assert!(DateTime::parse_from_rfc3339(&fallback.created_at).is_ok());
    assert_eq!(fallback.created_at, fallback.updated_at);
}

#[tokio::test]
async fn missing_singleton_is_created_safely_on_read_or_update() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    sqlx::query("DELETE FROM app_settings")
        .execute(database.pool())
        .await
        .unwrap();
    let (first, second) =
        tokio::join!(repository.get_app_settings(), repository.get_app_settings());
    let first = first.unwrap();
    assert_defaults(&first);
    assert_eq!(first, second.unwrap());
    sqlx::query("DELETE FROM app_settings")
        .execute(database.pool())
        .await
        .unwrap();
    let saved = repository.update_app_settings(preferences()).await.unwrap();
    assert_eq!(saved.startup_page, StartupPage::Tasks);
    assert_eq!(saved, repository.get_app_settings().await.unwrap());
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM app_settings")
        .fetch_one(database.pool())
        .await
        .unwrap();
    assert_eq!(count, 1);
}

#[tokio::test]
async fn failed_settings_write_leaves_all_persisted_fields_unchanged() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    let before = repository.get_app_settings().await.unwrap();
    sqlx::query("CREATE TRIGGER reject_settings AFTER UPDATE ON app_settings BEGIN SELECT RAISE(ABORT, 'test write failure'); END")
        .execute(database.pool()).await.unwrap();
    assert!(repository.update_app_settings(preferences()).await.is_err());
    assert_eq!(before, repository.get_app_settings().await.unwrap());
    sqlx::query("DROP TRIGGER reject_settings")
        .execute(database.pool())
        .await
        .unwrap();
    assert_eq!(
        repository
            .update_app_settings(preferences())
            .await
            .unwrap()
            .startup_page,
        StartupPage::Tasks
    );
}

#[tokio::test]
async fn settings_do_not_mutate_world_clock_tasks_or_reality_facts() {
    let (_directory, database) = test_database().await;
    WorldEngine::load_default()
        .initialize(&database, Utc::now())
        .await
        .unwrap();
    let repository = SqliteRepository::new(&database);
    let task_input: CreateTaskInput =
        serde_json::from_value(json!({ "title": "Existing task" })).unwrap();
    repository.create_reality_task(task_input).await.unwrap();
    let world = repository.world_identity().await.unwrap();
    let clock = repository.world_clock().await.unwrap();
    let tasks = repository.list_reality_tasks().await.unwrap();
    let records = repository.player_reality_records().await.unwrap();
    let events: Vec<(String, String, String)> =
        sqlx::query_as("SELECT event_id, kind, payload_json FROM world_events ORDER BY event_id")
            .fetch_all(database.pool())
            .await
            .unwrap();
    repository.get_app_settings().await.unwrap();
    repository.update_app_settings(preferences()).await.unwrap();
    assert_eq!(world, repository.world_identity().await.unwrap());
    assert_eq!(clock, repository.world_clock().await.unwrap());
    assert_eq!(tasks, repository.list_reality_tasks().await.unwrap());
    assert_eq!(records, repository.player_reality_records().await.unwrap());
    let after: Vec<(String, String, String)> =
        sqlx::query_as("SELECT event_id, kind, payload_json FROM world_events ORDER BY event_id")
            .fetch_all(database.pool())
            .await
            .unwrap();
    assert_eq!(events, after);
}

#[tokio::test]
async fn migrations_one_through_four_upgrade_without_losing_task_data() {
    let directory = tempfile::tempdir().unwrap();
    let migration_directory = directory.path().join("old_migrations");
    std::fs::create_dir(&migration_directory).unwrap();
    let path = directory.path().join("upgrade.sqlite3");
    let pool = SqlitePool::connect_with(
        SqliteConnectOptions::new()
            .filename(&path)
            .create_if_missing(true)
            .foreign_keys(true),
    )
    .await
    .unwrap();
    for (index, (name, contents)) in [
        (
            "0001_initial.sql",
            include_str!("../../migrations/0001_initial.sql"),
        ),
        (
            "0002_world_clock.sql",
            include_str!("../../migrations/0002_world_clock.sql"),
        ),
        (
            "0003_reality_tasks.sql",
            include_str!("../../migrations/0003_reality_tasks.sql"),
        ),
    ]
    .into_iter()
    .enumerate()
    {
        std::fs::write(migration_directory.join(name), contents).unwrap();
        Migrator::new(migration_directory.as_path())
            .await
            .unwrap()
            .run(&pool)
            .await
            .unwrap();
        let count: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM _sqlx_migrations WHERE success = 1")
                .fetch_one(&pool)
                .await
                .unwrap();
        assert_eq!(count, index as i64 + 1);
    }
    let world: (String, String) = sqlx::query_as("SELECT world_id, canon_version FROM worlds")
        .fetch_one(&pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO reality_tasks(id, world_id, title, status, priority, category, created_at, updated_at, completed_at) VALUES ('task_existing', ?, 'Existing Task 004 data', 'completed', 'high', 'study', '2026-09-01T00:00:00.000Z', '2026-09-02T00:00:00.000Z', '2026-09-02T00:00:00.000Z')")
        .bind(&world.0).execute(&pool).await.unwrap();
    sqlx::query("INSERT INTO world_events(event_id, world_id, device_id, occurred_at, recorded_at, applied_at, origin, kind, schema_version, payload_json) VALUES ('event_existing', ?, 'test_device', '2026-09-01', '2026-09-01', '2026-09-01', 'test', 'reality-task-created', 1, '{}')")
        .bind(&world.0).execute(&pool).await.unwrap();
    sqlx::query("INSERT INTO reality_records(record_id, world_id, kind, occurred_at, summary, visibility, created_event_id) VALUES ('record_existing', ?, 'task', '2026-09-01', 'Existing task fact', 'PLAYER', 'event_existing')")
        .bind(&world.0).execute(&pool).await.unwrap();
    let tasks: Vec<crate::repositories::RealityTask> =
        sqlx::query_as("SELECT * FROM reality_tasks")
            .fetch_all(&pool)
            .await
            .unwrap();
    pool.close().await;

    let upgraded = Database::open(path).await.unwrap();
    let repository = SqliteRepository::new(&upgraded);
    assert_defaults(&repository.get_app_settings().await.unwrap());
    let identity = repository.world_identity().await.unwrap();
    assert_eq!((identity.world_id, identity.canon_version), world);
    assert_eq!(repository.list_reality_tasks().await.unwrap(), tasks);
    let records = repository.player_reality_records().await.unwrap();
    assert_eq!(records.len(), 1);
    assert_eq!(
        serde_json::to_value(&records[0]).unwrap()["summary"],
        "Existing task fact"
    );
    let versions: Vec<i64> = sqlx::query_scalar(
        "SELECT version FROM _sqlx_migrations WHERE success = 1 ORDER BY version",
    )
    .fetch_all(upgraded.pool())
    .await
    .unwrap();
    assert_eq!(versions, vec![1, 2, 3, 4, 5, 6, 7]);
    let schema: String =
        sqlx::query_scalar("SELECT value FROM database_metadata WHERE key = 'schema_version'")
            .fetch_one(upgraded.pool())
            .await
            .unwrap();
    assert_eq!(schema, "7");
    upgraded.migrate().await.unwrap();
    assert_eq!(repository.list_reality_tasks().await.unwrap(), tasks);
}
