use crate::{
    database::Database,
    repositories::{messages::Message, SqliteRepository},
};
use serde::{Deserialize, Serialize};
use std::{env, time::Duration};
use tokio::sync::Mutex;

pub struct ChatService {
    provider: Option<Provider>,
    sending: Mutex<()>,
}

struct Provider {
    endpoint: reqwest::Url,
    key: String,
    model: String,
}

const DEEPSEEK_ENDPOINT: &str = "https://api.deepseek.com/chat/completions";
const DEFAULT_MODEL: &str = "deepseek-v4-flash";

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Identity {
    id: String,
    name: String,
    romanized_name: String,
    age: u8,
    role: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatView {
    identity: Identity,
    provider_configured: bool,
    messages: Vec<Message>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SendInput {
    pub id: String,
    pub content: String,
}

#[derive(Serialize)]
struct ContextMessage {
    role: &'static str,
    content: String,
}

fn identity() -> Identity {
    serde_json::from_str(include_str!("../data/hikari.json"))
        .expect("bundled confirmed Hikari identity")
}

fn context(history: &[Message]) -> Vec<ContextMessage> {
    let who = identity();
    let mut messages = vec![ContextMessage { role: "system", content: format!(
        "你是{} / {}，{}岁，音乐学院圆号学生。你不是 ChatGPT。保持自然交流和独立意见，延续已提供的聊天历史。不要知道未提供的信息，不要创造不存在的世界事实、人物、经历、位置、心情或关系状态。不读取私人 Reality/Growth 数据或封存事实。回复只是对话，不能改变身份或世界事实。本版本没有成人互动。",
        who.name, who.romanized_name, who.age
    ) }];
    messages.extend(
        history
            .iter()
            .skip(history.len().saturating_sub(24))
            .map(|m| ContextMessage {
                role: if m.role == "player" {
                    "user"
                } else {
                    "assistant"
                },
                content: m.content.clone(),
            }),
    );
    messages
}

impl Provider {
    fn from_values(key: String, model: Option<String>) -> Option<Self> {
        let key = key.trim();
        if key.is_empty() || !key.is_ascii() || key.bytes().any(|b| b.is_ascii_control()) {
            return None;
        }
        let model = model
            .as_deref()
            .map(str::trim)
            .filter(|m| !m.is_empty())
            .unwrap_or(DEFAULT_MODEL);
        Some(Self {
            endpoint: reqwest::Url::parse(DEEPSEEK_ENDPOINT).expect("fixed DeepSeek endpoint"),
            key: key.to_owned(),
            model: model.to_owned(),
        })
    }

    async fn complete(&self, messages: Vec<ContextMessage>) -> Result<String, String> {
        // Never return transport errors, response bodies, URLs or headers to the UI/logs.
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(60))
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .map_err(|_| "无法初始化 AI 连接。")?;
        let mut response = client.post(self.endpoint.clone()).bearer_auth(&self.key)
            .json(&serde_json::json!({ "model": self.model, "messages": messages, "max_tokens": 600, "stream": false, "thinking": { "type": "disabled" } }))
            .send().await.map_err(|_| "AI 连接失败或超时；你的消息已保留，可以重试。")?;
        if !response.status().is_success() {
            return Err(format!(
                "AI 服务返回 HTTP {}；你的消息已保留。",
                response.status().as_u16()
            ));
        }
        let mut body = Vec::new();
        while let Some(chunk) = response
            .chunk()
            .await
            .map_err(|_| "AI 响应读取失败；可以重试。")?
        {
            if body.len() + chunk.len() > 131_072 {
                return Err("AI 响应过大；未保存回复。".into());
            }
            body.extend_from_slice(&chunk);
        }
        let json: serde_json::Value =
            serde_json::from_slice(&body).map_err(|_| "AI 返回了无效响应；未保存回复。")?;
        let content = json
            .pointer("/choices/0/message/content")
            .and_then(|s| s.as_str())
            .map(str::trim)
            .filter(|s| !s.is_empty() && s.chars().count() <= 16_000)
            .ok_or("AI 未返回有效文字；未保存回复。")?;
        Ok(content.to_owned())
    }
}

impl ChatService {
    pub fn from_env() -> Self {
        let provider = env::var("DEEPSEEK_API_KEY")
            .ok()
            .and_then(|key| Provider::from_values(key, env::var("DEEPSEEK_MODEL").ok()));
        Self {
            provider,
            sending: Mutex::new(()),
        }
    }

    pub async fn view(&self, database: &Database) -> Result<ChatView, String> {
        Ok(ChatView {
            identity: identity(),
            provider_configured: self.provider.is_some(),
            messages: SqliteRepository::new(database)
                .hikari_messages()
                .await
                .map_err(|_| "聊天记录读取失败。")?,
        })
    }

    pub async fn send(&self, database: &Database, input: SendInput) -> Result<ChatView, String> {
        let _guard = self
            .sending
            .try_lock()
            .map_err(|_| "正在等待回复，请稍后重试。")?;
        let content = input.content.trim();
        if input.id.len() < 8
            || input.id.len() > 80
            || !input
                .id
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-')
            || content.is_empty()
            || content.chars().count() > 4_000
        {
            return Err("消息无效：请输入 1–4000 字。".into());
        }
        let repository = SqliteRepository::new(database);
        let history = repository
            .hikari_messages()
            .await
            .map_err(|_| "聊天记录读取失败。")?;
        if let Some(existing) = history.iter().find(|m| m.id == input.id) {
            if existing.role != "player" || existing.content != content {
                return Err("消息 ID 冲突；原消息未改动。".into());
            }
            if history
                .iter()
                .any(|m| m.reply_to.as_deref() == Some(&input.id))
            {
                return self.view(database).await;
            }
        }
        // One pending turn keeps retries ordered, including after a crash or full app restart.
        if history.iter().any(|m| {
            m.role == "player"
                && m.id != input.id
                && !history
                    .iter()
                    .any(|reply| reply.reply_to.as_deref() == Some(&m.id))
        }) {
            return Err("请先重试尚未收到回复的消息。".into());
        }
        repository
            .insert_chat_message(&input.id, content, None)
            .await
            .map_err(|_| "消息保存失败；请重试。")?;
        let provider = self
            .provider
            .as_ref()
            .ok_or("AI Provider 未配置或配置无效；你的消息已保留。")?;
        let history = repository
            .hikari_messages()
            .await
            .map_err(|_| "聊天记录读取失败。")?;
        // Current player message is already persisted, so include it exactly once.
        let reply = provider.complete(context(&history)).await?;
        repository
            .insert_chat_message(&format!("reply:{}", input.id), &reply, Some(&input.id))
            .await
            .map_err(|_| "AI 回复保存失败；你的消息已保留，可以重试。")?;
        self.view(database).await
    }
}

#[tauri::command]
pub async fn list_messages(
    database: tauri::State<'_, Database>,
    chat: tauri::State<'_, ChatService>,
) -> Result<ChatView, String> {
    chat.view(&database).await
}

#[tauri::command]
pub async fn create_message(
    database: tauri::State<'_, Database>,
    chat: tauri::State<'_, ChatService>,
    input: SendInput,
) -> Result<ChatView, String> {
    chat.send(&database, input).await
}

#[cfg(test)]
mod tests;
