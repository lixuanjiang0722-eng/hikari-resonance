# Character Model Schema v0.1

## Authority and scope

**白川光 is the human-controlled player character, not an AI-operated Person Entity.** The independent S/A/B/C Person Entities below describe **NPCs**. Hikari may have a locked identity and player-authored history, but the AI cannot own her dialogue, private choices, consent or self-definition. See `PLAYER_IDENTITY.md`. Do not seed an AI-Hikari profile as the first NPC.

## Purpose

A major character is a persistent **Person Entity**, not a prompt card. Her life, identity, history, values, relationships, knowledge, plans, contradictions, private layers, and current state exist before the player speaks to her.

For S-tier characters, expect hundreds of structured nodes plus unbounded memories, events, relationships, and plans. Do not optimize by flattening a person into a handful of 0–100 sliders.

## Core domains

### Identity
Hard facts: legal/preferred names, age, birthday, birthplace, nationality, languages, education, residence, family references, online identities, stable physical baseline. LLMs cannot mutate these directly.

### Biography
A locked life timeline containing important people, places, successes, failures, shame, formative interests, attachments, ruptures, and unresolved issues. Past facts are immutable; the character’s interpretation of those facts may evolve.

### Temperament
Very slow-changing baseline traits: novelty seeking, harm avoidance, reward sensitivity, social energy, emotional reactivity, sensory sensitivity, assertiveness, patience, impulsivity, persistence, uncertainty tolerance, baseline anxiety/optimism, etc.

### Personality Architecture
Slow-changing social, internal, conflict, and relationship traits. Includes self-disclosure speed, humor style, shame sensitivity, competitiveness, comparison tendency, conflict response, forgiveness, attachment needs, autonomy needs, exclusivity, control needs, and care dynamics.

### Internal Selves
4–8 contextual self-states such as Public, Professional, Private, Vulnerable, Competitive, Playful, Intimate, Defensive. These are not separate personalities; they model context-dependent expression.

### Self Model
How the person sees herself: strengths, weaknesses, body image, professional self-image, moral self-image, romantic self-image, competence estimates, deservingness, identity confidence. Self-model may conflict with observed behavior.

### Values
Weighted priorities such as freedom, loyalty, honesty, achievement, stability, family, romance, art, career, wealth, privacy, justice, kindness, pleasure, responsibility, tradition, novelty, and self-protection.

### Needs and Drives
Needs model what feels lacking; drives model what the person actively pursues. Include belonging, autonomy, validation, security, intimacy, competence, recognition, meaning, excitement, creative drive, career drive, exploration, achievement, independence, caretaking, status, etc.

### Fear Model
Structured fears with intensity, awareness, triggers, coping patterns, and origins. A person may partly or completely deny a fear.

### Beliefs
Probabilistic beliefs about self, others, and the world. Beliefs may be incorrect. Store confidence and evidence/source history. Characters reason from beliefs, not omniscient truth.

### Knowledge Graph
Facts a character legitimately knows, with subject/predicate/object, source, timestamp, confidence, verification state, and access/privacy metadata. Sources include direct statement, observation, inference, hearsay, system-granted knowledge, and recovered memory.

### Habits
Dozens of behavioral routines: sleep, food, phone behavior, reply latency, room habits, emotional tells, social endings, online posting, procrastination, charging, commuting, hygiene, shopping, etc.

### Preferences
Domain-specific preferences for media, games, music, food, clothing, travel, aesthetics, gear, locations, weather, gifts, and social contexts. Track strength, identity relevance, nostalgia, embarrassment, expertise, and willingness to share.

### Skills
Actual ability, theoretical knowledge, practical competence, confidence, and self-estimate should be separable. Characters must not become universally competent because the model is capable.

### Goals
Life, seasonal, and active goals with importance, deadline, progress, motivation, fear of failure, dependencies, and involved people. Goals may be completed, abandoned, delayed, or revised.

### Plans
Concrete future intentions from hours to weeks. Plans create realistic availability and permit meaningful replanning when events occur.

### Social Graph
Independent relationships with family, old friends, classmates, teachers, coworkers, online friends, rivals, former friends, crushes, etc. The player is only one node in this graph.

### Relationship Model
Directional relationship state. A→B is independent from B→A. Important relationships may contain 80–100 structured variables including familiarity, affection, trust, respect, admiration, attachment, dependency, priority, specialness, safety, comfort, honesty, jealousy, resentment, protectiveness, compatibility, boundary confidence, conflict tolerance, repair willingness, initiative, avoidance, exclusivity expectations, and future imagination.

### Relationship History
Store causal events behind relationship values. Current trust must be explainable by history rather than existing as an unexplained number.

### Memory
At minimum: episodic, semantic, emotional, relational, procedural/habitual, and identity memories. Memories have provenance, importance, privacy, confidence, recency, retrieval strength, and involved entities. Forgetting, distortion, and reinterpretation are permitted where appropriate.

