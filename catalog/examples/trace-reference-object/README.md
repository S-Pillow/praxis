# TRACE: one picture in, an editable object out

Finds an object on a plain backdrop, reads its outline and front colors, and builds a closed 3D object from them. Round things are spun; flat things are cut from a sheet, holes included. Drag the outline points to correct it, then save the object (`.glb`) or its numbers (`.json`).

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/trace-reference-object/index.html`. Opening the file directly will not work. Keep the sibling `shared-three-r182` and `shared-object-kit` folders.

**Reuse:** `trace.mjs` has no page code. `cutOut` finds the object, `readTurned` or `readFlat` returns an editable spec, `build` makes the solid, and `silhouette` with `match` compares it with the picture.

**What one picture cannot tell you:** depth, the back, the inside and the real size. Those are assumptions, listed on the page and in the spec's `assumed` field. The match score covers the front outline only.

**Works for:** a level, straight-on photo of one whole object on a plain backdrop. **Does not work for:** busy backgrounds, people, animals, handles on round objects, or anything that is neither spun nor flat. A photo taken from above bends the rim and base, and that bend is read as shape. Light and shadow in the photo stay in the colors.

**Privacy:** your picture is read in the browser and is not sent anywhere. The three built-in pictures are drawn by the page.

**Needs:** WebGL2 for the 3D view; tracing and saving work without it. Nothing animates by itself. Focus a point and use arrow keys to move it, with Shift for bigger steps.

**Sources:** original Praxis code and drawings. Three.js r182 is MIT. The habit of separating what a picture shows from what is assumed, and of checking the result against the picture, was informed by reading [img2threejs](https://github.com/img2threejs/img2threejs) (Apache-2.0); none of its code, text or images is included.
