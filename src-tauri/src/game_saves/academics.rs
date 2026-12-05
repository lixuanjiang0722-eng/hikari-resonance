use super::Result;
use chrono::{Datelike, Days, NaiveDate, NaiveDateTime, NaiveTime};
use serde::{Deserialize, Deserializer, Serialize};
use sqlx::SqliteConnection;
use std::{collections::BTreeMap, sync::LazyLock};

static TERM: LazyLock<TeachingTerm> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../canon/teaching-term-v1.json"))
        .expect("invalid bundled teaching term")
});

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TeachingTerm {
    opening_id: String,
    start: NaiveDate,
    end: NaiveDate,
    locations: BTreeMap<String, String>,
}

#[derive(Deserialize)]
struct StoredCourse {
    day: u32,
    #[serde(deserialize_with = "hh_mm")]
    start: NaiveTime,
    #[serde(deserialize_with = "hh_mm")]
    end: NaiveTime,
    course: String,
    location: String,
}

fn hh_mm<'de, D: Deserializer<'de>>(value: D) -> std::result::Result<NaiveTime, D::Error> {
    let text = String::deserialize(value)?;
    NaiveTime::parse_from_str(&text, "%H:%M").map_err(serde::de::Error::custom)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Course {
    id: String,
    day: u32,
    start: String,
    end: String,
    title: String,
    location_name: Option<&'static str>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct UpcomingCourse {
    date: NaiveDate,
    course_id: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct AcademicPlan {
    term_start: NaiveDate,
    term_end: NaiveDate,
    today: NaiveDate,
    courses: Vec<Course>,
    next: Option<UpcomingCourse>,
    unreadable_count: usize,
}

fn next_start(plan: &StoredCourse, now: NaiveDateTime) -> Option<NaiveDateTime> {
    let first = TERM.start.max(now.date());
    if first > TERM.end {
        return None;
    }
    let weekday = first.weekday().number_from_monday();
    let days = (plan.day + 7 - weekday) % 7;
    let mut start = first
        .checked_add_days(Days::new(u64::from(days)))?
        .and_time(plan.start);
    if start < now {
        start = start.checked_add_days(Days::new(7))?;
    }
    (start.date() <= TERM.end).then_some(start)
}

pub(super) async fn view(
    db: &mut SqliteConnection,
    save: &str,
    opening: &str,
    now: NaiveDateTime,
) -> Result<Option<AcademicPlan>> {
    if opening != TERM.opening_id {
        return Ok(None);
    }
    let rows: Vec<(String, String)> = sqlx::query_as(
        "SELECT id, details_json FROM game_plans WHERE save_id = ? AND kind = 'course'",
    )
    .bind(save)
    .fetch_all(db)
    .await?;
    let count = rows.len();
    let mut courses: Vec<_> = rows
        .into_iter()
        .filter_map(|(id, raw)| {
            let plan: StoredCourse = serde_json::from_str(&raw).ok()?;
            ((1..=7).contains(&plan.day) && plan.start < plan.end && !plan.course.trim().is_empty())
                .then_some((id, plan))
        })
        .collect();
    courses.sort_by(|(left_id, left), (right_id, right)| {
        (left.day, left.start, left_id).cmp(&(right.day, right.start, right_id))
    });
    let next = courses
        .iter()
        .filter_map(|(id, plan)| next_start(plan, now).map(|start| (start, id)))
        .min()
        .map(|(start, id)| UpcomingCourse {
            date: start.date(),
            course_id: id.clone(),
        });
    let unreadable_count = count - courses.len();
    let courses = courses
        .into_iter()
        .map(|(id, plan)| Course {
            id,
            day: plan.day,
            start: plan.start.format("%H:%M").to_string(),
            end: plan.end.format("%H:%M").to_string(),
            title: plan.course,
            location_name: TERM.locations.get(&plan.location).map(String::as_str),
        })
        .collect();

    Ok(Some(AcademicPlan {
        term_start: TERM.start,
        term_end: TERM.end,
        today: now.date(),
        courses,
        next,
        unreadable_count,
    }))
}
