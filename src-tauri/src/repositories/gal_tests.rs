use super::*;
use sqlx::{migrate::Migrator, sqlite::SqliteConnectOptions, sqlite::SqlitePoolOptions};

async fn test_database() -> (tempfile::TempDir, Database) {
    let directory = tempfile::tempdir().expect("create isolated database dir");
    let database = Database::open(directory.path().join("fixture.sqlite3"))
        .await
        .expect("open isolated database");
    (directory, database)
}

async fn insert_fixture_npc(database: &Database, npc_id: &str) {
    let world_id = SqliteRepository::new(database)
        .world_identity()
        .await
        .unwrap()
        .world_id;
    sqlx::query(
        "INSERT INTO approved_npcs(world_id, npc_id, display_name, canon_version, profile_json, approved_at, discovered_by_player) \
         VALUES (?, ?, 'Test-only NPC', 'test', '{}', '2026-11-03', 1)",
    )
    .bind(&world_id)
    .bind(npc_id)
    .execute(database.pool())
    .await
    .expect("insert synthetic NPC directly in test only");
}

#[tokio::test]
async fn empty_canon_does_not_spawn_a_fake_npc_or_chat() {
    let (_dir, database) = test_database().await;
    let repo = SqliteRepository::new(&database);
    assert!(repo.approved_npcs().await.unwrap().is_empty());
    assert!(repo.create_npc_thread("npc_not_approved").await.is_err());
    assert!(repo.create_npc_thread("hikari").await.is_err());
    assert!(repo.create_npc_thread("narrator").await.is_err());
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM npc_threads")
        .fetch_one(database.pool())
        .await
        .unwrap();
    assert_eq!(count, 0);
}

#[tokio::test]
async fn an_approved_but_undiscovered_npc_stays_invisible_and_uncontactable() {
    let (_dir, database) = test_database().await;
    let world_id = SqliteRepository::new(&database)
        .world_identity().await.unwrap().world_id;
    sqlx::query(
        "INSERT INTO approved_npcs(world_id,npc_id,display_name,canon_version,profile_json,approved_at) \\
         VALUES (?,'npc_hidden','Hidden NPC','test','{}','now')",
    )
    .bind(&world_id)
    .execute(database.pool())
    .await
    .unwrap();
    let repo = SqliteRepository::new(&database);
    assert!(repo.approved_npcs().await.unwrap().is_empty());
    assert!(repo.create_npc_thread("npc_hidden").await.is_err());
    sqlx::query(
        "UPDATE approved_npcs SET discovered_by_player = 1 \\
         WHERE world_id = ? AND npc_id = 'npc_hidden'",
    )
    .bind(&world_id)
    .execute(database.pool())
    .await
    .unwrap();
    assert_eq!(repo.approved_npcs().await.unwrap().len(), 1);
    assert!(repo.create_npc_thread("npc_hidden").await.is_ok());
}

#[tokio::test]
async fn player_turns_are_attributed_to_human_hikari_and_retries_are_idempotent() {
    let (_dir, database) = test_database().await;
    insert_fixture_npc(&database, "npc_test_001").await;
    let repo = SqliteRepository::new(&database);
    let thread = repo.create_npc_thread("npc_test_001").await.unwrap();
    let first = repo.append_player_turn(&thread.thread_id, "request_one", "你好")
        .await
        .unwrap();
    let retry = repo.append_player_turn(&thread.thread_id, "request_one", "你好")
        .await
        .unwrap();
    assert_eq!(first, retry);
    assert_eq!(first.actor_kind, "PLAYER");
    assert_eq!(first.actor_id, "hikari");
    assert_eq!(first.origin, "human_input");
    assert!(repo.append_player_turn(&thread.thread_id, "request_one", "换了一句话")
        .await
        .is_err());
    assert!(repo.append_player_turn(&thread.thread_id, "request_two", "")
        .await
        .is_err());
    assert_eq!(repo.visible_npc_turns(&thread.thread_id).await.unwrap().len(), 1);
}

#[tokio::test]
async fn npc_cannot_impersonate_hikari_or_another_character() {
    let (_dir, database) = test_database().await;
    insert_fixture_npc(&database, "npc_test_001").await;
    let repo = SqliteRepository::new(&database);
    let thread = repo.create_npc_thread("npc_test_001").await.unwrap();
    assert!(repo.append_authorized_npc_turn(&thread.thread_id, "hikari", "是我")
        .await
        .is_err());
    assert!(repo.append_authorized_npc_turn(&thread.thread_id, "npc_other", "是我")
        .await
        .is_err());
    repo.append_authorized_npc_turn(&thread.thread_id, "npc_test_001", "我一会儿有课")
        .await
        .unwrap();
    let turns = repo.visible_npc_turns(&thread.thread_id).await.unwrap();
    assert_eq!(turns.len(), 1);
    assert_eq!(turns[0].actor_kind, "NPC");
    assert_eq!(turns[0].origin, "npc_model");
    assert_eq!(turns[0].actor_id, "npc_test_001");
}

