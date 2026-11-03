# Hikari Resonance

Windows-first, local-first GAL persistent-life prototype. The human plays Hikari; AI never owns the player role. The current repair preview includes Pro streaming transport but ships no approved NPC or invented story.

## Development

Requirements: Node.js 20+, Rust stable, and the Windows prerequisites required by Tauri 2.

```text
npm install
npm run dev
npm test
npm run tauri dev -- --config src-tauri/tauri.preview.conf.json
```

SQLite migrations live in `src-tauri/migrations` and run before the native window is made available. SQLx records applied migration versions and checksums in the database, so subsequent launches only apply new migrations. On Windows, the local database is stored in the Tauri application-data directory as `hikari-resonance.sqlite3`.

The React application has no raw-SQL capability. It talks to typed Tauri commands backed by Rust repositories; Player View queries enforce `PLAYER`/`DISCOVERED` visibility in the database query itself. `SEALED` and `DEVELOPER_SECRET` rows are not returned for frontend filtering. The transport reads `DEEPSEEK_API_KEY` from the backend process environment, falling back only when absent to the current Windows user’s persisted environment (read-only); an explicitly empty process value disables this fallback; keys never enter SQLite, frontend, logs or source control.

## Player identity / streaming repair preview

- Use the preview config above for an isolated `com.hikari.resonance.actor-smoke` database. Do not run the default identity against original saves before backup and copy-only rehearsal. Build the standalone preview with `npm run tauri build -- --debug --no-bundle --config src-tauri/tauri.preview.conf.json`.
- PR11's `0005` and PR19's `0006` remain unchanged. Additive `0007` records world timestamps and unique reply links in PR19's existing conversation tables. Legacy AI-Hikari messages remain untouched and are never included in new context. Old turns lacking captured world time remain unknown, not reconstructed.
- The approved runtime roster is deliberately empty. A future reviewed profile must match an approved, player-discovered database NPC and its version before interaction can be enabled. No first NPC is fabricated by this release.
- Transport is pinned to `deepseek-v4-pro`, thinking enabled, high effort; `DEEPSEEK_MODEL` does not override this selection. There is no Flash fallback. Only approved profile, Rust clock snapshot and the latest 24 visible conversation turns enter a request; no Reality/Growth records or sealed turns.
- Pro queue keep-alives mean waiting, not reasoning. Thinking status starts only after a reasoning chunk; reasoning text is never displayed. The client allows 660 seconds total (the service can queue for 10 minutes) and enforces a 60-second read inactivity timeout. A queue ending without an answer remains a retryable failure.
- Enter sends, Shift+Enter inserts a newline, and IME confirmation does not send. Incomplete streams are labelled and never stored as completed replies. Retry uses the same player-message ID; completed replies survive reopen without another provider request.
- The real/world time panel polls Rust. Exact supported time questions return an explicitly labelled World Engine answer; conversational time context is refreshed per request. Prompt constraints do not prove arbitrary model prose will never hallucinate; NPC calibration remains required before play.
- Ordinary tests are offline. The opt-in `cargo test --manifest-path src-tauri/Cargo.toml live_pro_stream_smoke -- --ignored` sends only a neutral connectivity prompt and can incur provider usage; it never sends real saves/history.

## Reality Tasks

Run `npm run tauri dev` to use the persistent task loop. The existing **任务** page can create tasks with a required title and optional description, category, and priority, list their details and timestamps, mark pending tasks completed, and filter 全部 / 进行中 / 已完成. Category defaults to `other` and priority to `medium`. The `archived` status is reserved and displayed in All; archive/edit/delete controls are outside this foundation.

`src/data/tasks.ts` calls `list_reality_tasks`, `create_reality_task`, and `complete_reality_task`. Rust validates inputs and owns IDs, timestamps, and status transitions. Migration `0003_reality_tasks.sql` adds world-scoped tasks to the existing SQLite database without changing prior migrations. Creation and completion atomically persist the task state and factual player-visible event/record; repeated completion preserves the original completion time and does not duplicate history. No motivation judgments, rewards, character affection, calendar, or AI integration are triggered.

Tasks reload from SQLite after navigation, refresh, and application restart. Browser-only `npm run dev` does not provide a Tauri database; the page shows a load error with retry instead of fake or transient task data.

Validation commands: `npm test`, `npm run build`, and `cargo test --manifest-path src-tauri/Cargo.toml`. Frontend tests cover the task loop, validation, filters, write failures, remount loading, and existing page navigation. Rust tests cover database persistence and factual mutation invariants.

## World and canon lifecycle

The editable minimal canon lives in `src-tauri/canon/world.json`. It provides stable canon IDs, display names, entity references, and initial clock configuration. The Rust canon loader rejects malformed documents, duplicate IDs, missing fields, invalid IANA timezones, and references to unknown entities before the canon can become active.

The local SQLite `world_id` identifies this installation's persistent world and is intentionally separate from the stable canon `worldId`. Migration `0002_world_clock.sql` stores their association together with the real/world clock anchors, timezone and UTC offset, running/paused mode, rate, debug offset, previous/last open timestamps, and the last simulated world timestamp. The current implementation advances at 1:1 real time; React polls the Rust World Engine and never owns the canonical clock.

