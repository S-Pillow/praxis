# DOORWAY: walk into another world

A door stands in a snowy wood. Through it you see a meadow, a desert or a night wood, with the view shifting correctly as you move. Walk through and you are there, and the snow is behind you.

**Run:** `python catalog/examples/start.py doorway` from the repository root. Keep the sibling `shared-three-r182` and `shared-drei-vanilla` folders.

**Reuse:** `doorway.mjs` has no page code. `createDoorway(renderer, {width, height})` gives you `object`, `softness`, `render(near, far, camera)` and `dispose()`. Pass any two Three.js scenes that share coordinates: `near` is the +Z side, `far` the -Z side. Swap `worlds.mjs` for your own scenes. Each frame draws both worlds, so budget for two.

**Limits:** one flat doorway at the origin; the camera must pass through the opening, because walking around the frame is not handled. Worlds cannot see each other's light or shadows. A doorway seen through a doorway is not drawn.

**Motion:** nothing moves until someone presses Walk through. Frames are drawn only when something changes. The walk pauses for a new reduced-motion setting and while the tab is hidden. Up and down arrows walk; left and right look; drag looks. Needs WebGL2; a still diagram is shown without it.

**Sources:** the opening's material and soft-edge calculation are Drei Vanilla (MIT). Everything else, including all four worlds, is original Praxis code with no image or model files.
