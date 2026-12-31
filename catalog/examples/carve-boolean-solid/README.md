# CARVE: cut a real solid

Three nested parts cut by a block, sphere or drill using true boolean operations. The result is new triangle geometry with cut surfaces, so light falls inside it and the mesh can cast shadows. Signed triangle volumes provide a useful approximate measure for this study. Strict edge checks reported in the handover found unmatched edges in cut results: output is not certified watertight or manifold, and is not suitable for CAD or fabrication without further repair and validation. SECTION (`section-geometric-cutaway.html`) is different: it clips what is drawn and leaves no new solid.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/carve-boolean-solid/index.html`. Opening the file directly will not work because browsers block modules from disk. Keep the sibling `shared-three-r182` folder.

**Reuse:** `solid.mjs` has no page or renderer code. Change `buildParts` for your own object and `CUTTERS` for your own tools; `cut` returns the new mesh and `volumeOf` measures it. Meshes going in must be closed (watertight). Cutting runs on the main thread each time a control moves, so use simpler meshes or a worker for heavy models.

**Needs:** WebGL2. Without it a still diagram is shown. Nothing animates by itself. Drag or arrow keys turn the view.

**Sources, all MIT, unmodified:** three-bvh-csg 0.0.19 (`build/index.module.js`, published from pinned commit 7d33b1885fce105694196af65ed9e9ba814b882a); three-mesh-bvh 0.10.1 (`build/index.module.js`, published from 3db180e5d24e44036b88a76fbdb6579278b80730, slightly older than the queue pin 37ea8d77; the core `MeshBVH.js` is identical); Three.js r182. The three-bvh-csg build also contains cdt2d and eight helper packages without their notices, so those are in `LICENSE-CDT2D-FAMILY.txt`. Both builds end with a source-map comment pointing to a file that is not included; only developer tools look for it. The page, `scene.mjs` and `solid.mjs` are original Praxis code.
