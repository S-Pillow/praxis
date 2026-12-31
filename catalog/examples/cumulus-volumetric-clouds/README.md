# CUMULUS: clouds with real thickness

Mountain peaks stand out of a sea of cloud. Sink through it, look up at it from the valley, or thin it out to scattered heaps. The clouds are a density in space, not pictures: they shade themselves, throw shadows on the ground, glow near a low sun, and hide or reveal whatever stands inside them.

**Run:** `python catalog/examples/start.py cumulus` from the repository root. Keep the sibling `shared-three-r182` and `shared-volume-pass` folders.

**Reuse:** `clouds.mjs` has no page code. `createClouds(renderer, {bottom, top, scale, steps})` gives you `set`, `setSize`, `render(scene, camera, changed)`, `settled` and `dispose`. Lengths are kilometres. Pass your own scene, lit as you like; `daylight(degrees)` supplies matching sun and sky colors. Call `render` with `true` after a change, then with `false` until `settled`, which cleans up the grain. For a slow graphics card, lower `scale` or `steps` first. `detail` changes the scale while running: this page lowers it in flight when frames take longer than about 26 ms, and returns to full detail at rest.

**How true is it?** Light loss, sideways glow and shading follow the usual cloud equations, with repeated bounces approximated. The sky behind is a simple color blend; ASCENT computes a real one. Weather, mountains and sizes are invented. No rain, storms or cloud that changes form over time, only drift and slow churn.

**Motion:** nothing moves until someone presses Fly. It stops for a new reduced-motion setting and rests while the tab is hidden. Drag or arrow keys look around. Needs WebGL2 with half-float render targets; a drawing is shown without WebGL2.

**Sources:** original Praxis code using Three.js r182 (MIT). No image, noise or data files; the noise is made when the page opens. The `@takram/three-clouds` package was reviewed and not used.