#[tokio::test]
async fn sealed_turns_are_not_returned_by_player_view() {
    let (_dir, database) = test_database().await;
    insert_fixture_npc(&database, "npc_test_001").await;
    let repo = SqliteRepository::new(&database);
    let thread = repo.create_npc_thread("npc_test_001").await.unwrap();
    sqlx::query(
        "INSERT INTO npc_turns(turn_id,thread_id,actor_kind,actor_id,origin,content,visibility,created_at) \
         VALUES ('sealed-1',?,'NPC','npc_test_001','npc_model','private','SEALED','now')",
    )
    .bind(&thread.thread_id)
    .execute(database.pool())
    .await
    .unwrap();
    assert!(repo.visible_npc_turns(&thread.thread_id).await.unwrap().is_empty());
}

#[tokio::test]
async fn conversations_are_isolated_by_current_world() {
    let (_dir, database) = test_database().await;
    insert_fixture_npc(&database, "npc_test_001").await;
    let repo = SqliteRepository::new(&database);
    let thread = repo.create_npc_thread("npc_test_001").await.unwrap();
    repo.append_player_turn(&thread.thread_id, "request_1", "world 1")
        .await
        .unwrap();
    sqlx::query(
        "INSERT INTO worlds(world_id,canon_version,created_at,updated_at) \
         VALUES ('world_two','0.1.0','now','now')",
    )
    .execute(database.pool())
    .await
    .unwrap();
    sqlx::query("UPDATE database_metadata SET value = 'world_two' WHERE key = 'active_world_id'")
        .execute(database.pool())
        .await
        .unwrap();
    assert!(repo.approved_npcs().await.unwrap().is_empty());
    assert!(repo.visible_npc_turns(&thread.thread_id).await.unwrap().is_empty());
    assert!(repo.append_player_turn(&thread.thread_id, "request_2", "world 2")
        .await
        .is_err());
}

#[tokio::test]
async fn sqlx_migration_preserves_pr11_legacy_chat_on_upgrade() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("upgraded.sqlite3");
    let old_migrations = directory.path().join("migrations-through-0005");
    std::fs::create_dir(&old_migrations).unwrap();
    for (name, sql) in [
        ("0001_initial.sql", include_str!("../../migrations/0001_initial.sql")),
        ("0002_world_clock.sql", include_str!("../../migrations/0002_world_clock.sql")),
        ("0003_reality_tasks.sql", include_str!("../../migrations/0003_reality_tasks.sql")),
        ("0004_app_settings.sql", include_str!("../../migrations/0004_app_settings.sql")),
        ("0005_character_messages.sql", include_str!("../../migrations/0005_character_messages.sql")),
    ] {
        std::fs::write(old_migrations.join(name), sql).unwrap();
    }
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(
            SqliteConnectOptions::new()
                .filename(&path)
                .create_if_missing(true)
                .foreign_keys(true),
        )
        .await
        .unwrap();
    Migrator::new(old_migrations.as_path())
        .await
        .unwrap()
        .run(&pool)
        .await
        .unwrap();
    let old_world: String = sqlx::query_scalar(
        "SELECT value FROM database_metadata WHERE key = 'active_world_id'",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    sqlx::query(
        "INSERT INTO character_messages(id,world_id,character_id,role,content,created_at,reply_to) \
         VALUES('old-player',?,'hikari','player','legacy test text','now',NULL)",
    )
    .bind(&old_world)
    .execute(&pool)
    .await
    .unwrap();
    sqlx::query(
        "INSERT INTO character_messages(id,world_id,character_id,role,content,created_at,reply_to) \
         VALUES('old-ai',?,'hikari','character','legacy misattributed output','now','old-player')",
    )
    .bind(&old_world)
    .execute(&pool)
    .await
    .unwrap();
    pool.close().await;

    let database = Database::open(path).await.expect("PR11 0005 must upgrade");
    let repo = SqliteRepository::new(&database);
    let legacy_rows: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM character_messages")
        .fetch_one(database.pool())
        .await
        .unwrap();
    let migration_count: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM _sqlx_migrations WHERE success = 1",
    )
    .fetch_one(database.pool())
    .await
    .unwrap();
    assert_eq!(legacy_rows, 2);
    assert_eq!(migration_count, 6);
    assert!(repo.approved_npcs().await.unwrap().is_empty());
    let new_rows: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM npc_turns")
        .fetch_one(database.pool())
        .await
        .unwrap();
    assert_eq!(new_rows, 0);
    database.migrate().await.expect("migration rerun must be idempotent");
}
