# WAKE: particles that follow a moving object

Three trails attached to one moving light: sparks that fall and bounce, mist pushed around by noise, and ribbons that chase it.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/wake-particle-trails/index.html`. Opening the file directly will not work. Keep the sibling `shared-three-r182` folder.

**Reuse:** `effects.mjs` holds the presets and has no page code. Attach a system's `emitter` to any object. The useful idea is `emissionOverDistance`: sparks and mist add particles per unit travelled alongside time-based emission. Stopping movement stops only distance-based emission; time-based emission continues while playing. Ribbons emit over time only. Distance-based emission helps reduce gaps but does not guarantee continuity at arbitrary speeds. `Follow` shows how small a custom behavior is. The dots are drawn at run time, so there are no image files.

**Motion:** plays on open with a Pause button; starts paused, with a formed trail, when the system asks for reduced motion. Stops while the tab is hidden. Pointer, drag or arrow keys steer. While paused, keys and trail choices still show a new still frame.

**Needs:** WebGL2. Particle placement uses `Math.random`, so no two frames match exactly.

**Sources, all MIT, unmodified:** three.quarks 0.18.0 and quarks.core 0.18.0 (`dist/*.esm.js`, both published from pinned commit 9d0445c5949c7da570f412ad7007efecd0357886); Three.js r182. No upstream textures, models or example presets are included. The library logs one credit line to the console. The page, `scene.mjs` and `effects.mjs` are original Praxis code.
