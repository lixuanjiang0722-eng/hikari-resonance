# Player Identity & Agency Contract — 2026-11-02

Status: **confirmed by the user**, authoritative for future design and implementation. This is a role correction, **not** an instruction to regenerate canon, saves, or characters.

## Non-negotiable assignment of roles

- **Real user**: the human who owns device, data, permissions and decisions. Their real-life identity is not automatically their game identity.
- **In-world player character / protagonist**: **白川光 (Shirakawa Hikari)**. The human user **plays AS Hikari**. Hikari is not the default AI chatbot or the AI's independently controlled S-tier heroine.
- **AI characters**: all other legitimately defined non-player characters (NPCs), each with their own persistent identity, history, knowledge and boundaries.
- **World engine**: rules/database own time, world state, authorized mutations, history and continuity.
- **Narrator / scene presenter**: may render external observations, locations and NPC actions under world/knowledge limits, but **must not author Hikari's speech, private thoughts, consent, major choices or commitments** as though they came from the player.

## Message and UI semantics

Player speech/action: speaker = **白川光（玩家）** or equivalent player-character reference, with human control. NPC dialogue: the actual NPC's stable ID and display name. World narration: a distinct `narrator` role, **never presented as 白川光**. An assistant/provider message is not itself a named NPC; bind an actual established NPC before attributing lines to one.

Prohibited defaults: `你是白川光` in the model's system prompt; `与白川光的聊天`, `对光说些什么`, `等待光回复` as the central player/NPC interaction; AI role labels that equate the model with Hikari. In a player-facing interaction, the user **is** Hikari.

Hikari's *locked biographical facts* may be loaded as player-character canon; this does **not** transfer agency to AI. A scene may describe an explicitly supplied player action, a deterministic consequence of an existing state, or a fact perceptible to Hikari. It may not manufacture player consent, motivations, internal monologue or consequential acts.

## World, story and knowledge

NPCs retain independent schedules, feelings, beliefs and secrets; none can read player/other NPC private state without legitimate provenance. World facts remain DB-authoritative; AI proposals need validation. Real-world tasks, studies, horn practice, finance and growth insights must be permissioned and mapped; **real-user activity does not automatically imply in-world Hikari activity**. No productivity -> affection/adult-content conversion.

For speculative routes involving transformation, possession or divided consciousness: a fictional in-world control loss is **not** permission for the app/model to silently assume control of the real player's dialogue/decisions. Route mechanics and exceptions require explicit design approval, separate from this base identity contract.

## v0.1 outcome

The 14-day S-tier consistency test applies to a **defined AI-controlled NPC**, interacting with human-controlled Hikari. **The NPC identity and full canon have not been approved here.** Until a real NPC is installed, show honest no-character/scene-unavailable states; never silently replace it with AI-Hikari.

## Migration and current implementation caveats

Main (as audited 2026-11-02) contains world/task/settings foundations and a minimal test canon, not a verified full Hikari/NPC canon. Two alternative, **open and unmerged** Task 005 PRs (#11 DeepSeek chat and #12 no-AI character foundation) both mistakenly model AI Hikari. They define different `0005_character_messages.sql` migrations; do not combine them unchanged, alter applied migration bytes, delete/rebuild saves, or merge both. Correct identity and migrations before adopting either.

## Regression acceptance

- A model context in NPC chat never starts with `你是白川光`.
- The player chat bubble/actor is Hikari; the AI bubble/actor is an identified NPC or separate narrator, never Hikari by default.
- AI cannot silently author a Hikari utterance, private decision, consent or locked-biography change.
- Knowledge filtering and sealed-data boundaries continue to hold.
- Existing SQLite, migrations 0001–0004, tasks, settings, clock, and world identity survive unchanged.
- A 14-day NPC persistence test can run without swapping ownership of Hikari.

**Priority**: current user-confirmed contract > specifically approved canon documents > recorded DB facts and migration history > existing general product docs > exploratory creative research. Preserve conflicting sources and mark unresolved details `UNCONFIRMED`.
## Approved player appearance record

The user-confirmed H-C02 waist/hip silhouette and H-C02-B/B2 lower-limb visual design are documented in [`docs/canon/player/hikari/H-C02-body.md`](docs/canon/player/hikari/H-C02-body.md). The visual descriptors are confirmed; numeric modeling ranges remain provisional. This document does not grant AI control over the player character.
