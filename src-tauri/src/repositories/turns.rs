use super::SqliteRepository;
use crate::database::DatabaseResult;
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
        let world = self.world_identity().await?.world_id;
        let id = format!("{world}:{npc}:{version}");
        sqlx::query("INSERT INTO npc_conversations(id,world_id,npc_id,profile_version) VALUES(?,?,?,?) ON CONFLICT DO NOTHING")
            .bind(&id).bind(&world).bind(npc).bind(version).execute(self.database.pool()).await?;
        Ok(id)
    }

    // Only active-world, explicitly approved-profile conversation data. Never legacy/sealed/Reality joins.
    pub(crate) async fn turns(&self, npc: &str, version: &str) -> DatabaseResult<Vec<Turn>> {
        sqlx::query_as::<_,Turn>("SELECT t.* FROM actor_turns t JOIN npc_conversations c ON c.id=t.conversation_id JOIN database_metadata m ON m.key='active_world_id' AND m.value=c.world_id WHERE c.npc_id=? AND c.profile_version=? ORDER BY t.rowid")
            .bind(npc).bind(version).fetch_all(self.database.pool()).await
            .map_err(Into::into)
    }

    pub(crate) async fn save_turn(&self, turn: &Turn) -> DatabaseResult<()> {
        sqlx::query("INSERT INTO actor_turns(id,conversation_id,actor_id,actor_kind,origin,content,created_at,world_timestamp,reply_to) VALUES(?,?,?,?,?,?,?,?,?)")
            .bind(&turn.id).bind(&turn.conversation_id).bind(&turn.actor_id).bind(&turn.actor_kind)
            .bind(&turn.origin).bind(&turn.content).bind(&turn.created_at).bind(&turn.world_timestamp)
            .bind(&turn.reply_to).execute(self.database.pool()).await?;
        Ok(())
    }
}
