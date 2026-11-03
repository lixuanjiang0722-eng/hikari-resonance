use super::SqliteRepository;
use crate::database::{DatabaseError, DatabaseResult};
use chrono::Utc;
use serde::Serialize;
use sqlx::Row;

/// Public player-facing information only. The private canonical profile never leaves here.
#[derive(Debug, Clone, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApprovedNpcSummary {
    pub npc_id: String,
    pub display_name: String,
}

/// A new conversation can exist only for a separately approved non-player NPC.
#[derive(Debug, Clone, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NpcThread {
    pub thread_id: String,
    pub npc_id: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VisibleNpcTurn {
    pub turn_id: String,
    pub thread_id: String,
    pub actor_kind: String,
    pub actor_id: String,
    pub origin: String,
    pub content: String,
    pub created_at: String,
}

fn valid_id(value: &str, label: &str) -> DatabaseResult<()> {
    if value.len() > 128 || value.is_empty()
        || !value.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
    {
        return Err(DatabaseError::InvalidGal(format!("invalid {label}")));
    }
    Ok(())
}

fn valid_message(value: &str) -> DatabaseResult<()> {
    let size = value.chars().count();
    if value.trim().is_empty() || size > 4000 {
        return Err(DatabaseError::InvalidGal(
            "message requires 1-4000 nonempty characters".to_owned(),
        ));
    }
    Ok(())
}

impl<'database> SqliteRepository<'database> {
    /// Return no entries until canon approval. A proposed/legacy character never appears.
    pub async fn approved_npcs(&self) -> DatabaseResult<Vec<ApprovedNpcSummary>> {
        let rows = sqlx::query(
            "SELECT n.npc_id, n.display_name FROM approved_npcs n \
             JOIN database_metadata m ON m.key = 'active_world_id' \
             AND m.value = n.world_id WHERE n.discovered_by_player = 1 ORDER BY n.npc_id",
        )
        .fetch_all(self.database.pool())
        .await?;
        rows.into_iter()
            .map(|row| {
                Ok(ApprovedNpcSummary {
                    npc_id: row.try_get("npc_id")?,
                    display_name: row.try_get("display_name")?,
                })
            })
            .collect()
    }

