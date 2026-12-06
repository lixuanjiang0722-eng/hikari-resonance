use super::{actions::Action, GameSaves, OpeningGoal};
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};

const SLOT: &str = "77777777-7777-4777-8777-777777777777";
const OTHER: &str = "77777777-7777-4777-8777-777777777778";

fn walk(target: &str) -> Action {
    Action::Move(target.into())
}

#[tokio::test]
async fn campus_playthrough_persists_and_retries_do_not_reapply() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("saves.sqlite3");
    let store = GameSaves::open(&path).await.unwrap();
    store.create(SLOT, "开局", None).await.unwrap();
    let opening = store.overview().await.unwrap().active.unwrap();
    assert_eq!(opening.opening_goal, Some(OpeningGoal::Register));
    assert!(!opening.opening_progress.registered);
    assert!(!opening.opening_progress.housed);
    assert!(store
        .perform(SLOT, "teleport", 0, walk("campus_room207"))
        .await
        .is_err());
    assert!(store
        .perform(SLOT, "wrong-place", 0, Action::Register)
        .await
        .is_err());

    for (i, action) in [
        walk("campus_practice"),
        walk("campus_gate"),
        walk("campus_registration"),
        Action::Register,
        walk("campus_gate"),
        walk("campus_canteen"),
    ]
    .into_iter()
    .enumerate()
    {
        store
            .perform(SLOT, &format!("event-{i}"), i as i64, action)
            .await
            .unwrap();
    }
    let (first, repeat) = tokio::join!(
        store.perform(SLOT, "meal", 6, Action::Meal),
        store.perform(SLOT, "meal", 6, Action::Meal),
    );
    first.unwrap();
    repeat.unwrap();
    assert!(store.perform(SLOT, "meal", 6, Action::Look).await.is_err());
    assert!(store.perform(SLOT, "stale", 6, Action::Meal).await.is_err());
    store
        .perform(SLOT, "dorm", 7, walk("campus_dorm"))
        .await
        .unwrap();
    let before = store.overview().await.unwrap().active.unwrap();
    assert_eq!(before.revision, 8);
    assert_eq!(before.state.world_time, "2025-09-05T10:23:00+08:00");
    assert_eq!(before.state.wallet_minor, 238_500);
    assert_eq!(before.todos, ["宿舍入住"]);
    assert_eq!(before.opening_goal, Some(OpeningGoal::CheckIn));
    assert!(before.opening_progress.registered);
    assert!(!before.opening_progress.housed);
    assert_eq!(before.items.len(), 7);
    assert!(store
        .perform(SLOT, "blocked", 8, walk("campus_dorm_floor2"))
        .await
        .is_err());
    let (first, repeat) = tokio::join!(
        store.perform(SLOT, "check-in", 8, Action::CheckIn),
        store.perform(SLOT, "check-in", 8, Action::CheckIn),
    );
    first.unwrap();
    repeat.unwrap();
    store
        .perform(SLOT, "stairs", 9, walk("campus_dorm_floor2"))
        .await
        .unwrap();
    store
        .perform(SLOT, "room", 10, walk("campus_room207"))
        .await
        .unwrap();
    store.perform(SLOT, "rest", 11, Action::Rest).await.unwrap();
    store.create(OTHER, "第二档", None).await.unwrap();
    let other = store.overview().await.unwrap().active.unwrap();
    assert_eq!(other.state.world_time, "2025-09-05T09:00:00+08:00");
    assert!(other.events.is_empty());
    assert_eq!(other.items.len(), 7);
    assert!(store
        .perform(SLOT, "inactive", 12, Action::Look)
        .await
        .is_err());
    store.load(SLOT).await.unwrap();
    store.0.close().await;

    let store = GameSaves::open(&path).await.unwrap();
    let resumed = store.overview().await.unwrap().active.unwrap();
    assert_eq!(resumed.id, SLOT);
    assert_eq!(resumed.state.location_id, "campus_room207");
    assert_eq!(resumed.state.world_time, "2025-09-05T18:38:00+08:00");
    assert_eq!(resumed.events.len(), 12);
    assert!(resumed.todos.is_empty());
    assert_eq!(resumed.opening_goal, None);
    assert!(resumed.opening_progress.registered);
    assert!(resumed.opening_progress.housed);
    assert_eq!(
        resumed
            .items
            .iter()
            .filter(|item| item.id == "item_room207_key")
            .count(),
        1
    );
    store
        .perform(SLOT, "after-reopen", resumed.revision, Action::Look)
        .await
        .unwrap();
    for (i, action) in [
        walk("campus_dorm_floor2"),
        walk("campus_dorm"),
        walk("campus_canteen"),
        walk("campus_gate"),
        walk("campus_practice"),
        Action::Practice,
    ]
    .into_iter()
    .enumerate()
    {
        store
            .perform(SLOT, &format!("practice-route-{i}"), 13 + i as i64, action)
            .await
            .unwrap();
    }
    let practiced = store.overview().await.unwrap().active.unwrap();
    assert_eq!(practiced.state.world_time, "2025-09-05T19:50:00+08:00");
    assert_eq!(practiced.state.wallet_minor, 238_500);
    store
        .perform(SLOT, "practice-route-5", 18, Action::Practice)
        .await
        .unwrap();
    let log = serde_json::to_value(store.practice_log().await.unwrap().unwrap()).unwrap();
    assert_eq!(log["sessionCount"], 1);
    assert_eq!(log["totalSeconds"], 2700);
    assert_eq!(log["sessions"][0]["startedAt"], "2025-09-05T19:05:00+08:00");
    assert_eq!(log["sessions"][0]["endedAt"], "2025-09-05T19:50:00+08:00");
    store.load(OTHER).await.unwrap();
    let other_log = serde_json::to_value(store.practice_log().await.unwrap().unwrap()).unwrap();
    assert_eq!(other_log["sessionCount"], 0);
    store.load(SLOT).await.unwrap();
    store.0.close().await;
    let reopened = GameSaves::open(&path).await.unwrap();
    let restored = serde_json::to_value(reopened.practice_log().await.unwrap().unwrap()).unwrap();
    assert_eq!(restored, log);
}

