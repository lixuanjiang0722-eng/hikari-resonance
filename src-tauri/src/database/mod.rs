use sqlx::{
    migrate::{MigrateError, Migrator},
    sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteSynchronous},
    SqlitePool,
};
use std::{error::Error, fmt, fs, path::PathBuf};

static MIGRATOR: Migrator = sqlx::migrate!("./migrations");

#[derive(Debug)]
pub enum DatabaseError {
    Io(std::io::Error),
    Migration(MigrateError),
    Sql(sqlx::Error),
    Json(serde_json::Error),
    InvalidVisibility(String),
    InvalidWorldState(String),
    InvalidTask(String),
    InvalidGal(String),
}

impl fmt::Display for DatabaseError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Io(error) => write!(formatter, "database filesystem error: {error}"),
            Self::Migration(error) => write!(formatter, "database migration error: {error}"),
            Self::Sql(error) => write!(formatter, "database query error: {error}"),
            Self::Json(error) => write!(formatter, "database JSON error: {error}"),
            Self::InvalidVisibility(value) => {
                write!(formatter, "invalid stored visibility value: {value}")
            }
            Self::InvalidWorldState(message) => write!(formatter, "invalid world state: {message}"),
            Self::InvalidTask(message) => write!(formatter, "invalid task: {message}"),
            Self::InvalidGal(message) => write!(formatter, "invalid GAL interaction: {message}"),
        }
    }
}

impl Error for DatabaseError {}

impl From<std::io::Error> for DatabaseError {
    fn from(error: std::io::Error) -> Self {
        Self::Io(error)
    }
}

impl From<MigrateError> for DatabaseError {
    fn from(error: MigrateError) -> Self {
        Self::Migration(error)
    }
}

impl From<sqlx::Error> for DatabaseError {
    fn from(error: sqlx::Error) -> Self {
        Self::Sql(error)
    }
}

impl From<serde_json::Error> for DatabaseError {
    fn from(error: serde_json::Error) -> Self {
        Self::Json(error)
    }
}

pub type DatabaseResult<T> = Result<T, DatabaseError>;

pub struct Database {
    pool: SqlitePool,
}

impl Database {
    pub async fn open(path: PathBuf) -> DatabaseResult<Self> {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }

        let options = SqliteConnectOptions::new()
            .filename(path)
            .create_if_missing(true)
            .foreign_keys(true)
            .journal_mode(SqliteJournalMode::Wal)
            .synchronous(SqliteSynchronous::Normal);
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(options)
            .await?;
        MIGRATOR.run(&pool).await?;

        Ok(Self { pool })
    }

    #[cfg(test)]
    pub async fn migrate(&self) -> DatabaseResult<()> {
        MIGRATOR.run(&self.pool).await?;
        Ok(())
    }

    pub(crate) fn pool(&self) -> &SqlitePool {
        &self.pool
    }

    #[cfg(test)]
    pub async fn close(self) {
        self.pool.close().await;
    }
}
