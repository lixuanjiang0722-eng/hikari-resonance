# Hikari Resonance — Product Definition v0.1

## One-line definition

**Hikari Resonance** is a GAL-first, local-first AI persistent life simulation that links complete, independently living characters with the player’s real time, routines, tasks, practice, study, and long-term life context.

It is **not** an AI chat app with anime skin, not a productivity app with affection points, and not a prewritten VN with AI filler dialogue.

## Non-negotiable principles

1. **GAL first** — character relationships, intimacy, discovery, and emotional continuity are the core experience.
2. **Person before plot** — characters exist as complete people before any story route begins.
3. **World before response** — facts, schedules, relationships, and history belong to system state, not ad-hoc LLM invention.
4. **Reality has meaning** — real actions can influence how characters perceive the player, but must not become crude reward currency.
5. **Local first** — private life data should stay on the user’s devices by default.
6. **AI is actor, not god** — models interpret and perform; engines/database own canonical facts and mutations.
7. **Information boundaries** — each character may only know what they plausibly learned, observed, inferred, or were told.
8. **Hidden state** — relationship and personality values are normally invisible in Player View.
9. **Persistent world** — characters retain plans, obligations, relationships, and continuity while the app is closed.
10. **Configurable** — model choice, prompts, initiative, memory strategy, world rules, and character configuration must be inspectable and adjustable.
11. **No forced productivity** — characters must not become tutors or task nags unless their personality and context justify it.
12. **Adult content is relationship content** — adult systems, when enabled, apply only to explicitly confirmed fictional adult characters aged 18 or older. Fantasy is not desire, desire is not consent, and consent must be current and contextual. Adult access must never be unlocked by task completion or productivity points.

## v0.1 scope

The first playable prototype proves **one complete character can live consistently for 14 days**.

### Included
- Windows desktop app
- Local SQLite state
- Real clock and calendar foundation
- One S-tier character entity
- Long-term memory and provenance
- Character goals and daily planning
- Independent schedule and availability
- Proactive messages / follow-ups
- Tasks
- Horn practice logging
- Basic study logging
- Basic Reality Coach
- Character Studio / AI Lab / Debugger foundations
- Model-provider abstraction
- Sealed character data permissions
- Canon/world configuration and version field
- Event log designed for future PC↔mobile sync

### Explicitly deferred
- Main plot
- Magic storyline
- Open-world map
- Combat / RTS
- VN visual assets / Live2D / CG
- TTS
- Full mobile client
- Production-grade sync
- Full adult interaction runtime

## Player vs developer views

### Player View
Only information legitimately discovered by the player is visible.

### Sealed System Data
Biography, secrets, private relationships, hidden desires, future plans, internal contradictions, and other undiscovered information remain sealed.

### Developer Diagnostic
Used to debug OOC behavior without automatically revealing hidden content. The UI should prefer explanations such as “knowledge boundary failure” or “memory retrieval mismatch” over exposing secret facts.

Breaking a seal should require explicit confirmation.

## Success criterion

The prototype succeeds only if, after real use, the player feels:

> “This person existed before I opened the app, continues living when I leave, and I want to know what happens in her life tomorrow.”

If the result feels like “another AI chatbot,” v0.1 has failed regardless of technical sophistication.
