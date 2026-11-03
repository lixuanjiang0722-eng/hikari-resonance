# Hikari Resonance — Product Definition v0.1

## Player-role correction (user-confirmed 2026-11-02)

**The player is 白川光 / Shirakawa Hikari.** AI plays other independently living NPCs and limited narration, **not** 白川光. The player controls Hikari's dialogue, private thoughts and consequential choices. See `PLAYER_IDENTITY.md`. Earlier phrases such as “one S-tier character” mean **one AI-controlled NPC**, never AI-Hikari. The identity and final canon of that NPC are not yet approved; do not improvise one.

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

## Long-term product purposes

Hikari Resonance has two long-term purposes: **GAL-first persistent life simulation** and **long-term personal development through a Growth Engine**. GAL first remains principle #1; growth supports the player's life over years without replacing the primary character experience.

Reserve growth support for cognition / reasoning, emotional intelligence, communication, relationship skills, decision making, finance / money management, learning, professional development, self-management, values / identity, and practical life competence. These are contextual, multidimensional areas, not one-dimensional scores.

The product must not become a generic productivity app, a streak/points app, a fake IQ/EQ test, a therapy simulator, or a life-coach chatbot with anime characters. It must never invent metrics such as `IQ = 143`, `EQ = 81`, or `Financial Intelligence = 74`. A score may be imported only from a legitimate external standardized assessment, retaining its source and limits; it is not a native Growth Engine measurement.

### Four separate layers

- **Reality Bridge:** factual real-life records, provenance, and permissions for Tasks, Calendar, Horn Practice, Study, Finance, Life Logs, and Decision Journal.
- **Growth Engine:** longitudinal interpretation of permitted reality data, including evidence, patterns, competency hypotheses, goals, experiments, reflections, changes over time, and reports. Observation is not interpretation.
- **Reality Coach:** a separate analytical AI role for future immediate advice, decision analysis, finance reasoning, study and horn-practice analysis, communication review, scenario simulation, and training sessions. It is not a romance character.
- **Character Layer:** characters receive only explicitly permissioned information or information legitimately learned, shared, or observed in-world. Private growth analysis is never automatically supplied to characters.

### Productivity firewall

- **TASK COMPLETION != AFFECTION**
- **PRACTICE != ROMANCE POINTS**
- **FINANCIAL DISCIPLINE != RELATIONSHIP REWARD**
- **GROWTH != ADULT ACCESS**

Relationships may evolve naturally through legitimate shared history. No direct or hidden productivity-to-affection conversion, growth reward, or penalty may control relationship or adult access.

### Future development tools

Finance may later support real records and scenarios such as studying in Germany, buying major equipment, masterclass affordability, part-time work, and savings targets. Facts, assumptions, forecasts, and recommendations remain distinct.

A Decision Journal may later preserve choices, decision-time knowledge and reasoning, and subsequent reviews without letting hindsight rewrite what the player actually knew.

Future reports include weekly reflection, monthly growth reports, semester / seasonal reports, annual reports, and long-term life snapshots. They distinguish observed facts, patterns, interpretations, uncertainties, progress, risks, and possible experiments, without fake praise/punishment scoring.

Growth information is sensitive and local-first. Raw records, derived observations, interpretations, competency hypotheses, reports, and character-facing summaries need distinct permissions. The existence of data never grants character access. Detailed evidence and privacy boundaries are defined in `ARCHITECTURE.md`.

## v0.1 scope

The first playable prototype proves **one complete AI-controlled S-tier NPC can live consistently for 14 days**.

Task 003.6 reserves future product and architecture concepts only; it adds no Growth Engine, Finance, Decision Journal, report runtime, or schema. The basic Reality Coach scope below does not imply all future analytical capabilities are included in v0.1.

The approximate implementation sequence remains: **003.6 Growth Engine specification alignment → 004 Reality Tasks → Calendar → Horn Practice → Settings / Console → Reality Data Foundation as needed → Character Entity → Memory / Knowledge → AI Provider / Context Builder → First real character interaction → Initiative / Independent Life**. Task 004 is not started by this alignment.

Task 004.5 brings forward only a small Settings Foundation: local application preferences for startup page, time display, and reduced motion, with read-only world/data/privacy status. It does not start Calendar, Console, or any character/AI runtime and does not change the remaining roadmap.

### Included
- Windows desktop app
- Local SQLite state
- Real clock and calendar foundation
- One AI-controlled S-tier NPC entity, separate from the player-character Hikari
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
- Full Growth Engine, Finance, Decision Journal, longitudinal reports, and advanced Reality Coach capabilities
- Main plot
- Magic storyline
- Open-world map
- Combat / RTS
- VN visual assets / Live2D / CG
- TTS
- Full mobile client
- Production-grade sync
- Full adult interaction runtime

## AI tuning: prelaunch, backstage by default (user direction 2026-11-03)

Treat AI output tuning as **development and release qualification**, not a recurring player task. Before first regular play, calibrate versioned prompt/worldbook/style presets and provider-supported sampling options with a repeatable real-model regression suite and 14-day NPC-life evaluation. Preserve a reviewed configuration snapshot and rollback path. After launch keep settings **stable by default**; reopen calibration only for proven regressions, approved world/character changes, or provider/model/API changes. Do not silently self-retune prompts, abilities or canon.

Prompt Studio, worldbook rules, parameter controls, quality diagnostics and evaluation tools belong in a collapsed **Developer → AI Lab / Advanced** area, not the four main player pages. Normal play should require **zero AI parameter adjustments**; do not reproduce SillyTavern's dense visible tuning panels. Optional response feedback/regeneration must be unobtrusive and must not retroactively rewrite committed events. See `AI_TUNING_RELEASE_POLICY.md`.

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
