# Technical Architecture v0.1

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

### Character Engine
Loads identity, personality, needs, beliefs, knowledge, goals, plans, relationships, secrets, adult-schema state, current state, and permissions.

### Relationship Engine
Applies bounded, inertia-aware state changes from validated interaction signals. The model may propose qualitative effects; it cannot write arbitrary relationship numbers.

### Memory Engine
Stores episodic, semantic, emotional, relational, procedural, and identity memory. Tracks provenance, privacy, confidence, importance, and retrieval strength. Long-term consolidation may use a separate curator pass.

### World Engine
Owns real/world clock mapping, calendars, locations, NPC schedules, events, catch-up simulation, and canon version references.

### Reality Bridge
Owns tasks, calendar entries, horn practice, study logs, life logs, and access policies. Reality data is not globally visible to all characters.

### Reality Coach
A separate AI role with analytical permission over explicitly granted reality data. It is not a romance character and must not silently leak its full analysis into character contexts.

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