#[tokio::test]
async fn local_calendar_and_pending_decision_boundaries() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("saves.sqlite3"))
        .await
        .unwrap();
    store.create(SLOT, "日期", None).await.unwrap();
    for (i, (start, end, age)) in [
        ("2026-07-21T23:50:00+08:00", "2026-07-22T00:20:00+08:00", 19),
        ("2026-07-31T23:50:00+08:00", "2026-08-01T00:20:00+08:00", 19),
    ]
    .into_iter()
    .enumerate()
    {
        sqlx::query("UPDATE game_state SET world_time = ? WHERE save_id = ?")
            .bind(start)
            .bind(SLOT)
            .execute(&store.0)
            .await
            .unwrap();
        store
            .perform(SLOT, &format!("date-{i}"), i as i64, Action::Wait)
            .await
            .unwrap();
        let game = store.overview().await.unwrap().active.unwrap();
        assert_eq!(game.state.world_time, end);
        assert_eq!(game.age, age);
    }
    assert!(store
        .perform(SLOT, "closed", 2, walk("campus_registration"))
        .await
        .is_err());
    let due = chrono::DateTime::parse_from_rfc3339("2026-08-01T00:20:45+08:00")
        .unwrap()
        .timestamp();
    sqlx::query("INSERT INTO game_pending_events (save_id,id,due_at_epoch,label) VALUES (?, 'fixture', ?, '等待玩家决定')")
        .bind(SLOT).bind(due).execute(&store.0).await.unwrap();
    store
        .perform(SLOT, "approach", 2, Action::Wait)
        .await
        .unwrap();
    assert!(store
        .perform(SLOT, "bypass", 3, Action::Wait)
        .await
        .is_err());
    store
        .perform(SLOT, "observe", 3, Action::Look)
        .await
        .unwrap();
    let game = store.overview().await.unwrap().active.unwrap();
    assert_eq!(game.state.world_time, "2026-08-01T00:20:45+08:00");
    assert!(game.pending.is_some());
    assert_eq!(game.events.len(), 5);
}

