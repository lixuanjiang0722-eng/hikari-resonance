use super::SqliteRepository;
use crate::database::{DatabaseResult, DatabaseError};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, Clone, Serialize, FromRow, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Turn {
    pub id: String,
    pub conversation_id: String,
    pub actor_id: String,
    pub actor_kind: String,
    pub origin: String,
    pub content: String,
    pub created_at: String,
    pub world_timestamp: String,
    pub reply_to: Option<String>,
}

impl SqliteRepository<'_> {
    pub(crate) async fn conversation(&self, npc: &str, version: &str) -> DatabaseResult<String> {
        if !self.chat_npc_available(npc, version).await? {
            return Err(DatabaseError::InvalidGal("NPC is not approved and discovered for this profile".into()));
        }
        let world = self.world_identity().await?.world_id;
        let id = format!("{world}:{npc}:{version}");
        sqlx::query("INSERT INTO npc_threads(thread_id,world_id,npc_id,profile_version,created_at) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING")
            .bind(&id).bind(&world).bind(npc).bind(version).bind(chrono::Utc::now().to_rfc3339()).execute(self.database.pool()).await?;
        Ok(id)
    }

    pub(crate) async fn chat_npc_available(&self, npc: &str, version: &str) -> DatabaseResult<bool> {
        let count:i64=sqlx::query_scalar("SELECT count(*) FROM approved_npcs n JOIN database_metadata m ON m.key='active_world_id' AND m.value=n.world_id WHERE n.npc_id=? AND n.canon_version=? AND n.discovered_by_player=1")
            .bind(npc).bind(version).fetch_one(self.database.pool()).await?;
        Ok(count==1)
    }

    // Only active-world, explicitly approved-profile conversation data. Never legacy/sealed/Reality joins.
    pub(crate) async fn turns(&self, npc: &str, version: &str) -> DatabaseResult<Vec<Turn>> {
        sqlx::query_as::<_,Turn>("SELECT t.turn_id AS id,t.thread_id AS conversation_id,t.actor_id,lower(t.actor_kind) AS actor_kind,t.origin,t.content,t.created_at,COALESCE(t.world_timestamp,'') AS world_timestamp,t.reply_to FROM npc_turns t JOIN npc_threads c ON c.thread_id=t.thread_id JOIN approved_npcs n ON n.world_id=c.world_id AND n.npc_id=c.npc_id JOIN database_metadata m ON m.key='active_world_id' AND m.value=c.world_id WHERE c.npc_id=? AND c.profile_version=? AND n.discovered_by_player=1 AND n.canon_version=c.profile_version AND t.visibility IN ('PLAYER','DISCOVERED') ORDER BY t.rowid")
            .bind(npc).bind(version).fetch_all(self.database.pool()).await
            .map_err(Into::into)
    }

    pub(crate) async fn save_turn(&self, turn: &Turn) -> DatabaseResult<()> {
        sqlx::query("INSERT INTO npc_turns(turn_id,thread_id,actor_id,actor_kind,origin,content,created_at,world_timestamp,reply_to,visibility,client_request_id) VALUES(?,?,?,?,?,?,?,?,?,'PLAYER',?)")
            .bind(&turn.id).bind(&turn.conversation_id).bind(&turn.actor_id).bind(turn.actor_kind.to_uppercase())
            .bind(&turn.origin).bind(&turn.content).bind(&turn.created_at).bind(&turn.world_timestamp)
            .bind(&turn.reply_to).bind(if turn.actor_kind=="player" {Some(&turn.id)} else {None}).execute(self.database.pool()).await?;
        Ok(())
    }
}
