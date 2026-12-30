# Procedural and reference-based 3D objects: sources and result

2026-12-30. Roadmap phase 6, acquisition queue batch D. Sample source commit 3727d2296eab0e818f253d644dddf58e71e64937. Catalog 5,529 on this branch, including the Drei samples.

## Sources

| Source at queue pin | What was found | Decision |
|---|---|---|
| img2threejs/img2threejs 48067c21 | Apache-2.0 at the root. Mostly Python stages and written guides that an agent follows, with routes that call paid services | Method reference only. No code, text or image copied |
| img2threejs/img2threejs-showcase acbf6811 | No license file at the root; its README says artwork rights are unresolved for several objects. Includes recognizable characters and products | Reference only. Nothing copied |

Only the parts of each repository needed for that decision were read: license and notice files, READMEs, the skill entry, the construction guides and the single-image design. The demos were not run.

## Added

| Resource | What it covers |
|---|---|
| FILAMENT | A jointed object built from numbers: named parts, pivots, repeatable variations, exploded view, balance estimate, GLB file |
| TRACE | One picture to an editable spun or flat object, with a front-outline score and a list of what was assumed |
| shared-object-kit | The geometry helpers and GLB writer both samples use |

All original, on the existing Three.js r182. No new library.

CARVE cuts finished solids, and FORMA and LUMEN present fixed objects. None of them builds an object from dimensions or from a picture.

## Checked

- 14 checks without a browser: exact volumes, closed parts at the limits of every setting, known shapes recovered from pictures, and ragged outlines.
- 6 Chromium runs with software rendering: every control, both downloads, bad files, restart, lost graphics, no WebGL and a phone-sized screen.
- Saved files: no errors or warnings in the Khronos glTF Validator 2.0.0-dev.3.10, run once by hand and not part of CI.

## Retrieval

Seven requests were tried before and after registration. They were written by the author, so they are not a blind test.

| Request | After |
|---|---|
| Turn a photo of a vase into a 3D object I can edit | TRACE first |
| Build a 3D product from code where I can change the dimensions | FILAMENT first |
| Make many variations of the same 3D object without modeling them by hand | FILAMENT first |
| Export a 3D object from the browser as a GLB file | TRACE first, FILAMENT third |
| Let customers pull a product apart to see its parts | Unchanged: CARVE first, FILAMENT missed |
| Restrained dashboard for finance staff | Unchanged |
| Fix a database race condition in the backend | Unchanged: no results |

## Not established

Real photographs (only drawn pictures were used), a real graphics card, Firefox, Safari, phones, screen readers, or fitness for manufacture. TRACE handles spun and flat shapes only; figures, plants and furniture need another method.

## For integration

The registration is a separate commit after this note. The toolbox branch was then merged in, and the shared files were rebuilt from its versions plus this registration. Merge this branch without rebasing or squashing: the catalog entries point at the sample commit above.

Asset optimization (phase 9) can use the saved GLB files as test input.
