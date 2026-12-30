# SEACHANGE: one place becomes another

A ring of standing stones in a meadow turns into a sea bed, then a lava field. The change travels through the place itself: it spreads from where you tap, rises like water, sweeps across, or breaks out in patches. A stone can be half old and half new, and hills hide the change behind them.

**Run:** `python catalog/examples/start.py seachange` from the repository root. Keep the sibling `shared-three-r182` and `shared-nature-kit` folders.

**Reuse:** `passage.mjs` has no page code. `createPassage({reach})` gives you `adopt(scene)`, `set({way, from, glow})` and `render(renderer, old, next, camera, progress)`. Build two ordinary Three.js scenes that share coordinates, adopt each once, and drive `progress` from 0 to 1 with a timer, scrolling or a slider. It can stop or reverse at any point. `reach` is the distance to your sky dome; include the sky as a mesh so that it changes too.

**Limits:** works with built-in Three.js materials; a custom shader needs the same two edits by hand. Materials cannot be shared between two places. Each place's shadows are cast whole, so an object that has already gone can shade the old ground until the boundary passes. See-through materials are not checked. Both places are drawn only while the change is under way. All three places are built at the start, and hold about 320,000 to 670,000 triangles each, so the change itself is the heaviest moment. A device that falls behind gets a softer picture with less grass during the change, and all of it back at rest.

**Compared with DOORWAY:** DOORWAY joins two places by a door you walk through. SEACHANGE replaces the place around you.

**Motion:** nothing moves until someone chooses a place. Choosing the old place midway turns back; choosing a third waits its turn. With reduced motion the new place appears at once, and the Change slider still works by hand. Needs WebGL2; a drawing is shown without it.

**Sources:** original Praxis code using Three.js r182 (MIT). Everything is made in code; no image or model files.
