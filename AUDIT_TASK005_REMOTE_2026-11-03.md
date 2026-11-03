# Task 005 Remote Repository Audit — 2026-11-03

**Mode:** Remote GitHub inspection only. **No local D: drive, Tauri app data, private save, API credential, running Codex process or native test environment was accessed.** No merges or runtime source/DB changes occurred.

## Evidence snapshot

- Repo: `lixuanjiang0722-eng/hikari-resonance`, private, `main` head `970c693135b75d1425f8cbb89ee8834f08e6a37a` (Task 004.5 Settings Foundation).
- Main contains Tauri 2/React/TypeScript/Rust/SQLite, `src-tauri/src/database/mod.rs` with `static MIGRATOR = sqlx::migrate!("./migrations")`; `Database::open` immediately runs `MIGRATOR.run(&pool)`, with WAL mode enabled. Therefore **merely opening the app with a divergent local branch can trigger migration validation/failure**; do not switch Task 005 branches on the real save before inspecting/backup.
- Main's migrations cover 0001–0004, plus world/task/settings. `src-tauri/canon/world.json` currently contains `圣栀世界` / `圣栀市` and validation test entities, not an approved university-town roster.
- PR #11: `feat/task-005-playable-hikari`, open, not merged; introduces DeepSeek chat, world-scoped messages and tests. `src-tauri/src/chat.rs::context` starts its system prompt `你是白川光`. `src/ui/App.tsx` says `与白川光交谈` and uses button `去找白川光`. `src/ui/pages/InteractionPage.tsx` labels AI replies as 白川光, confirming player/NPC role inversion. The PR reports fixture tests pass, but **not** a live authenticated DeepSeek end-to-end validation.
- PR #12: `feat/task-005-hikari-runtime-foundation`, open, not merged; no AI provider, but Hikari appears in the single AI-oriented `character` slot. Its tests validate a character count of one and an empty conversation table, not player–NPC separation.
- PR #13: `fix/player-hikari-canon-contract-20261102`, open **draft**; documentation-only; establishes player=白川光, latest-first canon recovery, university-city and AI-designed abilities, backstage prelaunch tuning.

## Exact divergent SQL migrations

| PR | Version/path | Table | Columns / behavior |
|---|---|---|---|
| #11 | `src-tauri/migrations/0005_character_messages.sql` | `character_messages` | `id`, `world_id` FK, `character_id` CHECK='hikari', `role` player/character, `content`, `created_at`, `reply_to` unique FK; player rows have NULL reply_to; character rows reference player |
| #12 | **same filename and version** | `conversation_messages` | `id`, `character_id` CHECK='hikari', `role` player/character, `content`, `created_at`; no `world_id`, no `reply_to` |

File content and Git blob hashes differ; SQLx tracks applied checksums. Replacing an already-applied 0005 with the other file will cause checksum mismatch. Both PRs are alternatives on `main`, not stacked changes. Do not merge both unchanged.

## Additional data-correctness risks

1. **Legacy chats:** PR #11's AI `character` rows were authored as AI-Hikari, despite actual player=Hikari. These are **legacy misattributed exchanges**, not valid life history for a new NPC. Preserve originals with source provenance; NEVER relabel the AI's lines as if spoken by a newly invented NPC.
2. **Player-role confusion:** `character_id='hikari'` does not encode who is controlled by whom. Future schemas must distinguish conversation/thread, sender actor type/ID, recipient/participants, and narrator role; identity must not be inferred solely from `role='character'`.
3. **Future NPC identity:** The first S-tier NPC has not been approved in the latest-first canon. Do not invent a named NPC merely to make tests pass.
4. **UI:** #11's player-facing copy is demonstrably wrong even if tests pass. Do not fix by swapping labels alone; the context builder and message schema also require redesign.
5. **Provider limitations:** #11 is fixed DeepSeek endpoint/model and stores no approved world/NPC/knowledge context. No verified successful real API call, nor independent NPC life.
6. **Potential local-only changes:** Existing dirty Calendar/Task 004.6 worktrees were mentioned in the PR descriptions; their actual state is **unknown** and cannot be discarded.

## Safe migration decision tree — choose ONLY after local inspection

**Case A: Real save has applied only 0001–0004.** Start from a clean, isolated worktree (not the real save). Propose **one** canonical new 0005 that separates player/NPC/narrator and has proven schema tests. Preserve the unmerged PRs as historical branches. After reviewing a backup and migrations, run explicit upgrade tests on copies.

**Case B: Real save has applied PR #11's 0005.** Never overwrite its applied file checksum. A release must retain that exact 0005 history for compatible upgrades and use a **new forward-only migration** (e.g. 0006) to introduce correct actor IDs/tables; preserve the legacy mistaken chat with provenance and validate import/visibility rules. Do not silently convert old AI-Hikari turns to an NPC.

**Case C: Real save has applied PR #12's 0005.** Retain the exact #12 migration history and add a forward-only correction (e.g. 0006). Its `conversation_messages` is not equivalent to #11's `character_messages`. Avoid assuming any stored row is valid NPC canon.

**Case D: Multiple real saves exist with different 0005 histories.** Branch-dependent migrations require an explicit compatibility/import plan validated on **copies** of each save. Do not claim one universal forward-only chain will automatically accept both checksum histories. Stop destructive deployment until the supported upgrade paths are agreed.

**Case E: Save missing/uncertain.** Do not create a new database via running the app on the production path to perform an "audit". Locate existing saves, check backups and installation IDs first.

## Required next engineering output

Follow `CODEX_LOCAL_AUDIT_INSTRUCTIONS.md` on the user's Windows computer. Return:
1. Worktrees and branches, dirty/untracked changes, exact active source path (summary only);
2. All actual SQLite save path(s) and whether app was running, **without reading/showing private message content**;
3. SQLx migration version/checksum summary and table/column layout for **each** actual save;
4. Whether #11, #12, neither, or multiple applied migrations exist;
5. Backup verification and safest forward-only repair proposal;
6. Tests that can be run in separate temporary copies, with explicit status. **Do not merge or mutate production DB** in this audit.

## Release acceptance

- Player=白川光 in every user-facing and structured actor context; NPC IDs are different.
- Knowledge/privacy boundaries proven, legacy messages preserved as legacy rather than canonical NPC memory.
- Prior world/task/settings data preserved on migration.
- Real model tests, scene pacing, natural Chinese speech/anti-aphorism checks, and 14-day NPC life tested before "first playable".