#[tokio::test]
async fn event_insert_failure_rolls_back_every_action_write() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("saves.sqlite3"))
        .await
        .unwrap();
    store.create(SLOT, "回滚", None).await.unwrap();
    store
        .perform(SLOT, "move", 0, walk("campus_canteen"))
        .await
        .unwrap();
    sqlx::query(
        "CREATE TRIGGER reject_event BEFORE INSERT ON game_events WHEN NEW.id = 'fails'
        BEGIN SELECT RAISE(ABORT, 'fixture failure'); END",
    )
    .execute(&store.0)
    .await
    .unwrap();
    assert!(store.perform(SLOT, "fails", 1, Action::Meal).await.is_err());
    let after = store.overview().await.unwrap().active.unwrap();
    assert_eq!(after.state.wallet_minor, 240_000);
    assert_eq!(after.state.world_time, "2025-09-05T09:07:00+08:00");
    assert_eq!(after.revision, 1);
    assert_eq!(after.events.len(), 1);
}

#[tokio::test]
async fn existing_v1_migration_checksum_and_slot_state_are_preserved() {
    let dir = tempfile::tempdir().unwrap();
    let migrations = tempfile::tempdir().unwrap();
    let path = dir.path().join("legacy-v1.sqlite3");
    std::fs::write(
        migrations.path().join("0001_game_saves.sql"),
        include_bytes!("../../game-save-migrations/0001_game_saves.sql"),
    )
    .unwrap();
    let pool = SqlitePoolOptions::new()
        .connect_with(
            SqliteConnectOptions::new()
                .filename(&path)
                .create_if_missing(true),
        )
        .await
        .unwrap();
    sqlx::migrate::Migrator::new(migrations.path())
        .await
        .unwrap()
        .run(&pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO game_saves (id,name,version,profile_version,opening_id,character_id,created_at,saved_at)
        VALUES (?, '旧档', 1, '2.0.0', 'opening_20250905_gate_v1', 'player_hikari', 'a', 'b')")
        .bind(SLOT).execute(&pool).await.unwrap();
    sqlx::query(
        "INSERT INTO game_state VALUES (?, '2025-09-06T13:00:00+08:00', 'Asia/Shanghai',
        'campus_gate', '学院正门', 'cloudy', 'campus_room207', 'not_awakened', 137, 'SGY')",
    )
    .bind(SLOT)
    .execute(&pool)
    .await
    .unwrap();
    sqlx::query("UPDATE active_game SET save_id = ?")
        .bind(SLOT)
        .execute(&pool)
        .await
        .unwrap();
    pool.close().await;
    let store = GameSaves::open(&path).await.unwrap();
    let game = store.overview().await.unwrap().active.unwrap();
    assert_eq!(game.state.world_time, "2025-09-06T13:00:00+08:00");
    assert_eq!(game.state.wallet_minor, 137);
    assert_eq!(game.revision, 0);
    store
        .perform(SLOT, "first-after-upgrade", 0, Action::Wait)
        .await
        .unwrap();
}

