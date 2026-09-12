# Hikari Resonance

Windows-first, local-first GAL persistent-life prototype. Tauri 2 + React + TypeScript, persistent World Status, Tasks, Settings, and a minimal real conversation with 白川光 / Shirakawa Hikari. No story, relationship simulation or Memory Engine is implemented.

## Development

Requirements: Node.js 20+, Rust stable, and the Windows prerequisites required by Tauri 2.

```text
npm install
npm run dev
npm test
npm run tauri dev
```

SQLite migrations live in `src-tauri/migrations` and run before the native window is made available. SQLx records applied migration versions and checksums in the database, so subsequent launches only apply new migrations. On Windows, the local database is stored in the Tauri application-data directory as `hikari-resonance.sqlite3`.

The React application has no raw-SQL capability. It talks to typed Tauri commands backed by Rust repositories; Player View reality queries enforce `PLAYER`/`DISCOVERED` visibility in the database query itself. `SEALED` and `DEVELOPER_SECRET` rows are not returned for frontend filtering. This minimal provider reads credentials from backend environment variables only; keys never enter React, SQLite or logs. There is no provider Settings UI.

## First Hikari interaction

Launch with `npm run tauri dev`, then choose **相处** or **去找白川光** on Today. **生活** reuses Tasks; saved `startupPage=tasks` still opens it. Growth and Developer are honest placeholders.

Before launching, supply `DEEPSEEK_API_KEY` in the backend environment. `DEEPSEEK_MODEL` is optional and defaults to `deepseek-v4-flash`. Only DeepSeek is supported, at the fixed `https://api.deepseek.com/chat/completions` endpoint. Thinking is explicitly disabled for this small conversational slice. The [official documentation](https://api-docs.deepseek.com/zh-cn/) currently states that the legacy `deepseek-v4-flash` name is served by the newer Flash model; the requested default is retained, and the environment variable allows an explicit model choice. Obtain the key securely; never paste it into source, Git, logs or frontend code. Restart the app after environment changes. Missing/invalid key does not block startup or history viewing; no fake response is generated. Requests time out after 60 seconds and transport errors are sanitized. The old `HIKARI_AI_*` variables are no longer used.

Migration `0005_character_messages.sql` adds world-scoped messages; official migrations 0001–0004 remain unchanged. `list_messages` loads history; `create_message` validates and saves a player turn, calls DeepSeek and persists its reply. Player messages are saved before the provider call. Failed calls leave a retryable pending turn, including after restart. Retry reuses its ID; a persisted reply is returned without another provider request. Only Rust can persist character replies. A single in-flight turn keeps history ordered.

The provider receives only the small confirmed identity in `src-tauri/data/hikari.json` and the last 24 persisted chat messages (including the current message exactly once). It cannot query tools, Reality/Growth records, tasks or sealed data. Sending is an explicit disclosure of recent chat to the configured service. Text replies do not mutate world facts or character identity. History persists locally, but older messages outside that context window are not long-term memory. The UI renders plain text, not model-supplied HTML.

## Reality Tasks

Run `npm run tauri dev` to use the persistent task loop. The existing task page, now under **生活**, can create tasks with a required title and optional description, category, and priority, list their details and timestamps, mark pending tasks completed, and filter 全部 / 进行中 / 已完成. Category defaults to `other` and priority to `medium`. The `archived` status is reserved and displayed in All; archive/edit/delete controls are outside this foundation.

`src/data/tasks.ts` calls `list_reality_tasks`, `create_reality_task`, and `complete_reality_task`. Rust validates inputs and owns IDs, timestamps, and status transitions. Migration `0003_reality_tasks.sql` adds world-scoped tasks to the existing SQLite database without changing prior migrations. Creation and completion atomically persist the task state and factual player-visible event/record; repeated completion preserves the original completion time and does not duplicate history. No motivation judgments, rewards, character affection, calendar, or AI integration are triggered.

Tasks reload from SQLite after navigation, refresh, and application restart. Browser-only `npm run dev` does not provide a Tauri database; the page shows a load error with retry instead of fake or transient task data.

Validation commands: `npm test`, `npm run build`, and `cargo test --manifest-path src-tauri/Cargo.toml`. Frontend tests cover the task loop, validation, filters, write failures, remount loading, and existing page navigation. Rust tests cover database persistence and factual mutation invariants.

## World and canon lifecycle

The editable minimal canon lives in `src-tauri/canon/world.json`. It provides stable canon IDs, display names, entity references, and initial clock configuration. The Rust canon loader rejects malformed documents, duplicate IDs, missing fields, invalid IANA timezones, and references to unknown entities before the canon can become active.

The local SQLite `world_id` identifies this installation's persistent world and is intentionally separate from the stable canon `worldId`. Migration `0002_world_clock.sql` stores their association together with the real/world clock anchors, timezone and UTC offset, running/paused mode, rate, debug offset, previous/last open timestamps, and the last simulated world timestamp. The current implementation advances at 1:1 real time; React polls the Rust World Engine and never owns the canonical clock.

