use super::Result;
use chrono::{DateTime, Datelike, Months, NaiveDate, TimeZone};
use chrono_tz::Tz;
use serde::Deserialize;
use sqlx::SqliteConnection;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct MonthlyPlan {
    first_date: NaiveDate,
    amount_minor: i64,
    currency: String,
    cadence: String,
}

pub(super) async fn settle_crossed_month(
    db: &mut SqliteConnection,
    save: &str,
    start: DateTime<Tz>,
    end: DateTime<Tz>,
) -> Result<()> {
    // All current actions are at most 24 hours. They can cross at most one month boundary.
    let date = start
        .date_naive()
        .with_day(1)
        .and_then(|month| month.checked_add_months(Months::new(1)))
        .ok_or("无法计算下个月的生活费日期")?;
    if date > end.date_naive() {
        return Ok(());
    }

    let stored: Option<(String, String)> = sqlx::query_as(
        "SELECT p.details_json, s.currency FROM game_plans p
         JOIN game_state s ON s.save_id = p.save_id
         WHERE p.save_id = ? AND p.id = 'monthly_allowance' AND p.kind = 'allowance'
         AND p.completed_at IS NULL",
    )
    .bind(save)
    .fetch_optional(&mut *db)
    .await?;
    let Some((details, currency)) = stored else {
        return Ok(());
    };

    let plan: MonthlyPlan = serde_json::from_str(&details)?;
    if plan.cadence != "monthly" || plan.amount_minor <= 0 || plan.currency != currency {
        return Err("存档的生活费计划无效".into());
    }
    if date < plan.first_date {
        return Ok(());
    }

    let midnight = date.and_hms_opt(0, 0, 0).ok_or("无效的生活费日期")?;
    let due = end
        .timezone()
        .from_local_datetime(&midnight)
        .single()
        .ok_or("生活费到账时间无法确定")?;
    if !(start < due && due <= end) {
        return Ok(());
    }
    let timestamp = due.to_rfc3339();
    let event_id = format!("allowance:{}", date.format("%Y-%m"));
    let inserted = sqlx::query(
        "INSERT INTO game_events (save_id, id, world_time, kind, label, start_time, cost_minor, credit_minor)
         VALUES (?, ?, ?, 'monthly_allowance', '家庭生活费到账', ?, 0, ?)
         ON CONFLICT (save_id, id) DO NOTHING",
    )
    .bind(save)
    .bind(event_id)
    .bind(&timestamp)
    .bind(&timestamp)
    .bind(plan.amount_minor)
    .execute(&mut *db)
    .await?;
    if inserted.rows_affected() == 1 {
        let wallet: i64 =
            sqlx::query_scalar("SELECT wallet_minor FROM game_state WHERE save_id = ?")
                .bind(save)
                .fetch_one(&mut *db)
                .await?;
        let balance = wallet
            .checked_add(plan.amount_minor)
            .ok_or("余额超出可保存范围")?;
        sqlx::query("UPDATE game_state SET wallet_minor = ? WHERE save_id = ?")
            .bind(balance)
            .bind(save)
            .execute(db)
            .await?;
    }
    Ok(())
}
