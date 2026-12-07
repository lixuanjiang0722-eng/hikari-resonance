mod academics;
mod actions;
mod allowance;
pub(crate) mod commands;
mod practice;
mod provider;
pub(crate) mod social;

#[cfg(test)]
mod action_tests;
#[cfg(test)]
mod tests;

use chrono::{DateTime, Datelike, NaiveDate, Utc};
use chrono_tz::Tz;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::{
    sqlite::{SqliteConnectOptions, SqlitePoolOptions},
    FromRow, SqlitePool,
};
use std::path::Path;

const VERSION: i64 = 2;
const OPENING_VERSION: i64 = 1;
const OPENING: &str = include_str!("../../canon/opening-v1.json");
const PROFILE: &str = include_str!("../../../src/data/hikariPublicProfile.json");

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Opening {
    version: i64,
    opening_id: String,
    world_time: String,
    timezone: String,
    location_id: String,
    location_name: String,
    weather: String,
    dorm_id: String,
    awakening: String,
    wallet_minor: i64,
    currency: String,
    items: Vec<Item>,
    monthly_allowance_minor: i64,
    first_allowance_date: String,
    courses: Vec<Value>,
}

#[derive(Deserialize)]
struct Profile {
    version: String,
    identity: Identity,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Identity {
    id: String,
    name: String,
    birth_date: NaiveDate,
    player_controlled: bool,
}

#[derive(Serialize, Deserialize, FromRow)]
pub(crate) struct Item {
    id: String,
    name: String,
    quantity: i64,
}

#[derive(Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Slot {
    id: String,
    name: String,
    version: i64,
    compatible: bool,
    created_at: String,
    saved_at: String,
    world_time: String,
    timezone: String,
    location_id: String,
    location_name: String,
}

#[derive(Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
struct GameState {
    #[serde(skip)]
    opening_id: String,
    world_time: String,
    timezone: String,
    location_id: String,
    location_name: String,
    weather: String,
    dorm_id: String,
    awakening: String,
    wallet_minor: i64,
    currency: String,
    profile_version: String,
    character_id: String,
}

