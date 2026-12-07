// Recovered from 7497d24. Buffer structured deltas until validation.
use serde_json::{json, Value};
use std::{env, time::Duration};
pub(super) const MODEL: &str = "deepseek-v4-pro";
const ENDPOINT: &str = "https://api.deepseek.com/chat/completions";

pub(super) struct Provider {
    endpoint: reqwest::Url,
    key: String,
}

impl Provider {
    pub(super) fn from_env() -> Option<Self> {
        if env::var("DEEPSEEK_MODEL").is_ok_and(|v| !v.trim().is_empty() && v.trim() != MODEL) {
            return None;
        }
        let key = configured_key(env::var("DEEPSEEK_API_KEY"), user_environment_key)?;
        if key.trim().is_empty() || !key.is_ascii() || key.bytes().any(|b| b.is_ascii_control()) {
            return None;
        }
        // The approved profile pins Pro; no model alias/fallback can silently select Flash.
        Some(Self {
            endpoint: reqwest::Url::parse(ENDPOINT).expect("fixed endpoint"),
            key: key.trim().into(),
        })
    }
    pub(super) async fn complete(&self, messages: Value) -> Result<(String, Option<u64>), String> {
        let client = reqwest::Client::builder()
            .connect_timeout(Duration::from_secs(20))
            // DeepSeek can keep a request queued for up to ten minutes, sending
            // SSE comments. A short total timeout aborts otherwise healthy queues.
            .timeout(Duration::from_secs(145))
            .read_timeout(Duration::from_secs(60))
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .map_err(|_| "无法初始化 AI 连接。")?;
        let mut response = client
            .post(self.endpoint.clone())
            .bearer_auth(&self.key)
            .json(&json!({"model":MODEL,"messages":messages,"stream":true,"stream_options":{"include_usage":true},"response_format":{"type":"json_object"},
                "thinking":{"type":"enabled"},"reasoning_effort":"high","max_tokens":8192}))
            .send()
            .await
            .map_err(|_| "AI 连接失败或超时；本轮未结算，可以重试。")?;
        if !response.status().is_success() {
            return Err(format!(
                "AI 服务返回 HTTP {}；本轮未结算。",
                response.status().as_u16()
            ));
        }
        let mut decoder = StreamDecoder::default();
        if !response
            .headers()
            .get(reqwest::header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok())
            .is_some_and(|v| v.starts_with("text/event-stream"))
        {
            return Err("AI 服务未返回有效流式响应；请稍后重试。".into());
        }
        while let Some(bytes) = response.chunk().await.map_err(|_| {
            #[cfg(test)]
            eprintln!("Stream interrupted: bytes={}, keepalives={}, thinking={}, done={}, stop={}, visible_chars={}",decoder.total,decoder.keepalives,decoder.thinking_started,decoder.done,decoder.stopped,decoder.content.chars().count());
            "回复流中断；未保存未完成回复。"
        })? {
            decoder.feed(&bytes)?;
            if decoder.done {
                break;
            }
        }
        let tokens = decoder.tokens;
        decoder.finish().map(|text| (text, tokens))
    }
}

// Explorer can retain an old environment after the user configures the key.
// Read only the current user's persisted variable; never spawn a shell or log it.
fn configured_key(
    process: Result<String, env::VarError>,
    fallback: impl FnOnce() -> Option<String>,
) -> Option<String> {
    match process {
        Ok(value) => Some(value), // An explicitly empty process value disables the provider.
        Err(env::VarError::NotPresent) => fallback(),
        Err(env::VarError::NotUnicode(_)) => None,
    }
}
#[cfg(windows)]
fn user_environment_key() -> Option<String> {
    use winreg::{
        enums::{HKEY_CURRENT_USER, KEY_READ},
        RegKey,
    };
    RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey_with_flags("Environment", KEY_READ)
        .ok()?
        .get_value("DEEPSEEK_API_KEY")
        .ok()
}
#[cfg(not(windows))]
fn user_environment_key() -> Option<String> {
    None
}

