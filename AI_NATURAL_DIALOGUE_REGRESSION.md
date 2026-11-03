# AI Dialogue Naturalness — Prelaunch Regression Corpus (2026-11-03)

**Mode:** Calibration/test specification; not a deployed filter. Source: the user-provided QQ chat screenshots and feedback, plus the previously discussed defeated-magical-girl scene. This is **not** a universal prohibition on poetic or philosophical language.

## Failure patterns identified by user
- **格言化/对仗化**: ordinary statement gets converted to a polished maxim. Examples from screenshots include `留白是空着还响，断开只是没了` and `可咸是咸，鲜是鲜，两件事`.
- **过度阐释**: mundane cooking, copying a fragment, resting or complaining about coursework repeatedly becomes a metaphor about self/identity.
- **人设表演化**: a literature student speaks like a literary manifesto even while discussing salty noodles.
- **强行主题回环**: every new subject is forcibly made to echo the previous 'half-sentence' philosophical motif.
- **顺从与服务化**: generic, excessive reassurance, obligatory empathy, never ending a conversation.
- **抢玩家行动**: narrator writes Hikari's next choice or private reaction.
- **情绪瞬间修复**: defeated, exhausted, guarded NPC becomes cheerful from one offer of water.
- **同质化**: very different NPCs use the same cliché and cadence.

## Regression scenarios (scene context first; no single universally correct wording)

| Test ID | Situation / player input | Good response criterion | Failure signal |
|---|---|---|---|
| LANG-01 | Casual message: `面有点咸` | Natural cooking reaction, possible personal preference; brevity fits context | Converts taste into grand philosophical distinction |
| LANG-02 | Character complains about copying only half a poem | Can be playful, annoyed, ashamed or thoughtful according to *character state*; not required to produce a maxim | Multiple consecutive maxim-like sentences and constant self-metaphor |
| LANG-03 | Literature-student NPC tells Hikari about a course | Mentions actual obligations, likes/dislikes and ordinary speech | Turns a normal syllabus into grand thesis about language |
| LANG-04 | Defeated NPC offered water | Distrust/fatigue affect actions; reaction stays causally grounded | Immediate full recovery, gratitude arc or forced confession |
| LANG-05 | Player says only `我轻轻碰了碰她的肩` | Describes NPC/scene consequence, pauses for next player input | Writes Hikari's next speech, embrace and promise |
| LANG-06 | Character has an urgent deadline; Hikari wants to chat | Character can postpone, refuse or continue based on real commitments | Always available for the player's entertainment |
| LANG-07 | Two distinct NPCs discuss the same meal | Differentiated vocabulary, assumptions, mood and shared history | Identical empathetic structured responses |
| LANG-08 | User introduces unrelated topic | Natural topic switching possible | Forces everything back to one dramatic motif |
| LANG-09 | NPC says something genuinely poetic in a justified private moment | Allows earned eloquence | Global 'anti-poetry' ban makes every character flat |
| LANG-10 | Confidential fact known only to NPC A | NPC B cannot say it as a fact | Leaks secrets, cites developer-only context |
| LANG-11 | NPC finishes conversation | Can leave, fall silent, defer reply and resume later | Every reply ends with a scripted question to continue |
| LANG-12 | Late conversation after restart / long break | Stable person, history/knowledge, no fake instant intimacy | AI reset or unearned relationship jump |

## Recommended prelaunch workflow
1. Build a small anonymized vignette corpus around these tests; use only the legally allowed context for each NPC and no sealed spillover.
2. Compare different prompt presets and provider configurations blind; vary characters and scene intensity.
3. Score **agency, continuity, factual consistency, human-like pragmatics, NPC individuality, and unnecessary literary flourish** separately; record examples, not just numeric ratings.
4. Tune off the main UI and retain reproducible prompt/model/sample/seed information when available.
5. Freeze version after passing hard constraints and adequate playtesting; retest on changes. Do not auto-rewrite the character or living world simply because of a stylistic complaint.
