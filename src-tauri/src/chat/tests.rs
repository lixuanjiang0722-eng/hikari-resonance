use super::*;

#[test]
fn process_key_takes_priority_and_user_fallback_is_missing_only() {
    assert_eq!(configured_key(Ok("process-test".into()),||panic!("must not read fallback")),Some("process-test".into()));
    assert_eq!(configured_key(Ok(String::new()),||panic!("empty means disabled")),Some(String::new()));
    assert_eq!(configured_key(Err(env::VarError::NotPresent),||Some("user-test".into())),Some("user-test".into()));
    assert!(configured_key(Err(env::VarError::NotPresent),||None).is_none());
}

#[tokio::test]
async fn pr11_upgrade_preserves_legacy_rows_and_conflicting_checksum_fails_closed() {
    use sqlx::{migrate::Migrator, sqlite::SqliteConnectOptions, SqlitePool};
    for conflict in [false, true] {
        let dir=tempfile::tempdir().unwrap(); let migrations=dir.path().join("migrations"); std::fs::create_dir(&migrations).unwrap();
        for name in ["0001_initial.sql","0002_world_clock.sql","0003_reality_tasks.sql","0004_app_settings.sql","0005_character_messages.sql"] {
            let source=std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("migrations").join(name);
            std::fs::copy(source,migrations.join(name)).unwrap();
        }
        if conflict { use std::io::Write; std::fs::OpenOptions::new().append(true).open(migrations.join("0005_character_messages.sql")).unwrap().write_all(b"\n-- incompatible applied checksum\n").unwrap(); }
        let path=dir.path().join("upgrade.sqlite3");
        let pool=SqlitePool::connect_with(SqliteConnectOptions::new().filename(&path).create_if_missing(true)).await.unwrap();
        Migrator::new(migrations.as_path()).await.unwrap().run(&pool).await.unwrap();
        sqlx::query("INSERT INTO character_messages(id,world_id,character_id,role,content,created_at) SELECT 'old-ai',world_id,'hikari','player','legacy fixture','2026-01-01T00:00:00Z' FROM worlds LIMIT 1").execute(&pool).await.unwrap(); pool.close().await;
        if conflict {
            assert!(Database::open(path.clone()).await.is_err());
            let pool=SqlitePool::connect_with(SqliteConnectOptions::new().filename(path).read_only(true)).await.unwrap();
            let count:i64=sqlx::query_scalar("SELECT count(*) FROM _sqlx_migrations").fetch_one(&pool).await.unwrap(); assert_eq!(count,5); pool.close().await;
        } else {
            let db=Database::open(path).await.unwrap();db.migrate().await.unwrap();
            let content:String=sqlx::query_scalar("SELECT content FROM character_messages WHERE id='old-ai'").fetch_one(db.pool()).await.unwrap();assert!(content=="legacy fixture");
            assert!(service().view(&db).await.unwrap().messages.is_empty());
        }
    }
}

#[tokio::test]
#[ignore = "Explicit opt-in live API smoke; no NPC or private history is sent"]
async fn live_pro_stream_smoke() {
    let provider=Provider::from_env().expect("DEEPSEEK_API_KEY must be configured");
    let mut chunks=0;
    let reply=provider.complete(json!([{"role":"user","content":"This is a transport connectivity test. Reply with a short greeting only."}]),&mut |event| {if matches!(event,ChatEvent::Delta{..}) {chunks+=1;}}).await.expect("live Pro stream must complete");
    assert!(!reply.is_empty());assert!(chunks>0);
}

