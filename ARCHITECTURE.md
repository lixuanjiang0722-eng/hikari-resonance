# Technical Architecture v0.1

## Player ownership and generative permissions

Actor IDs must distinguish `player_character:hikari` (human-authored), `npc:<approved-id>` (AI-authored) and `narrator` (world-authorized). Message `role=assistant` is a transport protocol role, not proof of which fictional character spoke. AI outputs must not be recorded as Hikari turns. Existing Task005 legacy Hikari-as-AI conversations are not canonical history of a newly invented NPC.

Approved Canon/worldbook entries may be retrieved only within each NPC's information boundary. AI-authored new abilities, events or people are proposals until validated and committed by rule engines; a fixed older magic skill tree is not universal code. See `src/domain/actorAgency.ts`, `src/domain/npcContext.ts`, and `src/domain/tuningProfile.ts` for **reusable domain foundations**—they are not yet connected to production SQLite/runtime chat.

**Database migration hazard:** two unmerged Task005 branches supply distinct SQLx version 0005 migrations. Inspect the real save's checksum before choosing a migration lineage; use forward-only corrections. Never rewrite applied migration files or repurpose misattributed dialogue as verified NPC memory.

## Core rule

**Database owns the world. Rule engines own mutations. AI models interpret and perform.**

No LLM response becomes canonical merely because the model said it.

## Target stack

Initial target:
- Windows desktop application
- Tauri 2 shell
- React + TypeScript UI
- SQLite local database
- Provider-agnostic AI interface
- Local-first storage
- Append-only event log designed for future mobile sync

Mobile/STARVEIL is intentionally deferred, but the data model must not assume a single device.

## Major modules

### Presentation
Home, Chat, Tasks, Calendar, Practice, Character View, Console, Settings.

#### Settings Foundation (Task 004.5)

App preferences are separate from world facts: `SettingsPage → typed settingsGateway → Tauri commands → Rust settings repository → SQLite`. Forward-only migration `0004_app_settings.sql` creates a typed singleton with defaults `startupPage=home`, `timeFormat=24h`, and `reduceMotion=false`. Earlier migrations remain unchanged. Rust validates writes, commits all preferences atomically with UTC timestamps, and returns authoritative stored values. Missing settings initialize safely; invalid stored fields fall back independently without rewriting other preferences.

The UI explicitly saves a draft, retains it on failure, and re-reads authoritative state before retry. Startup uses the stored page once; read failure leaves Home/World Status usable. Shared timestamp formatting only presents Rust-returned times, and reduced motion only affects presentation while respecting the OS preference. Neither changes clock authority, Canon, world identity/history, tasks, Reality Records, growth conclusions, or character state.

World, Local Data, language, and Privacy/AI sections are read-only and reuse existing public WorldStatus. No raw SQL, extra database permissions, sealed-data access, reset/export controls, or provider configuration are exposed. No external AI provider is configured or invoked; no character or Reality data is sent to external models.

### Character Engine
Loads identity, personality, needs, beliefs, knowledge, goals, plans, relationships, secrets, adult-schema state, current state, and permissions.

### Relationship Engine
Applies bounded, inertia-aware state changes from validated interaction signals. The model may propose qualitative effects; it cannot write arbitrary relationship numbers.

### Memory Engine
Stores episodic, semantic, emotional, relational, procedural, and identity memory. Tracks provenance, privacy, confidence, importance, and retrieval strength. Long-term consolidation may use a separate curator pass.

### World Engine
Owns real/world clock mapping, calendars, locations, NPC schedules, events, catch-up simulation, and canon version references.

### Reality Bridge
Owns factual real-life records, provenance, and permissions. Reserved domains are Tasks, Calendar, Horn Practice, Study, Finance, Life Logs, and Decision Journal. It must not silently turn facts into psychological conclusions. Reality data is not globally visible to all characters.

### Growth Engine
Performs longitudinal interpretation over permitted reality data. Owns analytical concepts such as observations, evidence, interpretations, patterns, competency hypotheses, goals, experiments, reflections, longitudinal changes, and reports. It does not own raw reality facts or character relationship mutations. Detailed future boundaries appear below.

### Reality Coach
A separate AI role with analytical permission over explicitly granted reality data. It is not a romance character and must not silently leak its full analysis into character contexts.

Future capabilities include immediate advice, decision analysis, finance reasoning, study analysis, horn-practice analysis, communication review, scenario simulation, and training sessions. These capabilities consume permitted evidence and analyses; model output remains subject to validation and cannot establish canonical facts by assertion.

### Character Layer
The character experience uses the Character, Relationship, Memory, and AI engines with per-character knowledge boundaries. It is separate from Reality Bridge, Growth Engine, and Reality Coach. Characters receive only explicitly permissioned reality/growth information or information legitimately learned, shared, or observed in-world; access granted to the coach or growth analysis does not grant access to characters.

