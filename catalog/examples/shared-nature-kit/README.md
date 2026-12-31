# Shared nature kit

`nature.mjs` makes outdoor scenery from numbers: ground, rock, bark, trees, grass, flowers, cactus and sky. Used by `doorway-portal`, `seachange-environment-transition`, `overture-timeline-scene` and `filament-procedural-lamp`. It needs only `three`. There is no page, renderer, image or model file.

**Surfaces.** `dress(material, code, {sun, thin})` adds detail to an ordinary Three.js standard material, which keeps its lights, shadows and fog. Ready-made `code`: `BARK`, `STONE`, `LICHEN`, `MOSS`, `SNOWY`, `SNOW`, `TURF`, `SAND`, `STRATA`, `PLASTER` and `wood(size, seed)`. Join strings to layer them, such as `STONE + MOSS`. Pass `sun` (the direction to it) with `thin` so leaves and grass glow when lit from behind.

**Shapes.** `tree`, `bareTree`, `fir`, `tuft`, `flower`, `rock` and `cactus` return geometry and repeat exactly for the same seed. `plant(scene, geometry, material, spots)` draws many copies in one step. Large or heavy plantings are split into squares and come back as a group, so whatever is out of view is skipped. `sky` is a mesh, so it can be changed or covered like anything else. `clear(scene)` frees everything.

**Cost.** Grass and leaves are the expensive part. Use `tuft(..., {light: true})` away from the camera, `tree(seed, {twigs: false})` for the background and a lower `detail` for small rocks. Work out shadows once if nothing moves.

**Keeping up.** `pacer(renderer)` lowers sharpness and thins grass and flowers while things move if frames keep taking longer than 26 ms, and brings everything back at rest. A window under 600 pixels wide starts with 60 percent of the grass. Call `size(w, h)` on resize and `before([scenes], moving, now)` ahead of each drawing.

**Limits:** no wind, no distance-based detail, and not botanically exact. Surface patterns follow position, so a moving object needs `vLocal` rather than `vAt` in its code.

Original Praxis code. Keep the sibling `shared-three-r182` folder.