#[tokio::test]
async fn recurring_allowance_is_atomic_once_per_game_month_and_isolated() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("saves.sqlite3");
    let store = GameSaves::open(&path).await.unwrap();
    store.create(SLOT, "生活费档", None).await.unwrap();
    for (index, (time, balance)) in [
        ("2025-08-31T23:50:00+08:00", 240_000),
        ("2025-09-30T23:50:00+08:00", 420_000),
        ("2025-10-31T23:50:00+08:00", 600_000),
    ]
    .into_iter()
    .enumerate()
    {
        sqlx::query("UPDATE game_state SET world_time = ? WHERE save_id = ?")
            .bind(time)
            .bind(SLOT)
            .execute(&store.0)
            .await
            .unwrap();
        let request = format!("cross-{index}");
        store
            .perform(SLOT, &request, index as i64, Action::Wait)
            .await
            .unwrap();
        store
            .perform(SLOT, &request, index as i64, Action::Wait)
            .await
            .unwrap();
        let game = store.overview().await.unwrap().active.unwrap();
        assert_eq!(game.state.wallet_minor, balance);
    }
    sqlx::query("UPDATE game_state SET world_time = '2025-11-30T23:50:00+08:00' WHERE save_id = ?")
        .bind(SLOT)
        .execute(&store.0)
        .await
        .unwrap();
    sqlx::query(
        "CREATE TRIGGER reject_late_action BEFORE INSERT ON game_events WHEN NEW.id = 'fail'
        BEGIN SELECT RAISE(ABORT, 'fixture failure'); END",
    )
    .execute(&store.0)
    .await
    .unwrap();
    assert!(store.perform(SLOT, "fail", 3, Action::Wait).await.is_err());
    let game = store.overview().await.unwrap().active.unwrap();
    assert_eq!(game.state.wallet_minor, 600_000);
    assert_eq!(game.state.world_time, "2025-11-30T23:50:00+08:00");
    assert_eq!(game.events.len(), 5);
    store.create(OTHER, "独立存档", None).await.unwrap();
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
    store.load(SLOT).await.unwrap();
    store.0.close().await;

    let reopened = GameSaves::open(&path).await.unwrap();
    let game = reopened.overview().await.unwrap().active.unwrap();
    assert_eq!(game.state.wallet_minor, 600_000);
    let entries: Vec<(String, String, i64)> = sqlx::query_as(
        "SELECT id, world_time, credit_minor FROM game_events WHERE save_id = ?
         AND kind = 'monthly_allowance' ORDER BY id",
    )
    .bind(SLOT)
    .fetch_all(&reopened.0)
    .await
    .unwrap();
    assert_eq!(
        entries,
        [
            (
                "allowance:2025-10".into(),
                "2025-10-01T00:00:00+08:00".into(),
                180_000
            ),
            (
                "allowance:2025-11".into(),
                "2025-11-01T00:00:00+08:00".into(),
                180_000
            ),
        ]
    );
}

#[tokio::test]
async fn long_wait_honors_player_decision_and_settles_allowance_once() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("saves.sqlite3");
    let store = GameSaves::open(&path).await.unwrap();
    store.create(SLOT, "等待档", None).await.unwrap();

    let opening = store.overview().await.unwrap().active.unwrap();
    let offered = serde_json::to_value(&opening.offers).unwrap();
    assert_eq!(offered[1]["seconds"], 1800);
    assert_eq!(offered[2]["seconds"], 7200);
    assert_eq!(offered[3]["seconds"], 86400);
    store
        .perform(SLOT, "wait-two-hours", 0, Action::WaitTwoHours)
        .await
        .unwrap();
    assert_eq!(
        store
            .overview()
            .await
            .unwrap()
            .active
            .unwrap()
            .state
            .world_time,
        "2025-09-05T11:00:00+08:00"
    );

    sqlx::query("UPDATE game_state SET world_time = '2025-09-30T23:50:00+08:00' WHERE save_id = ?")
        .bind(SLOT)
        .execute(&store.0)
        .await
        .unwrap();
    let due = chrono::DateTime::parse_from_rfc3339("2025-10-01T04:30:45+08:00")
        .unwrap()
        .timestamp();
    sqlx::query("INSERT INTO game_pending_events (save_id,id,due_at_epoch,label) VALUES (?, 'fixture', ?, '待决定')")
        .bind(SLOT).bind(due).execute(&store.0).await.unwrap();
    let game = store.overview().await.unwrap().active.unwrap();
    let offered = serde_json::to_value(&game.offers).unwrap();
    assert_eq!(offered[3]["seconds"], 4 * 3600 + 40 * 60 + 45);

    store
        .perform(SLOT, "long-wait", 1, Action::WaitOneDay)
        .await
        .unwrap();
    store
        .perform(SLOT, "long-wait", 1, Action::WaitOneDay)
        .await
        .unwrap();
    assert!(store
        .perform(SLOT, "cannot-skip", 2, Action::WaitOneDay)
        .await
        .is_err());
    let game = store.overview().await.unwrap().active.unwrap();
    assert_eq!(game.state.world_time, "2025-10-01T04:30:45+08:00");
    assert_eq!(game.state.wallet_minor, 420_000);
    assert_eq!(game.revision, 2);
    assert_eq!(game.events.len(), 3);
    assert!(game.pending.is_some());
}

