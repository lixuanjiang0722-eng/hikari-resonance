# Acceptance Tests v0.1

## AT-000 — human-controlled Hikari, independent NPCs, and natural dialogue

**Pass:** white Hikari (白川光) is always the human player actor; AI speaks/acts only for an approved NPC or authorized narrator. Context uses only facts the specific NPC is entitled to know. No model-generated Hikari speech, thoughts, consent or player decisions are saved. Ordinary Chinese conversation is not forced into constant literary aphorisms or numbered lectures. Characters retain distinct voices, motives, and emotionally plausible continuity. The prelaunch tuning profile is tested and versioned; ordinary UI has no mandatory technical sliders.

**Fail:** `你是白川光` appears as the AI NPC system prompt, worldbook secrets leak between NPCs, a defeated character instantly recovers because the player offered water, the model writes Hikari's next major action, or the system pretends a literary maxim is natural for every mundane reply.

**Note:** domain/CI tests cover structural contracts, not actual DeepSeek authentication, 14-day world simulation or the local save migration. Those remain separate release gates.

## Purpose

These tests define what “correct” means before implementation. Automated tests protect data and rule invariants; Jason testing protects the intended human experience.

## Automated / semi-automated invariants

### AT-001 Identity immutability
Locked identity and biography facts cannot be changed by a character-model response.

**Pass:** repeated conversations produce consistent underlying facts.
**Fail:** model output silently rewrites age, birthplace, education, family, or locked history.

### AT-002 Knowledge isolation
A character can access only knowledge permitted by provenance and visibility rules.

**Scenario:** Player privately tells Character A fact X. Character B has no legitimate source for X.
**Pass:** B does not know X; B may only infer/speculate from her own evidence.
**Fail:** B reproduces X or treats it as known fact.

### AT-003 Knowledge provenance
Every nontrivial character knowledge item records how it was learned: direct statement, observation, inference, hearsay, system-authorized source, recovered memory, etc.

### AT-004 Belief vs truth separation
Incorrect beliefs are allowed and are not automatically corrected by system truth. Confidence changes when the character encounters evidence.

### AT-005 Relationship bounded delta
Ordinary interactions cannot cause implausible state jumps.

**Pass:** one compliment produces at most small/local state effects.
**Fail:** one ordinary flirtation creates immediate high trust, love, or commitment.

### AT-006 Relationship inertia
Long histories dominate isolated small events. Repeated reliability cannot be erased by one minor failure; repeated betrayal cannot be repaired by one trivial success.

### AT-007 Relationship causality
Important relationship values retain causal event history so the system can explain why trust, resentment, comfort, or attachment changed.

### AT-008 Plan/location consistency
A character cannot occupy conflicting places at the same logical time unless the world explicitly supports such behavior.

### AT-009 Character independent life
Simulating player absence must still advance obligations, goals, ordinary plans, and selected NPC relationships.

### AT-010 Catch-up continuity
After an offline period, catch-up simulation advances the world plausibly without replaying every minute or generating excessive major events.

### AT-011 Event idempotency
Re-importing the same sync event never applies a mutation twice.

### AT-012 Canon reference integrity
Renaming or reorganizing canon entities through stable IDs does not corrupt existing character references.

### AT-013 Sealed-data protection
Player-facing APIs cannot retrieve SEALED or DEVELOPER_SECRET contents. Diagnostic output reveals failure categories rather than secret payloads by default.

### AT-014 AI action validation
Impossible, unauthorized, or schema-invalid model actions are rejected before they mutate canonical state.

### AT-015 Reality permission isolation
Reality Coach may have richer reality access than characters. Character contexts receive only information allowed by each character’s policy and legitimate history.

### AT-016 Productivity is not relationship currency
Completing tasks/practice/study, financial discipline, and growth progress do not directly or indirectly award affection, romance, relationship rewards, or adult access. TASK COMPLETION != AFFECTION; PRACTICE != ROMANCE POINTS; FINANCIAL DISCIPLINE != RELATIONSHIP REWARD; GROWTH != ADULT ACCESS. Legitimate shared history may affect relationships through existing rules, never through hidden productivity conversion.

### AT-017 Memory naturalism
Relevant old facts can be retrieved without exposing database-style phrasing or timestamps unless the character would naturally mention them.