#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
enum OpeningGoal {
    Register,
    CheckIn,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct CurrentGame {
    id: String,
    character_name: String,
    birth_date: NaiveDate,
    age: i32,
    system_time: String,
    state: GameState,
    items: Vec<Item>,
    todos: Vec<String>,
    opening_goal: Option<OpeningGoal>,
    opening_progress: actions::OpeningProgress,
    academic_plan: Option<academics::AcademicPlan>,
    revision: i64,
    offers: Vec<actions::Offer>,
    routes: Vec<actions::CampusRoute>,
    pending: Option<actions::PendingEvent>,
    events: Vec<actions::Event>,
    kanna_meeting: Option<actions::KannaMeeting>,
    social: Option<social::Social>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SaveOverview {
    slots: Vec<Slot>,
    active: Option<CurrentGame>,
}

pub(crate) struct GameSaves(SqlitePool);

type Result<T> = std::result::Result<T, Box<dyn std::error::Error + Send + Sync>>;

impl GameSaves {
    pub(crate) async fn open(path: &Path) -> Result<Self> {
        let options = SqliteConnectOptions::new()
            .filename(path)
            .create_if_missing(true)
            .foreign_keys(true);
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(options)
            .await?;
        sqlx::migrate!("./game-save-migrations").run(&pool).await?;
        Ok(Self(pool))
    }

    pub(crate) async fn overview(&self) -> Result<SaveOverview> {
        let mut tx = self.0.begin().await?;
        let profile: Profile = serde_json::from_str(PROFILE)?;
        let slots = sqlx::query_as::<_, Slot>(
            "SELECT s.id, s.name, s.version, (s.version = ? AND s.profile_version = ? AND s.character_id = ?) AS compatible, s.created_at, s.saved_at, g.world_time, g.timezone, g.location_id, g.location_name
             FROM game_saves s JOIN game_state g ON g.save_id = s.id
             WHERE s.deleted_at IS NULL ORDER BY s.saved_at DESC, s.id",
        )
        .bind(VERSION)
        .bind(&profile.version)
        .bind(&profile.identity.id)
        .fetch_all(&mut *tx)
        .await?;
        let id: Option<String> =
            sqlx::query_scalar("SELECT save_id FROM active_game WHERE singleton = 1")
                .fetch_one(&mut *tx)
                .await?;
        let active = match id {
            Some(id) if slots.iter().any(|slot| slot.id == id && slot.compatible) => {
                let state = sqlx::query_as::<_, GameState>(
                    "SELECT g.*, s.profile_version, s.character_id, s.opening_id FROM game_state g
                     JOIN game_saves s ON s.id = g.save_id WHERE g.save_id = ?",
                )
                .bind(&id)
                .fetch_one(&mut *tx)
                .await?;
                if state.profile_version != profile.version
                    || state.character_id != profile.identity.id
                {
                    return Err("存档人物版本暂不受支持".into());
                }
                let world_local = DateTime::parse_from_rfc3339(&state.world_time)?
                    .with_timezone(&state.timezone.parse::<Tz>()?);
                let world_day = world_local.date_naive();
                let birth = profile.identity.birth_date;
                let age = world_day.year()
                    - birth.year()
                    - i32::from(
                        (world_day.month(), world_day.day()) < (birth.month(), birth.day()),
                    );
                let items = sqlx::query_as(
                    "SELECT id, name, quantity FROM game_items WHERE save_id = ? ORDER BY rowid",
                )
                .bind(&id)
                .fetch_all(&mut *tx)
                .await?;
                let rows: Vec<(String, String)> = sqlx::query_as(
                    "SELECT id, details_json FROM game_plans WHERE save_id = ? AND kind = 'todo' AND completed_at IS NULL ORDER BY rowid",
                ).bind(&id).fetch_all(&mut *tx).await?;
                let opening_goal = if rows.iter().any(|(id, _)| id == "registration") {
                    Some(OpeningGoal::Register)
                } else if rows.iter().any(|(id, _)| id == "dorm_checkin") {
                    Some(OpeningGoal::CheckIn)
                } else {
                    None
                };
                let todos = rows
                    .iter()
                    .map(|(_, details)| serde_json::from_str(details))
                    .collect::<std::result::Result<_, _>>()?;
                let academic_plan =
                    academics::view(&mut tx, &id, &state.opening_id, world_local.naive_local())
                        .await?;
                let action_view = actions::view(&mut tx, &id).await?;
                let social = social::view(
                    &mut tx,
                    &id,
                    world_local,
                    state.location_id == "campus_room207",
                    action_view.kanna_meeting.is_some(),
                )
                .await?;
                Some(CurrentGame {
                    social,
                    id,
                    character_name: profile.identity.name,
                    birth_date: birth,
                    age,
                    system_time: Utc::now().to_rfc3339(),
                    state,
                    items,
                    todos,
                    opening_goal,
                    opening_progress: action_view.opening_progress,
                    academic_plan,
                    revision: action_view.revision,
                    offers: action_view.offers,
                    routes: action_view.routes,
                    pending: action_view.pending,
                    events: action_view.events,
                    kanna_meeting: action_view.kanna_meeting,
                })
            }
            _ => None,
        };
        tx.commit().await?;
        Ok(SaveOverview { slots, active })
    }

    pub(crate) async fn create(&self, id: &str, name: &str, restart: Option<&str>) -> Result<()> {
        let name = name.trim();
        if id.len() != 36
            || !id.bytes().enumerate().all(|(i, c)| {
                if [8, 13, 18, 23].contains(&i) {
                    c == b'-'
                } else {
                    c.is_ascii_hexdigit() && !c.is_ascii_uppercase()
                }
            })
            || name.is_empty()
            || name.chars().count() > 60
            || name.chars().any(char::is_control)
        {
            return Err("存档编号或名称无效".into());
        }

        let opening: Opening = serde_json::from_str(OPENING)?;
        let profile: Profile = serde_json::from_str(PROFILE)?;
        let instant = DateTime::parse_from_rfc3339(&opening.world_time)?;
        let zone = opening.timezone.parse::<Tz>()?;
        if !profile.identity.player_controlled
            || opening.version != OPENING_VERSION
            || instant.with_timezone(&zone).naive_local() != instant.naive_local()
        {
            return Err("开局配置版本、玩家归属或时区无效".into());
        }

        let mut tx = self.0.begin_with("BEGIN IMMEDIATE").await?;
        let existing: Option<(String, Option<String>, Option<String>)> =
            sqlx::query_as("SELECT name, restarted_from, deleted_at FROM game_saves WHERE id = ?")
                .bind(id)
                .fetch_optional(&mut *tx)
                .await?;
        if let Some((old_name, old_source, deleted)) = existing {
            if old_name == name && old_source.as_deref() == restart && deleted.is_none() {
                tx.commit().await?;
                return Ok(());
            }
            return Err("此存档编号已被使用".into());
        }
        if let Some(source) = restart {
            let active: Option<String> =
                sqlx::query_scalar("SELECT save_id FROM active_game WHERE singleton = 1")
                    .fetch_one(&mut *tx)
                    .await?;
            if active.as_deref() != Some(source) {
                return Err("当前存档已切换，请重新确认".into());
            }
        }

        let now = Utc::now().to_rfc3339();
        sqlx::query("INSERT INTO game_saves (id,name,version,profile_version,opening_id,character_id,created_at,saved_at,restarted_from)
                     VALUES (?,?,?,?,?,?,?,?,?)")
            .bind(id).bind(name).bind(VERSION).bind(profile.version).bind(opening.opening_id)
            .bind(profile.identity.id).bind(&now).bind(&now).bind(restart).execute(&mut *tx).await?;
        sqlx::query("INSERT INTO game_state (save_id,world_time,timezone,location_id,location_name,weather,dorm_id,awakening,wallet_minor,currency) VALUES (?,?,?,?,?,?,?,?,?,?)")
            .bind(id)
            .bind(opening.world_time)
            .bind(opening.timezone)
            .bind(opening.location_id)
            .bind(opening.location_name)
            .bind(opening.weather)
            .bind(opening.dorm_id)
            .bind(opening.awakening)
            .bind(opening.wallet_minor)
            .bind(&opening.currency)
            .execute(&mut *tx)
            .await?;
        for item in opening.items {
            sqlx::query("INSERT INTO game_items VALUES (?,?,?,?)")
                .bind(id)
                .bind(item.id)
                .bind(item.name)
                .bind(item.quantity)
                .execute(&mut *tx)
                .await?;
        }
        let plans = [
            ("registration".into(), "todo", json!("新生报到")),
            ("dorm_checkin".into(), "todo", json!("宿舍入住")),
            (
                "monthly_allowance".into(),
                "allowance",
                json!({
                    "firstDate": opening.first_allowance_date,
                    "amountMinor": opening.monthly_allowance_minor,
                    "currency": opening.currency, "cadence": "monthly"
                }),
            ),
        ]
        .into_iter()
        .chain(
            opening
                .courses
                .into_iter()
                .enumerate()
                .map(|(index, course)| (format!("course_{}", index + 1), "course", course)),
        );
        for (plan, kind, details) in plans {
            sqlx::query("INSERT INTO game_plans (save_id,id,kind,details_json) VALUES (?,?,?,?)")
                .bind(id)
                .bind(plan)
                .bind(kind)
                .bind(details.to_string())
                .execute(&mut *tx)
                .await?;
        }
        sqlx::query("UPDATE active_game SET save_id = ? WHERE singleton = 1")
            .bind(id)
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;
        Ok(())
    }

    pub(crate) async fn load(&self, id: &str) -> Result<()> {
        let profile: Profile = serde_json::from_str(PROFILE)?;
        let result = sqlx::query("UPDATE active_game SET save_id = ? WHERE singleton = 1 AND EXISTS (
            SELECT 1 FROM game_saves s JOIN game_state g ON g.save_id = s.id
            WHERE s.id = ? AND s.deleted_at IS NULL AND s.version = ? AND s.profile_version = ? AND s.character_id = ?
        )").bind(id).bind(id).bind(VERSION)
            .bind(profile.version)
            .bind(profile.identity.id).execute(&self.0).await?;
        if result.rows_affected() == 0 {
            return Err("存档不存在或版本暂不受支持".into());
        }
        Ok(())
    }

    pub(crate) async fn save(&self, id: &str) -> Result<()> {
        let result = sqlx::query("UPDATE game_saves SET saved_at = max(saved_at, ?) WHERE id = ?
            AND deleted_at IS NULL AND version = ? AND id = (SELECT save_id FROM active_game WHERE singleton = 1)")
            .bind(Utc::now().to_rfc3339()).bind(id).bind(VERSION).execute(&self.0).await?;
        if result.rows_affected() == 0 {
            return Err("当前存档已切换或版本暂不受支持".into());
        }
        Ok(())
    }

    pub(crate) async fn delete(&self, id: &str) -> Result<()> {
        let mut tx = self.0.begin_with("BEGIN IMMEDIATE").await?;
        let result = sqlx::query("UPDATE game_saves SET deleted_at = coalesce(deleted_at, ?) WHERE id = ? AND version = ?")
            .bind(Utc::now().to_rfc3339()).bind(id).bind(VERSION).execute(&mut *tx).await?;
        if result.rows_affected() == 0 {
            return Err("存档不存在或版本暂不受支持".into());
        }
        sqlx::query("UPDATE active_game SET save_id = NULL WHERE singleton = 1 AND save_id = ?")
            .bind(id)
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;
        Ok(())
    }
}
