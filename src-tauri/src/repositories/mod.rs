use crate::database::{Database, DatabaseError, DatabaseResult};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::{Row, Sqlite, Transaction};

mod gal;
mod settings;
mod tasks;
pub(crate) mod turns;
pub use gal::{ApprovedNpcSummary, NpcThread, VisibleNpcTurn};
pub use settings::{AppSettings, UpdateAppSettingsInput};
pub use tasks::{CreateTaskInput, RealityTask};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldSnapshot {
    world_id: String,
    canon_version: String,
    logical_time: String,
    pending_events: i64,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub(crate) struct WorldIdentityRecord {
    pub world_id: String,
    pub canon_version: String,
    pub pending_events: i64,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct WorldClockRecord {
    pub world_id: String,
    pub canon_world_id: String,
    pub timezone_name: String,
    pub utc_offset_minutes: i32,
    pub clock_mode: String,
    pub clock_rate: f64,
    pub debug_time_shift_seconds: i64,
    pub anchor_system_timestamp: String,
    pub anchor_world_timestamp: String,
    pub previous_open_system_timestamp: Option<String>,
    pub last_open_system_timestamp: String,
    pub last_simulated_world_timestamp: String,
}

pub(crate) struct NewWorldClockRecord<'value> {
    pub world_id: &'value str,
    pub canon_world_id: &'value str,
    pub timezone_name: &'value str,
    pub utc_offset_minutes: i32,
    pub clock_mode: &'value str,
    pub clock_rate: f64,
    pub debug_time_shift_seconds: i64,
    pub anchor_system_timestamp: &'value str,
    pub anchor_world_timestamp: &'value str,
    pub last_open_system_timestamp: &'value str,
    pub last_simulated_world_timestamp: &'value str,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineEvent {
    event_id: String,
    device_id: String,
    occurred_at: String,
    recorded_at: String,
    origin: String,
    schema_version: i64,
    kind: String,
    payload: Value,
}

#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Visibility {
    Player,
    Discovered,
    Sealed,
    DeveloperSecret,
}

impl Visibility {
    fn as_database_value(self) -> &'static str {
        match self {
            Self::Player => "PLAYER",
            Self::Discovered => "DISCOVERED",
            Self::Sealed => "SEALED",
            Self::DeveloperSecret => "DEVELOPER_SECRET",
        }
    }
}

impl TryFrom<&str> for Visibility {
    type Error = DatabaseError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "PLAYER" => Ok(Self::Player),
            "DISCOVERED" => Ok(Self::Discovered),
            "SEALED" => Ok(Self::Sealed),
            "DEVELOPER_SECRET" => Ok(Self::DeveloperSecret),
            other => Err(DatabaseError::InvalidVisibility(other.to_owned())),
        }
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RealityRecordInput {
    record_id: String,
    kind: String,
    occurred_at: String,
    summary: String,
    visibility: Visibility,
}

#[derive(Debug, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerRealityRecord {
    record_id: String,
    kind: String,
    occurred_at: String,
    summary: String,
    visibility: Visibility,
}

#[derive(Debug, Serialize)]
pub struct AppendEventResult {
    pub applied: bool,
}

pub struct SqliteRepository<'database> {
    database: &'database Database,
}

impl<'database> SqliteRepository<'database> {
    pub fn new(database: &'database Database) -> Self {
        Self { database }
    }

    pub async fn world_snapshot(&self) -> DatabaseResult<WorldSnapshot> {
        let row = sqlx::query(
            "SELECT w.world_id, w.canon_version, \
                    strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AS logical_time, \
                    (SELECT COUNT(*) FROM world_events e \
                     WHERE e.world_id = w.world_id AND e.applied_at IS NULL) AS pending_events \
             FROM worlds w \
             JOIN database_metadata m ON m.key = 'active_world_id' AND m.value = w.world_id",
        )
        .fetch_one(self.database.pool())
        .await?;

        Ok(WorldSnapshot {
            world_id: row.try_get("world_id")?,
            canon_version: row.try_get("canon_version")?,
            logical_time: row.try_get("logical_time")?,
            pending_events: row.try_get("pending_events")?,
        })
    }

