use super::*;
use crate::database::Database;
use serde_json::json;
use sqlx::{migrate::Migrator, sqlite::SqliteConnectOptions, SqlitePool};
use tempfile::TempDir;

async fn test_database() -> (TempDir, Database) {
    let directory = tempfile::tempdir().expect("create test directory");
    let database = Database::open(directory.path().join("tasks.sqlite3"))
        .await
        .expect("open database");
    (directory, database)
}

fn input(title: &str) -> CreateTaskInput {
    serde_json::from_value(json!({ "title": title })).expect("valid input")
}

#[tokio::test]
async fn tasks_and_completion_persist_after_reopen() {
    let (directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    assert!(repository.list_reality_tasks().await.unwrap().is_empty());

    let pending = repository
        .create_reality_task(input("Read a chapter"))
        .await
        .unwrap();
    assert!(pending.id.starts_with("task_"));
    assert_eq!(pending.status, TaskStatus::Pending);
    assert_eq!(pending.priority, TaskPriority::Medium);
    assert_eq!(pending.category, TaskCategory::Other);
    assert_eq!(pending.description, None);
    assert_eq!(pending.created_at, pending.updated_at);
    assert_eq!(pending.completed_at, None);
    chrono::DateTime::parse_from_rfc3339(&pending.created_at).expect("real UTC timestamp");

    let created = repository
        .create_reality_task(
            serde_json::from_value(json!({
                "title": "  练习长音  ", "description": "  十分钟  ",
                "priority": "high", "category": "practice"
            }))
            .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(created.title, "练习长音");
    assert_eq!(created.description.as_deref(), Some("十分钟"));
    assert_eq!(created.priority, TaskPriority::High);
    assert_eq!(created.category, TaskCategory::Practice);
    let completed = repository.complete_reality_task(&created.id).await.unwrap();
    assert_eq!(completed.status, TaskStatus::Completed);
    assert_eq!(
        completed.completed_at.as_deref(),
        Some(completed.updated_at.as_str())
    );
    assert_eq!(completed.created_at, created.created_at);
    assert!(completed.updated_at >= completed.created_at);
    database.close().await;

    let reopened = Database::open(directory.path().join("tasks.sqlite3"))
        .await
        .unwrap();
    let repository = SqliteRepository::new(&reopened);
    let tasks = repository.list_reality_tasks().await.unwrap();
    assert_eq!(tasks.len(), 2);
    assert!(tasks.contains(&pending));
    assert!(tasks.contains(&completed));
    let serialized = serde_json::to_value(completed).unwrap();
    assert!(serialized.get("createdAt").is_some());
    assert!(serialized.get("updatedAt").is_some());
    assert!(serialized.get("completedAt").is_some());
    assert_eq!(serialized["status"], "completed");
    let records = repository.player_reality_records().await.unwrap();
    assert_eq!(records.len(), 3);
    assert!(records
        .iter()
        .all(|record| record.visibility == super::super::Visibility::Player));
}

#[tokio::test]
async fn validation_rejects_empty_titles_and_invalid_or_client_owned_fields() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    for title in ["", " \t\n", "\u{3000}"] {
        assert!(matches!(
            repository.create_reality_task(input(title)).await,
            Err(DatabaseError::InvalidTask(_))
        ));
    }
    for invalid in [
        json!({}),
        json!({ "title": "Task", "priority": "urgent" }),
        json!({ "title": "Task", "category": "reward" }),
        json!({ "title": "Task", "status": "completed" }),
        json!({ "title": "Task", "id": "spoofed" }),
        json!({ "title": "Task", "createdAt": "2000-01-01" }),
    ] {
        assert!(serde_json::from_value::<CreateTaskInput>(invalid).is_err());
    }
    assert!(repository.list_reality_tasks().await.unwrap().is_empty());
    assert!(repository
        .player_reality_records()
        .await
        .unwrap()
        .is_empty());
    assert!(repository.complete_reality_task("missing").await.is_err());
}

#[tokio::test]
async fn repeated_and_concurrent_completion_records_one_fact() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    let task = repository
        .create_reality_task(input("Study"))
        .await
        .unwrap();
    let (first, second) = tokio::join!(
        repository.complete_reality_task(&task.id),
        repository.complete_reality_task(&task.id)
    );
    let completed = first.unwrap();
    assert_eq!(completed, second.unwrap());
    assert_eq!(
        completed,
        repository.complete_reality_task(&task.id).await.unwrap()
    );
    let rows: Vec<(String, String, String)> =
        sqlx::query_as("SELECT kind, payload_json, device_id FROM world_events ORDER BY kind")
            .fetch_all(database.pool())
            .await
            .unwrap();
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0].0, "reality-task-completed");
    assert_eq!(rows[1].0, "reality-task-created");
    assert_eq!(rows[0].2, rows[1].2);
    assert!(rows[0].2.starts_with("device_"));
    let payload: serde_json::Value = serde_json::from_str(&rows[0].1).unwrap();
    assert_eq!(
        payload,
        json!({ "task": completed, "visibility": "PLAYER" })
    );
    assert_eq!(repository.player_reality_records().await.unwrap().len(), 2);
}

