# Task 005 — copy-only local rehearsal after Issue #17 (2026-11-03)

This runbook is for **local Codex on Windows**. The cloud/GitHub agent cannot access D: or private app-data saves. A completed synthetic CI test is **not** proof the five actual saves were upgraded.

## Preconditions verified from local audit, supplied by user
- Five unique databases, five consistent private SQLite backups, integrity and FK checks OK.
- Formal app save has SQLx versions 0001–0002; other saved fixtures have 0001–0003, 0001–0004, and PR11 versions 0001–0005 (two chat fixtures).
- PR12 0005 and unknown 0005 checksums were NOT applied.
- One Calendar worktree and one information-architecture worktree contain uncommitted changes. Do not switch/reset or merge them.
- The PR11 0005 in this branch matches the original PR11 Git blob **exactly** (SHA `23cc3e0eae6625f2a4233792c0cd4fd8ccac4121`); never rewrite it.

## Local steps — all operations performed on COPIES only

1. Fetch the new branch into a **fresh** directory/worktree. Do not checkout this branch in any of the five existing worktrees, and never use `git reset --hard`/`git clean`. Use a distinct path not yet present.
2. Locate the five consistent backup SQLite files under the pre-existing **private** Issue17 audit backup directory (no upload). Do not open the production `AppData\\Roaming\\com.hikari.resonance\\hikari-resonance.sqlite3` file with any new Tauri binary.
3. Create a separate rehearsal-only folder **outside Git**. For each existing audit backup, make a new copy whose filename ends in **`.rehearsal.sqlite3`**. Never rename or overwrite the backup itself.
4. From the fresh branch, with Rust toolchain available, run:

```powershell
cargo test --locked --manifest-path src-tauri/Cargo.toml --lib
cargo run --locked --manifest-path src-tauri/Cargo.toml --example rehearse_migrations -- --rehearsal-copy "D:\\path\\to\\rehearsal-folder\\formal.rehearsal.sqlite3"
```

Run the copy-only example once for **each of the five** rehearsal copies; do not run on actual backups or app data. It refuses paths not ending in `.rehearsal.sqlite3` and never creates a missing source file.

5. For every copy, verify: reported SQLx versions 1..6 (exact PR11-0005), `integrity_check=ok`, zero foreign-key violations; all previous world/event/task/reality/settings/legacy-message row counts unchanged; newly created approved NPCs/threads/turns empty.
6. Run a **second** rehearsal on the same rehearsal copy to confirm migrations are idempotent, without repeating on any original.
7. Report **only metadata**: copy identifiers, old/new migration versions, counts, integrity/foreign-key result, any errors. Do not report message texts, profile secrets, API keys or raw dumps.

## Fail-closed rules
- If migration version 5 checksum mismatches, **STOP**. Never edit the applied file or overwrite `_sqlx_migrations`.
- If any count changes or integrity/FK check fails, **STOP**. Preserve the affected rehearsal copy for debugging.
- The correct NPC model, first approved character and DeepSeek live integration are **not** included in this PR. No NPC has been seeded and legacy `character_messages` rows are intentionally quarantined by non-use.
- Do not launch the normal Tauri app against the actual official save from this feature branch. A successful rehearsal report is a prerequisite for approving deployment/merge.

## Related
- GitHub Issue #17: completed local discovery + backups.
- PR #18: Windows SQLite audit connection close fix merged.
- Draft PR #19: additive PR11-compatible migration chain and Rust actor-boundary repository.