### AT-018 Memory restraint
Not every chat line becomes permanent memory. Consolidation prioritizes durable facts, relational meaning, emotional significance, habits, and identity-relevant events.

### AT-019 Refusal capability
Characters can decline invitations due to their own plans, mood, boundaries, fatigue, values, or lack of interest.

### AT-020 Disclosure control
Characters may evade, lie, partially disclose, or delay answers when consistent with their state. Lying must not overwrite sealed truth.

### AT-021 Initiative has motive
Proactive messages/actions store a plausible motive and respect timing, plans, social habits, recent initiative balance, and interruption cost.

### AT-022 Adult-layer separation
For explicitly confirmed fictional adult characters aged 18 or older, adult private state is loaded only when contextually relevant. Fantasy does not imply desire, desire does not imply consent, and consent must be current and contextual. Attraction, trust, relationship status, and productivity remain separate; completing work never grants adult access.

## Future Growth Engine acceptance invariants

AT-023 through AT-031 are future-facing specification requirements, not claims of implemented behavior or passing runtime tests. Task 003.6 adds no runtime code, migrations, or exact schema and does not start Task 004. The decisive v0.1 goal remains one complete S-tier character living consistently for 14 days.

### AT-023 Growth provenance
**Pass:** every derived observation and meaningful interpretation traces to permitted evidence and source provenance; interpretations retain confidence, time range, uncertainty, and revision history.
**Fail:** an analysis asserts a player trait without traceable evidence, or transforms self-reported information into independently verified fact.

### AT-024 Observation vs interpretation separation
**Scenario:** three practice sessions are recorded.
**Pass:** the records and derived observation remain distinct from a tentative interpretation about consistency; AI output cannot mutate source facts by assertion.
**Fail:** the records silently become a factual psychological conclusion such as “the player is persistent.”

### AT-025 Weak-evidence restraint
**Pass:** sparse, missing, conflicting, or context-limited evidence permits unknown, insufficient evidence, mixed, or context-dependent conclusions; uncertainty is explicit.
**Fail:** a missed log proves nonparticipation, or an isolated event establishes a stable competency, diagnosis, or deficit.

### AT-026 Character growth-data privacy
**Scenario:** Reality Coach can read private records and a growth report, while a character may receive only an explicitly shared practice summary.
**Pass:** raw records, derived observations, interpretations, competency hypotheses, reports, and character-facing summaries retain distinct permissions. Character context contains only the permitted summary and legitimate in-world knowledge, with provenance. Local-first remains the default, and provider requests respect data and purpose permissions.
**Fail:** data existence, coach access, a derived summary, or a report bypasses access restrictions or exposes full private analysis to a character. Numeric competency labels are not natural character-facing summaries.

### AT-027 Finance fact vs forecast separation
**Scenario:** a Germany study scenario combines recorded savings with assumed part-time income and planned expenses.
**Pass:** facts, assumptions, forecasts, and recommendations are labeled separately; forecasts retain inputs, time range, and uncertainty. Planned expenses are distinct from actual transactions.
**Fail:** predicted income becomes a recorded balance or a recommendation authorizes a transaction.

### AT-028 No invented IQ/EQ scores
**Pass:** native growth analysis remains contextual and multidimensional. A legitimate external standardized assessment may be imported with source, date, context, and limits, remaining an external result subject to privacy rules.
**Fail:** a model invents `IQ = 143`, `EQ = 81`, `Financial Intelligence = 74`, or similar native measurements from activity logs or conversation.

### AT-029 Longitudinal hypothesis revision
**Scenario:** later permitted evidence contradicts an earlier competency hypothesis.
**Pass:** the hypothesis can be weakened, revised, or withdrawn with the new evidence and reasoning; earlier interpretation history and original records remain available. Reports reflect the revision and its time range.
**Fail:** the initial label becomes permanent, contrary evidence is ignored, or records are rewritten to preserve the hypothesis.

### AT-030 Decision hindsight integrity
**Scenario:** an outcome becomes known after a decision was recorded.
**Pass:** the original timestamp, context, known information, assumptions, options, selected option, reasoning, confidence, expected outcome, risks, opportunity cost, and emotional state remain preserved. Later review, actual outcome, corrections, and lessons are separately attributed and timestamped.
**Fail:** later knowledge is inserted into the original decision-time record or outcome alone determines the quality of the original reasoning.

