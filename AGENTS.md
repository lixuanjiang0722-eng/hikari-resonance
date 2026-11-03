# Repository Guidelines

## Project Goal

Build **Hikari Resonance**, a GAL-first, local-first AI persistent life simulation. Character continuity, information boundaries, independent NPC life, and reality-linked utility are higher priority than visual polish or feature count.

The two long-term purposes are GAL-first persistent life simulation and long-term personal development. **GAL first remains principle #1.** Growth must not turn the product into a generic productivity app, a streak/points app, a fake IQ/EQ test, a therapy simulator, or a life-coach chatbot with anime characters.

## Latest confirmed player and world rules (2026-11-03)

**The human player role-plays 白川光 (Shirakawa Hikari). AI may portray only other approved NPCs and constrained narration; it must not produce Hikari's speech, private thoughts, consent or consequential actions.** A S-tier life-simulation benchmark refers to an AI-controlled **NPC**, never Hikari.

The newest user-directed world scale is a **multi-university town integrated with city districts**, not a single fixed girls' university. Rebuild Hikari's fictional personality first, then let AI **propose individualized abilities** under approval and persistence rules. Older 圣栀女子大学 / five-member magical-girl roster / 星纱守护系 entries are **legacy candidates** until explicitly re-approved for this version. Do not silently import old plot arcs, roommate relationships or invented player history. Preserve player privacy and all existing save data.

**Before regular play**, calibrate AI prompt/worldbook/sampler/output behavior and freeze a versioned approved profile. Technical tuning stays behind Developer/AI Lab, not in the GAL player UI. Reject constant forced aphorisms, fake empathy, and model-narrated player actions as part of prelaunch regression tests; legitimate character-specific eloquence is allowed.

**Task 005 warning:** PR #11 and PR #12 use *different* SQLx `0005_character_messages.sql` files; `Database::open` runs migrations. Do not start either against a real existing save until it has been read-only audited and consistently backed up. Historical AI-Hikari chat rows must not be reattributed to a newly invented NPC. Start with `scripts/audit_local_saves.py` on the local machine; it does not run migrations.

## Architecture Rules

- **Database owns facts. Rule engines own mutations. AI models interpret and perform.**
- Never let an LLM silently rewrite locked identity, biography, canon, or already-recorded events.
- Never give a character omniscient access to player data or another character's private knowledge.
- Use stable entity IDs for canon references; do not hard-code school/department/location names into logic.
- Keep provider-specific AI code behind a provider interface.
- Keep API keys out of SQLite, source files, logs, sync events, fixtures, and commits.
- Prefer local-first behavior and offline-safe state transitions.
- Keep four layers separate: Reality Bridge owns factual records/provenance/permissions; Growth Engine interprets permitted data longitudinally; Reality Coach is a separate analytical AI role, not a romance character; Character Layer uses only explicitly permissioned or legitimately learned in-world information.
- Observation != interpretation. Meaningful growth interpretations require evidence/provenance, confidence, time range, uncertainty, and revision when contradicted. Weak evidence must not become a stable trait claim; never silently overwrite source facts.
- Never invent IQ/EQ/Financial Intelligence scores. Only legitimate external standardized assessment results may be imported as attributed external results; native growth domains are contextual and multidimensional.
- Keep permissions distinct for raw records, derived observations, interpretations, competency hypotheses, reports, and character-facing summaries. Data existence or coach access never grants character access; summaries must not bypass source restrictions or leak private analysis.
- Finance facts, assumptions, forecasts, and recommendations remain distinct. Decision reviews and actual outcomes must never rewrite decision-time knowledge or reasoning.

## Scope Discipline

For v0.1, do **not** add main plot, magic systems, open-world maps, combat, Live2D, CG, TTS, or a full mobile app unless a task explicitly requests them.

The first milestone is one persistent S-tier character plus real time, memory, planning, initiative, tasks, practice logging, and debugging tools.

The decisive v0.1 goal remains **one complete S-tier character living consistently for 14 days**. Task 003.6 is documentation / architecture reservation only: no runtime source, migrations, exact growth schema, Finance, Decision Journal, or reports implementation. If runtime changes appear necessary for this alignment, stop and report the conflict.

The approximate sequence remains: 003.6 Growth Engine specification alignment → 004 Reality Tasks → Calendar → Horn Practice → Settings / Console → Reality Data Foundation as needed → Character Entity → Memory / Knowledge → AI Provider / Context Builder → First real character interaction → Initiative / Independent Life. Task 004 is not started by Task 003.6; stop after opening the alignment PR.

## Character Requirements

- Characters are persistent Person Entities, not prompt cards.
- Important character facts must exist before first encounter.
- Relationship state is directional and has inertia/history.
- Characters may refuse, misunderstand, lie, avoid, forget, and change plans when justified.
- Productivity must not be converted directly or indirectly into affection or adult rewards. TASK COMPLETION != AFFECTION; PRACTICE != ROMANCE POINTS; FINANCIAL DISCIPLINE != RELATIONSHIP REWARD; GROWTH != ADULT ACCESS. Natural relationship changes require legitimate shared history, never hidden productivity conversion.
- Adult-schema logic is only for explicitly confirmed fictional adult characters aged 18 or older. Preserve fantasy != desire, desire != consent, and current/contextual consent; productivity must never grant adult access.

## Sealed Data

Player-facing code must never expose `SEALED` or `DEVELOPER_SECRET` contents by default. Debugging should expose categories and provenance rather than spoilers whenever possible.

## Testing

Before completing any task:
1. Run relevant automated tests.
2. Check invariants in `ACCEPTANCE_TESTS.md`.
3. Add regression coverage for fixed bugs when practical.
4. Report any design conflict instead of inventing new canon or product behavior.

## Coding Style

- Use TypeScript strict mode where applicable.
- Prefer small typed modules with explicit interfaces over large cross-cutting files.
- Keep domain logic separate from UI components.
- Use migrations for database schema changes.
- Use descriptive stable identifiers and avoid magic numbers.
- Comments should explain non-obvious design constraints, not restate code.

## Change Workflow

Keep changes small and reviewable. Avoid broad rewrites unless requested. When a requirement is ambiguous, inspect `PRODUCT.md`, `CHARACTER_SCHEMA.md`, `ARCHITECTURE.md`, and `ACCEPTANCE_TESTS.md` before choosing behavior.

If implementation would violate a non-negotiable product principle, stop and surface the conflict rather than shipping a convenient shortcut.
