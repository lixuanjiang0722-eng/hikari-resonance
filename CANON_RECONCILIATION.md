# Historical Canon Reconciliation — audit 2026-11-02

This file separates evidence from candidate fiction; it is **not** a database seed and does **not** install an NPC.

## A. Confirmed for the APP
- Human player **plays as** 白川光 / Shirakawa Hikari; AI is **other NPCs and bounded world narration**.
- Product: Windows-first local-first GAL persistent-life simulation with time, world memory, real-life utility and strict character knowledge boundaries; not an AI girlfriend texting **as Hikari**.
- Main stack: Tauri 2 / React + TypeScript / Rust / SQLite.
- Main actual world data in `src-tauri/canon/world.json`: `world_saint_garden_001`, display `圣栀世界`, `圣栀市`, timezone Asia/Shanghai, 1:1 running clock, two canon test entities. **No confirmed NPC roster** there.
- Main documents and commits cover clock, task and settings foundations. The local uncommitted Codex work and local database were **not inspected**.

## B. Historical July 2026 campus/magic snapshot — DISPUTED as final APP canon

**Correction 2026-11-03:** The earlier version of this document overstated the status of these items. They appear in a July 21 reconciliation of prior story/canon variants; the user's current recollection is of a larger **university town / college district** and **AI-designed character-fitting abilities**. We have NOT recovered the verbatim final world/skill specification. Do **not** lock a single women's university or preassigned magic class into the APP as final canon. Treat the below as historical material to cross-check, not auto-import instructions.

More directly retrievable user statements: on **2026-07-04**, school type was open ('什么女高吧或者啥女子学园'); in the transformation/antagonist context user asked that abilities could be **AI-devised** instead of fixed; on **2026-07-09**, the user said Hikari should NOT be a 1:1 replica of the real user, but may reorganize the user's psychology, aesthetics, interests and inner tensions. On **2026-07-21**, the user asked to compare and merge old/new versions rather than rewrite on the spot, and indicated a five-person team in that story version. Current explicit request (2026-11-03) recalls a **university town** and **customized AI-creative skills**. Scope, exact mechanics, and priority of alternative versions require the original primary source or user approval.

**July 21 snapshot (not settled final APP canon):**

- A historical snapshot places Hikari at **圣栀女子大学**, a comprehensive women's university with **音乐与表演艺术学院**, as a French-horn student. This may be **one university within a larger university town** or a superseded variant. Exact multi-campus/multi-university world geography is **UNCONFIRMED**.
- Hikari starts as an **adult, age 19**.
- The magical-girl team has **five members total, including Hikari**, not the old four-person draft.
- Confirmed names: **白川光**, **一条绫乃**, **神崎真昼**, **早川紫苑**, plus **a fifth member whose name/profile is not yet recovered**. **“灯” was explicitly removed**, and must not be resurrected as the missing fifth.
- **星纱守护系** (barrier/purification/calming/safety-zone) was proposed or documented in this historical storyline, with Hikari not the leader. **Do not hardcode this as Hikari's complete/immutable ability tree or deny AI creativity.** The final APP ability-generation rules remain to be recovered; the user previously authorized AI invention fitting character traits (especially special-route abilities).
- The combat/magical identity is **concealed from ordinary campus life**. Character knowledge and world disclosures must preserve secrecy/provenance.
- Past stable outlines: **一条绫乃** is the calm, reliable senior leader; **神崎真昼** is lively, direct, competitive and favors frontline offense; **早川紫苑** is a junior from the grade below. The final detailed profiles are not recovered.
- The user's intended authoring package has **four volumes**: (1) Hikari profile, (2) other characters, (3) worldbuilding, (4) main story.

**Not settled:** final university-town geography/number of universities, whether 圣栀女子大学 is one institution among several or a replaced concept; exact AI power generation and approval boundaries; whether 绫乃 studies law; whether 紫苑 studies medicine; 真昼's major; exact fifth member; formal team name; whether 氷上遥 remains in canon. Do not infer details or silently promote a historical snapshot to latest canon.