    pub(crate) async fn world_identity(&self) -> DatabaseResult<WorldIdentityRecord> {
        let row = sqlx::query(
            r#"SELECT w.world_id, w.canon_version,
                      (SELECT COUNT(*) FROM world_events e
                       WHERE e.world_id = w.world_id AND e.applied_at IS NULL) AS pending_events
               FROM worlds w
               JOIN database_metadata m ON m.key = 'active_world_id' AND m.value = w.world_id"#,
        )
        .fetch_one(self.database.pool())
        .await?;

        Ok(WorldIdentityRecord {
            world_id: row.try_get("world_id")?,
            canon_version: row.try_get("canon_version")?,
            pending_events: row.try_get("pending_events")?,
        })
    }

    pub(crate) async fn world_clock(&self) -> DatabaseResult<Option<WorldClockRecord>> {
        let row = sqlx::query(
            r#"SELECT c.world_id, c.canon_world_id, c.timezone_name, c.utc_offset_minutes,
                      c.clock_mode, c.clock_rate, c.debug_time_shift_seconds,
                      c.anchor_system_timestamp, c.anchor_world_timestamp,
                      c.previous_open_system_timestamp, c.last_open_system_timestamp,
                      c.last_simulated_world_timestamp
               FROM world_clock_state c
               JOIN database_metadata m ON m.key = 'active_world_id' AND m.value = c.world_id"#,
        )
        .fetch_optional(self.database.pool())
        .await?;

        row.map(|row| {
            Ok(WorldClockRecord {
                world_id: row.try_get("world_id")?,
                canon_world_id: row.try_get("canon_world_id")?,
                timezone_name: row.try_get("timezone_name")?,
                utc_offset_minutes: row.try_get("utc_offset_minutes")?,
                clock_mode: row.try_get("clock_mode")?,
                clock_rate: row.try_get("clock_rate")?,
                debug_time_shift_seconds: row.try_get("debug_time_shift_seconds")?,
                anchor_system_timestamp: row.try_get("anchor_system_timestamp")?,
                anchor_world_timestamp: row.try_get("anchor_world_timestamp")?,
                previous_open_system_timestamp: row.try_get("previous_open_system_timestamp")?,
                last_open_system_timestamp: row.try_get("last_open_system_timestamp")?,
                last_simulated_world_timestamp: row.try_get("last_simulated_world_timestamp")?,
            })
        })
        .transpose()
    }