#[tokio::test]
async fn tasks_are_scoped_to_the_active_world() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    let original_world = repository.world_identity().await.unwrap().world_id;
    let original = repository
        .create_reality_task(input("Private task"))
        .await
        .unwrap();
    sqlx::query("INSERT INTO worlds(world_id, canon_version, created_at, updated_at) VALUES ('world_other', '0.1.0', '2026-09-06', '2026-09-06')")
        .execute(database.pool()).await.unwrap();
    sqlx::query("UPDATE database_metadata SET value = 'world_other' WHERE key = 'active_world_id'")
        .execute(database.pool())
        .await
        .unwrap();
    assert!(repository.list_reality_tasks().await.unwrap().is_empty());
    assert!(repository
        .complete_reality_task(&original.id)
        .await
        .is_err());
    let other = repository
        .create_reality_task(input("Other task"))
        .await
        .unwrap();
    assert_eq!(repository.list_reality_tasks().await.unwrap(), vec![other]);
    sqlx::query("UPDATE database_metadata SET value = ? WHERE key = 'active_world_id'")
        .bind(original_world)
        .execute(database.pool())
        .await
        .unwrap();
    assert_eq!(
        repository.list_reality_tasks().await.unwrap(),
        vec![original]
    );
    assert_eq!(repository.player_reality_records().await.unwrap().len(), 1);
}

#[tokio::test]
async fn task_state_and_event_roll_back_if_fact_recording_fails() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    let task = repository
        .create_reality_task(input("Existing task"))
        .await
        .unwrap();
    sqlx::query("CREATE TRIGGER reject_task_records BEFORE INSERT ON reality_records BEGIN SELECT RAISE(ABORT, 'test failure'); END")
        .execute(database.pool()).await.unwrap();
    assert!(repository
        .create_reality_task(input("Failed creation"))
        .await
        .is_err());
    assert!(repository.complete_reality_task(&task.id).await.is_err());
    assert_eq!(repository.list_reality_tasks().await.unwrap(), vec![task]);
    let event_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM world_events")
        .fetch_one(database.pool())
        .await
        .unwrap();
    assert_eq!(event_count, 1);
    assert_eq!(repository.player_reality_records().await.unwrap().len(), 1);
}

#[tokio::test]
async fn archived_tasks_are_readable_but_cannot_be_completed() {
    let (_directory, database) = test_database().await;
    let repository = SqliteRepository::new(&database);
    let task = repository
        .create_reality_task(input("Archived task"))
        .await
        .unwrap();
    sqlx::query("UPDATE reality_tasks SET status = 'archived' WHERE id = ?")
        .bind(&task.id)
        .execute(database.pool())
        .await
        .unwrap();
    assert_eq!(
        repository.list_reality_tasks().await.unwrap()[0].status,
        TaskStatus::Archived
    );
    assert!(repository.complete_reality_task(&task.id).await.is_err());
    assert_eq!(repository.player_reality_records().await.unwrap().len(), 1);
}

#[tokio::test]
async fn migration_upgrades_existing_database_without_losing_reality_data() {
    let directory = tempfile::tempdir().unwrap();
    let migrations = directory.path().join("old_migrations");
    std::fs::create_dir(&migrations).unwrap();
    for (name, contents) in [
        (
            "0001_initial.sql",
            include_str!("../../migrations/0001_initial.sql"),
        ),
        (
            "0002_world_clock.sql",
            include_str!("../../migrations/0002_world_clock.sql"),
        ),
    ] {
        std::fs::write(migrations.join(name), contents).unwrap();
    }
    let path = directory.path().join("upgrade.sqlite3");
    let old_pool = SqlitePool::connect_with(
        SqliteConnectOptions::new()
            .filename(&path)
            .create_if_missing(true),
    )
    .await
    .unwrap();
    Migrator::new(migrations.as_path())
        .await
        .unwrap()
        .run(&old_pool)
        .await
        .unwrap();
    let old_world: String =
        sqlx::query_scalar("SELECT value FROM database_metadata WHERE key = 'active_world_id'")
            .fetch_one(&old_pool)
            .await
            .unwrap();
    sqlx::query("INSERT INTO world_events(event_id, world_id, device_id, occurred_at, recorded_at, applied_at, origin, kind, schema_version, payload_json) VALUES ('existing_event', ?, 'old_device', '2026-09-05', '2026-09-05', '2026-09-05', 'test', 'reality-recorded', 1, '{}')")
        .bind(&old_world).execute(&old_pool).await.unwrap();
    sqlx::query("INSERT INTO reality_records(record_id, world_id, kind, occurred_at, summary, visibility, created_event_id) VALUES ('existing_record', ?, 'study', '2026-09-05', 'Existing study log', 'PLAYER', 'existing_event')")
        .bind(&old_world).execute(&old_pool).await.unwrap();
    old_pool.close().await;

    let upgraded = Database::open(path).await.unwrap();
    let repository = SqliteRepository::new(&upgraded);
    assert_eq!(
        repository.world_identity().await.unwrap().world_id,
        old_world
    );
    assert_eq!(
        repository.player_reality_records().await.unwrap()[0].summary,
        "Existing study log"
    );
    assert!(repository.list_reality_tasks().await.unwrap().is_empty());
    repository
        .create_reality_task(input("First task after upgrade"))
        .await
        .unwrap();
    upgraded.migrate().await.unwrap();
    assert_eq!(repository.list_reality_tasks().await.unwrap().len(), 1);
    let schema: String =
        sqlx::query_scalar("SELECT value FROM database_metadata WHERE key = 'schema_version'")
            .fetch_one(upgraded.pool())
            .await
            .unwrap();
    assert_eq!(schema, "3");
}
