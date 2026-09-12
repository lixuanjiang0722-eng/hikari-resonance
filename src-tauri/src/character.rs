use crate::database::Database;
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize, Debug, PartialEq)]
pub struct Character {
    pub id: String,
    pub name: String,
    pub display_name: String,
    pub description: String,
    // Foundation installation time, not a fictional biography fact.
    #[serde(default)]
    pub created_at: String,
}

#[derive(Serialize)]
pub struct RuntimeFoundation {
    character: Character,
    app_version: &'static str,
    database_status: &'static str,
    character_count: usize,
}

async fn load(database: &Database) -> Result<RuntimeFoundation, String> {
    let mut characters: Vec<Character> =
        vec![
            serde_json::from_str(include_str!("../characters/hikari.json"))
                .map_err(|_| "角色定义无法加载。")?,
        ];
    let created_at: String =
        sqlx::query_scalar("SELECT strftime('%Y-%m-%dT%H:%M:%fZ', installed_on) FROM _sqlx_migrations WHERE version = 5 AND success = 1")
            .fetch_one(database.pool())
            .await
            .map_err(|_| "本地数据库不可用。")?;
    let character_count = characters.len();
    let mut character = characters.remove(0);
    character.created_at = created_at;
    Ok(RuntimeFoundation {
        character,
        app_version: env!("CARGO_PKG_VERSION"),
        database_status: "READY",
        character_count,
    })
}

#[tauri::command]
pub async fn get_runtime_foundation(
    database: tauri::State<'_, Database>,
) -> Result<RuntimeFoundation, String> {
    load(&database).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn character_and_empty_schema_survive_reopen() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("foundation.sqlite3");
        let database = Database::open(path.clone()).await.unwrap();
        let original = load(&database).await.unwrap();
        assert_eq!(original.character.id, "hikari");
        assert_eq!(original.character.name, "白川光");
        assert_eq!(original.character.display_name, "Shirakawa Hikari");
        assert_eq!(original.character.description, "French horn student");
        assert!(!original.character.created_at.is_empty());
        assert_eq!(original.character_count, 1);
        assert_eq!(original.database_status, "READY");
        assert_eq!(original.app_version, env!("CARGO_PKG_VERSION"));
        let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM conversation_messages")
            .fetch_one(database.pool())
            .await
            .unwrap();
        assert_eq!(count, 0);
        for role in ["player", "character"] {
            sqlx::query("INSERT INTO conversation_messages VALUES (?, 'hikari', ?, 'test fixture', '2026-09-12T00:00:00Z')")
                .bind(role).bind(role).execute(database.pool()).await.unwrap();
        }
        assert!(sqlx::query(
            "INSERT INTO conversation_messages VALUES ('bad', 'hikari', 'system', 'test', 'now')"
        )
        .execute(database.pool())
        .await
        .is_err());
        assert!(sqlx::query("INSERT INTO conversation_messages VALUES ('bad-character', 'unknown', 'player', 'test', 'now')").execute(database.pool()).await.is_err());
        database.close().await;
        let reopened = Database::open(path).await.unwrap();
        reopened.migrate().await.unwrap();
        assert_eq!(load(&reopened).await.unwrap().character, original.character);
        let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM conversation_messages")
            .fetch_one(reopened.pool())
            .await
            .unwrap();
        assert_eq!(count, 2);
        let version: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM _sqlx_migrations WHERE version = 5 AND success = 1",
        )
        .fetch_one(reopened.pool())
        .await
        .unwrap();
        assert_eq!(version, 1);
    }
}
