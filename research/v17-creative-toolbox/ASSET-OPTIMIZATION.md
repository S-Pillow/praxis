# Asset optimization and optional workflows: sources and result

2026-12-30. Roadmap phase 9, acquisition queue batches G and H (the two model projects). Sample source commit 3ff6704855c6595dedd9738049da8c71c21616c8. Catalog 5,530 on this branch.

## Sources used

| Source | Version and license | Decision |
|---|---|---|
| donmccurdy/glTF-Transform | npm core, extensions and functions 4.5.1, MIT | Subset bundled. The queue pin was not opened; the published packages were used |
| zeux/meshoptimizer | npm 1.3.0, MIT | Encoder, decoder and simplifier bundled |
| property-graph 4.1.0, ktx-parse 1.1.0 | MIT | Bundled, needed by glTF Transform |
| GLTFLoader | Three.js r182, MIT | Bundled, matching the shared Three.js copy |
| ktx2-encoder 0.6.0 with Basis Universal | MIT and Apache-2.0 | Not bundled: about 3.4 MB. Optional install for the command line |
| sharp 0.35.6 | Apache-2.0; its prebuilt image library has separate LGPL terms | Not bundled. Optional install for the command line |

The pixel helpers inside glTF Transform are left out of the subset. They create code from text, which sites with strict security settings block. `lib/build.mjs` rebuilds both bundled files.

## Added

TARE covers mesh simplification, WebP and KTX2 pictures, geometry packing and a weight breakdown for `.glb` files. The page, the module and the command line share the same code. The one main choice is how many pixels the object will cover, because that decides which detail can be seen.

## Measured

Painted jar, 230,400 triangles with a 4096 by 2048 picture, prepared for 800 pixels:

| Version | File | Triangles | Graphics memory (calculated) |
|---|---|---|---|
| Original | 9,571 KB | 230,400 | 51.2 MB |
| Shape only | 3,357 KB | 36,813 | 45.3 MB |
| Shape and WebP | 398 KB | 36,813 | 11.7 MB |
| Shape and KTX2 | 429 KB | 36,813 | 3.3 MB |

The FILAMENT lamp went from 931 KB to 123 KB at the same size. The jar was made heavy on purpose, so its saving is larger than a careful export would show.

- Surface movement, measured by separate code: 99 of 100 sampled points within 0.6 of a pixel, worst point 0.9. The simplifier itself reported 0.5, so its figure is an estimate and not a guarantee.
- Pictures of both versions at 800 pixels: 0.8% of the jar's pixels differed clearly with WebP and 6.9% with KTX2, mostly fine speckles. For the lamp it was 3.3%.
- Khronos glTF Validator 2.0.0-dev.3.10: no errors in any file. Unpacked files had no warnings. The validator does not know the packing extension, and gave two warnings about KTX2 for the same reason.
- The KTX2 file was drawn once by Three.js `KTX2Loader` as a compressed picture.

The validator, picture comparison and KTX2 checks were run once by hand and are not part of CI. CI covers 9 checks without a browser and 4 Chromium runs.

## Retrieval

Thirteen requests were tried before and after the entry was added, written by the author, so this is not a blind test. All six about lighter 3D files now find TARE first; none had a useful answer before. The other seven, including three about 3D objects, a finance dashboard, a backend fault, website speed and blog images, kept their first result.

## Optional workflows: written records only

Neither project was installed, run or downloaded. Facts come from their public pages, read on 2026-12-30 through stored copies up to four weeks old. Check them again before use.

### TRELLIS.2: one picture to a textured 3D model

- **Use it when** no one can model the object and TRACE cannot either, such as figures, plants or furniture.
- **License:** the [model card](https://huggingface.co/microsoft/TRELLIS.2-4B) says MIT. That does not cover everything it needs. A project member [says](https://github.com/microsoft/TRELLIS.2/issues/22) DINOv3 is required and has its own license to check, and that nvdiffrast and nvdiffrec are only for visualization. Others there read the NVIDIA terms as non-commercial; nobody settles it.
- **Needs:** Linux and an NVIDIA card with at least 24 GB, tested on A100 and H100.
- **Gives:** a mesh with surface materials, saved as `.glb`. The card warns of small holes.
- **Then:** weigh and lighten the result with TARE. Generated meshes are dense.

### UniRig: a skeleton for a finished 3D model

- **Use it when** a character or animal must be animated and has no skeleton.
- **License:** the [project](https://github.com/VAST-AI-Research/UniRig) and [model card](https://huggingface.co/VAST-AI/UniRig) say MIT. The license of the Articulation-XL2.0 training data was not checked.
- **Needs:** an NVIDIA card with at least 8 GB, Python 3.11 and several compiled packages.
- **Takes and gives:** `.obj`, `.fbx`, `.glb` or `.vrm` in; a skeleton and skin weights as `.fbx`, merged to `.glb`.
- **Watch for:** a wrong skeleton gives poor skin weights, so fix the skeleton first. The two pages disagree on whether the skin checkpoint is released. The project now points to a successor, SkinTokens.
- **Then:** TARE keeps skins and animation in the file, but nobody has checked a lightened character in motion.

Neither belongs in the bundle: both need a specific graphics card and large downloads, and some rights are open.

## Not established

A real graphics card, loading speed, Firefox, Safari, phones, screen readers, files from commercial modeling programs, and skinned characters.

## For integration

This branch starts from the phase 6 branch at 044eeae, so merge that one first. The registration is a separate commit after this note. Merge without rebasing or squashing: the catalog entry points at the sample commit above.