fn npc() -> ApprovedNpc {
    // Test transport fixture only: never shipped as canon.
    ApprovedNpc {
        id: "test-npc".into(),
        display_name: "测试角色".into(),
        profile_version: "test-v1".into(),
        canonical_profile: "仅用于自动化测试。".into(),
        approved: true,
    }
}
fn service() -> ChatService {
    ChatService {
        npc: Some(npc()),
        provider: None,
        sending: Mutex::new(()),
    }
}
fn input(content: &str) -> SendInput {
    SendInput {
        id: "test-turn-0001".into(),
        npc_id: "test-npc".into(),
        content: content.into(),
    }
}
async fn database() -> (tempfile::TempDir, Database, WorldEngine) {
    let directory = tempfile::tempdir().unwrap();
    let db = Database::open(directory.path().join("test.sqlite3"))
        .await
        .unwrap();
    let engine = WorldEngine::load_default();
    engine.initialize(&db, Utc::now()).await.unwrap();
    sqlx::query("INSERT INTO approved_npcs(world_id,npc_id,display_name,canon_version,profile_json,approved_at,discovered_by_player) SELECT world_id,'test-npc','test','test-v1','{}','2026-01-01',1 FROM worlds LIMIT 1").execute(db.pool()).await.unwrap();
    (directory, db, engine)
}
fn frame(content: &str) -> String {
    format!(
        "data: {}\n\n",
        json!({"choices":[{"delta":{"content":content},"finish_reason":null}]})
    )
}
const END: &str =
    "data: {\"choices\":[{\"delta\":{},\"finish_reason\":\"stop\"}]}\n\ndata: [DONE]\n\n";

#[test]
fn keepalive_is_waiting_not_thinking_or_an_answer() {
    let mut decoder=StreamDecoder::default();let mut events=Vec::new();
    decoder.feed(b": keep-alive\r\n\r\n: keep-alive\n\n",&mut |e|events.push(e)).unwrap();
    assert_eq!(decoder.keepalives,2);assert!(events.is_empty());assert!(!decoder.thinking_started);
    assert!(decoder.finish().unwrap_err().contains("AI 服务等待结束"));
    let mut decoder=StreamDecoder::default();
    let reasoning=b"data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"private test\"}}]}\n\n";
    decoder.feed(reasoning,&mut |e|events.push(e)).unwrap();
    decoder.feed(reasoning,&mut |e|events.push(e)).unwrap();
    assert_eq!(events.len(),1);assert!(matches!(events[0],ChatEvent::Thinking));
    decoder.feed(format!("{}{END}",frame("hello")).as_bytes(),&mut |_|{}).unwrap();
    assert_eq!(decoder.finish().unwrap(),"hello");
}

