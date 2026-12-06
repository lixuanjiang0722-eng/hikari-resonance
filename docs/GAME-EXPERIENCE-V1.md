# Game Experience V1

## 0 · Baseline
PR #33 → #34 (ce596ef) → feat/game-experience-shell-v1. The previous desktop build d9f6c10 and #34 share a tree. Calendar is a separate worktree. The baseline passed 81 frontend and 45 Rust tests. No database or migration change is needed.

- main.tsx currently starts App (world dashboard). Retain it as an explicit developer entry. Introduce ui/game for title, focus, save commands and settings.
- game_saves/mod.rs reads game_state in the same transaction as slots. Project existing location fields to the picker. Retain Rust revision, request and compatibility checks.
- Reuse CampusAdventure, DormAdventure and the Tiled loader. Preserve mounted maps under menus. Keep scene changes keyed to location. Move route and action controls into the menu.
- Reuse the guarded 207 encounter. Keep the player's choices manual. Do not import concept text, statistics or story events.
- V2 public profile and current user brief agree on 圣栀音乐学院 / 管弦系法国圆号专业. Earlier single-school and fixed power designs remain candidates. Concept costume and title season are illustrative only.

## 1 · Title and save entry
GameShell replaces the default dashboard at main.tsx. Ctrl+Shift+D on title opens the legacy workbench. F11 toggles fullscreen. The new title artwork is an original generated illustration without baked controls. Slot location comes from the existing join. No SQL migration. Two shell tests, production build and 45 Rust tests passed. Native validation follows on the integrated build.

## 2 · Full-window field
Field, stage.css, CampusAdventure and DormAdventure retain the live board, aspect and camera under the overlay. Esc is owned by the innermost interaction. Top HUD reads the save timezone and weather. Tracking can be hidden. 21 scoped movement, conversation and shell tests passed with the production build.

## 3 · Pause menu
GameMenu and menu.css bind public identity, inventory, pending tasks, dated academic plan, known contacts, route markers, event journal, local actions, checkpoint and settings. No simulated stats. Q/E and Esc tested in the frontend. Production build and both shell tests passed.

## 4 · Room 207
DormAdventure and NovelLine use independent scenery, a provisional AI-generated sprite based on the earlier map palette, choice layer, transcript, three speeds and replay skip. Auto can only close the completed response, never select a choice. The temporary illustration is not a character sheet. All 8 dorm tests and the production build passed. Additional expressions and full-length scripts remain open.

## 5 · Playfield art
PlazaDetail overlays deterministic 48 px paving and planted beds on the existing 16 px campus base. Preserve the same collision cells, footprints, camera and four-direction sprites. Dorm and corridor retain their 32 px art and foot-depth sorting. Scoped tests passed (15) and the production frontend built. The 207 portrait is provisional. Physical window captures were made with a separate QA build.

## 6 · Integrated Windows acceptance, 2026-12-06
- Recovery found phases 0–4 committed plus four local plaza/lighting changes. Preserved those in 2d4ed9b. Fixed visible paving seams, recovery focus, high-DPI minimum height, interaction quotes and indistinguishable same-name saves. Slot numbers indicate list order, not permanent IDs.
- 85 frontend tests in 21 files, 45 Rust tests, TypeScript/Vite, offline Windows no-bundle playable release and git diff checks passed. The MSVC linker emitted its import-library creation message. No changes to migrations or the production app identifier.
- An out-of-tree Tauri dev harness used an isolated app identity, real Rust commands, synthetic in-WebView keyboard/click events and WebView2 CapturePreview. No test hooks ship. The title → new → walk → register → canteen → dorm check-in → floor 2 → 207 → player choice → checkpoint → title → load flow ran. A separate process restored the same slot with the meeting and both flags at 09:56. SQLite integrity was OK, one register, check-in, meeting and key each. No real player saves used.
- One QA slot later recorded a 09:58 movement to the corridor about 100 s after the scripted title capture. Cause unknown. Three immediate replay → journal → title → continue cycles on a separate slot kept the save ID, revision, time, room and event count unchanged. Retain for an idle-input soak check.
- Verified native content captures at 1280×720, 1920×1080 and 2560×1440, 1600×900 at 125% scaling and F11 fullscreen 2560×1600. Requesting 1366×768 produced 1367×769 at this scale. Page scroll-height assertion passed. Native hardware input, exact 1366×768 at 100%, and a manual launch of the actual desktop shortcut remain unverified.
- Follow-up: exact-size hardware QA and idle replay check, portrait expression variants and player art approval, remaining scene thumbnails, campus prop density, audio channels and licensed sound, longer VN playback. Saves restore the location, not intra-room tile coordinates. No new story or character facts.