// Byte buffering preserves UTF-8 across arbitrary network chunk boundaries.
#[derive(Default)]
struct StreamDecoder {
    buffer: Vec<u8>,
    content: String,
    total: usize,
    tokens: Option<u64>,
    stopped: bool,
    done: bool,
    keepalives: usize,
    thinking_started: bool,
}
impl StreamDecoder {
    fn feed(&mut self, bytes: &[u8]) -> Result<(), String> {
        self.total += bytes.len();
        if self.total > 2_000_000 {
            return Err("回复流过大；未保存回复。".into());
        }
        self.buffer.extend_from_slice(bytes);
        while let Some(end) = self.buffer.iter().position(|b| *b == b'\n') {
            let line: Vec<u8> = self.buffer.drain(..=end).collect();
            let text = std::str::from_utf8(&line)
                .map_err(|_| "回复编码无效。")?
                .trim();
            if text.starts_with(':') {
                self.keepalives += 1;
                continue;
            }
            let Some(data) = text.strip_prefix("data:").map(str::trim) else {
                continue;
            };
            if data == "[DONE]" {
                self.done = true;
                break;
            }
            if data.is_empty() {
                continue;
            }
            let value: Value = serde_json::from_str(data).map_err(|_| "回复流格式无效。")?;
            if let Some(n) = value.pointer("/usage/total_tokens").and_then(Value::as_u64) {
                self.tokens = Some(n);
            }
            if value.get("error").is_some() {
                return Err("AI 服务中断了回复。".into());
            }
            if let Some(reason) = value
                .pointer("/choices/0/finish_reason")
                .and_then(Value::as_str)
            {
                if reason != "stop" {
                    return Err("回复未完整结束；请重试。".into());
                }
                self.stopped = true;
            }
            // Reasoning is neither sent to the player nor stored/logged.
            if !self.thinking_started
                && self.content.is_empty()
                && value
                    .pointer("/choices/0/delta/reasoning_content")
                    .and_then(Value::as_str)
                    .is_some_and(|text| !text.is_empty())
            {
                self.thinking_started = true;
            }
            if let Some(text) = value
                .pointer("/choices/0/delta/content")
                .and_then(Value::as_str)
            {
                if self.content.chars().count() + text.chars().count() > 4000 {
                    return Err("回复过长；未保存回复。".into());
                }
                self.content.push_str(text);
            }
        }
        Ok(())
    }
    fn finish(self) -> Result<String, String> {
        if self.keepalives > 0 && !self.thinking_started && self.content.is_empty() {
            return Err("AI 服务等待结束，尚未返回回复；本轮未结算，请稍后重试。".into());
        }
        if !self.done || !self.stopped || self.content.trim().is_empty() {
            #[cfg(test)]
            eprintln!("Stream completeness: bytes={}, done={}, stop={}, visible_chars={}, buffered_bytes={}",self.total,self.done,self.stopped,self.content.chars().count(),self.buffer.len());
            return Err("回复流未完成；本轮未结算，请重试。".into());
        }
        Ok(self.content.trim().into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn split_utf8_hides_reasoning_captures_usage_and_requires_done() {
        let wire = "data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"hidden\"}}]}\n\ndata: {\"choices\":[{\"delta\":{\"content\":\"音符\"},\"finish_reason\":\"stop\"}]}\r\n\ndata: {\"usage\":{\"total_tokens\":42}}\n\n";
        let mut partial = StreamDecoder::default();
        partial.feed(wire.as_bytes()).unwrap();
        assert!(partial.finish().is_err());
        let mut decoder = StreamDecoder::default();
        for b in wire.bytes() {
            decoder.feed(&[b]).unwrap();
        }
        decoder.feed(b"data: [DONE]\n").unwrap();
        assert_eq!(decoder.tokens, Some(42));
        assert_eq!(decoder.finish().unwrap(), "音符");
        assert_eq!(
            configured_key(Ok(String::new()), || panic!()),
            Some(String::new())
        );
    }
}
