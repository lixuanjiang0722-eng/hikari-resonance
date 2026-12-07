use super::*;
use crate::game_saves::actions::KannaChoice;
const A: &str = "12345678-1234-4234-8234-123456789001";
const B: &str = "12345678-1234-4234-8234-123456789002";
const REQUEST: &str = "12345678-1234-4234-8234-123456789003";

fn proposal(mode: Mode, intent: Intent, input: &str) -> Exchange {
    Exchange {
        mode,
        input: input.into(),
        answer: Proposal {
            say: "test response".into(),
            intent,
            memory: "game preference".into(),
            impression: "personal interpretation".into(),
        },
        elapsed_ms: 100,
        tokens: None,
        model: MODEL.into(),
    }
}
fn time(t: &str) -> DateTime<Tz> {
    DateTime::parse_from_rfc3339(&format!("2025-09-05T{t}:00+08:00"))
        .unwrap()
        .with_timezone(&chrono_tz::Asia::Shanghai)
}
#[test]
fn routine_switches_places_without_ai_and_respects_boundaries() {
    assert!(available(time("11:15"), 15));
    assert!(!available(time("11:16"), 15));
    assert_eq!(routine(time("11:30")).place, "campus_canteen");
    assert_eq!(routine(time("13:00")).activity, "玩游戏");
    assert_eq!(routine(time("15:00")).place, "campus_library");
    assert!(!available(time("21:00"), 1));
}
#[test]
fn reject_unknown_fields_role_takeover_and_unauthorized_actions() {
    let sort = proposal(Mode::Act, Intent::Sort, "整理自己的乐谱");
    assert_eq!(sort.validate(time("10:30")).unwrap(), 10);
    let forged = serde_json::to_value(Action::Exchange(Box::new(sort))).unwrap();
    assert!(serde_json::from_value::<Action>(forged).is_err());
    assert!(serde_json::from_value::<Proposal>(
        json!({"say":"x","memory":"","impression":"","intent":"talk","wallet":1})
    )
    .is_err());
    for input in [
        "我不想整理乐谱",
        "整理栞奈的谱",
        "你整理谱吗",
        "如果整理乐谱",
    ] {
        assert!(proposal(Mode::Act, Intent::Sort, input)
            .validate(time("10:30"))
            .is_err());
    }
    for intent in [Intent::Sort, Intent::Accept, Intent::Observe] {
        assert!(proposal(Mode::Talk, intent, "整理乐谱")
            .validate(time("10:30"))
            .is_err());
    }
    let mut impersonation = proposal(Mode::Talk, Intent::Talk, "x");
    impersonation.answer.say = "白川光：代替玩家回答".into();
    assert!(impersonation.validate(time("10:30")).is_err());
}

async fn enter(store: &GameSaves, id: &str) {
    use Action::*;
    store.create(id, "试验", None).await.unwrap();
    for (i, action) in [
        Move("campus_registration".into()),
        Register,
        Move("campus_gate".into()),
        Move("campus_canteen".into()),
        Move("campus_dorm".into()),
        CheckIn,
        Move("campus_dorm_floor2".into()),
        Move("campus_room207".into()),
        MeetKanna(KannaChoice::Introduce),
    ]
    .into_iter()
    .enumerate()
    {
        store
            .perform(id, &format!("enter-{i}"), i as i64, action)
            .await
            .unwrap();
    }
}
#[tokio::test]
async fn exchanges_commit_once_restore_and_scope_knowledge() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("pair.db");
    let store = GameSaves::open(&path).await.unwrap();
    enter(&store, A).await;
    let accepted = Action::Exchange(Box::new(proposal(Mode::Invite, Intent::Accept, "anchor-A")));
    for _ in 0..2 {
        store
            .perform(A, REQUEST, 9, accepted.clone())
            .await
            .unwrap();
    }
    store
        .interact(A, REQUEST, 9, Mode::Invite, "anchor-A")
        .await
        .unwrap();
    assert!(store
        .interact(A, REQUEST, 9, Mode::Invite, "other")
        .await
        .is_err());
    assert!(store.perform(A, "stale", 9, accepted).await.is_err());
    let game = store.overview().await.unwrap().active.unwrap();
    assert_eq!(game.state.world_time, "2025-09-05T10:11:00+08:00");
    assert_eq!(game.social.unwrap().shared_games, 1);
    for n in 0..26 {
        store
            .perform(
                A,
                &format!("line-{n}"),
                10 + n,
                Action::Exchange(Box::new(proposal(
                    Mode::Talk,
                    Intent::Talk,
                    &format!("input-{n:02}"),
                ))),
            )
            .await
            .unwrap();
    }
    enter(&store, B).await;
    let other = store
        .overview()
        .await
        .unwrap()
        .active
        .unwrap()
        .social
        .unwrap();
    assert!(other.history.is_empty() && other.notes.is_empty() && other.shared_games == 0);
    assert!(!prompt(&other, "x", Value::Null, Mode::Talk, "q")
        .to_string()
        .contains("anchor-A"));
    store.load(A).await.unwrap();
    store.0.close().await;
    let reopened = GameSaves::open(&path).await.unwrap();
    let s = reopened
        .overview()
        .await
        .unwrap()
        .active
        .unwrap()
        .social
        .unwrap();
    assert_eq!(s.history.len(), 24);
    assert_eq!(s.shared_games, 1);
    assert!(!serde_json::to_string(&s)
        .unwrap()
        .contains("personal interpretation"));
    let payload = prompt(&s, "x", Value::Null, Mode::Talk, "unique-current").to_string();
    assert!(
        payload.contains("anchor-A")
            && payload.contains("input-25")
            && !payload.contains("input-09")
    );
    assert_eq!(payload.matches("unique-current").count(), 1);
}