#[test]
fn stream_handles_utf8_boundaries_and_discards_reasoning() {
    let source=format!("data: {{\"choices\":[{{\"delta\":{{\"reasoning_content\":\"private reasoning\"}}}}]}}\n\n{}{END}",frame("你好，世界。"));
    let mut decoder = StreamDecoder::default();
    let mut visible = String::new();
    for byte in source.as_bytes() {
        decoder
            .feed(&[*byte], &mut |event| {
                if let ChatEvent::Delta { text } = event {
                    visible.push_str(&text)
                }
            })
            .unwrap();
    }
    assert_eq!(decoder.finish().unwrap(), "你好，世界。");
    assert_eq!(visible, "你好，世界。");
}
#[test]
fn truncated_or_rejected_stream_is_never_a_complete_reply() {
    for source in [
        frame("partial"),
        format!("{}data: [DONE]\n", frame("partial")),
        END.into(),
    ] {
        let mut decoder = StreamDecoder::default();
        decoder.feed(source.as_bytes(), &mut |_| {}).unwrap();
        assert!(decoder.finish().is_err());
    }
    let mut decoder = StreamDecoder::default();
    assert!(decoder
        .feed(
            b"data: {\"choices\":[{\"finish_reason\":\"length\"}]}\n",
            &mut |_| {}
        )
        .is_err());
}
#[tokio::test]
async fn missing_npc_cannot_create_player_or_ai_turns() {
    let (_dir, db, world) = database().await;
    let mut chat = service();
    chat.npc = None;
    assert!(chat
        .send(&db, &world, input("hello"), |_| {})
        .await
        .is_err());
    let count: i64 = sqlx::query_scalar("SELECT count(*) FROM npc_turns")
        .fetch_one(db.pool())
        .await
        .unwrap();
    assert_eq!(count, 0);
    let mut invalid = npc();
    invalid.id = "hikari".into();
    assert!(!invalid.valid());
    invalid.id = "narrator".into();
    assert!(!invalid.valid());
}
#[tokio::test]
async fn missing_provider_keeps_player_once_and_retry_has_same_id() {
    let (_dir, db, world) = database().await;
    let chat = service();
    for _ in 0..2 {
        assert!(chat
            .send(&db, &world, input("hello"), |_| {})
            .await
            .is_err());
    }
    let view = chat.view(&db).await.unwrap();
    assert_eq!(view.messages.len(), 1);
    assert_eq!(view.messages[0].actor_id, "hikari");
    assert_eq!(view.messages[0].origin, "human_input");
    let clock = world.chat_clock(&db, Utc::now()).await.unwrap();
    let request = context(&npc(), &view.messages, &clock);
    assert_eq!(request.as_array().unwrap().len(), 2);
    assert!(request[0]["content"]
        .as_str()
        .unwrap()
        .contains(&clock.world_timestamp));
    assert_eq!(request.to_string().matches("hello").count(), 1);
    let mut collision = input("different");
    assert!(chat.send(&db, &world, collision, |_| {}).await.is_err());
    collision = input("hello");
    collision.id = "other-turn-0002".into();
    assert!(chat.send(&db, &world, collision, |_| {}).await.is_err());
}
#[tokio::test]
async fn clock_reply_is_world_engine_owned_idempotent_and_persists() {
    let (dir, db, world) = database().await;
    let chat = service();
    let first = chat
        .send(&db, &world, input("现在几点？"), |_| {})
        .await
        .unwrap();
    assert_eq!(first.messages.len(), 2);
    assert_eq!(first.messages[1].actor_kind, "narrator");
    assert_eq!(first.messages[1].origin, "world_engine");
    let second = chat
        .send(&db, &world, input("现在几点？"), |_| {})
        .await
        .unwrap();
    assert_eq!(first.messages, second.messages);
    db.close().await;
    let reopened = Database::open(dir.path().join("test.sqlite3"))
        .await
        .unwrap();
    reopened.migrate().await.unwrap();
    assert_eq!(chat.view(&reopened).await.unwrap().messages, first.messages);
}
#[tokio::test]
async fn migration_enforces_actor_and_reply_boundaries_and_preserves_legacy() {
    let (_dir, db, _world) = database().await;
    let repo = SqliteRepository::new(&db);
    let world = repo.world_identity().await.unwrap().world_id;
    sqlx::query("INSERT INTO character_messages(id,world_id,character_id,role,content,created_at) VALUES('legacy',?,'hikari','player','legacy fixture','2026-01-01T00:00:00Z')").bind(world).execute(db.pool()).await.unwrap();
    db.migrate().await.unwrap();
    assert!(service().view(&db).await.unwrap().messages.is_empty());
    assert!(repo.conversation("hikari", "v1").await.is_err());
    let conv = repo.conversation("test-npc", "test-v1").await.unwrap();
    let mut turn = Turn {
        id: "first".into(),
        conversation_id: conv,
        actor_id: "hikari".into(),
        actor_kind: "player".into(),
        origin: "human_input".into(),
        content: "test".into(),
        created_at: "2026-01-01T00:00:00Z".into(),
        world_timestamp: "2026-01-01T08:00:00+08:00".into(),
        reply_to: None,
    };
    repo.save_turn(&turn).await.unwrap();
    assert!(repo.save_turn(&turn).await.is_err());
    turn.id = "bad-reply".into();
    turn.actor_kind = "npc".into();
    turn.origin = "npc_model".into();
    turn.reply_to = Some("first".into());
    assert!(repo.save_turn(&turn).await.is_err());
    turn.actor_id = "other-npc".into();
    assert!(repo.save_turn(&turn).await.is_err());
    turn.actor_id = "test-npc".into();
    turn.reply_to = Some("nonexistent".into());
    assert!(repo.save_turn(&turn).await.is_err());
    let count: i64 =
        sqlx::query_scalar("SELECT count(*) FROM character_messages WHERE id='legacy'")
            .fetch_one(db.pool())
            .await
            .unwrap();
    assert_eq!(count, 1);
}

#[tokio::test]
async fn authoritative_clock_knows_morning_even_when_pc_zone_differs() {
    let (_dir, db, world) = database().await;
    let now = DateTime::parse_from_rfc3339("2027-01-02T01:30:00Z")
        .unwrap()
        .with_timezone(&Utc);
    let clock = world.chat_clock(&db, now).await.unwrap();
    assert!(clock.world_timestamp.contains("09:30:00"));
    assert_eq!(clock.day_period, "上午");
    assert!(exact_clock_reply("现在几点", &clock)
        .unwrap()
        .contains("09:30:00"));
    let night = world
        .chat_clock(&db, now + chrono::Duration::hours(12))
        .await
        .unwrap();
    assert_eq!(night.day_period, "晚上");
    let next = world
        .chat_clock(&db, now + chrono::Duration::hours(16))
        .await
        .unwrap();
    assert!(next.world_timestamp.starts_with("2027-01-03"));
    assert_eq!(next.day_period, "凌晨");
}

