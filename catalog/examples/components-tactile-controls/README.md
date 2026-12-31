# TACTILE: eight physical-feeling controls

Open `index.html`, no server needed. To reuse one, copy its numbered block from `controls.css`, the first shared block and its markup. Only the framed tip needs `controls.js`.

Adapted from [Uiverse Galaxy](https://github.com/uiverse-io/galaxy) at `adbd2adde0a299a3956ea288fb444ec01891ca41`, MIT. Keep `LICENSE-UIVERSE.txt`.

| Control | Upstream file and author | Main repair |
|---|---|---|
| Lever switch | `Toggle-switches/njesenberger_brave-firefox-90.html` | Whole lever is the target; focus ring added |
| Rotary selector | `Radio-buttons/Subaashbala_silly-sheep-7.html` | Tiny dots became 44 px targets; named group |
| Guarded stop | `Buttons/NguyenHaiNam24082000_nervous-insect-23.html` | Latching state, focus ring, no layout movement |
| Key cap | `Buttons/dylanharriscameron_good-dingo-46.html` | Resizes with its text; focus ring added |
| Offset field | `Inputs/0xnihilism_calm-baboon-55.html` | Real label; endless movement on focus removed |
| Save ribbon | `Checkboxes/Galahhad_mighty-warthog-42.html` | Upstream input could not take focus; now it can, and the state has a word |
| Framed tip | `Tooltips/SelfMadeSystem_neat-emu-37.html` | Was hover only; now focus, tap and Escape too |
| Stillness switch | `Toggle-switches/Type-Delta_smart-fox-47.html` | Redrawn; actually stops the kit's motion |

The CSS is rewritten and prefixed `tc-`. Colours are custom properties at the top of each block. The guarded stop is for screens, games and exhibits, never real safety equipment. Needs CSS `:has()` and `color-mix()`.
