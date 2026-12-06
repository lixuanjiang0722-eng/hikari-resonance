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
