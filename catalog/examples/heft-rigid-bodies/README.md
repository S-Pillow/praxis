# HEFT: things with real weight

Four block letters and some loose shapes in steel, wood, rubber and ice, on a tray that tips. Grab, throw, tilt, kick, or change gravity.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/heft-rigid-bodies/index.html`. Keep the sibling `shared-rapier-0-21` and `shared-three-r182` folders.

**Reuse:** `bodies.mjs` has no page code. Useful ideas:
- Density, grip and bounce per material, and a rule for what happens when two materials meet.
- Letters built from boxes, which is faster and steadier than using the drawn mesh.
- The pointer has a strength limit, so heavy things feel heavy: the steel H drags on Earth and lifts on the Moon.
- Tilting swings gravity and turns the picture. The floor never moves in the physics.

**Motion:** plays on open with a Pause button, and stops asking for frames once everything is at rest. With reduced motion it starts paused and each change jumps to where things land. Dragging still moves what you hold.

**Keys:** N chooses the next object, arrows push it, space tosses it.

**Limits:** weights use real densities; grip and bounce are tuned by eye. Not an engineering tool. Needs WebGL2 and WebAssembly.
