# Hikari Resonance

Windows-first, local-first GAL persistent-life prototype. This scaffold establishes the Tauri 2 + React + TypeScript shell, SQLite migration boundary, provider-neutral interfaces, and invariant tests. It intentionally contains no generated character, plot, or AI provider.

## Development

Requirements: Node.js 20+, Rust stable, and the Windows prerequisites required by Tauri 2.

```text
npm install
npm run dev
npm test
npm run tauri dev
```

SQLite migrations live in `src-tauri/migrations` and run before the native window is made available. SQLx records applied migration versions and checksums in the database, so subsequent launches only apply new migrations. On Windows, the local database is stored in the Tauri application-data directory as `hikari-resonance.sqlite3`.

The React application has no raw-SQL capability. It talks to typed Tauri commands backed by Rust repositories; Player View reality queries enforce `PLAYER`/`DISCOVERED` visibility in the database query itself. `SEALED` and `DEVELOPER_SECRET` rows are not returned for frontend filtering. API keys must use the OS credential store and must never enter this database.

## Reality Tasks

Run `npm run tauri dev` to use the persistent task loop. The existing **任务** page can create tasks with a required title and optional description, category, and priority, list their details and timestamps, mark pending tasks completed, and filter 全部 / 进行中 / 已完成. Category defaults to `other` and priority to `medium`. The `archived` status is reserved and displayed in All; archive/edit/delete controls are outside this foundation.

`src/data/tasks.ts` calls `list_reality_tasks`, `create_reality_task`, and `complete_reality_task`. Rust validates inputs and owns IDs, timestamps, and status transitions. Migration `0003_reality_tasks.sql` adds world-scoped tasks to the existing SQLite database without changing prior migrations. Creation and completion atomically persist the task state and factual player-visible event/record; repeated completion preserves the original completion time and does not duplicate history. No motivation judgments, rewards, character affection, calendar, or AI integration are triggered.

Tasks reload from SQLite after navigation, refresh, and application restart. Browser-only `npm run dev` does not provide a Tauri database; the page shows a load error with retry instead of fake or transient task data.

Validation commands: `npm test`, `npm run build`, and `cargo test --manifest-path src-tauri/Cargo.toml`. Frontend tests cover the task loop, validation, filters, write failures, remount loading, and existing page navigation. Rust tests cover database persistence and factual mutation invariants.

## World and canon lifecycle

The editable minimal canon lives in `src-tauri/canon/world.json`. It provides stable canon IDs, display names, entity references, and initial clock configuration. The Rust canon loader rejects malformed documents, duplicate IDs, missing fields, invalid IANA timezones, and references to unknown entities before the canon can become active.

The local SQLite `world_id` identifies this installation's persistent world and is intentionally separate from the stable canon `worldId`. Migration `0002_world_clock.sql` stores their association together with the real/world clock anchors, timezone and UTC offset, running/paused mode, rate, debug offset, previous/last open timestamps, and the last simulated world timestamp. The current implementation advances at 1:1 real time; React polls the Rust World Engine and never owns the canonical clock.

## Standalone Windows preview

Build the preview with the frontend embedded in the executable.

```text
npm ci
npm run tauri build -- --no-bundle --config src-tauri/tauri.playable-preview.conf.json
```

Open `hikari-resonance-playable.exe` from the Cargo release output and select **开始或继续游戏**. The preview stores its data in its own application data directory under `com.hikari.resonance.playable` and starts with its own save list. Opening the preview again restores the existing window.
