use super::*;
use std::io::{Read, Write};

fn input(id: &str) -> SendInput {
    SendInput {
        id: id.into(),
        content: "你好，光".into(),
    }
}

// Local HTTP fixture exercises the real adapter; never a production fallback response.
fn server(status: u16, body: &'static str) -> (Provider, std::thread::JoinHandle<String>) {
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    let worker = std::thread::spawn(move || {
        let (mut stream, _) = listener.accept().unwrap();
        stream
            .set_read_timeout(Some(Duration::from_secs(5)))
            .unwrap();
        let mut request = Vec::new();
        loop {
            let mut chunk = [0; 4096];
            let n = stream.read(&mut chunk).unwrap();
            if n == 0 {
                break;
            }
            request.extend_from_slice(&chunk[..n]);
            if let Some(end) = request.windows(4).position(|w| w == b"\r\n\r\n") {
                let headers = String::from_utf8_lossy(&request[..end]).to_lowercase();
                let length = headers
                    .lines()
                    .find_map(|line| {
                        line.strip_prefix("content-length:")
                            .map(|n| n.trim().parse::<usize>().unwrap())
                    })
                    .unwrap_or(0);
                if request.len() >= end + 4 + length {
                    break;
                }
            }
        }
        write!(stream, "HTTP/1.1 {status} Test\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len()).unwrap();
        String::from_utf8(request).unwrap()
    });
    (
        Provider {
            endpoint: reqwest::Url::parse(&format!("http://{address}/chat/completions")).unwrap(),
            key: "test-only-key".into(),
            model: DEFAULT_MODEL.into(),
        },
        worker,
    )
}

#[tokio::test]
async fn missing_provider_preserves_message_and_restart_retry_does_not_duplicate() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("chat.sqlite3");
    let database = Database::open(path.clone()).await.unwrap();
    let chat = ChatService {
        provider: None,
        sending: Mutex::new(()),
    };
    assert!(!chat.view(&database).await.unwrap().provider_configured);
    assert!(chat.send(&database, input("message-1")).await.is_err());
    let before = chat.view(&database).await.unwrap().messages;
    assert_eq!(before.len(), 1);
    assert_eq!(before[0].role, "player");
    database.close().await;
    let reopened = Database::open(path).await.unwrap();
    reopened.migrate().await.unwrap();
    assert_eq!(before, chat.view(&reopened).await.unwrap().messages);
    assert!(chat.send(&reopened, input("message-1")).await.is_err());
    assert_eq!(chat.view(&reopened).await.unwrap().messages.len(), 1);
}

#[tokio::test]
async fn failed_provider_never_fabricates_reply_or_leaks_response_body() {
    let directory = tempfile::tempdir().unwrap();
    let database = Database::open(directory.path().join("chat.sqlite3"))
        .await
        .unwrap();
    let (provider, worker) = server(401, "sensitive-provider-body test-only-key");
    let chat = ChatService {
        provider: Some(provider),
        sending: Mutex::new(()),
    };
    let error = chat
        .send(&database, input("message-fail"))
        .await
        .err()
        .unwrap();
    assert!(error.contains("401"));
    assert!(!error.contains("test-only-key") && !error.contains("sensitive-provider"));
    worker.join().unwrap();
    let messages = chat.view(&database).await.unwrap().messages;
    assert_eq!(messages.len(), 1);
    assert_eq!(messages[0].role, "player");
}

