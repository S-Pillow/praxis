# ADIT: immersive 3D website template

A complete visitor website in which scrolling goes down a mine: from the grass, past the slate, into a concert hall and to an underground lake. Times, prices and access follow as an ordinary page.

**Run:** `python catalog/examples/start.py adit` from the repository root. Modules need a server, so opening the file directly shows the drawn background instead. Keep the sibling `shared-three-r182` and `shared-type` folders.

**To adapt it:**
- Words, times and prices are in `index.html`. Colors and typefaces are at the top of `styles.css`.
- Each `<section data-stop data-depth="…">` owns one stop, in the same order as `stops` in `mine.mjs`. A stop is where the camera stands (`eye`) and what it looks at (`look`), with optional `via` points to pass on the way to the next. Add a section and a stop together.
- For another place, replace `mine.mjs` with a module that returns `{scene, stops, light(y), dispose()}`, plus `draw(renderer, camera)` if it needs more than one picture. Any Three.js scene works. `seachange-environment-transition`, `nave-light-shafts` and `cumulus-volumetric-clouds` show changing places, sunbeams and clouds.
- `light.mjs` lights any round space: it follows light from the lamps and the sky as it bounces off the rock, once at the start, and hands it to every material. It also holds the row of stair lamps and the mirror for the floor and the lake. `looks.mjs` has the slate, turf, timber and steel surfaces, the grass, piano, boat and seated people. Both work without the rest of the page.
- `journey.mjs` has no page code and turns scrolling into camera movement.

It suits a museum, venue, trail, building, product or journey with three to six clear moments. If people mainly come to look something up, use an ordinary page instead.

**Motion:** the page scrolls normally; the wheel is never taken over. The view follows a little behind and stops when you do, and nothing is drawn while still, hidden or covered. With reduced motion it changes from stop to stop without traveling. Without WebGL2 or JavaScript all words stay readable over a drawing.

**Limits:** checked with software rendering in Chromium and Firefox, not on a real phone or graphics card. Working out the light takes about a second at the start, longer on a phone. While moving, a slow device gets fewer pixels. The hall and the lake are drawn twice for their reflections. Light and shadows are worked out once, so moving objects would need `autoUpdate` on the shadows, and moving lamps a new bake. The water is still. Booking is an email link to an example address. The mine is invented.

**Sources:** original Praxis code using Three.js r182 (MIT). Anybody and Literata under the SIL Open Font License 1.1. No image or model files: every surface and shape is made in code.