### AI Engine
Contains Context Builder, Knowledge Filter, Memory Retrieval, Model Router, structured-response parsing, and validation.

### Initiative Engine
Evaluates whether a character should proactively contact the player, why, and when. Initiative depends on goals, promises, relationship history, availability, habits, current state, and plausible interruption cost.

### Sync Engine
Future-facing event-based synchronization. Each mutation is represented as an idempotent event containing device identity, timestamps, origin, payload, and schema version. Do not synchronize a live SQLite file directly.

### Console
Character Studio, AI Lab, World Studio, Debugger, and explicit sealed-data controls.

## World/canon separation

World configuration must be data-driven. No code may assume a specific school name, department structure, location hierarchy, or magic system.

Use stable IDs, e.g. `dept_media_001`, while display names and hierarchy live in canon configuration.

Canon supports versions. Save data records the canon version it was created against. Future changes may use migration, retcon, or legacy behavior.

## Suggested storage split

- SQLite: entities, traits, states, relationships, memories, knowledge, beliefs, goals, plans, schedules, tasks, practice logs, event log, permissions.
- YAML/JSON: editable canon and character configuration templates.
- Markdown/YAML: prompt modules and human-readable design rules.
- Filesystem: recordings, images, exports, larger attachments.
- OS credential store: API keys and secrets. API keys must never be written to normal SQLite rows or sync events.

## AI request pipeline

1. Receive player/system event.
2. Resolve real time and world time.
3. Load relevant character current state and plans.
4. Load directional relationship state.
5. Apply knowledge/access filter.
6. Retrieve relevant memories and beliefs.
7. Build compact context containing only relevant slices.
8. Route request to configured provider/model.
9. Parse structured action.
10. Validate facts, permissions, action legality, and schema.
11. Pass qualitative relationship/memory signals to rule engines.
12. Commit validated world events/state mutations.
13. Render player-visible output.

Character models may contain hundreds of nodes; a normal AI call should use only the relevant fraction.

## Structured action contract

A character response should conceptually contain:
- player-visible speech
- intended action
- intent/motive
- disclosures
- proposed plan/follow-up
- memory candidates
- belief-update candidates
- qualitative relationship signals
- optional internal emotion/state effects

The validator rejects impossible or unauthorized actions.

## Authority boundaries

### AI may
- choose wording and conversational style
- hesitate, joke, refuse, avoid, lie, or disclose selectively
- interpret ambiguous player behavior
- choose among actions allowed by current goals, plans, knowledge, and world state
- propose new plans and memory candidates

### AI may not
- rewrite locked identity or history
- access sealed data without permission
- read another character's private knowledge automatically
- directly set arbitrary relationship values
- invent canonical events solely to repair a contradiction
- place one character in conflicting locations/times

## Daily planning

Major characters produce or update plans from fixed obligations, active goals, personal needs, social commitments, and available time. Plans create realistic availability and should survive player absence unless events justify replanning.

## Catch-up simulation

When devices were offline, do not replay every minute. On next launch:
1. Apply fixed obligations/events.
2. Advance scheduled plans and basic needs.
3. Resolve important independent NPC events.
4. Evaluate significant social/initiative events.
5. Invoke AI only where interpretation is materially useful.
6. Persist only meaningful events and resulting state.

The world should show continuity without manufacturing excessive drama during absence.

## Reality permissions

Reality records carry explicit visibility policies. Example: horn-practice raw logs may be fully accessible to Reality Coach, conditionally accessible to a horn colleague after legitimate sharing, summary-only to a roommate, and invisible to unrelated NPCs.

## Growth architecture reservation (future; no runtime schema yet)

The following concepts reserve future architecture, not current implementations, database tables, migrations, or a commitment to expand v0.1. The four layers above remain separate: Reality Bridge stores facts and provenance; Growth Engine derives longitudinal analysis; Reality Coach provides analytical interaction; Character Layer performs the GAL experience within its own knowledge boundaries. Database owns facts, rule engines own mutations, and AI remains an actor/interpreter rather than world authority.

### Evidence and longitudinal interpretation

**OBSERVATION != INTERPRETATION.** An observation describes recorded or reported behavior with its source; an interpretation proposes what that behavior might mean. Self-reports retain their reported status rather than becoming independently verified facts. For example, three recorded practice sessions are evidence of those records, not proof of persistence or a psychological trait.

Every meaningful interpretation must retain evidence/provenance, confidence, the time range it describes, uncertainty and limits, and a way to revise it when contradicted. Keep derived observations traceable to source records and distinguish patterns from competency hypotheses. Sparse, missing, conflicting, or context-limited evidence requires restraint; absence of a log is not proof an activity did not happen. Do not infer stable traits or diagnoses from isolated records.