#[tokio::test]
async fn provider_sends_pro_thinking_stream_and_parses_response() {
    use std::{
        io::{Read, Write},
        net::TcpListener,
    };
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    let server = std::thread::spawn(move || {
        let (mut socket, _) = listener.accept().unwrap();
        socket
            .set_read_timeout(Some(Duration::from_secs(5)))
            .unwrap();
        let mut request = Vec::new();
        let mut buffer = [0; 4096];
        loop {
            let n = socket.read(&mut buffer).unwrap();
            if n == 0 {
                break;
            }
            request.extend_from_slice(&buffer[..n]);
            if let Some(end) = request.windows(4).position(|b| b == b"\r\n\r\n") {
                let header = String::from_utf8_lossy(&request[..end]).to_lowercase();
                let length: usize = header
                    .lines()
                    .find_map(|l| l.strip_prefix("content-length:"))
                    .unwrap()
                    .trim()
                    .parse()
                    .unwrap();
                if request.len() >= end + 4 + length {
                    break;
                }
            }
        }
        let end = request.windows(4).position(|b| b == b"\r\n\r\n").unwrap();
        let body: Value = serde_json::from_slice(&request[end + 4..]).unwrap();
        let response = format!("{}{END}", frame("测试回复"));
        write!(socket,"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",response.len(),response).unwrap();
        body
    });
    let provider = Provider {
        endpoint: format!("http://{address}").parse().unwrap(),
        key: "test-only".into(),
    };
    let (dir,db,world)=database().await;
    let chat=ChatService{provider:Some(provider),npc:Some(npc()),sending:Mutex::new(())};
    let first=chat.send(&db,&world,input("test current message"),|_|{}).await.unwrap();
    assert_eq!(first.messages.len(),2);
    assert_eq!(first.messages[1].content,"测试回复");
    assert_eq!(first.messages[1].actor_id,"test-npc");
    db.close().await;
    let reopened=Database::open(dir.path().join("test.sqlite3")).await.unwrap();
    let restored=chat.send(&reopened,&world,input("test current message"),|_|{}).await.unwrap();
    assert_eq!(first.messages,restored.messages);
    let body = server.join().unwrap();
    assert_eq!(body["model"], "deepseek-v4-pro");
    assert_eq!(body["thinking"]["type"], "enabled");
    assert_eq!(body["reasoning_effort"], "high");
    assert_eq!(body["stream"], true);
    assert_eq!(body["messages"].as_array().unwrap().len(),2);
    assert_eq!(body.to_string().matches("test current message").count(),1);
}

#[tokio::test]
async fn streaming_repository_hides_undiscovered_and_sealed_turns() {
    let (_dir,db,world)=database().await;let chat=service();
    chat.send(&db,&world,input("现在几点"),|_|{}).await.unwrap();
    let repo=SqliteRepository::new(&db);let thread=repo.conversation("test-npc","test-v1").await.unwrap();
    for (id,visibility) in [("sealed","SEALED"),("secret","DEVELOPER_SECRET")] {
        sqlx::query("INSERT INTO npc_turns(turn_id,thread_id,actor_kind,actor_id,origin,content,visibility,created_at) VALUES(?,?,'NPC','test-npc','npc_model','private fixture',?,'2026-01-01')")
            .bind(id).bind(&thread).bind(visibility).execute(db.pool()).await.unwrap();
    }
    let view=chat.view(&db).await.unwrap();assert_eq!(view.messages.len(),2);
    let clock=world.chat_clock(&db,Utc::now()).await.unwrap();assert!(!context(&npc(),&view.messages,&clock).to_string().contains("private fixture"));
    sqlx::query("UPDATE approved_npcs SET discovered_by_player=0").execute(db.pool()).await.unwrap();
    let hidden=chat.view(&db).await.unwrap();assert!(hidden.npc.is_none());assert!(hidden.messages.is_empty());
    assert!(chat.send(&db,&world,input("hello"),|_|{}).await.is_err());
}
