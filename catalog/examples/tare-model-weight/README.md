# TARE: what a 3D file really weighs

Makes a `.glb` file lighter and shows the original and the lighter version in one view, with bars drawn to the same scale. One number drives it: the most pixels the object will ever cover on screen. Detail nobody can see at that size goes; part names, joints and animation stay.

**Run:** `python catalog/examples/start.py tare` from the repository root. Keep the sibling `shared-three-r182`, `shared-object-kit` and `filament-procedural-lamp` folders. Files you open stay on your computer.

**Command line (Node 22):** `node tare-cli.mjs in.glb out.glb --pixels 1000`. Nothing to install for shapes. Add `--images webp` or `--images ktx2` after installing the tools named at the top of that file.

**Reuse:** `tare.mjs` has no page code and runs in a page, a worker or Node. `optimize(bytes, {pixels, drift, texture, pack, image})` returns the new file, both weights and notes. `inspect(bytes)` only weighs. For several versions at different distances, call `optimize` on the original once per size and use `swapDistance` for the changeover.

| Choice | Pick it when |
| --- | --- |
| Pack the shape data | The page loading the file can set a meshopt decoder: `new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)`. Turn it off for other programs. |
| WebP pictures | The download matters most. They still unpack to full size in graphics memory. |
| KTX2 pictures | Many or large pictures, or phones run out of memory. They stay compressed there. The page also needs Three.js `KTX2Loader` and its decoder files, which are not included here. |

**On the painted jar at 800 pixels:** 9.57 MB became 398 KB with WebP or 429 KB with KTX2; estimated graphics memory went from 51 MB to 12 MB or 3 MB.

**Limits:** "Half a pixel" is the simplifier's estimate; measured afterwards, the worst points moved a little under one pixel. Count device pixels: double the number for a sharp phone screen. Shapes that change form (morph targets) keep every triangle, and moving skinned characters are not checked in motion. Draco-packed files are refused. Browser WebP can lose color hidden under fully transparent areas. Graphics memory is worked out, not measured. Always start from the original file.

**Sources:** page, module, jar and command line are original Praxis code. The bundled parts of glTF Transform 4.5.1 and meshoptimizer 1.3.0, and Three.js r182, are MIT; keep `LICENSES.txt`.