#[tokio::test]
async fn campus_routes_respect_access_time_and_player_decisions() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("routes.sqlite3"))
        .await
        .unwrap();
    store.create(SLOT, "路线档", None).await.unwrap();

    let game = store.overview().await.unwrap().active.unwrap();
    let dorm = game
        .routes
        .iter()
        .find(|route| route.destination_id == "campus_dorm")
        .unwrap();
    assert_eq!(
        (dorm.seconds, dorm.first_offer_id.as_str()),
        (780, "move:campus_canteen")
    );
    assert!(!game
        .routes
        .iter()
        .any(|route| route.destination_id == "campus_room207"));
    assert!(game.events.is_empty());
    assert_eq!(game.revision, 0);

    let due = chrono::DateTime::parse_from_rfc3339("2025-09-05T09:10:00+08:00")
        .unwrap()
        .timestamp();
    sqlx::query("INSERT INTO game_pending_events (save_id,id,due_at_epoch,label) VALUES (?, 'fixture', ?, '待决定')")
        .bind(SLOT).bind(due).execute(&store.0).await.unwrap();
    let game = store.overview().await.unwrap().active.unwrap();
    assert!(game
        .routes
        .iter()
        .any(|route| route.destination_id == "campus_canteen"));
    assert!(!game
        .routes
        .iter()
        .any(|route| route.destination_id == "campus_dorm"));

    sqlx::query("DELETE FROM game_pending_events WHERE save_id = ?")
        .bind(SLOT)
        .execute(&store.0)
        .await
        .unwrap();
    sqlx::query("UPDATE game_state SET world_time = '2025-09-05T20:24:00+08:00' WHERE save_id = ?")
        .bind(SLOT)
        .execute(&store.0)
        .await
        .unwrap();
    let game = store.overview().await.unwrap().active.unwrap();
    assert!(!game
        .routes
        .iter()
        .any(|route| route.destination_id == "campus_canteen"));
    assert!(!game
        .routes
        .iter()
        .any(|route| route.destination_id == "campus_dorm"));
    assert!(game
        .routes
        .iter()
        .any(|route| route.destination_id == "campus_practice"));
}

#[tokio::test]
async fn academic_plan_uses_saved_courses_and_local_teaching_dates_without_writes() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("academic.sqlite3"))
        .await
        .unwrap();
    store.create(SLOT, "拟定课表", None).await.unwrap();

    let opening = store.overview().await.unwrap().active.unwrap();
    let plan = serde_json::to_value(opening.academic_plan).unwrap();
    assert_eq!(plan["today"], "2025-09-05");
    assert_eq!(plan["courses"].as_array().unwrap().len(), 10);
    assert_eq!(plan["next"]["date"], "2025-09-08");
    assert_eq!(plan["next"]["courseId"], "course_1");
    assert_eq!(plan["courses"][0]["locationName"], "乐理与和声教室");

    for (time, date, course) in [
        ("2025-09-08T01:00:00Z", "2025-09-08", "course_1"),
        ("2025-09-08T01:01:00Z", "2025-09-08", "course_2"),
        ("2025-09-12T08:00:00Z", "2025-09-15", "course_1"),
        ("2025-12-26T06:00:00Z", "2025-12-26", "course_10"),
    ] {
        sqlx::query("UPDATE game_state SET world_time = ? WHERE save_id = ?")
            .bind(time)
            .bind(SLOT)
            .execute(&store.0)
            .await
            .unwrap();
        let game = store.overview().await.unwrap().active.unwrap();
        let plan = serde_json::to_value(game.academic_plan).unwrap();
        assert_eq!(plan["next"]["date"], date);
        assert_eq!(plan["next"]["courseId"], course);
        assert!(game.events.is_empty());
        assert_eq!(game.revision, 0);
    }

    sqlx::query("UPDATE game_plans SET details_json = '{}' WHERE save_id = ? AND id = 'course_1'")
        .bind(SLOT)
        .execute(&store.0)
        .await
        .unwrap();
    sqlx::query("UPDATE game_state SET world_time = '2025-12-27T09:00:00+08:00' WHERE save_id = ?")
        .bind(SLOT)
        .execute(&store.0)
        .await
        .unwrap();
    let game = store.overview().await.unwrap().active.unwrap();
    let plan = serde_json::to_value(game.academic_plan).unwrap();
    assert!(plan["next"].is_null());
    assert_eq!(plan["unreadableCount"], 1);
    assert_eq!(plan["courses"].as_array().unwrap().len(), 9);
    assert!(game.events.is_empty());
}