#[tokio::test]
async fn successful_reply_reopens_and_next_request_uses_persisted_history_once() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("chat.sqlite3");
    let database = Database::open(path.clone()).await.unwrap();
    let (provider, worker) = server(200, r#"{"choices":[{"message":{"content":"测试回复一"}}]}"#);
    let chat = ChatService {
        provider: Some(provider),
        sending: Mutex::new(()),
    };
    let before = chat
        .send(&database, input("message-one"))
        .await
        .unwrap()
        .messages;
    worker.join().unwrap();
    assert_eq!(before.len(), 2);
    // Completed request retry returns persisted data, without another provider call.
    assert_eq!(
        chat.send(&database, input("message-one"))
            .await
            .unwrap()
            .messages,
        before
    );
    database.close().await;
    let reopened = Database::open(path).await.unwrap();
    let (provider, worker) = server(200, r#"{"choices":[{"message":{"content":"测试回复二"}}]}"#);
    let restarted = ChatService {
        provider: Some(provider),
        sending: Mutex::new(()),
    };
    assert_eq!(restarted.view(&reopened).await.unwrap().messages, before);
    let after = restarted
        .send(
            &reopened,
            SendInput {
                id: "message-two".into(),
                content: "继续聊吧".into(),
            },
        )
        .await
        .unwrap();
    assert_eq!(after.messages.len(), 4);
    let request = worker.join().unwrap();
    let payload: serde_json::Value =
        serde_json::from_str(request.split("\r\n\r\n").nth(1).unwrap()).unwrap();
    assert_eq!(payload["messages"].as_array().unwrap().len(), 4);
    assert_eq!(payload["messages"][1]["content"], "你好，光");
    assert_eq!(payload["messages"][2]["content"], "测试回复一");
    assert_eq!(payload["messages"][3]["content"], "继续聊吧");
    assert!(request.starts_with("POST /chat/completions"));
    assert_eq!(payload["model"], "deepseek-v4-flash");
    assert_eq!(payload["thinking"]["type"], "disabled");
}

#[tokio::test]
async fn validation_pending_order_and_context_boundary() {
    let directory = tempfile::tempdir().unwrap();
    let database = Database::open(directory.path().join("chat.sqlite3"))
        .await
        .unwrap();
    let chat = ChatService {
        provider: None,
        sending: Mutex::new(()),
    };
    assert!(chat
        .send(
            &database,
            SendInput {
                id: "message-empty".into(),
                content: "  ".into()
            }
        )
        .await
        .is_err());
    assert!(chat.view(&database).await.unwrap().messages.is_empty());
    assert!(chat
        .send(&database, input("message-pending"))
        .await
        .is_err());
    assert!(chat.send(&database, input("message-other")).await.is_err());
    assert_eq!(chat.view(&database).await.unwrap().messages.len(), 1);
    let private_event = r#"{"eventId":"secret-event","deviceId":"test","occurredAt":"2026-09-12T00:00:00Z","recordedAt":"2026-09-12T00:00:00Z","origin":"test","schemaVersion":1,"kind":"test","payload":{}}"#;
    let record = serde_json::json!({"recordId":"secret-record","kind":"study","occurredAt":"2026-09-12T00:00:00Z","summary":"PRIVATE-SEALED-CANARY","visibility":"SEALED"});
    let repo = SqliteRepository::new(&database);
    repo.record_reality_event(
        &serde_json::from_str(private_event).unwrap(),
        &serde_json::from_value(record).unwrap(),
    )
    .await
    .unwrap();
    let messages = repo.hikari_messages().await.unwrap();
    assert!(!serde_json::to_string(&context(&messages))
        .unwrap()
        .contains("PRIVATE-SEALED-CANARY"));
    assert!(repo.player_reality_records().await.unwrap().is_empty());
}

#[test]
fn deepseek_configuration_has_fixed_endpoint_default_and_optional_model() {
    assert!(Provider::from_values(" ".into(), None).is_none());
    assert!(Provider::from_values("invalid\nkey".into(), None).is_none());
    let provider = Provider::from_values("test-only-key".into(), None).unwrap();
    assert_eq!(
        provider.endpoint.as_str(),
        "https://api.deepseek.com/chat/completions"
    );
    assert_eq!(provider.model, "deepseek-v4-flash");
    assert_eq!(
        Provider::from_values("test-only-key".into(), Some("  ".into()))
            .unwrap()
            .model,
        DEFAULT_MODEL
    );
    assert_eq!(
        Provider::from_values("test-only-key".into(), Some(" deepseek-flash ".into()))
            .unwrap()
            .model,
        "deepseek-flash"
    );
}