    pub async fn create_npc_thread(&self, npc_id: &str) -> DatabaseResult<NpcThread> {
        valid_id(npc_id, "NPC id")?;
        if matches!(npc_id, "hikari" | "narrator") {
            return Err(DatabaseError::InvalidGal(
                "the human-controlled player and narrator are not NPCs".to_owned(),
            ));
        }
        let mut tx = self.database.pool().begin().await?;
        let world_id = Self::active_world_id(&mut tx).await?;
        let exists: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM approved_npcs WHERE world_id = ? AND npc_id = ? AND discovered_by_player = 1",
        )
        .bind(&world_id)
        .bind(npc_id)
        .fetch_one(&mut *tx)
        .await?;
        if exists != 1 {
            return Err(DatabaseError::InvalidGal(
                "no approved NPC is registered in this world".to_owned(),
            ));
        }
        let created_at = Utc::now().to_rfc3339();
        let row = sqlx::query(
            "INSERT INTO npc_threads(thread_id, world_id, npc_id, created_at) \
             VALUES ('thread_' || lower(hex(randomblob(16))), ?, ?, ?) \
             RETURNING thread_id",
        )
        .bind(&world_id)
        .bind(npc_id)
        .bind(&created_at)
        .fetch_one(&mut *tx)
        .await?;
        let thread_id: String = row.try_get("thread_id")?;
        tx.commit().await?;
        Ok(NpcThread {
            thread_id,
            npc_id: npc_id.to_owned(),
            created_at,
        })
    }

    /// Only the human-input Tauri command calls this method. The client cannot set actor_kind.
    /// A repeated request id returns the same row; a changed body with that id is rejected.
    pub async fn append_player_turn(
        &self,
        thread_id: &str,
        request_id: &str,
        content: &str,
    ) -> DatabaseResult<VisibleNpcTurn> {
        valid_id(thread_id, "thread id")?;
        valid_id(request_id, "request id")?;
        valid_message(content)?;
        let mut tx = self.database.pool().begin().await?;
        let world_id = Self::active_world_id(&mut tx).await?;
        let count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM npc_threads WHERE thread_id = ? AND world_id = ?",
        )
        .bind(thread_id)
        .bind(&world_id)
        .fetch_one(&mut *tx)
        .await?;
        if count != 1 {
            return Err(DatabaseError::InvalidGal(
                "conversation does not belong to the current world".to_owned(),
            ));
        }
        sqlx::query(
            "INSERT INTO npc_turns(turn_id, thread_id, actor_kind, actor_id, origin, \
             content, visibility, created_at, client_request_id) \
             VALUES ('turn_' || lower(hex(randomblob(16))), ?, 'PLAYER', 'hikari', \
             'human_input', ?, 'PLAYER', ?, ?) \
             ON CONFLICT(thread_id, client_request_id) DO NOTHING",
        )
        .bind(thread_id)
        .bind(content)
        .bind(Utc::now().to_rfc3339())
        .bind(request_id)
        .execute(&mut *tx)
        .await?;
        let row = sqlx::query(
            "SELECT turn_id, thread_id, actor_kind, actor_id, origin, content, created_at \
             FROM npc_turns WHERE thread_id = ? AND client_request_id = ?",
        )
        .bind(thread_id)
        .bind(request_id)
        .fetch_one(&mut *tx)
        .await?;
        let turn = VisibleNpcTurn {
            turn_id: row.try_get("turn_id")?,
            thread_id: row.try_get("thread_id")?,
            actor_kind: row.try_get("actor_kind")?,
            actor_id: row.try_get("actor_id")?,
            origin: row.try_get("origin")?,
            content: row.try_get("content")?,
            created_at: row.try_get("created_at")?,
        };
        if turn.actor_kind != "PLAYER" || turn.actor_id != "hikari"
            || turn.origin != "human_input" || turn.content != content
        {
            return Err(DatabaseError::InvalidGal(
                "request id was already used for another message".to_owned(),
            ));
        }
        tx.commit().await?;
        Ok(turn)
    }

    /// Player-facing read is scoped both by the active world and by visibility.
    /// Historical character_messages (AI-Hikari) are NEVER consulted.
    pub async fn visible_npc_turns(&self, thread_id: &str) -> DatabaseResult<Vec<VisibleNpcTurn>> {
        valid_id(thread_id, "thread id")?;
        let rows = sqlx::query(
            "SELECT t.turn_id, t.thread_id, t.actor_kind, t.actor_id, t.origin, \
             t.content, t.created_at FROM npc_turns t \
             JOIN npc_threads c ON c.thread_id = t.thread_id \
             JOIN database_metadata m ON m.key = 'active_world_id' AND m.value = c.world_id \
             WHERE t.thread_id = ? AND t.visibility IN ('PLAYER', 'DISCOVERED') \
             ORDER BY t.created_at, t.turn_id",
        )
        .bind(thread_id)
        .fetch_all(self.database.pool())
        .await?;
        rows.into_iter()
            .map(|row| {
                Ok(VisibleNpcTurn {
                    turn_id: row.try_get("turn_id")?,
                    thread_id: row.try_get("thread_id")?,
                    actor_kind: row.try_get("actor_kind")?,
                    actor_id: row.try_get("actor_id")?,
                    origin: row.try_get("origin")?,
                    content: row.try_get("content")?,
                    created_at: row.try_get("created_at")?,
                })
            })
            .collect()
    }

    /// Internal-only: a future validated NPC model runner may append its OWN speech.
    /// Never expose this as a Tauri command that accepts arbitrary actor identities.
    #[allow(dead_code)]
    pub(crate) async fn append_authorized_npc_turn(
        &self,
        thread_id: &str,
        npc_id: &str,
        content: &str,
    ) -> DatabaseResult<()> {
        valid_id(thread_id, "thread id")?;
        valid_id(npc_id, "NPC id")?;
        valid_message(content)?;
        sqlx::query(
            "INSERT INTO npc_turns(turn_id, thread_id, actor_kind, actor_id, origin, \
             content, visibility, created_at, client_request_id) \
             VALUES ('turn_' || lower(hex(randomblob(16))), ?, 'NPC', ?, 'npc_model', \
             ?, 'DISCOVERED', ?, NULL)",
        )
        .bind(thread_id)
        .bind(npc_id)
        .bind(content)
        .bind(Utc::now().to_rfc3339())
        .execute(self.database.pool())
        .await?;
        Ok(())
    }
}