#[tokio::test]
async fn first_dorm_meeting_requires_access_and_saves_the_players_choice_once() {
    use super::actions::KannaChoice;
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("dorm.sqlite3");
    let store = GameSaves::open(&path).await.unwrap();
    store.create(SLOT, "宿舍档", None).await.unwrap();
    let greeting = Action::MeetKanna(KannaChoice::AskAboutCharm);
    assert!(store
        .perform(SLOT, "wrong-location", 0, greeting.clone())
        .await
        .is_err());
    for (index, action) in [
        walk("campus_registration"),
        Action::Register,
        walk("campus_gate"),
        walk("campus_canteen"),
        walk("campus_dorm"),
        Action::CheckIn,
        walk("campus_dorm_floor2"),
        walk("campus_room207"),
    ]
    .into_iter()
    .enumerate()
    {
        store
            .perform(SLOT, &format!("dorm-step-{index}"), index as i64, action)
            .await
            .unwrap();
    }

    let before = store.overview().await.unwrap().active.unwrap();
    assert!(before.kanna_meeting.is_none());
    assert_eq!(before.state.world_time, "2025-09-05T09:55:00+08:00");
    store
        .perform(SLOT, "first-meeting", 8, greeting.clone())
        .await
        .unwrap();
    store
        .perform(SLOT, "first-meeting", 8, greeting.clone())
        .await
        .unwrap();
    assert!(store
        .perform(SLOT, "second-meeting", 9, greeting)
        .await
        .is_err());

    store.create(OTHER, "另一档", None).await.unwrap();
    assert!(store
        .overview()
        .await
        .unwrap()
        .active
        .unwrap()
        .kanna_meeting
        .is_none());
    store.load(SLOT).await.unwrap();
    store.0.close().await;

    let reopened = GameSaves::open(&path).await.unwrap();
    let saved = reopened.overview().await.unwrap().active.unwrap();
    let meeting = serde_json::to_value(saved.kanna_meeting).unwrap();
    assert_eq!(meeting["choice"], "ask_about_charm");
    assert_eq!(meeting["worldTime"], "2025-09-05T09:56:00+08:00");
    assert_eq!(saved.events.len(), 9);
}

#[tokio::test]
async fn campus_footpaths_make_a_walkable_loop_without_unlocking_residential_access() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("campus-loop.sqlite3"))
        .await
        .unwrap();
    store.create(SLOT, "校园环线", None).await.unwrap();
    store
        .perform(SLOT, "start", 0, walk("campus_practice"))
        .await
        .unwrap();

    let practice = store.overview().await.unwrap().active.unwrap();
    let library = practice
        .routes
        .iter()
        .find(|route| route.destination_id == "campus_library")
        .unwrap();
    assert_eq!(
        (library.seconds, library.first_offer_id.as_str()),
        (540, "move:campus_teaching")
    );
    assert!(store
        .perform(SLOT, "skip-teaching", 1, walk("campus_library"))
        .await
        .is_err());

    for (index, destination) in [
        "campus_teaching",
        "campus_library",
        "campus_student_center",
        "campus_canteen",
        "campus_gate",
    ]
    .into_iter()
    .enumerate()
    {
        store
            .perform(
                SLOT,
                &format!("loop-{index}"),
                index as i64 + 1,
                walk(destination),
            )
            .await
            .unwrap();
    }
    let returned = store.overview().await.unwrap().active.unwrap();
    assert_eq!(returned.state.location_id, "campus_gate");
    assert_eq!(returned.state.world_time, "2025-09-05T09:34:00+08:00");
    assert_eq!((returned.revision, returned.events.len()), (6, 6));
    assert!(!returned
        .routes
        .iter()
        .any(|route| route.destination_id == "campus_room207"));
}

