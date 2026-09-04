# Repository Guidelines

## Project Goal

Build **Hikari Resonance**, a GAL-first, local-first AI persistent life simulation. Character continuity, information boundaries, independent NPC life, and reality-linked utility are higher priority than visual polish or feature count.

## Architecture Rules

- **Database owns facts. Rule engines own mutations. AI models interpret and perform.**
- Never let an LLM silently rewrite locked identity, biography, canon, or already-recorded events.
- Never give a character omniscient access to player data or another character's private knowledge.
- Use stable entity IDs for canon references; do not hard-code school/department/location names into logic.
- Keep provider-specific AI code behind a provider interface.
- Keep API keys out of SQLite, source files, logs, sync events, fixtures, and commits.
- Prefer local-first behavior and offline-safe state transitions.

## Scope Discipline

For v0.1, do **not** add main plot, magic systems, open-world maps, combat, Live2D, CG, TTS, or a full mobile app unless a task explicitly requests them.

The first milestone is one persistent S-tier character plus real time, memory, planning, initiative, tasks, practice logging, and debugging tools.

## Character Requirements

- Characters are persistent Person Entities, not prompt cards.
- Important character facts must exist before first encounter.
- Relationship state is directional and has inertia/history.
- Characters may refuse, misunderstand, lie, avoid, forget, and change plans when justified.
- Productivity must not be converted directly into affection or adult rewards.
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
