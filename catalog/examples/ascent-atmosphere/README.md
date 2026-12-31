# ASCENT: one atmosphere, from the ground to space

A single view that climbs from 300 metres to 20,000 kilometres. Blue sky, sunset, haze, twilight and the glowing edge of the planet all come from the same light-scattering calculation, not from painted gradients. The planet, clouds and stars are generated in code. Low down there are fields, woods, beaches and water that mirrors the sky, and the clouds have real depth: you climb through them. There are no image or data files.

**Run:** `python catalog/examples/start.py ascent` from the repository root. Opening the file directly will not work. Keep the sibling `shared-three-r182` folder.

**Start-up:** scattering tables are computed on the graphics card when the page opens and when the air changes. About 3 seconds on one Windows PC (AMD RX 9070 XT, Firefox) as reported by the owner, who also found the climb smooth; about a minute in software rendering. Slower cards and phones have not been tried. Add `?bounces=2` to the address for a faster start with slightly darker skies. Changing height, sun or clouds needs no recalculation.

**Reuse:** `atmosphere.mjs` has no page code. `createPlanet(renderer)` gives you `mesh`, `set({altitude, sunHeight, sunTurn, clouds})`, `prepare(kind, bounces)` and `dispose()`. Wait for `prepare` before rendering. Add your own air to `AIR`. The background fills the screen without writing depth, so other objects can be drawn in front, but they do not receive its haze.

**Cost:** below 60 km the clouds are drawn in a separate picture at half size, which is most of the work. In software rendering a frame near the ground takes about four times as long as before the clouds had depth; from orbit it is unchanged. While climbing or being dragged, a slow device gets a softer picture, and full sharpness returns at rest. In your own scene, raise the `cloudScale` uniform on `mesh.material` for a cheaper cloud picture.

**Motion:** nothing moves until someone presses Climb to space. Frames are drawn only when something changes. The climb pauses for a new reduced-motion setting and while the tab is hidden. Drag or arrow keys look around.

**Limits:** needs WebGL2 with float render targets; a still diagram is shown without WebGL2. The coloring is physically based, but the planet is invented: smooth sphere with painted fields and hills, clouds that turn into a flat layer above 60 km, invented stars, no moon, and exposure is adjusted for viewing. The dust world is not a model of Mars. Not for scientific, navigation or flight use.

**Sources:** `lib/bruneton-atmosphere.module.js` is a subset built from pinned takram-design-engineering/three-geospatial b012ad06d858fc035d88aacfd73f092f93c994e4 (MIT) by `lib/build.mjs`; two small source changes are made there and explained: unused download addresses are removed, and a timer replaces the browser idle signal, which may never come on a still page. It contains Precomputed Atmospheric Scattering by Eric Bruneton and INRIA (BSD-3-Clause) and tiny-invariant (MIT). Keep all three LICENSE files. The upstream data tables, star catalog and download addresses are deliberately not included. Everything else here is original Praxis code.
