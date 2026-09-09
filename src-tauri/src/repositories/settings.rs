use super::SqliteRepository;
use crate::database::DatabaseResult;
use chrono::{DateTime, SecondsFormat, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{sqlite::SqliteRow, Row};

#[cfg(test)]
#[path = "settings_tests.rs"]
mod tests;

#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum StartupPage {
    #[default]
    Home,
    Tasks,
}

impl StartupPage {
    fn as_database_value(self) -> &'static str {
        match self {
            Self::Home => "home",
            Self::Tasks => "tasks",
        }
    }
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize)]
pub enum TimeFormat {
    #[default]
    #[serde(rename = "24h")]
    TwentyFourHour,
    #[serde(rename = "12h")]
    TwelveHour,
}

impl TimeFormat {
    fn as_database_value(self) -> &'static str {
        match self {
            Self::TwentyFourHour => "24h",
            Self::TwelveHour => "12h",
        }
    }
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    startup_page: StartupPage,
    time_format: TimeFormat,
    reduce_motion: bool,
    created_at: String,
    updated_at: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UpdateAppSettingsInput {
    startup_page: StartupPage,
    time_format: TimeFormat,
    reduce_motion: bool,
}

impl AppSettings {
    fn from_stored_row(row: &SqliteRow) -> Self {
        // Older or externally modified preferences must not prevent the app from opening.
        // Fall back per field so one bad value does not discard other valid preferences.
        let startup_page = match row.try_get::<String, _>("startup_page").as_deref() {
            Ok("tasks") => StartupPage::Tasks,
            _ => StartupPage::default(),
        };
        let time_format = match row.try_get::<String, _>("time_format").as_deref() {
            Ok("12h") => TimeFormat::TwelveHour,
            _ => TimeFormat::default(),
        };
        let reduce_motion = matches!(row.try_get::<i64, _>("reduce_motion"), Ok(1));
        let fallback_timestamp = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);
        let created_at = stored_timestamp(row, "created_at").unwrap_or(fallback_timestamp);
        let updated_at = stored_timestamp(row, "updated_at").unwrap_or_else(|| created_at.clone());

        Self {
            startup_page,
            time_format,
            reduce_motion,
            created_at,
            updated_at,
        }
    }
}

fn stored_timestamp(row: &SqliteRow, column: &str) -> Option<String> {
    let value: String = row.try_get(column).ok()?;
    DateTime::parse_from_rfc3339(&value).ok().map(|timestamp| {
        timestamp
            .with_timezone(&Utc)
            .to_rfc3339_opts(SecondsFormat::Millis, true)
    })
}

impl SqliteRepository<'_> {
    pub async fn get_app_settings(&self) -> DatabaseResult<AppSettings> {
        let mut transaction = self.database.pool().begin().await?;
        sqlx::query(
            "INSERT INTO app_settings( \
                 id, startup_page, time_format, reduce_motion, created_at, updated_at \
             ) VALUES ('app', 'home', '24h', 0, \
                       strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), \
                       strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) \
             ON CONFLICT(id) DO NOTHING",
        )
        .execute(&mut *transaction)
        .await?;
        let row = sqlx::query("SELECT * FROM app_settings WHERE id = 'app'")
            .fetch_one(&mut *transaction)
            .await?;
        let settings = AppSettings::from_stored_row(&row);
        transaction.commit().await?;
        Ok(settings)
    }

    pub async fn update_app_settings(
        &self,
        input: UpdateAppSettingsInput,
    ) -> DatabaseResult<AppSettings> {
        let mut transaction = self.database.pool().begin().await?;
        sqlx::query(
            "INSERT INTO app_settings( \
                 id, startup_page, time_format, reduce_motion, created_at, updated_at \
             ) VALUES ('app', ?, ?, ?, \
                       strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), \
                       strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) \
             ON CONFLICT(id) DO UPDATE SET \
                 startup_page = excluded.startup_page, time_format = excluded.time_format, \
                 reduce_motion = excluded.reduce_motion, updated_at = excluded.updated_at",
        )
        .bind(input.startup_page.as_database_value())
        .bind(input.time_format.as_database_value())
        .bind(input.reduce_motion)
        .execute(&mut *transaction)
        .await?;
        let row = sqlx::query("SELECT * FROM app_settings WHERE id = 'app'")
            .fetch_one(&mut *transaction)
            .await?;
        let settings = AppSettings::from_stored_row(&row);
        transaction.commit().await?;
        Ok(settings)
    }
}
