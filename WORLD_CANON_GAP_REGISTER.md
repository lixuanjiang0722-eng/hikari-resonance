# World Canon & Development Gaps — reviewed 2026-11-02

This is a **gap register**, not new canon. Exact character/world facts are never invented to fill holes. The prior approved canon stated in `CANON_RECONCILIATION.md` must not be overwritten by implementation shortcuts.

## Priority definitions
- **P0 / before implementing player–NPC runtime:** identity ownership, actor/message schema, authority precedence, save/migration conflict.
- **P1 / before the first meaningful 14-day simulation:** approved NPC identity, relationships, clock/calendar, knowledge, repeatable daily world, secrets, offline catch-up.
- **P2 / after v0.1 proof:** detailed magical story rules, optional branches, visual assets, voice and advanced growth features.

## Confirmed pillars
- Human controls 白川光; AI controls **other** NPCs.
- 圣栀女子大学 is **comprehensive**, with a **音乐与表演艺术学院**; Hikari is a horn student.
- Magical-girl team is **five total**. Known four: 白川光, 一条绫乃 (senior leader), 神崎真昼 (frontline), 早川紫苑 (junior), fifth **UNRECOVERED**; **灯 is removed**.
- Hikari is the 星纱守护系 barrier/purification/safety-zone core, not leader.
- Magical identity is hidden in ordinary student life. Secret-knowledge boundaries must be part of NPC design.
- The planned canon deliverables are four volumes: Hikari, other people, worldbuilding, main story.

## Gaps / recommended resolution order

| Priority | Domain | Existing grounded information | Needed decisions / assets | Implementation criterion |
|---|---|---|---|---|
| P0 | Role ownership | Player=Hikari. Current open Task 005 branches incorrectly cast AI as Hikari | Fix `player_character`, `npc`, `narrator` actor types and who may author speech/actions | AI cannot impersonate Hikari |
| P0 | Repository state | main has migrations 0001-0004; PR #11/#12 have conflicting 0005 | Inventory local Codex branch & DB versions and adopt ONE safe forward-only schema strategy | Existing saves migrate without checksum break |
| P0 | Canon source hierarchy | User-confirmed 2026-07-21 five-person canon; historical visual/story studies; incomplete main test canon | Recover final signed-off character files/V3.9 successor; label canon/proposal/unknown and version | No speculative data silently becomes canon |
| P1 | Start date / aging | 19-year-old starting baseline, world time Asia/Shanghai 1:1 | Specify fictional calendar epoch, birthdays, term calendar and whether aging follows real elapsed years | Clock/age consistent across restarts |
| P1 | School/campus | Comprehensive 圣栀女子大学 + arts college; secret magic identity | Departments, timetable, campus topology, dorm allocation (207 unverified), ordinary campus privacy | NPCs can plan realistic days |
| P1 | NPC casting | Three named teammates and possible 栞奈/琴音 from research | Final profiles, fifth member, independent social graphs, dormmate status and one first playable AI NPC | No AI-Hikari slot |
| P1 | Relationships/knowledge | Directional relationships, information provenance and sealed secrets already in architecture | Who initially knows Hikari and what; discoverability of magical identity; whether teammates already know player | No secret leakage |
| P1 | Daily-life loop | Rust world clock foundation, tasks, local persistence | Lesson, practice, meals, sleep, schedules, goals, fatigue, replies, initiatives, missed time catch-up | NPC lives during player absence |
| P1 | Real-to-fiction mapping | Reality Bridge planned; tasks implemented | Identify real-player vs fictional-Hikari logs, user consent, data scope, time alignment | No magical auto-sharing of private logs |
| P2 | Magic mechanics | Hikari 星纱守护系 barrier/purification/safe area; combat identity hidden | Source/costs/limits, recovery, detection, opposing entities, team coordination and consequences | Magic rules deterministic enough for a rules engine |
| P2 | Geography and politics | 圣栀世界/圣栀市 minimal test entities | School-city map, factions, authorities, public awareness and danger zones | Stable IDs and no invented canon |
| P2 | Plot/branch canon | Earlier 常夜绯色 scenes and transformation research | Is it alternate route/possible future/main timeline? Rules for identity shifts and player agency | No speculative story forced at launch |
| P2 | Media/experience | GAL-first target | VN presentation mode, portraits, sound, scene/camera format, phone companion, accessibility | Does not displace persistence-first milestone |

## Four-volume recovery order

1. `VOL_01_HIKARI.md`: fixed canon (age, college, appearance only if approved), player agency, knowledge, starting situation; separate optional branches/visual drafts.
2. `VOL_02_PEOPLE.md`: five-team roster and distinct NPCs including 栞奈/琴音 if validated; background, relationship map, sealed secrets, independent plans.
3. `VOL_03_WORLD.md`: geography, university organization, mundane calendar and magical layer, separation/visibility rules, magic system and timeline.
4. `VOL_04_STORY.md`: start scene, route hooks, player's available choices, event gates, consequences; explicit separation of confirmed core, alternative worldlines and unapproved adult/identity-change concepts.

## First playable slice proposal (not yet approved canon)
Use the approved **ordinary campus reality** to validate a 14-day independent NPC: a named established NPC has obligations, conversations, delays, routine continuity, fallible knowledge and initiative. Hikari is player-controlled. The magic layer can remain data-only/hidden until its mechanics are fully approved.

## Stop conditions
- No chosen first NPC and no recovered canon => do not invent character biography.
- Two incompatible 0005 migrations => do not merge or alter applied migration bytes.
- No local source/saves visibility => do not claim complete on-device recovery.
- Tests not run => never mark runtime behavior fixed.
