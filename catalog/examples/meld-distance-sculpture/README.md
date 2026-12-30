# MELD: shapes that flow together

Five simple pieces run into one smooth sculpture. Drag any piece and the seams reshape themselves, from sharp joints to fully melted. A piece can also carve instead of add. Porcelain, wax that lets light through, or bronze.

**Run:** `python catalog/examples/start.py meld` from the repository root. Keep the sibling `shared-three-r182` folder.

**Reuse:** `sculpt.mjs` has no page code. `createSculpture()` gives you `object` to add to a Three.js scene, `set(pieces, softness)`, `look(name)`, `pick(ray)` and `dispose`. Make pieces with `piece(kind, position, size, turn, carve)`; up to eight, inside a box about 5 units wide and 4.6 tall. It writes true depth, so ordinary meshes can pass through it. To add a kind of shape, write its distance rule twice, in GLSL and in `shapeAt`, and keep them the same.

**Limits:** there is no mesh to export; use CARVE for solid cutting with triangles, or FILAMENT for a file to save. Studio light is built into the material and ignores other lights in your scene. It casts a shadow only on its own floor. Cost grows with the number of pieces and the pixels covered.

**Motion:** nothing moves until someone presses Let it drift. It stops for a new reduced-motion setting. Arrow keys move the chosen piece; Shift with arrow keys, or the Walk around slider, turns the view. Needs WebGL2; a drawing is shown without it.

**Sources:** original Praxis code using Three.js r182 (MIT). Soft joining and stepping by distance are long-established public methods, written here from scratch.
