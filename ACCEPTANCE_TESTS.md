# Acceptance Tests v0.1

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
Completing tasks/practice/study does not directly award affection, romance, or adult-access points.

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

**Good:** over time, relevant characters may form a belief such as “she actually sticks with this more than she claims.”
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
