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

## World and canon lifecycle

The editable minimal canon lives in `src-tauri/canon/world.json`. It provides stable canon IDs, display names, entity references, and initial clock configuration. The Rust canon loader rejects malformed documents, duplicate IDs, missing fields, invalid IANA timezones, and references to unknown entities before the canon can become active.

The local SQLite `world_id` identifies this installation's persistent world and is intentionally separate from the stable canon `worldId`. Migration `0002_world_clock.sql` stores their association together with the real/world clock anchors, timezone and UTC offset, running/paused mode, rate, debug offset, previous/last open timestamps, and the last simulated world timestamp. The current implementation advances at 1:1 real time; React polls the Rust World Engine and never owns the canonical clock.

