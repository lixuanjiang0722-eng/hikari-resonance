# AI Tuning — Prelaunch Calibration & Minimal Player UI

Status: **user-approved product UX direction, 2026-11-03**. This is an implementation specification, not a statement that AI tuning is already implemented.

## Main decision

**Calibrate and test AI behavior BEFORE regular play; then freeze the validated configuration.** Tuning is a developer/bootstrap workflow, **not an everyday player task**. Do not recreate SillyTavern's many visible sliders and prompt editors in the main UI.

The player should see the story, characters and choices—not temperature, repetition penalties, token counters, prompt cards or worldbook internals. Main navigation remains 今日 / 相处 / 生活 / 成长. All technical AI controls live in a **collapsed Developer → AI Lab / Advanced** area, reachable when expressly needed but absent from normal gameplay flows.

## Prelaunch tuning pass (required before declaring first playable release)

1. Recover latest-first canon, player=白川光, distinct NPC identity, and confirm knowledge/secret scope.
2. Assemble separately versioned **system safety/agency contract**, **character style prompt**, **scene pacing prompt**, **worldbook retrieval rules**, **memory retrieval strategy**, **model-specific sampling preset**. Hard boundaries are not editable by ordinary style presets.
3. Support a simple internal evaluator and regression corpus. Use the user's style examples: short concrete reactions; defeated/exhausted NPCs do not instantly cheer up; player speech/decisions never auto-generated; no fabricated shared history; characters can refuse; avoid generic philosophy and repetitive prose.
4. Test on the real configured provider (not only fixtures), across short interaction, multi-turn conversation, scene continuity, secret boundaries, model errors, restart, offline world catch-up and one actual S-tier NPC 14-day evaluation.
5. Validate output length, latency, generation cost, context budget and provider-supported sampler controls. Unsupported or ignored parameters must not have misleading switches. Model-neutral presets map to provider-specific parameters where supported.
6. Human-review test failures; iterate **offline** until acceptable. Save prompt/preset/evaluator version, model name/version, date, evidence and rollback checkpoint.
7. Launch with a **frozen approved profile**. No unattended self-modification of prompt modules, sampler presets, character canon or world facts.

## Normal play

- Zero required AI tuning. No technical sliders or prompt cards in main pages.
- One unobtrusive optional `重新生成` / `反馈` action may exist where useful. **Regeneration is only safe before a consequential world event is committed**, or via an explicit reversible checkpoint/branch; never silently rewrite already-persisted history.
- A background validator checks hard constraints (player control, permissions, schema, time/location consistency) and may reject/retry individual outputs. This is **not** automatic retuning or surprise personality changes.
- Dev observability is opt-in and redacts sealed content unless expressly authorized. Technical errors can be surfaced without spoiling secrets.
- No constant popup demanding quality votes; no requirement to visit AI Lab to enjoy the GAL.

## Change/retune triggers (exception handling)

Only reopen the tuning workflow for a **verified regression**, approved canon/worldbook change, important prompt/AI-module changes, or a changed/retired provider/model/API capability. Run the relevant regression suite before replacing the profile; version and retain the old profile for rollback. Minor normal NPC mood changes are world behavior, not reasons to rewrite tuning presets.

## Release gates

- AI never speaks or decides as player 白川光.
- The NPC's context contains only knowable and allowed facts.
- Emotional continuity and scene pacing match the test examples.
- Model/API errors retain player messages and avoid fake replies.
- Prompt/worldbook/sampling profile versions are persisted and inspectable **in the background only**.
- 14-day continuity and credible NPC agency pass the user's own playable check.
- Normal gameplay screens do not expose generation parameters or require repetitive tuning.

**Build rule:** internal Prompt Studio / Worldbook Studio / Model Capability Registry / output tests may be sophisticated; player-facing UI stays intentionally minimal. Build the internal control plane first, freeze it for play, and avoid overbuilding a public-facing tuning dashboard.