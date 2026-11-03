use crate::{
    canon::{CanonDocument, CanonError, CanonLoader},
    database::{Database, DatabaseError},
    repositories::{NewWorldClockRecord, SqliteRepository, WorldClockRecord},
};
use chrono::Timelike;
use chrono::{DateTime, Duration, FixedOffset, SecondsFormat, Utc};
use serde::Serialize;
use std::{error::Error, fmt};

const CLOCK_RUNNING: &str = "RUNNING";
const CLOCK_PAUSED: &str = "PAUSED";

#[derive(Debug)]
pub enum WorldEngineError {
    Database(DatabaseError),
    InvalidClock(String),
}

impl fmt::Display for WorldEngineError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Database(error) => error.fmt(formatter),
            Self::InvalidClock(message) => write!(formatter, "world clock error: {message}"),
        }
    }
}

impl Error for WorldEngineError {}

impl From<DatabaseError> for WorldEngineError {
    fn from(error: DatabaseError) -> Self {
        Self::Database(error)
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CanonLoadStatus {
    loaded: bool,
    message: String,
    entity_count: usize,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldStatus {
    system_timestamp: String,
    world_timestamp: Option<String>,
    timezone: Option<String>,
    utc_offset_minutes: Option<i32>,
    world_id: String,
    canon_world_id: Option<String>,
    world_display_name: Option<String>,
    canon_version: String,
    clock_status: String,
    clock_rate: Option<f64>,
    debug_time_shift_seconds: Option<i64>,
    anchor_system_timestamp: Option<String>,
    anchor_world_timestamp: Option<String>,
    previous_open_system_timestamp: Option<String>,
    last_open_system_timestamp: Option<String>,
    last_simulated_world_timestamp: Option<String>,
    pending_events: i64,
    database_status: String,
    canon: CanonLoadStatus,
}

pub struct WorldEngine {
    canon: Result<CanonDocument, CanonError>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatClock {
    pub real_timestamp: String,
    pub world_timestamp: String,
    pub timezone: String,
    pub clock_status: String,
    pub day_period: String,
}

impl WorldEngine {
    pub async fn chat_clock(
        &self,
        database: &Database,
        now: DateTime<Utc>,
    ) -> Result<ChatClock, WorldEngineError> {
        let status = self.status(database, now).await?;
        let timestamp = status
            .world_timestamp
            .ok_or_else(|| WorldEngineError::InvalidClock("世界时钟不可用".into()))?;
        let local = DateTime::parse_from_rfc3339(&timestamp)
            .map_err(|_| WorldEngineError::InvalidClock("世界时间格式无效".into()))?;
        let period = match local.hour() {
            0..=4 => "凌晨",
            5..=10 => "上午",
            11..=12 => "中午",
            13..=17 => "下午",
            _ => "晚上",
        };
        Ok(ChatClock {
            real_timestamp: now.with_timezone(&chrono::Local).to_rfc3339(),
            world_timestamp: timestamp,
            timezone: status.timezone.unwrap_or_default(),
            clock_status: status.clock_status,
            day_period: period.into(),
        })
    }
}

impl WorldEngine {
    pub fn load_default() -> Self {
        Self {
            canon: CanonLoader::load_embedded(),
        }
    }

    #[cfg(test)]
    fn with_canon(canon: CanonDocument) -> Self {
        Self { canon: Ok(canon) }
    }

    pub async fn initialize(
        &self,
        database: &Database,
        system_now: DateTime<Utc>,
    ) -> Result<(), WorldEngineError> {
        let canon = match &self.canon {
            Ok(canon) => canon,
            Err(_) => return Ok(()),
        };
        let repository = SqliteRepository::new(database);
        let identity = repository.world_identity().await?;
        validate_canon_identity(canon, &identity.canon_version)?;
        let system_timestamp = format_system_timestamp(system_now);

        if let Some(clock) = repository.world_clock().await? {
            validate_clock_identity(canon, &clock)?;
            let world_timestamp = format_world_timestamp(world_timestamp_at(&clock, system_now)?);
            repository
                .record_world_open(&identity.world_id, &system_timestamp, &world_timestamp)
                .await?;
            return Ok(());
        }

        let offset = fixed_offset(canon.world.clock.utc_offset_minutes)?;
        let anchor_world = system_now.with_timezone(&offset);
        let initial_world = anchor_world
            .checked_add_signed(Duration::seconds(
                canon.world.clock.debug_time_shift_seconds,
            ))
            .ok_or_else(|| {
                WorldEngineError::InvalidClock(
                    "debug time shift exceeds the supported timestamp range".to_owned(),
                )
            })?;
        let anchor_world_timestamp = format_world_timestamp(anchor_world);
        let initial_world_timestamp = format_world_timestamp(initial_world);
        repository
            .create_world_clock(&NewWorldClockRecord {
                world_id: &identity.world_id,
                canon_world_id: &canon.world.world_id,
                timezone_name: &canon.world.clock.timezone,
                utc_offset_minutes: canon.world.clock.utc_offset_minutes,
                clock_mode: if canon.world.clock.paused {
                    CLOCK_PAUSED
                } else {
                    CLOCK_RUNNING
                },
                clock_rate: canon.world.clock.rate,
                debug_time_shift_seconds: canon.world.clock.debug_time_shift_seconds,
                anchor_system_timestamp: &system_timestamp,
                anchor_world_timestamp: &anchor_world_timestamp,
                last_open_system_timestamp: &system_timestamp,
                last_simulated_world_timestamp: &initial_world_timestamp,
            })
            .await?;
        Ok(())
    }

    pub async fn status(
        &self,
        database: &Database,
        system_now: DateTime<Utc>,
    ) -> Result<WorldStatus, WorldEngineError> {
        let repository = SqliteRepository::new(database);
        let identity = repository.world_identity().await?;
        let system_timestamp = format_system_timestamp(system_now);
        let canon = match &self.canon {
            Ok(canon) => canon,
            Err(error) => {
                return Ok(WorldStatus {
                    system_timestamp,
                    world_timestamp: None,
                    timezone: None,
                    utc_offset_minutes: None,
                    world_id: identity.world_id,
                    canon_world_id: None,
                    world_display_name: None,
                    canon_version: identity.canon_version,
                    clock_status: "UNAVAILABLE".to_owned(),
                    clock_rate: None,
                    debug_time_shift_seconds: None,
                    anchor_system_timestamp: None,
                    anchor_world_timestamp: None,
                    previous_open_system_timestamp: None,
                    last_open_system_timestamp: None,
                    last_simulated_world_timestamp: None,
                    pending_events: identity.pending_events,
                    database_status: "READY".to_owned(),
                    canon: CanonLoadStatus {
                        loaded: false,
                        message: error.to_string(),
                        entity_count: 0,
                    },
                });
            }
        };

        validate_canon_identity(canon, &identity.canon_version)?;
        let clock = repository.world_clock().await?.ok_or_else(|| {
            WorldEngineError::InvalidClock(
                "the active world has no persisted world clock state".to_owned(),
            )
        })?;
        validate_clock_identity(canon, &clock)?;
        let current_world_timestamp =
            format_world_timestamp(world_timestamp_at(&clock, system_now)?);

        Ok(WorldStatus {
            system_timestamp,
            world_timestamp: Some(current_world_timestamp),
            timezone: Some(clock.timezone_name),
            utc_offset_minutes: Some(clock.utc_offset_minutes),
            world_id: identity.world_id,
            canon_world_id: Some(clock.canon_world_id),
            world_display_name: Some(canon.world.display_name.clone()),
            canon_version: identity.canon_version,
            clock_status: clock.clock_mode,
            clock_rate: Some(clock.clock_rate),
            debug_time_shift_seconds: Some(clock.debug_time_shift_seconds),
            anchor_system_timestamp: Some(clock.anchor_system_timestamp),
            anchor_world_timestamp: Some(clock.anchor_world_timestamp),
            previous_open_system_timestamp: clock.previous_open_system_timestamp,
            last_open_system_timestamp: Some(clock.last_open_system_timestamp),
            last_simulated_world_timestamp: Some(clock.last_simulated_world_timestamp),
            pending_events: identity.pending_events,
            database_status: "READY".to_owned(),
            canon: CanonLoadStatus {
                loaded: true,
                message: "Canon 已加载并通过引用完整性检查".to_owned(),
                entity_count: canon.entities.len(),
            },
        })
    }
}

fn validate_canon_identity(
    canon: &CanonDocument,
    persisted_canon_version: &str,
) -> Result<(), WorldEngineError> {
    if canon.canon_version != persisted_canon_version {
        return Err(WorldEngineError::InvalidClock(format!(
            "database canon version {persisted_canon_version} does not match loaded canon version {}",
            canon.canon_version
        )));
    }
    Ok(())
}

fn validate_clock_identity(
    canon: &CanonDocument,
    clock: &WorldClockRecord,
) -> Result<(), WorldEngineError> {
    if clock.canon_world_id != canon.world.world_id {
        return Err(WorldEngineError::InvalidClock(format!(
            "persisted canon world {} does not match loaded canon world {}",
            clock.canon_world_id, canon.world.world_id
        )));
    }
    if clock.clock_mode != CLOCK_RUNNING && clock.clock_mode != CLOCK_PAUSED {
        return Err(WorldEngineError::InvalidClock(format!(
            "unsupported persisted clock mode {}",
            clock.clock_mode
        )));
    }
    Ok(())
}

fn world_timestamp_at(
    clock: &WorldClockRecord,
    system_now: DateTime<Utc>,
) -> Result<DateTime<FixedOffset>, WorldEngineError> {
    let anchor_system = DateTime::parse_from_rfc3339(&clock.anchor_system_timestamp)
        .map_err(|error| {
            WorldEngineError::InvalidClock(format!(
                "invalid system clock anchor {}: {error}",
                clock.anchor_system_timestamp
            ))
        })?
        .with_timezone(&Utc);
    let anchor_world =
        DateTime::parse_from_rfc3339(&clock.anchor_world_timestamp).map_err(|error| {
            WorldEngineError::InvalidClock(format!(
                "invalid world clock anchor {}: {error}",
                clock.anchor_world_timestamp
            ))
        })?;
    let elapsed_milliseconds = if clock.clock_mode == CLOCK_PAUSED {
        0.0
    } else {
        system_now
            .signed_duration_since(anchor_system)
            .num_milliseconds() as f64
            * clock.clock_rate
    };
    if !elapsed_milliseconds.is_finite()
        || elapsed_milliseconds < i64::MIN as f64
        || elapsed_milliseconds > i64::MAX as f64
    {
        return Err(WorldEngineError::InvalidClock(
            "scaled clock duration exceeds the supported range".to_owned(),
        ));
    }

    let offset = fixed_offset(clock.utc_offset_minutes)?;
    anchor_world
        .checked_add_signed(Duration::milliseconds(elapsed_milliseconds.round() as i64))
        .and_then(|timestamp| {
            timestamp.checked_add_signed(Duration::seconds(clock.debug_time_shift_seconds))
        })
        .map(|timestamp| timestamp.with_timezone(&offset))
        .ok_or_else(|| {
            WorldEngineError::InvalidClock(
                "computed world timestamp exceeds the supported range".to_owned(),
            )
        })
}

fn fixed_offset(minutes: i32) -> Result<FixedOffset, WorldEngineError> {
    let seconds = minutes
        .checked_mul(60)
        .ok_or_else(|| WorldEngineError::InvalidClock("UTC offset overflows seconds".to_owned()))?;
    FixedOffset::east_opt(seconds).ok_or_else(|| {
        WorldEngineError::InvalidClock(format!("invalid UTC offset in minutes: {minutes}"))
    })
}

fn format_system_timestamp(timestamp: DateTime<Utc>) -> String {
    timestamp.to_rfc3339_opts(SecondsFormat::Millis, true)
}

fn format_world_timestamp(timestamp: DateTime<FixedOffset>) -> String {
    timestamp.to_rfc3339_opts(SecondsFormat::Millis, false)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::canon::CanonLoader;
    use tempfile::TempDir;

    fn time(source: &str) -> DateTime<Utc> {
        DateTime::parse_from_rfc3339(source)
            .expect("parse test timestamp")
            .with_timezone(&Utc)
    }

    fn running_clock() -> WorldClockRecord {
        WorldClockRecord {
            world_id: "world_database_001".to_owned(),
            canon_world_id: "world_saint_garden_001".to_owned(),
            timezone_name: "Asia/Shanghai".to_owned(),
            utc_offset_minutes: 480,
            clock_mode: CLOCK_RUNNING.to_owned(),
            clock_rate: 1.0,
            debug_time_shift_seconds: 0,
            anchor_system_timestamp: "2026-09-04T00:00:00.000Z".to_owned(),
            anchor_world_timestamp: "2026-09-04T08:00:00.000+08:00".to_owned(),
            previous_open_system_timestamp: None,
            last_open_system_timestamp: "2026-09-04T00:00:00.000Z".to_owned(),
            last_simulated_world_timestamp: "2026-09-04T08:00:00.000+08:00".to_owned(),
        }
    }

    async fn database_at(directory: &TempDir) -> Database {
        Database::open(directory.path().join("world.sqlite3"))
            .await
            .expect("open test database")
    }

    #[test]
    fn world_clock_advances_one_to_one() {
        let advanced = world_timestamp_at(&running_clock(), time("2026-09-04T00:01:30.000Z"))
            .expect("advance world clock");

        assert_eq!(
            format_world_timestamp(advanced),
            "2026-09-04T08:01:30.000+08:00"
        );
    }

    #[tokio::test]
    async fn world_identity_and_clock_persist_across_restart() {
        let directory = tempfile::tempdir().expect("create test directory");
        let canon = CanonLoader::load_embedded().expect("load test canon");
        let engine = WorldEngine::with_canon(canon.clone());
        let first_open = time("2026-09-04T00:00:00.000Z");
        let second_open = time("2026-09-04T02:30:00.000Z");

        let database = database_at(&directory).await;
        engine
            .initialize(&database, first_open)
            .await
            .expect("initialize world clock");
        let first_status = engine
            .status(&database, first_open)
            .await
            .expect("read first status");
        database.close().await;

        let reopened = database_at(&directory).await;
        let reopened_engine = WorldEngine::with_canon(canon);
        reopened_engine
            .initialize(&reopened, second_open)
            .await
            .expect("record second open");
        let second_status = reopened_engine
            .status(&reopened, second_open)
            .await
            .expect("read reopened status");

        assert_eq!(first_status.world_id, second_status.world_id);
        assert_eq!(second_status.canon_version, "0.1.0");
        assert_eq!(
            second_status.anchor_system_timestamp,
            Some("2026-09-04T00:00:00.000Z".to_owned())
        );
        assert_eq!(
            second_status.previous_open_system_timestamp,
            Some("2026-09-04T00:00:00.000Z".to_owned())
        );
        assert_eq!(
            second_status.last_open_system_timestamp,
            Some("2026-09-04T02:30:00.000Z".to_owned())
        );
        assert_eq!(
            second_status.world_timestamp,
            Some("2026-09-04T10:30:00.000+08:00".to_owned())
        );
        assert_eq!(
            second_status.last_simulated_world_timestamp,
            Some("2026-09-04T10:30:00.000+08:00".to_owned())
        );
    }

    #[tokio::test]
    async fn malformed_canon_is_reported_through_world_status() {
        let directory = tempfile::tempdir().expect("create test directory");
        let database = database_at(&directory).await;
        let engine = WorldEngine {
            canon: CanonLoader::load_str("{ malformed canon"),
        };

        engine
            .initialize(&database, time("2026-09-04T00:00:00.000Z"))
            .await
            .expect("keep application available for an understandable canon error");
        let status = engine
            .status(&database, time("2026-09-04T00:00:01.000Z"))
            .await
            .expect("return world status with canon error");

        assert!(!status.canon.loaded);
        assert!(status.canon.message.contains("Canon JSON 格式无效"));
        assert_eq!(status.clock_status, "UNAVAILABLE");
        assert!(status.world_timestamp.is_none());
    }
}
