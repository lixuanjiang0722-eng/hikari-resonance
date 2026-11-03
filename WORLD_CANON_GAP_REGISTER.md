# World Canon & Development Gaps — reviewed 2026-11-02

This is a **gap register**, not new canon. Exact character/world facts are never invented to fill holes. The historical variant list in `CANON_RECONCILIATION.md` must **not be mistaken for immutable final APP canon**. Current user recollection disputes the one-university/fixed-power reading. Preserve evidence and recover newest approved version.

## Priority definitions
- **P0 / before implementing player–NPC runtime:** identity ownership, actor/message schema, authority precedence, save/migration conflict.
- **P1 / before the first meaningful 14-day simulation:** approved NPC identity, relationships, clock/calendar, knowledge, repeatable daily world, secrets, offline catch-up.
- **P2 / after v0.1 proof:** detailed magical story rules, optional branches, visual assets, voice and advanced growth features.

## Confirmed APP pillars vs historical story snapshot
- **Confirmed APP**: human controls 白川光; AI controls **other** NPCs; GAL-first, persistent world, knowledge boundaries, local-first.
- **Current user recollection requiring priority investigation**: world as a **university town / college district** rather than only one women's university; AI creatively devises skills fitting the player's character/psychology instead of rigid preassigned lists.
- **Direct historical user statements**: 2026-07-04 school format was open ('女高/女子学园'); AI could invent special-route abilities; 2026-07-09 Hikari need not be a 1:1 copy of user but takes psychological/aesthetic/interest architecture; 2026-07-21 old/new canon should be compared and five-person team mentioned.
- **Historical July snapshot, finality disputed for APP**: 圣栀女子大学综合类＋音乐与表演艺术学院; magic team of five with 白川光 / 一条绫乃 / 神崎真昼 / 早川紫苑 / fifth missing; old '灯' withdrawn; 星纱守护系 protection/core. Keep as **candidate/reference version**, NOT a mandatory sole-school topology or fixed capability schema.
- Authoring recovery plan: four volumes (Hikari, other people, worldbuilding, main story).

## Gaps / recommended resolution order

| Priority | Domain | Existing grounded information | Needed decisions / assets | Implementation criterion |
|---|---|---|---|---|
| P0 | Role ownership | Player=Hikari. Current open Task 005 branches incorrectly cast AI as Hikari | Fix `player_character`, `npc`, `narrator` actor types and who may author speech/actions | AI cannot impersonate Hikari |
| P0 | Repository state | main has migrations 0001-0004; PR #11/#12 have conflicting 0005 | Inventory local Codex branch & DB versions and adopt ONE safe forward-only schema strategy | Existing saves migrate without checksum break |
| P0 | Canon source hierarchy | July story snapshot and 2026-11-03 recollection conflict on school topology & fixed skill interpretation; main test canon is minimal | Retrieve final approved version; label each old/new variant, user confirmation and status | No older snapshot promoted into final app by assumption |
| P1 | Start date / aging | 19-year-old starting baseline, world time Asia/Shanghai 1:1 | Specify fictional calendar epoch, birthdays, term calendar and whether aging follows real elapsed years | Clock/age consistent across restarts |
| P1 | University-town geography | User recalls multi-university/college-town world; July variant described one comprehensive women's university | Recover number/kinds of institutions, inter-campus travel, which Hikari attends, shared spaces and local district | No forced single-school city |
| P1 | NPC casting | Historical five-person story roster and 栞奈/琴音 references exist | Confirm latest APP roster, independent social graphs, roommate/friend links and first playable NPC | No AI-Hikari slot or invented full profiles |
| P1 | Relationships/knowledge | Directional relationships, information provenance and sealed secrets already in architecture | Who initially knows Hikari and what; discoverability of magical identity; whether teammates already know player | No secret leakage |
| P1 | Daily-life loop | Rust world clock foundation, tasks, local persistence | Lesson, practice, meals, sleep, schedules, goals, fatigue, replies, initiatives, missed time catch-up | NPC lives during player absence |
| P1 | Real-to-fiction mapping | Reality Bridge planned; tasks implemented | Identify real-player vs fictional-Hikari logs, user consent, data scope, time alignment | No magical auto-sharing of private logs |
| P1 | AI-custom ability authoring | User allowed AI creative abilities (2026-07-04), personalized Hikari psychology transfer (2026-07-09); historical 星纱守护系 exists | Define when AI proposes abilities, what evidence it may use, user approval, continuity and limits; do not force a fixed class | Creative abilities are governed and consistent, not hallucinated canon |
| P2 | Magic mechanics | Historical 星纱守护系 example and hidden combat identity | Recover source, costs, limits, detection, opponents and consequences **after** deciding fixed/dynamic split | Never silently impose an older power taxonomy |
| P2 | Geography and politics | 圣栀世界/圣栀市 minimal test entities | School-city map, factions, authorities, public awareness and danger zones | Stable IDs and no invented canon |
| P2 | Plot/branch canon | Earlier 常夜绯色 scenes and transformation research | Is it alternate route/possible future/main timeline? Rules for identity shifts and player agency | No speculative story forced at launch |
| P2 | Media/experience | GAL-first target | VN presentation mode, portraits, sound, scene/camera format, phone companion, accessibility | Does not displace persistence-first milestone |

## Four-volume recovery order

1. `VOL_01_HIKARI.md`: verified core biography (not the disputed school assignment), player agency, personality-to-ability inspiration and boundaries; preserve optional branches/visual drafts separately.
2. `VOL_02_PEOPLE.md`: five-team roster and distinct NPCs including 栞奈/琴音 if validated; background, relationship map, sealed secrets, independent plans.
3. `VOL_03_WORLD.md`: **university-town** candidate geometry and institutions, mundane calendar and hidden-world rules, dynamic vs fixed magic design, and timeline, with each element tagged by evidence status.
4. `VOL_04_STORY.md`: start scene, route hooks, player's available choices, event gates, consequences; explicit separation of confirmed core, alternative worldlines and unapproved adult/identity-change concepts.

## First playable slice proposal (not yet approved canon)
Use the approved **ordinary campus reality** to validate a 14-day independent NPC: a named established NPC has obligations, conversations, delays, routine continuity, fallible knowledge and initiative. Hikari is player-controlled. The magic layer can remain data-only/hidden until its mechanics are fully approved.

## Stop conditions
- No chosen first NPC and no recovered canon => do not invent character biography.
- Two incompatible 0005 migrations => do not merge or alter applied migration bytes.
- No local source/saves visibility => do not claim complete on-device recovery.
- Tests not run => never mark runtime behavior fixed.
