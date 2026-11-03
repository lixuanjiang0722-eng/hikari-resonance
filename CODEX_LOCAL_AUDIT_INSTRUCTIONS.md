# Codex Task A — Windows Local Audit & Save Protection (No Runtime Changes)

**Action on user's computer.** GitHub-only assistant cannot see D: worktrees or Tauri app data. This document is an operational instruction for **local Codex**, not evidence that local inspection has occurred.

## Intent
Inspect the existing `D:\HikariResonance` development directories and **all** genuine Tauri `hikari-resonance.sqlite3` saves. Compare with `main`, PR #11 and #12, and documentation PR #13. Determine if SQLx migration 0005 was applied, preserving every dirty file, calendar worktree, save and credential.

## Hard boundaries
- **Do NOT** run `git reset --hard`, `git clean`, switch branches in dirty worktrees, auto-merge, pull/rebase, overwrite code, edit migration SQL, use `DROP TABLE`, delete saves, or initialize a new DB on the real save path.
- **Do NOT** start Tauri against the production database; `Database::open` calls SQLx migrator automatically.
- Never print API keys, environment values, personal chat contents, sealed data, private Reality/Growth records, or raw database exports in the report.
- An offline copy/snapshot is allowed and should be made before any migration tests. Do not copy a live WAL database while writes are active without a consistent SQLite backup procedure.

## Step 1 — Git inventory, read-only
From `D:\HikariResonance` (or wherever the actual repo resides), inspect:
- `git worktree list --porcelain`
- For each actual worktree: `git status --porcelain=v1 -b`, `git branch --show-current`, `git log -1 --format="%H %s"`, and `git diff --name-status`.
- List untracked filenames and uncommitted change summaries **without dumping private contents**.
- Compare remote heads: `main` 970c693, PR #11 feat/task-005-playable-hikari, PR #12 feat/task-005-hikari-runtime-foundation, PR #13 fix/player-hikari-canon-contract-20261102.
- Identify old unfinished Calendar / Task004.6 worktrees. Do not change their state.

## Step 2 — locate the real SQLite save(s), read-only
Use the actual Tauri app identifier and application-data path configuration from repo. Discover `hikari-resonance.sqlite3` in the relevant application data folders. Do not assume the repository itself contains the production DB.
Record **paths and file metadata only** in the report; redact Windows account name if desired.
For each existing save, after ensuring a consistent non-mutating snapshot (best: close the app, then copy as appropriate including relevant WAL handling, or use SQLite online Backup API while running), work on the snapshot only.
Read only:
- `SELECT version, description, installed_on, success, hex(checksum) FROM _sqlx_migrations ORDER BY version;`
- `SELECT name, type FROM sqlite_master WHERE type IN ('table','view') ORDER BY name;`
- `PRAGMA table_info(character_messages);` and `PRAGMA table_info(conversation_messages);` only if such tables exist.
- `SELECT COUNT(*)` from each chat table **if it exists**, and metadata totals for world/tasks; **never select contents**.
- `PRAGMA integrity_check;` on the copied snapshot.
When connecting to an original for discovery, use SQLite read-only mode (`mode=ro`/URI); do not invoke program constructors or migrations.

## Step 3 — analyze migration checksum variants
Compare the applied `_sqlx_migrations` version-5 checksum to the exact SHA-384 SQLx migration bytes / migration files from each existing branch. Do not confuse Git blob SHA-1 with SQLx checksum.
- If no 0005 is applied: propose a single correct new actor-separated 0005 on a clean branch.
- If 0005 matches PR #11: retain exact #11 0005 and use an additive 0006 correction for that lineage.
- If 0005 matches PR #12: retain exact #12 0005 and use an additive 0006 for that lineage.
- If more than one incompatible lineage exists in separate saves: document separate upgrade/import support; no destructive unification.
- Preserve old misattributed AI-Hikari replies as `legacy/misattributed` data, not valid NPC speech.

## Step 4 — deliver an AUDIT REPORT, no edits yet
Include a table with worktree path (redacted if wanted), branch, last commit, dirty/untracked counts, SQLite paths, schema versions, version-5 classification, backup location + `integrity_check`, task/calendar preservation risks and recommended P0 implementation branch. Report *uncertainty* explicitly; do not invent conclusions.

**STOP before modifying production code or merging PRs.** Wait for next scoped implementation task after the audit report. The GitHub PR #13 documents are preparation and have not been merged.
