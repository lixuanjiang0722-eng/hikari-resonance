# Repository Guidelines

## Project Goal

Build **Hikari Resonance**, a GAL-first, local-first AI persistent life simulation. Character continuity, information boundaries, independent NPC life, and reality-linked utility are higher priority than visual polish or feature count.

The two long-term purposes are GAL-first persistent life simulation and long-term personal development. **GAL first remains principle #1.** Growth must not turn the product into a generic productivity app, a streak/points app, a fake IQ/EQ test, a therapy simulator, or a life-coach chatbot with anime characters.

## Highest-priority player agency rule

**The human user role-plays 白川光 (Shirakawa Hikari). The AI must NOT role-play Hikari as the default conversational partner.** AI owns only other authorized NPCs and bounded narration. Hikari's speech, thoughts and major decisions remain player-authored. See `PLAYER_IDENTITY.md` and the historical conflict list `CANON_RECONCILIATION.md` before character/chat work. The 14-day S-tier milestone must be an **NPC**, not an AI-controlled Hikari.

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

## UX and AI tuning — latest user direction (2026-11-03)

Calibrate and regression-test model output **before normal gameplay**; then use a frozen versioned profile by default. Keep Prompt Studio, Worldbook Studio, samplers, evaluators and debug context in **Developer → AI Lab / Advanced** only. **Do not add SillyTavern-like slider walls to player-facing UI**, and do not make gameplay contingent on continual manual tuning. Reopen tests only for proven regressions or approved model/canon changes, retain rollback snapshots, and never auto-retune canon or player identity. See `AI_TUNING_RELEASE_POLICY.md`.

## Scope Discipline

For v0.1, do **not** add main plot, magic systems, open-world maps, combat, Live2D, CG, TTS, or a full mobile app unless a task explicitly requests them.

The first milestone is one persistent AI-controlled S-tier NPC plus real time, memory, planning, initiative, tasks, practice logging, and debugging tools.

The decisive v0.1 goal remains **one complete AI-controlled S-tier NPC living consistently for 14 days**. Task 003.6 is documentation / architecture reservation only: no runtime source, migrations, exact growth schema, Finance, Decision Journal, or reports implementation. If runtime changes appear necessary for this alignment, stop and report the conflict.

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
