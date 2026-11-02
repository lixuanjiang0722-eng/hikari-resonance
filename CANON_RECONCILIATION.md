# Historical Canon Reconciliation — audit 2026-11-02

This file separates evidence from candidate fiction; it is **not** a database seed and does **not** install an NPC.

## A. Confirmed for the APP
- Human player **plays as** 白川光 / Shirakawa Hikari; AI is **other NPCs and bounded world narration**.
- Product: Windows-first local-first GAL persistent-life simulation with time, world memory, real-life utility and strict character knowledge boundaries; not an AI girlfriend texting **as Hikari**.
- Main stack: Tauri 2 / React + TypeScript / Rust / SQLite.
- Main actual world data in `src-tauri/canon/world.json`: `world_saint_garden_001`, display `圣栀世界`, `圣栀市`, timezone Asia/Shanghai, 1:1 running clock, two canon test entities. **No confirmed NPC roster** there.
- Main documents and commits cover clock, task and settings foundations. The local uncommitted Codex work and local database were **not inspected**.

## B. Historical material recovered; verify against last approved canon before importing
- White Hikari appears in September 2026 artistic reference material as an **adult, age 19, music-conservatory first-year French-horn student**. The September visual draft describes near-black deep-purple straight hair, young oval face, almond eyes, slim build and approx. 163cm visual scale. These are *artistic reference proposals*, not validated immutable app-DB character facts.
- Early fictional/narrative concepts mention roommate/close daily-life observer **栞奈**, dorm **207**, horn practice, campus/classroom, and **黯潮** or transformation routes. **Not proof the current app must include magic or any one plot route.**
- A July 2026 creative discussion contained a distinct **常夜绯色** story episode: fox-eared nun Hikari, succubus-force instability, the leader **红** calling her name, joining that group, themes of faith/body/agency/belonging. Preserve it as a **historical possible story branch**, not an obligatory present-world canon.
- Other historical notes mention **琴音**, magic-girl group and adult-theme exploration. Their identities, exact relationships and final status require primary approval. Do not fabricate backstories, dates, parents, relationship values or NPC secret truths.
- Research on R18/TSF/identity change is idea generation. It does **not** authorize runtime erotic systems, NPC coercion, forced player action, or automatic adoption as current canon. Current base v0.1 explicitly defers adult runtime and magic main plot.

## C. Found implementation contradiction
- Open PR #11 `feat/task-005-playable-hikari`: `src-tauri/src/chat.rs` uses `你是白川光`; `InteractionPage.tsx` labels AI replies as 白川光 and UI asks user to talk to her.
- Open PR #12 `feat/task-005-hikari-runtime-foundation`: Hikari is installed as the AI-oriented character slot; no provider is wired yet.
- Neither PR is merged into main (as of this audit). Both propose a different migration `0005_character_messages.sql`; merging both would be unsafe.
- Main's generally worded 'one S-tier character' milestone must refer to an **NPC** and can only be fully played after selecting/approving that NPC.

## D. Questions intentionally left UNCONFIRMED
- Final white Hikari canonical profile, version identifier (including whether V3.9 or a successor governs), birthday, institution, household and dorm details.
- Authoritative roster of NPCs and Kanna/Kotone identity details and relationships.
- The intended degree of live plot intervention versus daily GAL sandbox; whether magic/常夜绯色 is separate route or same timeline.
- The player-to-world data-sharing permissions, character calendar & first scene.
- Which of PR #11 and #12 to retain, and the correct forward-only 0005 migration resolution.

## E. Safe recovery order
1. Fix ownership contract (this PR). Do not ship AI Hikari.
2. Locate approved final canon/local Codex work and verify characters explicitly.
3. Resolve PR #11/#12 migration divergence without editing any applied migrations.
4. Build player-character avatar and a distinct, approved AI NPC identity.
5. Test message speaker roles, NPC knowledge, sealed facts, offline life and local data.
