# Hikari Resonance — vNext Minimal Canon Baseline (Review Draft)

Date: 2026-11-03. **Not a final character/world dump. Not an executable `world.json` replacement.** Authored from the user's current confirmation and recovered September design direction; do not auto-import unknowns as locked facts.

## Latest confirmed product direction
- **The human user roleplays 白川光 / Shirakawa Hikari**. White Hikari's speech, private thoughts, commitments, major choices and consent belong to the human. AI plays authorized independent NPCs and constrained narration/world.
- **GAL-first**: player cares about particular people and their lives; protagonists/relationships/romance continue past route milestones. World persists before/after app sessions; actual facts belong to DB, validated mutations to rules, AI to interpretation/performance and allowed creative proposals.
- **Setting scale**: a broad **圣栀市学园都市**, not only one campus or a closed island. Numerous differentiated higher-education institutions (music, media, arts, engineering, medicine, agricultural sciences, literature and others) are woven into business districts, homes, civic/cultural life. Exact institutions, map, routes and travel times remain **UNRESOLVED**. Legacy `圣栀女子大学` may be an institution or an abandoned variant; not the exclusive world by fiat.
- **Hikari authoring**: restart from an independent, coherent fictional person's psychology, values, tensions, goals, aesthetic and interests, using **only authorized** aspects of the real player's profile as creative inspiration; do not copy reality 1:1. Hikari's final biography and school remain **UNRESOLVED**.
- **Magic/skills**: `HIKARI_MAGIC = UNRESOLVED`. Design personality **before** abilities. AI can propose creative, individualized skills/awakening and development, subject to consistency, provenance, rules and user approval. Historical `星纱守护系` is **LEGACY_CANDIDATE**, not immutable vNext skill set. The old five-member magical-girl team is historical material until latest roster is approved. A talent/awakening and protector/hostile/independent setting from September discussions needs detail verification before canon import.
- **Opening**: first-year university-age start and **discover the world and people through play**; do not assume all historical characters are already close companions. "From zero" does not erase approved existing childhood connections, if any; those are still **UNRESOLVED**.
- **Interaction style**: short responsive scenes; NPCs respond concretely to exactly what Hikari did, with plausible lag/limitations. Return control in a timely manner; do not automatically perform Hikari's next actions.
- **Speech naturalness**: avoid repetitive `AI味` (gratuitous aphorisms, forced philosophical/poetic meaning in mundane chat, constant slogan-like symmetry, over-empathetic affirmations and obligatory follow-up questions). Do not simply ban eloquence; a distinctive character may talk elaborately when justified.
- **AI calibration**: detailed prompt/worldbook/sampling tests are a **prelaunch** tool; normal GAL UI is clean, technical controls live behind collapsed Developer → AI Lab. Approved profile is versioned and frozen until a regression, model update or explicit canon update triggers requalification.
- **Reality/Growth**: independent authorized layers; not auto-reflected into Hikari’s canon or NPC knowledge, and no productivity→affection/adult rewards.

## Source hierarchy and protected unknowns
1. Current explicit user confirmations and later verified primary authoring decisions;
2. Latest approved canonical files/version once recovered;
3. Older confirmed source details that are not superseded;
4. Older story snapshots/visual research/experiments as `LEGACY_CANDIDATE`, `BRANCH`, `UNCONFIRMED`.
A statement found in a past assistant's summary must not be treated as firsthand explicit user approval if the original evidence was not recovered.

**Known implementation:** `src-tauri/canon/world.json` has `world_saint_garden_001` and `city_saint_garden_001` with two test entities; this is the technical world seed, **not** the complete vNext creative canon.

## Minimal content package to complete next (blank fields are intentional)

### VOL 01 — 白川光
- Name/control: 白川光; player-controlled. **CONFIRMED**.
- Age/grade/education: historical version: age 19, new first-year horn student; final university assignment **REVIEW**.
- Biography: birthplace [UNRESOLVED]; birthday [UNRESOLVED]; family [UNRESOLVED]; dorm [UNRESOLVED]; personal history [UNRESOLVED].
- Psychology: stable values [DRAFT NEEDED]; habits [DRAFT NEEDED]; tensions [DRAFT NEEDED]; social boundaries [DRAFT NEEDED]; real-player inspiration consent [DRAFT NEEDED].
- Appearance: deep purple/near black straight hair, semi-real GAL design are visual study references [REVIEW]; no irreversible lock.
- Ability: class [UNRESOLVED]; inspiration-to-power principles [DRAFT NEEDED]; cost/limits [DRAFT NEEDED]; awakening trigger [DRAFT NEEDED].

### VOL 02 — Other people / first NPC
- Candidate pool references: 栞奈, 琴音, 一条绫乃, 神崎真昼, 早川紫苑 and story-specific characters; **no final vNext NPC roster confirmed**.
- First S-tier NPC: identity [UNRESOLVED]; first encounter [UNRESOLVED]; independent timetable [UNRESOLVED]; personality [UNRESOLVED]; sealed secrets [UNRESOLVED].
- Existing relationships at start [UNRESOLVED]. Old story role does not imply automatic relationship in vNext.

### VOL 03 — University town / world
- Official institution roster [UNRESOLVED]; college-town regions [UNRESOLVED]; travel rules [UNRESOLVED]; public map [UNRESOLVED]; university term/time origin [UNRESOLVED].
- First-playable slice: one campus, residence area, common hub, and an NPC's plausible daily route are **design scope proposals**, not confirmed specific places.
- Magical layer, if deployed at game start: scope [UNRESOLVED], secrecy [REVIEW], factions [REVIEW], physics & costs [UNRESOLVED].

### VOL 04 — Dynamic play and story
- First scene/date [UNRESOLVED].
- Narrative format: GAL short action-response beats, no model-controlled Hikari and no constantly expository NPC.
- Major plot not fixed upfront; events have persistent repercussions and provenance.
- Previous `常夜绯色`, `构建新Galgame` (including 夜莺/萧尘尘), and adult/identity-change studies are **separate possible branches/reference examples**, not vNext founding facts.

## Next authoring order
1. User-reviewed Hikari psychology mother profile (do not over-interview; compile recovered details, label provenance).
2. Approve first scene and one S-tier NPC.
3. Design the smallest traversable university-town space supporting that NPC's independent day.
4. Define AI ability creation as a **proposal-and-validated-canon** workflow, not fixed skill lists or fresh random inventions each chat.
5. Expand the world incrementally from actual play.
