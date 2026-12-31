# OUTBOUND: from the night sky to the whole galaxy

A star flight driven by scrolling. You start under the real night sky, find Orion, then leave home and fly out through the stars. From the side Orion falls apart, because its stars are at very different distances. Farther out all of it shrinks to a dot in a spiral galaxy, and then you come home. A button can fly the whole way for you.

**Run:** `python catalog/examples/start.py outbound` from the repository root. Keep the sibling folders `shared-three-r182`, `shared-motion` and `shared-type`.

**Reuse:** `flight.mjs` has no page code. Copy it with `stars.mjs`, and import Three.js and `shared-motion/timeline.mjs`.

```js
const flight = createStarFlight({small: innerWidth < 600});
scene.add(flight.object);
flight.resize(width, height, pixelRatio);   // CSS pixels
flight.set(camera, at, {tall: height > width, fov: 50});   // at: 0 to 4
renderer.render(scene, camera);
flight.where('Rigel', vector).project(camera);   // for a label
flight.dispose();
```

`at` stops at 0 the sky, 1 the pattern, 2 the pattern from the side, 3 the galaxy, 4 home again. Drive it with scrolling, a slider or a timer; it runs backward too. For only part of the flight, keep to part of the range: 2 to 3 is the pull back to the galaxy. Timing is in `plan`. `hours` and `latitude` set where the pattern stands in the sky, in mid-January.

**Another constellation:** pass `pattern: {reach, lines}`, where `lines` joins names from `NAMES` in `stars.mjs` and `reach` is about the distance of its farthest star. The Big Dipper and Cassiopeia are named already. To name other stars, add their HR numbers to `research/v17-creative-toolbox/outbound/make-stars.mjs` and run it.

**What is real:** all 5,080 stars have their real direction, brightness and color. The eight Orion stars have rounded published distances. **Every other distance is an estimate** from brightness and spectral type: about half are within a third of the true figure, and some are several times out. That is fine for a flight and wrong for a star atlas. Do not print those distances. The galaxy and the Milky Way glow are drawings; the angle and our place in the galaxy are right, but the arms are not a map.

**Limits:** needs WebGL2; without it, or without scripts, the words stay readable over a still sky. The flight assumes it is alone in the scene near home; it moves the camera, its field of view and its near and far limits. Tested with software drawing in Chromium and Firefox, not on a real phone or in Safari.

**Motion:** nothing is drawn unless something changes. With reduced motion the view jumps from stop to stop, the button is hidden and the pointer does not turn the view.

**Sources:** original Praxis code using Three.js r182 (MIT). Star data: Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991), served by NASA's HEASARC, read from the npm package `@johnmorrisdotca/hoshi-stars` 1.7.0 (MIT, `LICENSE-HOSHI-STARS.txt`). Keep that credit. Details and distance sources: `research/v17-creative-toolbox/OUTBOUND.md`.