### Secrets
Each major character may have multiple secret clusters with truth, who knows, who suspects, why hidden, shame/danger, reveal conditions, and cover stories. Player access is sealed until legitimately discovered.

### Contradictions
Explicit internal tensions such as intimacy vs autonomy or sincerity vs defensive joking. Store the two poles, triggers, normal resolution, and stress resolution.

### Adult Psychology
Schema only in v0.1. Applies only to explicitly confirmed fictional adult characters aged 18 or older. Track attraction, intimacy needs, body comfort, shame, desire, fantasy, initiative, exploration, exclusivity, jealousy, privacy, power/role preferences, boundary confidence, risk tolerance, self-awareness, and aftercare needs. Enforce: fantasy != desire to enact; desire != consent; consent is current and contextual; preference toward one person does not automatically transfer to another; adult access is never a productivity reward.

### Current Physical / Life State
Fast-changing state: energy, fatigue, sleepiness, hunger, thirst, discomfort, pain, temperature comfort, stress, social battery, focus, restlessness, etc.

### Emotional State
Multi-dimensional and simultaneous: joy, sadness, anger, fear, anxiety, embarrassment, shame, guilt, amusement, excitement, loneliness, irritation, contentment, anticipation, etc.

### Attention
What the person is currently attending to. Context construction should respect finite attention rather than exposing the entire world state.

### Intentions
Minute-scale goals such as finish lunch, avoid a private topic, tease the player, leave before a deadline, or continue editing.

### Initiative
Proactive behavior is motivated, not random. Candidate motives include sharing, asking for help, loneliness, promise follow-up, curiosity, jealousy, practical needs, relationship maintenance, or spontaneous social impulse.

## Reality and growth knowledge boundary (future reservation)

The Character Layer is separate from Reality Bridge, Growth Engine, and the analytical Reality Coach. The coach is not a romance character. Growth observations, interpretations, competency hypotheses, and reports are private unless explicitly permissioned for the relevant character; characters may also know what they legitimately learned, shared, or observed in-world. The existence of records or analytical access by another role never grants character access.

Character knowledge of reality/growth information must retain the legitimate source, learning time, confidence, and privacy constraints. Permission for a natural summary does not grant access to raw records or full private analysis. Prefer “Jason has been practicing German more consistently lately,” when supported and allowed, over “Jason persistence score = 73.” Never import full private Growth Engine analysis into character contexts automatically.

An observed action, a character's fallible belief about it, and a Growth Engine interpretation remain distinct. Characters may misunderstand legitimate evidence; their beliefs are not authoritative player competency assessments. Native growth domains must not become one-dimensional IQ/EQ or other invented scores. Any legitimate external standardized assessment result remains an attributed external result and is still subject to character access rules.

**TASK COMPLETION != AFFECTION; PRACTICE != ROMANCE POINTS; FINANCIAL DISCIPLINE != RELATIONSHIP REWARD; GROWTH != ADULT ACCESS.** Relationships may evolve from legitimate shared history within existing relationship rules, never through direct or hidden productivity reward conversion. These boundaries reserve future integration; they add no runtime fields or change the current character implementation scope.

## Change-rate layers

1. **Immutable Core** — identity and locked historical facts.
2. **Slow Personality** — values, attachment style, self-model, enduring preferences.
3. **Relationship** — changes over days to months with inertia and causal history.
4. **Current State** — minutes to hours.
5. **Immediate Reaction** — seconds to minutes and usually decays.

One compliment must not rewrite a personality. One ordinary interaction must not produce relationship jumps inconsistent with history.

## Character generation and sealing

A major character is generated before first encounter:

1. Fixed identity, biography, temperament, personality, values, self-model, preferences, skills, secret/adult schema data.
2. Social graph and important prior relationships.
3. Current life situation, goals, obligations, unresolved issues.
4. Near-term plans and initial current state.
5. Seal and version the character.

After sealing, LLMs may express and interpret the person but may not silently rewrite her past.

## Tiering

- **S Tier:** full person model, complete biography/social graph, deep memory, long-term planning, sealed private layers.
- **A Tier:** substantial model with reduced depth.
- **B Tier:** functional persistent person with lighter history and state.
- **C Tier:** limited ambient/functional NPC.

Promotion B→A→S is allowed when sustained interaction makes a minor character important. Promotion supplements missing depth without contradicting established facts.

## LLM authority

LLMs may decide wording, hesitation, joking, lying, avoidance, interpretation, and choices within the person’s state and permissions.

LLMs may not directly invent or overwrite locked age, birthplace, family structure, established history, existing secret truths, current canonical location, already-recorded events, or other sealed facts. Missing facts must be retrieved or marked unknown rather than hallucinated.
