use super::{SqliteRepository, TimelineEvent};
use crate::database::{DatabaseError, DatabaseResult};
use serde::{Deserialize, Serialize};
use sqlx::{Sqlite, Transaction};

#[cfg(test)]
#[path = "tasks_tests.rs"]
mod tests;

#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(rename_all = "lowercase")]
pub enum TaskStatus {
    Pending,
    Completed,
    Archived,
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(rename_all = "lowercase")]
pub enum TaskPriority {
    Low,
    #[default]
    Medium,
    High,
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(rename_all = "lowercase")]
pub enum TaskCategory {
    Practice,
    Study,
    Life,
    Finance,
    Health,
    #[default]
    Other,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CreateTaskInput {
    title: String,
    description: Option<String>,
    priority: Option<TaskPriority>,
    category: Option<TaskCategory>,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct RealityTask {
    id: String,
    title: String,
    description: Option<String>,
    status: TaskStatus,
    priority: TaskPriority,
    category: TaskCategory,
    created_at: String,
    updated_at: String,
    completed_at: Option<String>,
}

impl SqliteRepository<'_> {
    pub async fn list_reality_tasks(&self) -> DatabaseResult<Vec<RealityTask>> {
        Ok(sqlx::query_as::<_, RealityTask>(
            "SELECT t.* FROM reality_tasks t \
             JOIN database_metadata m ON m.key = 'active_world_id' AND m.value = t.world_id \
             ORDER BY t.created_at DESC, t.id",
        )
        .fetch_all(self.database.pool())
        .await?)
    }

    pub async fn create_reality_task(&self, input: CreateTaskInput) -> DatabaseResult<RealityTask> {
        let title = input.title.trim();
        if title.is_empty() {
            return Err(DatabaseError::InvalidTask("title is required".to_owned()));
        }
        let description = input
            .description
            .as_deref()
            .map(str::trim)
            .filter(|value| !value.is_empty());
        let mut transaction = self.database.pool().begin().await?;
        let world_id = Self::active_world_id(&mut transaction).await?;
        let task = sqlx::query_as::<_, RealityTask>(
            "INSERT INTO reality_tasks( \
                id, world_id, title, description, status, priority, category, \
                created_at, updated_at, completed_at \
             ) VALUES ('task_' || lower(hex(randomblob(16))), ?, ?, ?, 'pending', ?, ?, \
                       strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), \
                       strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), NULL) \
             RETURNING *",
        )
        .bind(&world_id)
        .bind(title)
        .bind(description)
        .bind(input.priority.unwrap_or_default())
        .bind(input.category.unwrap_or_default())
        .fetch_one(&mut *transaction)
        .await?;

        Self::record_task_fact(&mut transaction, &task, "created").await?;
        transaction.commit().await?;
        Ok(task)
    }

    pub async fn complete_reality_task(&self, task_id: &str) -> DatabaseResult<RealityTask> {
        let mut transaction = self.database.pool().begin().await?;
        let world_id = Self::active_world_id(&mut transaction).await?;
        let task = sqlx::query_as::<_, RealityTask>(
            "SELECT * FROM reality_tasks WHERE id = ? AND world_id = ?",
        )
        .bind(task_id)
        .bind(&world_id)
        .fetch_optional(&mut *transaction)
        .await?
        .ok_or_else(|| DatabaseError::InvalidTask("task was not found".to_owned()))?;

        match task.status {
            TaskStatus::Completed => {
                transaction.commit().await?;
                return Ok(task);
            }
            TaskStatus::Archived => {
                return Err(DatabaseError::InvalidTask(
                    "an archived task cannot be completed".to_owned(),
                ));
            }
            TaskStatus::Pending => {}
        }

        let completed = sqlx::query_as::<_, RealityTask>(
            "UPDATE reality_tasks SET status = 'completed', \
                updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), \
                completed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') \
             WHERE id = ? AND world_id = ? AND status = 'pending' RETURNING *",
        )
        .bind(task_id)
        .bind(&world_id)
        .fetch_one(&mut *transaction)
        .await?;

        Self::record_task_fact(&mut transaction, &completed, "completed").await?;
        transaction.commit().await?;
        Ok(completed)
    }

    async fn record_task_fact(
        transaction: &mut Transaction<'_, Sqlite>,
        task: &RealityTask,
        action: &str,
    ) -> DatabaseResult<()> {
        let device_id =
            sqlx::query_scalar("SELECT value FROM database_metadata WHERE key = 'device_id'")
                .fetch_one(&mut **transaction)
                .await?;
        let event_id = format!("{}:{action}", task.id);
        let event = TimelineEvent {
            event_id: event_id.clone(),
            device_id,
            occurred_at: task.updated_at.clone(),
            recorded_at: task.updated_at.clone(),
            origin: "reality-tasks".to_owned(),
            schema_version: 1,
            kind: format!("reality-task-{action}"),
            // Task facts are private player data; this grants no character access or rewards.
            payload: serde_json::json!({ "task": task, "visibility": "PLAYER" }),
        };
        if !Self::insert_event(transaction, &event).await? {
            return Err(DatabaseError::InvalidTask(
                "task event already exists without its expected task state".to_owned(),
            ));
        }

        let world_id = Self::active_world_id(transaction).await?;
        sqlx::query(
            "INSERT INTO reality_records( \
                record_id, world_id, kind, occurred_at, summary, visibility, created_event_id \
             ) VALUES (?, ?, 'task', ?, ?, 'PLAYER', ?)",
        )
        .bind(format!("record_{event_id}"))
        .bind(world_id)
        .bind(&task.updated_at)
        .bind(format!("Task {action}: {}", task.title))
        .bind(event_id)
        .execute(&mut **transaction)
        .await?;
        Ok(())
    }
}