Longitudinal changes compare evidence within explicit time ranges and contexts. Contradictory evidence must permit weakening, revising, or withdrawing a hypothesis while retaining prior interpretation history and the reason for revision. New interpretations never silently overwrite source facts.

Reserved growth domains are cognition / reasoning, emotional intelligence, communication, relationship skills, decision making, finance / money management, learning, professional development, self-management, values / identity, and practical life competence. Possible qualitative states include unknown, insufficient evidence, emerging, observed strength, observed difficulty, mixed, and context dependent. These are design examples; exact runtime schema is deferred. Do not collapse domains into one-dimensional scores or invent IQ, EQ, or Financial Intelligence measurements. Legitimate external standardized assessment results may be imported with provenance, assessment date, context, and limitations, without being relabeled as native engine measurements.

### Finance reservation

Reserve accounts / money sources, income, expenses, transfers, categories, recurring expenses, planned expenses, budgets, savings, and financial goals. Finance is not implemented by Task 003.6.

Future analysis must distinguish **FACT**, **ASSUMPTION**, **FORECAST**, and **RECOMMENDATION**. Observed transactions are facts with provenance; scenario inputs are assumptions; calculated possible outcomes are forecasts; proposed actions are recommendations. A planned expense is not an actual transaction. Forecasts retain their input assumptions, time range, and uncertainty and must never silently become actual balances or spending records.

Future scenarios may explore studying in Germany, buying major equipment, masterclass affordability, part-time work, and savings targets. Recommendations do not authorize transactions or canonical record changes.

### Decision Journal reservation

Reserve decision, timestamp, context, options, known information, assumptions, expected outcome, selected option, reasoning, confidence, risks, opportunity cost, emotional state, later review, actual outcome, and lessons.

**Later outcomes must never rewrite what the player actually knew at decision time.** Preserve the original decision-time record and link later reviews, corrections, outcomes, and lessons separately with their own provenance and times. A favorable or unfavorable outcome does not retroactively prove the original reasoning was sound or unsound.

### Reports reservation

Reserve weekly reflection, monthly growth report, semester / seasonal report, annual report, and long-term life snapshot. Each distinguishes **OBSERVED FACTS**, **PATTERNS**, **INTERPRETATIONS**, **UNCERTAINTIES**, **PROGRESS**, **RISKS**, and **POSSIBLE EXPERIMENTS**. Reports retain the time range and evidence supporting their claims, acknowledge missing evidence, and reflect hypothesis revisions. No fake praise/punishment scoring or automatic relationship rewards.

### Growth privacy and character boundaries

Preserve local-first storage and processing by default. Any future external model request must respect explicit permission for the selected data and purpose; local storage alone is not permission to send data to a provider.

Distinguish permissions for raw reality records, derived observations, interpretations, competency hypotheses, reports, and character-facing summaries. Permission to read one category never implicitly grants another; transformations and summaries must not bypass source restrictions. Enforce access when constructing contexts and retrieving derived material. Existence of data does not grant character access, and permission for Growth Engine or Reality Coach is not permission for Character Layer.

Character-facing information should be a relevant, natural summary such as “Jason has been practicing German more consistently lately.” It must have a permitted or legitimate in-world source. Never automatically expose full private analysis or numeric labels such as “Jason persistence score = 73.” Characters may form their own fallible beliefs from legitimate evidence; those beliefs neither reveal private analysis nor become authoritative growth conclusions.

Keep the productivity firewall across all four layers: **TASK COMPLETION != AFFECTION; PRACTICE != ROMANCE POINTS; FINANCIAL DISCIPLINE != RELATIONSHIP REWARD; GROWTH != ADULT ACCESS.** No hidden conversion is allowed. Relationship changes require legitimate shared history and existing relationship rules, not growth metrics, report outcomes, or productivity rewards.

## Sealed data

At minimum support visibility classes:
- PLAYER
- DISCOVERED
- SEALED
- DEVELOPER_SECRET

Player-facing APIs must not return sealed contents. Debug tools should diagnose categories of failure without revealing sealed facts by default. Breaking a seal requires an explicit user action and warning.

## Adult schema boundary

v0.1 stores only architecture for adult relationship psychology. It may be loaded only for explicitly confirmed fictional adult characters aged 18 or older and only when relevant to the current context. Fantasy, desire, and consent are separate state; desire does not imply consent, and consent must be current and contextual. Ordinary scenes should not include adult private-state context merely because it exists, and productivity must never grant adult access.

## Provider abstraction

Define a provider interface independent of any vendor. Initial implementation may support one provider, but routing must permit future cloud and local providers without rewriting character/world logic.

## Future PC/mobile model

Desktop becomes the full Hikari Resonance application. Mobile becomes the STARVEIL companion for chat, notifications, tasks, quick logs, practice timing, and lightweight world interaction.

Both devices maintain local state and exchange idempotent events. Offline use remains valid; synchronization is eventual.
