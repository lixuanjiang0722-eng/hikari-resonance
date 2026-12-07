use super::{allowance, GameSaves, Profile, Result, PROFILE, VERSION};
use chrono::{DateTime, Duration, NaiveTime, Utc};
use chrono_tz::Tz;
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, SqliteConnection};
use std::{collections::BTreeMap, sync::LazyLock};

static MAP: LazyLock<Map> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../canon/opening-map-v1.json"))
        .expect("invalid bundled opening map")
});

#[derive(Deserialize)]
struct Map {
    nodes: Vec<Location>,
    edges: Vec<Edge>,
}
#[derive(Deserialize)]
struct Location {
    id: String,
    name: String,
    hours: String,
}
#[derive(Deserialize)]
struct Edge {
    a: String,
    b: String,
    min: i64,
    max: i64,
    fare: String,
    bidirectional: bool,
}

impl Edge {
    fn destination_from(&self, place: &str) -> Option<&str> {
        if self.a == place {
            Some(&self.b)
        } else if self.bidirectional && self.b == place {
            Some(&self.a)
        } else {
            None
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct CampusRoute {
    pub(super) destination_id: String,
    destination_name: String,
    pub(super) seconds: i64,
    stops: Vec<String>,
    pub(super) first_offer_id: String,
}

#[derive(Serialize, Deserialize, PartialEq, Eq, Clone, Copy, Debug)]
#[serde(rename_all = "snake_case")]
pub(crate) enum KannaChoice {
    Introduce,
    AskAboutCharm,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct KannaMeeting {
    choice: KannaChoice,
    world_time: String,
}

#[derive(Serialize, Deserialize, PartialEq, Eq, Clone, Debug)]
#[serde(tag = "kind", content = "target", rename_all = "snake_case")]
pub(crate) enum Action {
    Move(String),
    Wait,
    WaitTwoHours,
    WaitOneDay,
    Look,
    Register,
    CheckIn,
    Rest,
    Meal,
    Practice,
    ReadLibrary,
    MeetKanna(KannaChoice),
    Organize,
    #[serde(skip_deserializing)]
    Exchange(Box<super::social::Exchange>),
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Offer {
    id: String,
    action: Action,
    label: String,
    seconds: i64,
    cost_minor: i64,
    blocked: Option<String>,
}

#[derive(Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Event {
    id: String,
    label: String,
    world_time: String,
    cost_minor: i64,
    credit_minor: i64,
}

#[derive(Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PendingEvent {
    id: String,
    label: String,
    pub(super) due_at_epoch: i64,
}

#[derive(FromRow)]
struct State {
    revision: i64,
    location_id: String,
    world_time: String,
    timezone: String,
    wallet_minor: i64,
    registered: bool,
    housed: bool,
    has_horn: bool,
    met_kanna: bool,
}

struct Evaluation {
    state: State,
    now: DateTime<Tz>,
    next: Option<PendingEvent>,
}

async fn state(db: &mut SqliteConnection, id: &str) -> Result<State> {
    Ok(sqlx::query_as(
        "SELECT g.revision, g.location_id, g.world_time, g.timezone, g.wallet_minor,
         EXISTS (SELECT 1 FROM game_plans WHERE save_id = g.save_id AND id = 'registration' AND completed_at IS NOT NULL) AS registered,
         EXISTS (SELECT 1 FROM game_plans WHERE save_id = g.save_id AND id = 'dorm_checkin' AND completed_at IS NOT NULL) AS housed,
         EXISTS (SELECT 1 FROM game_items WHERE save_id = g.save_id AND id = 'item_hikari_horn') AS has_horn,
         EXISTS (SELECT 1 FROM game_events WHERE save_id = g.save_id AND kind = 'meet_kanna') AS met_kanna
         FROM game_state g WHERE g.save_id = ?",
    ).bind(id).fetch_one(db).await?)
}

impl Evaluation {
    async fn read(db: &mut SqliteConnection, id: &str) -> Result<Self> {
        let state = state(db, id).await?;
        let now = DateTime::parse_from_rfc3339(&state.world_time)?
            .with_timezone(&state.timezone.parse::<Tz>()?);
        let next = sqlx::query_as(
            "SELECT id, label, due_at_epoch FROM game_pending_events
             WHERE save_id = ? AND resolved_at IS NULL ORDER BY due_at_epoch, id LIMIT 1",
        )
        .bind(id)
        .fetch_optional(db)
        .await?;
        Ok(Self { state, now, next })
    }

    fn offers(&self) -> Vec<Offer> {
        let mut actions = vec![Action::Look, Action::Wait];
        let mut previous = self.wait_seconds(30 * 60);
        for (requested, action) in [
            (2 * 3600, Action::WaitTwoHours),
            (24 * 3600, Action::WaitOneDay),
        ] {
            let effective = self.wait_seconds(requested);
            if effective > previous {
                actions.push(action);
                previous = effective;
            }
        }
        match self.state.location_id.as_str() {
            "campus_registration" => actions.push(Action::Register),
            "campus_dorm" => actions.push(Action::CheckIn),
            "campus_room207" => {
                actions.push(Action::Rest);
                actions.push(Action::Organize);
                if !self.state.met_kanna {
                    actions.extend([
                        Action::MeetKanna(KannaChoice::Introduce),
                        Action::MeetKanna(KannaChoice::AskAboutCharm),
                    ]);
                }
            }
            "campus_canteen" => actions.push(Action::Meal),
            "campus_practice" => actions.push(Action::Practice),
            "campus_library" => actions.push(Action::ReadLibrary),
            _ => {}
        }
        actions.extend(
            MAP.edges
                .iter()
                .filter_map(|edge| edge.destination_from(&self.state.location_id))
                .map(|target| Action::Move(target.to_owned())),
        );
        actions
            .into_iter()
            .map(|action| self.quote(action))
            .collect()
    }

    fn campus_routes(&self) -> Vec<CampusRoute> {
        let Some(origin) = location(&self.state.location_id) else {
            return Vec::new();
        };
        let mut routes = BTreeMap::new();
        self.collect_routes(&mut vec![origin], self.now, &mut routes);
        let mut routes: Vec<_> = routes.into_values().collect();
        routes.sort_by(|a, b| (a.seconds, &a.destination_id).cmp(&(b.seconds, &b.destination_id)));
        routes
    }

    fn collect_routes(
        &self,
        path: &mut Vec<&'static Location>,
        departure: DateTime<Tz>,
        routes: &mut BTreeMap<String, CampusRoute>,
    ) {
        let place = &path.last().expect("route contains its origin").id;
        for target in MAP
            .edges
            .iter()
            .filter_map(|edge| edge.destination_from(place))
        {
            let Some(destination) = location(target) else {
                continue;
            };
            if path.iter().any(|stop| stop.id == destination.id) {
                continue;
            }

            let step = self.quote_at(Action::Move(destination.id.clone()), place, departure);
            if step.blocked.is_some() {
                continue;
            }
            let arrival = departure + Duration::seconds(step.seconds);
            let seconds = (arrival - self.now).num_seconds();
            path.push(destination);
            if routes
                .get(&destination.id)
                .is_none_or(|old| seconds < old.seconds)
            {
                routes.insert(
                    destination.id.clone(),
                    CampusRoute {
                        destination_id: destination.id.clone(),
                        destination_name: destination.name.clone(),
                        seconds,
                        stops: path.iter().skip(1).map(|stop| stop.name.clone()).collect(),
                        first_offer_id: format!("move:{}", path[1].id),
                    },
                );
            }
            self.collect_routes(path, arrival, routes);
            path.pop();
        }
    }

    fn wait_seconds(&self, requested: i64) -> i64 {
        self.next.as_ref().map_or(requested, |event| {
            event
                .due_at_epoch
                .saturating_sub(self.now.timestamp())
                .clamp(0, requested)
        })
    }

    fn quote(&self, action: Action) -> Offer {
        self.quote_at(action, &self.state.location_id, self.now)
    }

    fn quote_at(&self, action: Action, place: &str, now: DateTime<Tz>) -> Offer {
        let mut blocked = None;
        let (id, label, minutes, cost_minor) = match &action {
            Action::Look => ("look".into(), "查看环境".into(), 0, 0),
            Action::Wait => ("wait".into(), "等待".into(), 30, 0),
            Action::WaitTwoHours => ("wait:two-hours".into(), "等待".into(), 120, 0),
            Action::WaitOneDay => ("wait:one-day".into(), "等待".into(), 1440, 0),
            Action::Register => {
                if place != "campus_registration" || self.state.registered {
                    blocked = Some("需在报到大厅办理，且每档只可报到一次".into());
                }
                ("register".into(), "新生报到".into(), 15, 0)
            }
            Action::CheckIn => {
                if place != "campus_dorm" || !self.state.registered || self.state.housed {
                    blocked = Some("需完成报到，再到宿舍楼办理首次入住".into());
                }
                ("check_in".into(), "办理宿舍入住".into(), 10, 0)
            }
            Action::Organize => {
                if place != "campus_room207" || !self.state.housed {
                    blocked = Some("请先回到已入住的207。".into());
                }
                ("organize".into(), "整理自己的乐谱".into(), 10, 0)
            }
            Action::Exchange(turn) => {
                if place != "campus_room207" || !self.state.housed || !self.state.met_kanna {
                    blocked = Some("无法进行这轮互动".into());
                }
                let minutes = turn.validate(now).unwrap_or_else(|error| {
                    blocked = Some(error);
                    0
                });
                ("room_exchange".into(), turn.label().into(), minutes, 0)
            }
            Action::Rest => {
                if place != "campus_room207" || !self.state.housed {
                    blocked = Some("需在已入住的 207 宿舍休息".into());
                }
                ("rest".into(), "休息".into(), 480, 0)
            }
            Action::Meal => {
                if place != "campus_canteen" {
                    blocked = Some("需在学院食堂用餐".into());
                }
                ("meal".into(), "食堂用餐".into(), 25, 1500)
            }
            Action::Practice => {
                if place != "campus_practice" || !self.state.registered || !self.state.has_horn {
                    blocked = Some("需完成报到、携带圆号，并在琴房楼办理本次练习".into());
                }
                ("practice".into(), "登记并练琴".into(), 45, 0)
            }
            Action::ReadLibrary => {
                if place != "campus_library" {
                    blocked = Some("需在学院图书馆阅读".into());
                }
                ("read_library".into(), "图书馆阅读".into(), 30, 0)
            }
            Action::MeetKanna(choice) => {
                let present = super::social::available(now, 1);
                if place != "campus_room207" || !self.state.housed || self.state.met_kanna {
                    blocked = Some("当前无法触发这次相遇".into());
                } else if !present {
                    blocked = Some("栞奈现在不在 207".into());
                }
                let line = match choice {
                    KannaChoice::Introduce => "自我介绍",
                    KannaChoice::AskAboutCharm => "问她包上的游戏挂件",
                };
                ("meet_kanna".into(), line.into(), 1, 0)
            }
            Action::Move(target) => {
                let edge = MAP
                    .edges
                    .iter()
                    .find(|edge| edge.destination_from(place) == Some(target.as_str()));
                let destination = location(target);
                let minutes = match (edge, destination) {
                    (Some(edge), Some(destination)) if edge.fare == "none" => {
                        let minutes = edge.min + (edge.max - edge.min) / 2;
                        if matches!(target.as_str(), "campus_dorm_floor2" | "campus_room207")
                            && !self.state.housed
                        {
                            blocked = Some("完成入住后才可进入宿舍居住区".into());
                        } else if !is_open(destination, now + Duration::minutes(minutes)) {
                            blocked = Some("抵达时目的地未开放".into());
                        }
                        minutes
                    }
                    _ => {
                        blocked = Some("此处无直达路线".into());
                        0
                    }
                };
                let label =
                    destination.map_or("移动".into(), |node| format!("前往{}", node.name));
                (format!("move:{target}"), label, minutes, 0)
            }
        };
        if blocked.is_none()
            && matches!(
                action,
                Action::Register | Action::Meal | Action::Practice | Action::ReadLibrary
            )
            && location(place).is_some_and(|node| {
                !is_open(node, now) || !is_open(node, now + Duration::minutes(minutes))
            })
        {
            blocked = Some("当前开放时段不足以完成此行动".into());
        }
        if blocked.is_none() && cost_minor > self.state.wallet_minor {
            blocked = Some("余额不足".into());
        }
        let seconds = if matches!(
            action,
            Action::Wait | Action::WaitTwoHours | Action::WaitOneDay
        ) {
            let duration = self.wait_seconds(minutes * 60);
            if duration == 0 {
                blocked = Some("有待处理的玩家决定".into());
            }
            duration
        } else {
            minutes * 60
        };
        if seconds > 0
            && self
                .next
                .as_ref()
                .is_some_and(|event| now.timestamp() + seconds > event.due_at_epoch)
        {
            blocked = Some("行动会越过待处理的玩家决定".into());
        }
        Offer {
            id,
            action,
            label,
            seconds,
            cost_minor,
            blocked,
        }
    }
}

fn location(id: &str) -> Option<&'static Location> {
    MAP.nodes.iter().find(|node| node.id == id)
}

fn is_open(node: &Location, time: DateTime<Tz>) -> bool {
    let parse = |s| NaiveTime::parse_from_str(s, "%H:%M").ok();
    if node.hours == "resident_access" {
        return true;
    }
    node.hours
        .split_once('–')
        .and_then(|(a, b)| Some((parse(a)?, parse(b)?)))
        .is_some_and(|(start, end)| (start..=end).contains(&time.time()))
}

#[derive(Serialize)]
pub(super) struct OpeningProgress {
    pub(super) registered: bool,
    pub(super) housed: bool,
}

pub(super) struct ActionView {
    pub(super) opening_progress: OpeningProgress,
    pub(super) revision: i64,
    pub(super) offers: Vec<Offer>,
    pub(super) routes: Vec<CampusRoute>,
    pub(super) pending: Option<PendingEvent>,
    pub(super) events: Vec<Event>,
    pub(super) kanna_meeting: Option<KannaMeeting>,
}

pub(super) async fn view(db: &mut SqliteConnection, id: &str) -> Result<ActionView> {
    let evaluation = Evaluation::read(db, id).await?;
    let events = sqlx::query_as(
        "SELECT id, label, world_time, cost_minor, credit_minor FROM game_events
         WHERE save_id = ? AND label IS NOT NULL ORDER BY rowid DESC LIMIT 40",
    )
    .bind(id)
    .fetch_all(&mut *db)
    .await?;
    let meeting: Option<(String, String)> = sqlx::query_as(
        "SELECT request_json, world_time FROM game_events
         WHERE save_id = ? AND kind = 'meet_kanna' AND request_json IS NOT NULL
         ORDER BY rowid LIMIT 1",
    )
    .bind(id)
    .fetch_optional(db)
    .await?;
    let kanna_meeting = if let Some((request, world_time)) = meeting {
        let (_, action): (i64, Action) = serde_json::from_str(&request)?;
        match action {
            Action::MeetKanna(choice) => Some(KannaMeeting { choice, world_time }),
            _ => return Err("相遇记录格式不符".into()),
        }
    } else {
        None
    };
    Ok(ActionView {
        opening_progress: OpeningProgress {
            registered: evaluation.state.registered,
            housed: evaluation.state.housed,
        },
        revision: evaluation.state.revision,
        offers: evaluation.offers(),
        routes: evaluation.campus_routes(),
        pending: evaluation.next,
        events,
        kanna_meeting,
    })
}

impl GameSaves {
    pub(crate) async fn perform(
        &self,
        id: &str,
        request: &str,
        revision: i64,
        action: Action,
    ) -> Result<()> {
        if request.is_empty()
            || request.len() > 64
            || !request
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-')
        {
            return Err("行动请求编号无效".into());
        }
        let body = serde_json::to_string(&(revision, &action))?;
        let profile: Profile = serde_json::from_str(PROFILE)?;
        let mut tx = self.0.begin_with("BEGIN IMMEDIATE").await?;
        let valid: bool = sqlx::query_scalar(
            "SELECT EXISTS (SELECT 1 FROM game_saves s JOIN active_game a ON a.save_id = s.id
             WHERE s.id = ? AND s.deleted_at IS NULL AND s.version = ? AND s.profile_version = ? AND s.character_id = ?)",
        ).bind(id).bind(VERSION).bind(profile.version).bind(profile.identity.id).fetch_one(&mut *tx).await?;
        if !valid {
            return Err("请先载入此存档".into());
        }
        let previous: Option<Option<String>> =
            sqlx::query_scalar("SELECT request_json FROM game_events WHERE save_id = ? AND id = ?")
                .bind(id)
                .bind(request)
                .fetch_optional(&mut *tx)
                .await?;
        if let Some(previous) = previous {
            if previous.as_deref() != Some(&body) {
                return Err("行动编号已经用于其他请求".into());
            }
            tx.commit().await?;
            return Ok(());
        }
        let game = Evaluation::read(&mut tx, id).await?;
        if game.state.revision != revision {
            return Err("存档状态已变化，请刷新后重新选择".into());
        }
        let quote = game.quote(action.clone());
        if let Some(reason) = quote.blocked {
            return Err(reason.into());
        }
        let end = game.now + Duration::seconds(quote.seconds);
        let timestamp = end.to_rfc3339();
        let destination = match &action {
            Action::Move(target) => {
                let node = location(target).ok_or("目的地不存在")?;
                Some((node.id.as_str(), node.name.as_str()))
            }
            _ => None,
        };
        sqlx::query("UPDATE game_state SET world_time = ?, wallet_minor = wallet_minor - ?,
                     location_id = coalesce(?, location_id), location_name = coalesce(?, location_name),
                     revision = revision + 1 WHERE save_id = ?")
            .bind(&timestamp).bind(quote.cost_minor).bind(destination.map(|d| d.0)).bind(destination.map(|d| d.1)).bind(id)
            .execute(&mut *tx).await?;
        allowance::settle_crossed_month(&mut tx, id, game.now, end).await?;
        let todo = match action {
            Action::Register => Some("registration"),
            Action::CheckIn => Some("dorm_checkin"),
            _ => None,
        };
        if let Some(todo) = todo {
            let updated = sqlx::query("UPDATE game_plans SET completed_at = ? WHERE save_id = ? AND id = ? AND completed_at IS NULL")
                .bind(&timestamp).bind(id).bind(todo).execute(&mut *tx).await?;
            if updated.rows_affected() != 1 {
                return Err("待办不存在或已完成".into());
            }
            if todo == "dorm_checkin" {
                sqlx::query("INSERT INTO game_items (save_id, id, name, quantity) VALUES (?, 'item_room207_key', '207宿舍钥匙', 1)")
                    .bind(id).execute(&mut *tx).await?;
            }
        }
        let label = if action == Action::Look {
            format!(
                "查看环境 · {}",
                location(&game.state.location_id).map_or("当前位置", |node| node.name.as_str())
            )
        } else if matches!(action, Action::MeetKanna(_)) {
            format!("与月岛栞奈初次见面 · {}", quote.label)
        } else {
            quote.label
        };
        sqlx::query("INSERT INTO game_events (save_id, id, world_time, kind, request_json, label, start_time, cost_minor)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(id).bind(request).bind(timestamp).bind(quote.id).bind(body).bind(label).bind(game.now.to_rfc3339())
            .bind(quote.cost_minor).execute(&mut *tx).await?;
        sqlx::query("UPDATE game_saves SET saved_at = max(saved_at, ?) WHERE id = ?")
            .bind(Utc::now().to_rfc3339())
            .bind(id)
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;
        Ok(())
    }
}