    pub(crate) async fn create_world_clock(
        &self,
        clock: &NewWorldClockRecord<'_>,
    ) -> DatabaseResult<()> {
        sqlx::query(
            r#"INSERT INTO world_clock_state(
                   world_id, canon_world_id, timezone_name, utc_offset_minutes, clock_mode,
                   clock_rate, debug_time_shift_seconds, anchor_system_timestamp,
                   anchor_world_timestamp, previous_open_system_timestamp,
                   last_open_system_timestamp, last_simulated_world_timestamp
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)"#,
        )
        .bind(clock.world_id)
        .bind(clock.canon_world_id)
        .bind(clock.timezone_name)
        .bind(clock.utc_offset_minutes)
        .bind(clock.clock_mode)
        .bind(clock.clock_rate)
        .bind(clock.debug_time_shift_seconds)
        .bind(clock.anchor_system_timestamp)
        .bind(clock.anchor_world_timestamp)
        .bind(clock.last_open_system_timestamp)
        .bind(clock.last_simulated_world_timestamp)
        .execute(self.database.pool())
        .await?;
        Ok(())
    }

    pub(crate) async fn record_world_open(
        &self,
        world_id: &str,
        system_timestamp: &str,
        simulated_world_timestamp: &str,
    ) -> DatabaseResult<()> {
        let result = sqlx::query(
            r#"UPDATE world_clock_state
               SET previous_open_system_timestamp = last_open_system_timestamp,
                   last_open_system_timestamp = ?,
                   last_simulated_world_timestamp = ?
               WHERE world_id = ?"#,
        )
        .bind(system_timestamp)
        .bind(simulated_world_timestamp)
        .bind(world_id)
        .execute(self.database.pool())
        .await?;

        if result.rows_affected() != 1 {
            return Err(DatabaseError::InvalidWorldState(format!(
                "expected one clock row for {world_id}, updated {}",
                result.rows_affected()
            )));
        }
        Ok(())
    }

    pub async fn append_world_event(&self, event: &TimelineEvent) -> DatabaseResult<bool> {
        let mut transaction = self.database.pool().begin().await?;
        let applied = Self::insert_event(&mut transaction, event).await?;
        transaction.commit().await?;
        Ok(applied)
    }

    pub async fn record_reality_event(
        &self,
        event: &TimelineEvent,
        record: &RealityRecordInput,
    ) -> DatabaseResult<bool> {
        let mut transaction = self.database.pool().begin().await?;
        if !Self::insert_event(&mut transaction, event).await? {
            transaction.rollback().await?;
            return Ok(false);
        }

        let world_id = Self::active_world_id(&mut transaction).await?;
        sqlx::query(
            "INSERT INTO reality_records( \
                record_id, world_id, kind, occurred_at, summary, visibility, created_event_id \
             ) VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(&record.record_id)
        .bind(world_id)
        .bind(&record.kind)
        .bind(&record.occurred_at)
        .bind(&record.summary)
        .bind(record.visibility.as_database_value())
        .bind(&event.event_id)
        .execute(&mut *transaction)
        .await?;

        transaction.commit().await?;
        Ok(true)
    }

    pub async fn player_reality_records(&self) -> DatabaseResult<Vec<PlayerRealityRecord>> {
        let rows = sqlx::query(
            "SELECT r.record_id, r.kind, r.occurred_at, r.summary, r.visibility \
             FROM reality_records r \
             JOIN database_metadata m ON m.key = 'active_world_id' AND m.value = r.world_id \
             WHERE r.visibility IN ('PLAYER', 'DISCOVERED') \
             ORDER BY r.occurred_at, r.record_id",
        )
        .fetch_all(self.database.pool())
        .await?;

        rows.into_iter()
            .map(|row| {
                let visibility: String = row.try_get("visibility")?;
                Ok(PlayerRealityRecord {
                    record_id: row.try_get("record_id")?,
                    kind: row.try_get("kind")?,
                    occurred_at: row.try_get("occurred_at")?,
                    summary: row.try_get("summary")?,
                    visibility: Visibility::try_from(visibility.as_str())?,
                })
            })
            .collect()
    }

    async fn insert_event(
        transaction: &mut Transaction<'_, Sqlite>,
        event: &TimelineEvent,
    ) -> DatabaseResult<bool> {
        let world_id = Self::active_world_id(transaction).await?;
        let payload_json = serde_json::to_string(&event.payload)?;
        let result = sqlx::query(
            "INSERT INTO world_events( \
                event_id, world_id, device_id, occurred_at, recorded_at, applied_at, \
                origin, kind, schema_version, payload_json \
             ) VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), ?, ?, ?, ?) \
             ON CONFLICT(event_id) DO NOTHING",
        )
        .bind(&event.event_id)
        .bind(world_id)
        .bind(&event.device_id)
        .bind(&event.occurred_at)
        .bind(&event.recorded_at)
        .bind(&event.origin)
        .bind(&event.kind)
        .bind(event.schema_version)
        .bind(payload_json)
        .execute(&mut **transaction)
        .await?;

        Ok(result.rows_affected() == 1)
    }

    async fn active_world_id(transaction: &mut Transaction<'_, Sqlite>) -> DatabaseResult<String> {
        Ok(
            sqlx::query_scalar("SELECT value FROM database_metadata WHERE key = 'active_world_id'")
                .fetch_one(&mut **transaction)
                .await?,
        )
    }
}