## C. Historical material recovered; verify against last approved canon before importing
- White Hikari appears in September 2026 artistic reference material as an **adult, age 19, music-conservatory first-year French-horn student**. The September visual draft describes near-black deep-purple straight hair, young oval face, almond eyes, slim build and approx. 163cm visual scale. These are *artistic reference proposals*, not validated immutable app-DB character facts.
- Early fictional/narrative concepts mention roommate/close daily-life observer **栞奈**, dorm **207**, horn practice, campus/classroom, and **黯潮** or transformation routes. **Not proof the current app must include magic or any one plot route.**
- A July 2026 creative discussion contained a distinct **常夜绯色** story episode: fox-eared nun Hikari, succubus-force instability, the leader **红** calling her name, joining that group, themes of faith/body/agency/belonging. Preserve it as a **historical possible story branch**, not an obligatory present-world canon.
- Other historical notes mention **琴音**, magic-girl group and adult-theme exploration. Their identities, exact relationships and final status require primary approval. Do not fabricate backstories, dates, parents, relationship values or NPC secret truths.
- Research on R18/TSF/identity change is idea generation. It does **not** authorize runtime erotic systems, NPC coercion, forced player action, or automatic adoption as current canon. Current base v0.1 explicitly defers adult runtime and magic main plot.

## D. Found implementation contradiction
- Open PR #11 `feat/task-005-playable-hikari`: `src-tauri/src/chat.rs` uses `你是白川光`; `InteractionPage.tsx` labels AI replies as 白川光 and UI asks user to talk to her.
- Open PR #12 `feat/task-005-hikari-runtime-foundation`: Hikari is installed as the AI-oriented character slot; no provider is wired yet.
- Neither PR is merged into main (as of this audit). Both propose a different migration `0005_character_messages.sql`; merging both would be unsafe.
- Main's generally worded 'one S-tier character' milestone must refer to an **NPC** and can only be fully played after selecting/approving that NPC.

## E. Questions intentionally left UNCONFIRMED
- Final full Hikari canonical profile, version identifier (including whether V3.9 or a successor governs), birthday, family, dorm, **final educational institution and university-town model**. Historical snapshot names 圣栀女子大学/音乐与表演艺术学院, but finality is **disputed**.
- Fifth magical-girl team member, full teammate profiles, and Kanna/Kotone identity details and relationships. “灯” is explicitly removed.
- The intended degree of live plot intervention versus daily GAL sandbox; whether magic/常夜绯色 is separate route or same timeline.
- The player-to-world data-sharing permissions, character calendar & first scene.
- Which of PR #11 and #12 to retain, and the correct forward-only 0005 migration resolution.

## F. Safe recovery order
1. Fix ownership contract (this PR). Do not ship AI Hikari.
2. Locate approved final canon/local Codex work and verify the **university-town scope and AI-authored custom ability design**, alongside characters. Do not make July snapshot immutable.
3. Resolve PR #11/#12 migration divergence without editing any applied migrations.
4. Build player-character avatar and a distinct, approved AI NPC identity.
5. Test message speaker roles, NPC knowledge, sealed facts, offline life and local data.

## 2026-11-03 confirmed H-C02 morphology

The user explicitly selected X-shaped waist with a slight A-shaped lower-body emphasis, a narrow defined waist and faint relaxed-standing abdominal lines, fuller rounded hips, and H-C02-B / B2 medium-full thighs with relatively slim calves. These are now in [`docs/canon/player/hikari/H-C02-body.md`](docs/canon/player/hikari/H-C02-body.md) as confirmed visual directions. All numerical dimensions remain provisional modeling references. This addition has no implication for NPC identities, magical powers, player agency, or prior story branches.


## G. Update 2026-11-05 — fifth team member name newly assigned

The user has now explicitly decided to **use 氷上遥 (冰上遥) as the fifth team member's name**. This is a **NEW NAME ASSIGNMENT IN 2026-11**, **not historical proof** that the unrecovered July fifth member's name or attributes were 氷上遥. The original fifth member's personality, abilities, grade, role, and July 22 birthday interactions remain **LEGACY-DETAILS-UNRECOVERED**. The removed name 灯 remains excluded. The user prefers **spoiler-free assistant-authored** character development rather than reading all future NPC cards. See [the fifth-member naming decision](docs/canon/teams/HIKARI-FIFTH-MEMBER-NAMING.md). Review-only documentation; no runtime roster changed.
