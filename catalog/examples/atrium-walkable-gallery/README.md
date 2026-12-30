# ATRIUM: a gallery you can walk through

Two courts, a terrace with steps and a ramp, six works and eight visitors. Choose a work to be led there, tap the floor, or walk with the keys. Close a door and everyone finds another way.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/atrium-walkable-gallery/index.html`. Keep the sibling `shared-rapier-0-21` and `shared-three-r182` folders.

**Reuse:** neither module has page code.
- `gallery.mjs`: one floor plan in metres that becomes the picture, the solid walls and the walkable map. Edit the plan and all three follow.
- `walk.mjs`: `mapFloor` builds the walkable map and finds routes, `Walker` climbs steps and slides along walls, `Visitors` wander, stop to look and step around each other and you.

**Motion:** visitors move on open, with a Pause button. While paused, or with reduced motion, choosing a work takes you straight there and visitors stand still.

**Keys:** with the picture focused, arrows walk and turn (W A S D walk and sidestep). From above, arrows follow the screen. Every work also has a button, and arriving is announced.

**Limits:** closing a door rebuilds the whole map, which suits a building this size, not a city. Visitors are simple figures without walking legs. Needs WebGL2 and WebAssembly.

**Sources:** `lib/` holds unmodified files from npm `@recast-navigation/core`, `generators` and `wasm` 0.44.0, renamed to `.mjs`; notices in `LICENSE-RECAST.txt`. The artworks are drawn in code and are original, like the rest of the page.
