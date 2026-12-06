use super::*;
use crate::database::Database;

const FIRST: &str = "00000000-0000-4000-8000-000000000001";
const SECOND: &str = "00000000-0000-4000-8000-000000000002";

#[tokio::test]
async fn initializes_only_opening_state_and_pending_plans() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("game.sqlite3"))
        .await
        .unwrap();
    store.create(FIRST, "第一档", None).await.unwrap();
    let overview = store.overview().await.unwrap();
    let game = overview.active.unwrap();
    assert_eq!(overview.slots[0].location_id, game.state.location_id);
    assert_eq!(overview.slots[0].location_name, game.state.location_name);
    assert_eq!(game.character_name, "白川光");
    assert_eq!(game.age, 18);
    assert_eq!(game.state.world_time, "2025-09-05T09:00:00+08:00");
    assert_eq!(game.state.timezone, "Asia/Shanghai");
    assert_ne!(game.system_time, game.state.world_time);
    assert_eq!(game.state.location_id, "campus_gate");
    assert_eq!(game.state.weather, "cloudy");
    assert_eq!(game.state.dorm_id, "campus_room207");
    assert_eq!(game.state.awakening, "not_awakened");
    assert_eq!(game.state.wallet_minor, 240_000);
    assert_eq!(game.items.len(), 7);
    assert_eq!(game.todos, ["新生报到", "宿舍入住"]);
    let count: i64 =
        sqlx::query_scalar("SELECT count(*) FROM game_plans WHERE kind IN ('allowance', 'course')")
            .fetch_one(&store.0)
            .await
            .unwrap();
    assert_eq!(count, 11);
    let events: i64 = sqlx::query_scalar("SELECT count(*) FROM game_events")
        .fetch_one(&store.0)
        .await
        .unwrap();
    assert_eq!(events, 0);
}

#[tokio::test]
async fn retries_switches_restarts_and_reopens_without_overwriting() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("game.sqlite3");
    let store = GameSaves::open(&path).await.unwrap();
    let (first, retry) = tokio::join!(
        store.create(FIRST, "原档", None),
        store.create(FIRST, "原档", None)
    );
    first.unwrap();
    retry.unwrap();
    sqlx::query("UPDATE game_state SET wallet_minor = 123, world_time = '2026-07-22T00:00:00+08:00' WHERE save_id = ?")
        .bind(FIRST).execute(&store.0).await.unwrap();
    store.create(SECOND, "重新开始", Some(FIRST)).await.unwrap();
    assert!(store.save(FIRST).await.is_err());
    store.create(FIRST, "原档", None).await.unwrap();
    assert!(store.create(FIRST, "覆盖", None).await.is_err());
    assert_eq!(
        store
            .overview()
            .await
            .unwrap()
            .active
            .unwrap()
            .state
            .wallet_minor,
        240_000
    );
    store.load(FIRST).await.unwrap();
    store.save(FIRST).await.unwrap();
    let before = store.overview().await.unwrap();
    store.0.close().await;
    let reopened = GameSaves::open(&path).await.unwrap();
    let overview = reopened.overview().await.unwrap();
    assert_eq!(overview.slots.len(), 2);
    assert_eq!(overview.slots[0].saved_at, before.slots[0].saved_at);
    let active = overview.active.unwrap();
    assert_eq!(active.id, FIRST);
    assert_eq!(active.items.len(), 7);
    assert_eq!(active.age, 19);
    assert_eq!(active.state.wallet_minor, 123);
    reopened.delete(FIRST).await.unwrap();
    assert!(reopened.overview().await.unwrap().active.is_none());
    assert!(reopened.load(FIRST).await.is_err());
    assert!(reopened.create(FIRST, "原档", None).await.is_err());
    reopened.load(SECOND).await.unwrap();
}

#[tokio::test]
async fn rolls_back_all_rows_when_initializing_items_fails() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("game.sqlite3"))
        .await
        .unwrap();
    store.create(FIRST, "保留原档", None).await.unwrap();
    sqlx::query(
        "CREATE TRIGGER fail_second_item BEFORE INSERT ON game_items
        WHEN NEW.id = 'item_horn_case' BEGIN SELECT RAISE(ABORT, 'fixture failure'); END",
    )
    .execute(&store.0)
    .await
    .unwrap();
    assert!(store.create(SECOND, "失败档", None).await.is_err());
    let overview = store.overview().await.unwrap();
    assert_eq!(overview.slots.len(), 1);
    assert_eq!(overview.active.unwrap().id, FIRST);
    let partial: i64 = sqlx::query_scalar("SELECT count(*) FROM game_items WHERE save_id = ?")
        .bind(SECOND)
        .fetch_one(&store.0)
        .await
        .unwrap();
    assert_eq!(partial, 0);
}

#[tokio::test]
async fn preserves_existing_database_and_rejects_future_slot_versions() {
    let dir = tempfile::tempdir().unwrap();
    let legacy_path = dir.path().join("hikari-resonance.sqlite3");
    let legacy = Database::open(legacy_path.clone()).await.unwrap();
    sqlx::query("CREATE TABLE legacy_sentinel (value TEXT)")
        .execute(legacy.pool())
        .await
        .unwrap();
    sqlx::query("INSERT INTO legacy_sentinel VALUES ('preserved')")
        .execute(legacy.pool())
        .await
        .unwrap();
    legacy.close().await;
    let before = std::fs::read(&legacy_path).unwrap();
    let store = GameSaves::open(&dir.path().join("hikari-game-saves.sqlite3"))
        .await
        .unwrap();
    store.create(FIRST, "未来版本", None).await.unwrap();
    sqlx::query("UPDATE game_saves SET version = 3 WHERE id = ?")
        .bind(FIRST)
        .execute(&store.0)
        .await
        .unwrap();
    let overview = store.overview().await.unwrap();
    assert_eq!(overview.slots[0].version, 3);
    assert!(overview.active.is_none());
    assert!(store.load(FIRST).await.is_err());
    assert!(store.delete(FIRST).await.is_err());
    assert_eq!(std::fs::read(legacy_path).unwrap(), before);
}
