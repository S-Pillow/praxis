# TIDEBELL: a landscape that plays music

Seven standing stones in still water. A generated score rings them; each note lights its stone and sends out rings as it is heard. Turn your head and the sound turns with you.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/tidebell-generative-soundscape/index.html`. Opening the file directly will not work. Keep the sibling `shared-three-r182` folder.

**Reuse:**
- `score.mjs` is the music and has no page code. `createScore(seed)` always writes the same piece for the same seed. `createRig(Tone, {onNote})` plays it with one 3D-positioned bell per stone.
- `shore.mjs` is the picture and knows nothing about sound. Call `strike(stone, strength)` for a note and pass any 0 to 1 loudness to `step`.
- Two kinds of link are shown. Notes are *scheduled*: `onNote` fires through Tone's Draw queue on the frame the note becomes audible. The swell is *measured* from the drone and sea with a meter.

**Sound manners:** nothing plays, and Tone.js is not loaded, until a person presses Play or rings a stone. Sound on or off, volume and Pause are always visible. With the sound off the picture still plays, because the meter sits before the mute. Audio is suspended when idle and pauses when the tab is hidden.

**Motion:** nothing moves until asked. With reduced motion the water stays still, struck stones light up beside a fixed ring, and turning is immediate. Every stone also has a labelled button. Arrow keys turn the view.

**Needs:** Web Audio and WebGL2. Without WebGL2 the music and stone buttons still work. Headphones give the clearest direction.

**Sources:** `lib/Tone.js` is `build/Tone.js` from npm `tone@15.5.115`, unmodified, published from the pinned commit 1c08fdaf778c36cdacca45cbabd145a36750bc72. That is a development release on the package's `next` channel, not the stable 15.1.22. Its notices and those of the four packages inside it are in `LICENSE-TONE.txt`. Browser developer tools may note a missing `Tone.js.map`; the 2 MB source map is left out. Three.js r182 is MIT. All music, `score.mjs`, `shore.mjs`, `scene.mjs` and the page are original Praxis work. No recordings or samples.
