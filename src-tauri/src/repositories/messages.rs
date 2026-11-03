use super::SqliteRepository;
use crate::database::DatabaseResult;
use serde::Serialize;
use sqlx::Row;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Message {
    pub id: String,
    pub world_id: String,
    pub character_id: String,
    pub role: String,
    pub content: String,
    pub created_at: String,
    pub reply_to: Option<String>,
}

impl SqliteRepository<'_> {
    // This boundary reads only player-shared chat. It never joins Reality, secrets or tasks.
    pub async fn hikari_messages(&self) -> DatabaseResult<Vec<Message>> {
        let rows = sqlx::query("SELECT c.* FROM character_messages c JOIN database_metadata m ON m.key = 'active_world_id' AND m.value = c.world_id WHERE c.character_id = 'hikari' ORDER BY c.rowid")
            .fetch_all(self.database.pool()).await?;
        rows.into_iter()
            .map(|r| {
                Ok(Message {
                    id: r.try_get("id")?,
                    world_id: r.try_get("world_id")?,
                    character_id: r.try_get("character_id")?,
                    role: r.try_get("role")?,
                    content: r.try_get("content")?,
                    created_at: r.try_get("created_at")?,
                    reply_to: r.try_get("reply_to")?,
                })
            })
            .collect()
    }

    pub(crate) async fn insert_chat_message(
        &self,
        id: &str,
        content: &str,
        reply_to: Option<&str>,
    ) -> DatabaseResult<()> {
        sqlx::query("INSERT INTO character_messages(id, world_id, character_id, role, content, created_at, reply_to) VALUES (?, (SELECT value FROM database_metadata WHERE key = 'active_world_id'), 'hikari', ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), ?) ON CONFLICT(id) DO NOTHING")
            .bind(id).bind(if reply_to.is_some() { "character" } else { "player" })
            .bind(content).bind(reply_to).execute(self.database.pool()).await?;
        Ok(())
    }
}
