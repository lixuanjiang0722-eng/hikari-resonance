# Hikari V2 public profile integration — 2026-11-28

Status: REVIEW_READY; read-only frontend preview, not live save initialization.

## Source and scope

- Character master: https://github.com/lixuanjiang0722-eng/hikari-resonance/blob/cfd0dd6716e48eeee09088b3dcb5b75d009bae97/docs/canon/player/hikari/final/HIKARI-CANON-MASTER-V2-20261128.md
- Opening proposal: archive commit f3c4e61f7c42ee1637e3e5f0e1a5d1c7ddb27b82, docs/canon/story/HIKARI-NEW-SAVE-CONFIG-V1-20261125.json (source blob ddc33fae9664c0d932da54d80a6b959d827008f1).
- Main baseline: 519b6e442e1ce98abbbd57974d05a78a20b81e33.
- The checked-in JSON is a public allowlisted projection, not the full archive. It contains ordinary identity data, approved visual direction, clearly marked adjustable defaults, relationship starting points and a candidate opening preview. Historical questions, restricted author notes and private NPC details are not loaded. No archive branch merge.
- No changes to Rust world.json, SQLite, event history, saved balance, character decisions or time anchors.

## Implemented

- src/data/hikariPublicProfile.json: source version and separate opening proposal.
- src/domain/hikariProfile.ts: derive age from a supplied offset-aware timestamp and world timezone, return unknown for unavailable dates.
- src/ui/pages/CharacterPage.tsx and App.tsx: display the new public profile and clearly labelled candidate initialization values on existing navigation.
- src/domain/hikariProfile.test.ts: age at opening and birthday, unavailable dates, player ownership and initialization preview.
- src/ui/App.test.tsx: UI navigation and read-only command boundary coverage.

## Verified during this change

Both local source files used for the focused check matched Git blob IDs exactly: hikariProfile.ts a9a571571a22d3ab2ef96b83ece91e347cea0fbe, hikariPublicProfile.json 9afbdc7c7c711fb933e81b4301c31052ed390a45.
Strict isolated TypeScript compilation passed. Node assertions passed: nine date cases; seven preview invariants; unique seven inventory IDs; no weekly course overlap. All created/edited source files were fetched back and compared to their submitted contents.
Full frontend tests, application build, Tauri runtime, new/old SQLite save compatibility and end-to-end NPC/clock simulations are not verified by these focused checks.

## Next engineering gates (not implemented)

1. Define separate new-save creation contract and transactional idempotency; use explicit creation action, never replace current save.
2. Add opening date as an explicit versioned world clock anchor, preserve existing persisted clock, migrate only with version-specific tests.
3. Validate map location references, NPC identities, actual course enrollment, inventory ownership, budgets and ledger.
4. Implement event persistence and player decision checkpoints, knowledge allowlists and age-appropriate NPC interaction boundaries; never auto-fill player decisions.
5. Exercise new and existing save scenarios, duplicate recurring transfers, interrupted writes, timezone/birthday behavior, save/reload, offline catch-up and knowledge isolation in actual application.

This is a non-spoiler, ordinary game foundation. It does not activate or implement mature historical questionnaire material.
