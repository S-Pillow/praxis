# FILAMENT: an object made of numbers

A jointed desk lamp with 28 separately named parts, built from eight dimensions and a color. Change a dimension and the parts are worked out again so they still meet. Joints are real pivots, the springs stretch as the arm leans, and the lamp can be pulled apart or saved.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/filament-procedural-lamp/index.html`. Opening the file directly will not work. Keep the sibling `shared-three-r182`, `shared-object-kit` and `shared-nature-kit` folders.

**Reuse:** `lamp.mjs` has no page or renderer code. `buildLamp(spec)` returns `root` (add it to a scene), `pose`, `explode`, `balance`, `parts` and `dispose`. `fromSeed(n)` gives a repeatable variation and skips lamps that would tip in the default pose. The pattern to copy for your own object: numbers with limits, then named parts, then pivots, then a check that the result makes sense.

`room.mjs` is only the setting: oak desk, plaster wall, window light, books, notebook and mug. Leave it out or replace it.

**Balance** compares the center of mass with the edge of the base, using typical densities and leaving out the cord. It is a rough guide for believable shapes, not a safety or engineering check.

**Needs:** WebGL2; a drawing is shown without it. Nothing animates by itself. Drag or arrow keys look around; point at a part to see its name. Saved files hold the assembled lamp in its current pose, in metres, without lights or clear coat.

**Sources:** the lamp, kit, page and scene are original Praxis code. Three.js r182 is MIT. No upstream model, image or preset is included.