#[cfg(test)]
mod gal_tests;

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    async fn test_database() -> (TempDir, Database) {
        let directory = tempfile::tempdir().expect("create test database directory");
        let database = Database::open(directory.path().join("world.sqlite3"))
            .await
            .expect("open test database");
        (directory, database)
    }

    fn event(event_id: &str) -> TimelineEvent {
        TimelineEvent {
            event_id: event_id.to_owned(),
            device_id: "test-desktop".to_owned(),
            occurred_at: "2026-09-03T00:00:00.000Z".to_owned(),
            recorded_at: "2026-09-03T00:00:00.000Z".to_owned(),
            origin: "database-test".to_owned(),
            schema_version: 1,
            kind: "reality-recorded".to_owned(),
            payload: serde_json::json!({"test": true}),
        }
    }

    fn record(record_id: &str, visibility: Visibility) -> RealityRecordInput {
        RealityRecordInput {
            record_id: record_id.to_owned(),
            kind: "study".to_owned(),
            occurred_at: "2026-09-03T00:00:00.000Z".to_owned(),
            summary: format!("summary-{record_id}"),
            visibility,
        }
    }

    #[tokio::test]
    async fn migration_executes_and_persists_required_metadata() {
        let (_directory, database) = test_database().await;
        let migration_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM _sqlx_migrations WHERE version = 1 AND success = 1",
        )
        .fetch_one(database.pool())
        .await
        .expect("read migration metadata");
        let metadata_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM database_metadata \
             WHERE key IN ('application_id', 'database_format_version', 'schema_version', \
                           'created_at', 'active_world_id')",
        )
        .fetch_one(database.pool())
        .await
        .expect("read database metadata");
        let snapshot = SqliteRepository::new(&database)
            .world_snapshot()
            .await
            .expect("load seeded world");

        assert_eq!(migration_count, 1);
        assert_eq!(metadata_count, 5);
        assert!(snapshot.world_id.starts_with("world_"));
        assert_eq!(snapshot.canon_version, "0.1.0");
    }

    #[tokio::test]
    async fn migration_rerun_is_safe() {
        let (_directory, database) = test_database().await;
        database.migrate().await.expect("rerun migrations");
        database.migrate().await.expect("rerun migrations again");

        let migration_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM _sqlx_migrations")
            .fetch_one(database.pool())
            .await
            .expect("count migration records");
        let world_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM worlds")
            .fetch_one(database.pool())
            .await
            .expect("count worlds");

        assert_eq!(migration_count, 7);
        assert_eq!(world_count, 1);
    }

    #[tokio::test]
    async fn data_persists_after_database_reopen() {
        let directory = tempfile::tempdir().expect("create test database directory");
        let path = directory.path().join("world.sqlite3");
        let database = Database::open(path.clone()).await.expect("open database");
        let repository = SqliteRepository::new(&database);
        assert!(repository
            .record_reality_event(
                &event("event-persist"),
                &record("record-persist", Visibility::Player)
            )
            .await
            .expect("write record"));
        database.close().await;

        let reopened = Database::open(path).await.expect("reopen database");
        let records = SqliteRepository::new(&reopened)
            .player_reality_records()
            .await
            .expect("read persisted record");

        assert_eq!(records.len(), 1);
        assert_eq!(records[0].record_id, "record-persist");
    }

    #[tokio::test]
    async fn duplicate_event_id_is_applied_only_once() {
        let (_directory, database) = test_database().await;
        let repository = SqliteRepository::new(&database);
        let duplicate_event = event("event-duplicate");
        let duplicate_record = record("record-duplicate", Visibility::Player);

        assert!(repository
            .record_reality_event(&duplicate_event, &duplicate_record)
            .await
            .expect("apply first event"));
        assert!(!repository
            .record_reality_event(&duplicate_event, &duplicate_record)
            .await
            .expect("reject duplicate event"));

        let event_count: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM world_events WHERE event_id = ?")
                .bind("event-duplicate")
                .fetch_one(database.pool())
                .await
                .expect("count events");
        let record_count: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM reality_records WHERE record_id = ?")
                .bind("record-duplicate")
                .fetch_one(database.pool())
                .await
                .expect("count records");

        assert_eq!(event_count, 1);
        assert_eq!(record_count, 1);
    }

    #[tokio::test]
    async fn player_repository_cannot_retrieve_sealed_records() {
        let (_directory, database) = test_database().await;
        let repository = SqliteRepository::new(&database);
        let visibilities = [
            Visibility::Player,
            Visibility::Discovered,
            Visibility::Sealed,
            Visibility::DeveloperSecret,
        ];

        for (index, visibility) in visibilities.into_iter().enumerate() {
            repository
                .record_reality_event(
                    &event(&format!("event-visibility-{index}")),
                    &record(&format!("record-visibility-{index}"), visibility),
                )
                .await
                .expect("write visibility fixture");
        }

        let player_records = repository
            .player_reality_records()
            .await
            .expect("read player records");
        let summaries: Vec<&str> = player_records
            .iter()
            .map(|record| record.summary.as_str())
            .collect();

        assert_eq!(player_records.len(), 2);
        assert!(!summaries
            .iter()
            .any(|summary| summary.contains("record-visibility-2")));
        assert!(!summaries
            .iter()
            .any(|summary| summary.contains("record-visibility-3")));
        assert!(player_records.iter().all(|record| matches!(
            record.visibility,
            Visibility::Player | Visibility::Discovered
        )));
    }
}
