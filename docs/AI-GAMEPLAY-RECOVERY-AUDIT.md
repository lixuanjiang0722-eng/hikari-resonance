# 207 gameplay recovery • 2026-12-07

## Phase 0 / baseline
Clean local 7a8fb2d on feat/game-experience-shell-v1, delivered as #35 on #34 on #33. New branch feat/game-experience-v2-207. The desktop target was 7a8fb2d. No Calendar or historical worktree changes.

- Live in V1: main.tsx → GameShell → Field → CampusAdventure / DormAdventure. Tiled constraints and focus gate the interaction. NovelLine paces fixed text. Rust game_saves/actions.rs validates the active slot, revision, movement, time and pending events, then commits game_state, plans/items and game_events in SQLite. Meeting is a single event with two authored responses.
- Implemented but disconnected: git log --all -- src-tauri/src/chat.rs found 46be2a3, 2f143ec (#11), 3f2048a, cd78d47 and 7497d24. Last branch fix/task-005-player-npc-streaming has a Pro client, Windows user environment fallback, bounded SSE decoder, reasoning separation, approved NPC profile, 24-turn actor-scoped history and world clock. e299de3 / fe6f6b8 contain earlier actor persistence. Reuse transport and knowledge constraints only. That database has no per-game slot authority. Its clock and turn rows cannot be reassigned.
- Partial: meeting gate 09–21 is a presence approximation. DormAdventure checks remaining offers, so meeting removes the map actor. Replay has no memory beyond choice. No provider registered in V1 lib.rs. App.tsx chat is a placeholder even in Developer Mode. No provider dependency in V1 Cargo.toml. No other working model client found in inspected branches.
- Retired: #11 Flash default, non-thinking completion and AI as Hikari. #12 has an incompatible 0005. Neither migration or historical thread belongs to this game. Never run those branches on player data.
- Missing: safe turn proposals, attendance beyond first meeting, scoped memories, shared activities, open input and real AI calls from play.
- Unverified at audit time: DeepSeek key present in process and HKCU, model deepseek-v4-pro. Presence does not prove authentication, credit, latency or quality. Do not log credentials, provider bodies, reasoning, private chat or unrelated save data.
- Canon: V2 public identity, player owns Hikari. Kanna is her assigned 207 roommate with ACG interest. Keep first encounter conditional. Do not reintroduce old fixed powers/school or treat IF scenes, prototypes, costume and trial schedule as history. No secret data in prompts.

Recovery boundary: reuse game_events payloads and transactions, never old chat schemas. Only validated player-authorized operations affect the world. Use a separate app identifier for QA and V2 preview.
