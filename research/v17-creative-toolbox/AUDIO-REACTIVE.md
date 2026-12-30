# Audio and reactive experiences: rights and result

2026-12-30. Roadmap phase 8, acquisition queue batch F. Branch `claude/project-thread-edoby7`, from `dev/v17-creative-toolbox` at 173b5e9.

## The gap

The catalog had no sample that makes, plays or listens to sound. Before this work "visualizer that reacts to music" and "landscape changes with music" returned a music app's color tokens, and "button click sounds with mute" returned a cursor style.

## Samples

| Sample | What it shows | Libraries |
|---|---|---|
| TIDEBELL | Generated music drives a landscape: scheduled notes, measured loudness, sound placed in space | Tone.js, Three.js r182 |
| DETENT | Interface sounds for a working timer, three voices, one mute | None |
| PRESSING | Analysis of a song or microphone: bands, hits, a flash-safe pulse, a savable print | None |

All three stay silent until a person acts, keep mute or stop in view, show on screen what the sound says, and ship no recordings.

## Rights

| Part | Origin | Decision |
|---|---|---|
| `Tone.js` build | npm `tone@15.5.115`, MIT | Included unmodified. The registry records commit 1c08fdaf778c36cdacca45cbabd145a36750bc72, the queue pin |
| standardized-audio-context 25.3.77, automation-events 7.1.10, @babel/runtime 7.27.1 | MIT | Inside that build; notices kept |
| tslib 2.8.1 | 0BSD | Inside that build; notice kept |
| Tone.js example recordings and instruments | Hosted by the Tone.js project | Not used and not reviewed |
| Music, sounds, groove | Original, generated in code | Praxis, Apache-2.0 |

The four inner packages were identified from the build's source map; their versions come from the lock file at the pinned commit. 15.5.115 is a development release (`next`); the stable release was 15.1.22 on this date. Decide whether to move to a stable release before v1.7 ships.

## Upstream techniques read

`animationSync.html` (drawing on the frame a note is heard), `spatialPanner.html`, `mic.html` and `analysis.html` in the Tone.js examples were used as technique leads. No example code was copied.

## Found while testing

- Two notes on one bell at the same instant raise an error in Tone.js. The instrument spaces them.
- Work started before audio is confirmed can fail unnoticed. PRESSING now starts it afterwards.
- After a turn in silence, Chromium began the next note at the stone's old direction and moved it over about a tenth of a second, because it skips a 3D panner that has nothing to play. An inaudible constant now keeps the panners current. Measured on the direct sound: facing the leftmost stone gave a right-to-left ratio of 0.84 in the note's first tenth of a second before the fix, and within 6% of even after it.
- Tone.js builds its reverb from random noise, so left and right differ from run to run. The direction test measures the direct sound and the attack instead.
- Steven, 30 December 2026, on Windows: PRESSING's built-in groove failed in Firefox with a message about reading a file, and worked in Edge. A clean Firefox 162 played it here. Blocking media held in memory by policy gave the same message in Firefox and Chromium, so something similar in that browser is likely, not confirmed. PRESSING now falls back to decoding the sound itself, which plays in Firefox under that policy, and no longer blames a file for the groove.
- TIDEBELL plays its notes and draws its picture in Firefox 162 on Linux with software rendering, and DETENT opens and refuses an empty start there.
- Three browser checks failed in Firefox on GitHub. (1) Turning the listener while rendering to a file: Firefox has no adjustable listener, and the library's stand-in refuses gradual changes offline. TIDEBELL now sets the direction at once there. Live turning was not affected: 600 quick turns gave no error, and a stone moved from right to centre to left in the live sound. (2, 3) DETENT dropped sounds when the audio woke slowly. Firefox 162 took 0.5 to 2 seconds to wake on a virtual sound card; real hardware was not measured. Sounds that carry news now wait up to 2.5 seconds and only the latest plays, late ticks and presses are still dropped, and the audio rests after 10 seconds instead of 3. A dropped sound now also lets the audio rest again.

## Not established

Steven listened to all three on 30 December 2026 and approved them. Levels, direction, clipping and silence were otherwise measured from rendered audio. Also open: real speakers and headphones, delay between sound and picture on real devices, Bluetooth, the full test list in Firefox, Safari, phones, phone silent switches, screen readers, and speed on a real graphics card. PRESSING detects hits, not beats or tempo. Dropping a file onto the sheet uses the same path as the file button but has no test of its own.
