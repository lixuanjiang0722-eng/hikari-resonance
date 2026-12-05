use super::{GameSaves, Profile, Result, PROFILE, VERSION};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PracticeSession {
    id: String,
    started_at: String,
    ended_at: String,
    duration_seconds: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PracticeLog {
    save_name: String,
    timezone: String,
    session_count: i64,
    total_seconds: i64,
    sessions: Vec<PracticeSession>,
}

// A practice session is a successfully committed game action with a positive time interval.
const PRACTICE_FILTER: &str = "save_id = ? AND kind = 'practice' AND request_json IS NOT NULL
    AND unixepoch(world_time) > unixepoch(start_time)";

impl GameSaves {
    pub(crate) async fn practice_log(&self) -> Result<Option<PracticeLog>> {
        let profile: Profile = serde_json::from_str(PROFILE)?;
        let mut tx = self.0.begin().await?;
        let active: Option<(String, String, String)> = sqlx::query_as(
            "SELECT s.id, s.name, g.timezone FROM active_game a
             JOIN game_saves s ON s.id = a.save_id
             JOIN game_state g ON g.save_id = s.id
             WHERE a.singleton = 1 AND s.deleted_at IS NULL
             AND s.version = ? AND s.profile_version = ? AND s.character_id = ?",
        )
        .bind(VERSION)
        .bind(profile.version)
        .bind(profile.identity.id)
        .fetch_optional(&mut *tx)
        .await?;
        let Some((id, save_name, timezone)) = active else {
            return Ok(None);
        };

        let totals = format!(
            "SELECT count(*), coalesce(sum(unixepoch(world_time) - unixepoch(start_time)), 0)
             FROM game_events WHERE {PRACTICE_FILTER}"
        );
        let (session_count, total_seconds) = sqlx::query_as(&totals)
            .bind(&id)
            .fetch_one(&mut *tx)
            .await?;
        let recent = format!(
            "SELECT id, start_time AS started_at, world_time AS ended_at,
                    unixepoch(world_time) - unixepoch(start_time) AS duration_seconds
             FROM game_events WHERE {PRACTICE_FILTER}
             ORDER BY rowid DESC LIMIT 30"
        );
        let sessions = sqlx::query_as(&recent)
            .bind(&id)
            .fetch_all(&mut *tx)
            .await?;
        tx.commit().await?;
        Ok(Some(PracticeLog {
            save_name,
            timezone,
            session_count,
            total_seconds,
            sessions,
        }))
    }
}
