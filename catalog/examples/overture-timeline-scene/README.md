# OVERTURE: camera, light and words on one timeline

An invented pavilion over one day, in five chapters. It starts as a plan seen from above, the walls stand up, the roof closes, the slats open to let the sun in, and the lamps come on. Camera, lens, sun, sky, building and captions all follow one score, so they stay in step at any speed and in either direction.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/overture-timeline-scene/index.html`. Opening the file directly will not work because browsers block modules from disk. Keep the sibling `shared-motion`, `shared-three-r182` and `shared-nature-kit` folders.

**What to look for**

- Scroll, slider, chapter buttons, Play and Rewind all set the same number, and the page scroll goes along with it. Nothing gets out of step.
- Scrolling back retraces the same path exactly, because every value is worked out from the time alone.
- Scroll or touch during playback and you have control at once.
- The fins and roof slats use one key each. `wave` gives every piece its own slice, so there are no delays to manage.

**Change it:** `score.mjs` is the whole choreography on one page. `pavilion.mjs` builds the scene, and its `pose(values)` puts everything in place. Replace `pavilion.mjs` with your own subject and keep the score.

**Reduced motion:** no travelling. Each chapter shows one still, chosen in the score, and Play and Rewind become Next and Previous.

**Needs:** WebGL2. Without it a floor plan is shown and the text still follows. A frame is drawn only when the time or the size changes. Playback stops when the tab is hidden. A device that falls behind gets a softer picture while moving and a sharp one at rest.

**Sources:** original Praxis code, building and text. Three.js r182 (MIT, notice in `shared-three-r182`). No image, model or font files.