#[tokio::test]
async fn longer_campus_route_can_reach_a_door_at_opening_time() {
    let dir = tempfile::tempdir().unwrap();
    let store = GameSaves::open(&dir.path().join("opening-loop.sqlite3"))
        .await
        .unwrap();
    store.create(SLOT, "开门环线", None).await.unwrap();
    sqlx::query("UPDATE game_state SET world_time = '2025-09-05T08:42:00+08:00' WHERE save_id = ?")
        .bind(SLOT)
        .execute(&store.0)
        .await
        .unwrap();

    assert!(store
        .perform(SLOT, "too-early", 0, walk("campus_student_center"))
        .await
        .is_err());
    let start = store.overview().await.unwrap().active.unwrap();
    let route = start
        .routes
        .iter()
        .find(|route| route.destination_id == "campus_student_center")
        .unwrap();
    assert_eq!(
        (route.seconds, route.first_offer_id.as_str()),
        (1080, "move:campus_teaching")
    );
    assert!(start.events.is_empty());

    for (index, destination) in ["campus_teaching", "campus_library", "campus_student_center"]
        .into_iter()
        .enumerate()
    {
        store
            .perform(
                SLOT,
                &format!("morning-{index}"),
                index as i64,
                walk(destination),
            )
            .await
            .unwrap();
    }
    let arrived = store.overview().await.unwrap().active.unwrap();
    assert_eq!(arrived.state.location_id, "campus_student_center");
    assert_eq!(arrived.state.world_time, "2025-09-05T09:00:00+08:00");
}

#[tokio::test]
async fn library_reading_respects_location_and_hours_and_records_a_free_session_once() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("library.sqlite3");
    let store = GameSaves::open(&path).await.unwrap();
    store.create(SLOT, "图书馆", None).await.unwrap();
    assert!(store
        .perform(SLOT, "wrong-place", 0, Action::ReadLibrary)
        .await
        .is_err());
    store
        .perform(SLOT, "teaching", 0, walk("campus_teaching"))
        .await
        .unwrap();
    store
        .perform(SLOT, "library", 1, walk("campus_library"))
        .await
        .unwrap();

    let at_library = store.overview().await.unwrap().active.unwrap();
    let offers = serde_json::to_value(&at_library.offers).unwrap();
    let reading = offers
        .as_array()
        .unwrap()
        .iter()
        .find(|offer| offer["id"] == "read_library")
        .unwrap();
    assert_eq!(reading["action"]["kind"], "read_library");
    assert_eq!(reading["seconds"], 1800);
    assert_eq!(reading["costMinor"], 0);
    for _ in 0..2 {
        store
            .perform(SLOT, "read", 2, Action::ReadLibrary)
            .await
            .unwrap();
    }
    store.0.close().await;

    let reopened = GameSaves::open(&path).await.unwrap();
    let saved = reopened.overview().await.unwrap().active.unwrap();
    assert_eq!(saved.state.world_time, "2025-09-05T09:43:00+08:00");
    assert_eq!(saved.state.wallet_minor, at_library.state.wallet_minor);
    assert_eq!((saved.revision, saved.events.len()), (3, 3));
    let event = serde_json::to_value(&saved.events[0]).unwrap();
    assert_eq!(event["label"], "图书馆阅读");

    sqlx::query("UPDATE game_state SET world_time = '2025-09-05T21:45:00+08:00' WHERE save_id = ?")
        .bind(SLOT)
        .execute(&reopened.0)
        .await
        .unwrap();
    let blocked = reopened
        .perform(SLOT, "before-close", 3, Action::ReadLibrary)
        .await
        .unwrap_err();
    assert_eq!(blocked.to_string(), "当前开放时段不足以完成此行动");
    let after = reopened.overview().await.unwrap().active.unwrap();
    assert_eq!(after.state.world_time, "2025-09-05T21:45:00+08:00");
    assert_eq!(after.events.len(), 3);
}