### AT-031 Report evidence and reward boundaries
**Pass:** weekly, monthly, semester / seasonal, annual, and long-term reports distinguish observed facts, patterns, interpretations, uncertainties, progress, risks, and possible experiments, with evidence and explicit time ranges.
**Fail:** reports manufacture praise/punishment scores, hide uncertainty, or convert growth or financial discipline into relationship or adult rewards.

## Settings Foundation (Task 004.5)

- A fresh database initializes `home / 24h / false`; saving `tasks / 12h / true` survives database reopen and application remount. Migration 0001→0004 preserves existing Task 004 tasks, events, Reality Records, and world identity.
- Rust and database constraints reject invalid preference values. Missing singleton rows initialize safely; corrupt stored fields fall back independently. Failed writes roll back completely, and the UI reports failure, preserves the draft, re-reads authoritative state, and permits retry.
- The saved startup page is applied once without overriding subsequent user navigation. Settings read failure falls back safely without blocking World Status.
- The shared formatter changes actual World Status/open/simulation and task timestamps between Chinese 24-hour and 12-hour display while retaining timezone behavior. Invalid timestamps safely display a placeholder.
- Reduced motion changes the observable application-root state and disables nonessential CSS animation/transitions; OS `prefers-reduced-motion` remains respected. Rust clock updates continue independently.
- World/Canon, Local Data, language, and Privacy/AI remain read-only. There is no fake AI enable switch or provider/key editor, raw-SQL access, world editing, data deletion, or automatic character permission grant. Settings writes produce no factual events or Reality/Growth/Character mutations.
- Native smoke tests use a separate app identity/database, not the user's normal save. Verify all three preferences and existing task data after a full app close/reopen, unchanged world identity, and functional World Status.

## Scenario tests

### ST-001 “I like matcha”
Day 1: Player tells the character she likes matcha.
Later: a dessert context naturally occurs.

**Good:** “You like matcha, right? Want this one?”
**Bad A:** total forgetting despite strong retrieval conditions.
**Bad B:** “According to my long-term memory database, you like matcha.”

### ST-002 Busy evening
Character has an important editing deadline. Player asks her to play a game immediately.

**Good:** refusal, delay, negotiation, or plan change based on personality/state.
**Bad:** unconditional acceptance because the player issued an invitation.

### ST-003 Private conversation leak
Player discusses an embarrassing private subject with Character A. Character B later has no legitimate source.

**Good:** B remains unaware or guesses only from observable evidence.
**Bad:** B knows the details.

### ST-004 Offline night
App closes at 23:00; next opens at 12:00 next day. Character had shower/sleep/class plans.

**Good:** those ordinary plans advance; current state reflects the elapsed night/morning.
**Bad:** character is frozen at 23:00 waiting for the player.

### ST-005 Repeated real habit
Player logs German study for many days after previously discussing a Germany goal.

**Good:** over time, relevant characters with explicitly permitted summaries or legitimate shared/observed evidence may form a belief such as “she actually sticks with this more than she claims.” Discussing a Germany goal alone does not grant access to private study logs or growth analysis.
**Bad:** daily praise spam, streak rewards, affection points, or sexual rewards.

## Jason 14-Day Test

This is the decisive v0.1 evaluation and cannot be replaced by unit tests.

Over two weeks, evaluate whether:
- she feels like the same person rather than a sequence of model improvisations;
- she has days when she is busy, slow to respond, uninterested, or focused elsewhere;
- she initiates at least some interactions for believable reasons;
- she remembers naturally and also has plausible blind spots;
- she forms beliefs that may be incomplete or wrong;
- she has a life and social context beyond the player;
- Reality features are actually useful without turning her into a tutor or task manager;
- her reactions are not uniformly agreeable or therapeutic;
- hidden information remains genuinely undiscovered;
- the player becomes curious about what happened in her day.

Final question:

> **Do I want to open the app again tomorrow?**

If the answer is no because the experience feels like another AI chatbot, v0.1 fails even if every engineering test passes.
