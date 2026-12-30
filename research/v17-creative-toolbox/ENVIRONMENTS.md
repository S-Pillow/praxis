# Advanced graphics and immersive environments: sources and result

2026-12-30. Roadmap phase 5. Sample source commit a2e9800 (full identity in the catalog entries). Catalog 5,531 on this branch.

## Gaps found first

Requests for flying through clouds, sunbeams in a dusty hall, shapes that melt together, and one 3D place becoming another returned unrelated records or written guides. Those four gaps set the scope. Already covered and not rebuilt: portals, refracting glass, planet atmosphere, particle trails, underwater light and solid cutting.

## three-geospatial clouds: rights review

Reviewed as the npm package `@takram/three-clouds` 0.7.6, not the pinned repository commit.

| Part | Finding | Decision |
|---|---|---|
| Library code | MIT in the package record; no license file inside the package | Not copied |
| Noise, camera-shadow and resampling code | Carries its own MIT notices (GLM, TileableVolumeNoise, three-csm, MJP) | Usable with notices; not needed |
| Sample-placement shader | Refers to a Shadertoy page and to volsample, with no license stated in the file | Not cleared |
| Weather map, turbulence and shape data (about 2.9 MB) | No origin or terms recorded in the package | Not cleared |
| Default addresses | Point to downloads from GitHub | Unsuitable offline |

It also needs the postprocessing library and the full atmosphere package. CUMULUS is therefore original and much smaller, with noise made when the page opens. It does not match upstream's curved planet, layered cloud types or steadying between moving frames.

## Added

| Resource | What it covers |
|---|---|
| CUMULUS | Raymarched clouds with self-shading, ground shadows and correct depth against solid objects |
| NAVE | Volumetric sunlight, blocked by stone and colored by stained glass |
| MELD | Signed distance shapes that join, blend and carve, with picking and dragging |
| SEACHANGE | One whole environment turning into another across the ground, reversible midway |
| shared-volume-pass | The depth, enlarging and refining steps CUMULUS and NAVE both use |

All original, on the existing Three.js r182. No new library, image or data file. The catalog already pointed to an outside raymarched hero example; MELD differs by being an offline, editable module with picking.

## Checked

- 5 checks without a browser, including 12,000 samples showing that MELD never reports a distance larger than the true change between two points.
- 4 Chromium runs with software rendering. Besides every control: a wall near the eye hides all cloud and a distant one is hidden; the shaded half of a test beam stays below 5 percent of the open half; picking agrees with the drawn outline; and midway through a change at least 88 percent of pixels match one place or the other exactly.

## Retrieval

Written by the author, so not a blind test.

| Request | After |
|---|---|
| Fly through real clouds and see mountain peaks above them | CUMULUS first |
| Sunbeams through stained glass windows in a dusty hall | NAVE first |
| Volumetric fog and god rays | NAVE first, earlier underwater results kept |
| Smooth shapes that melt into each other when I drag them | MELD first |
| Raymarched signed distance field sculpture | MELD first |
| Change the whole 3D scene from a meadow to underwater without a cut | SEACHANGE first |
| Transition between two 3D environments that can be reversed halfway | SEACHANGE first, DOORWAY second |
| Create a glowing blue edge around a planet | Unchanged: ASCENT |
| Restrained dashboard for finance staff | Unchanged |
| Fix a database race condition in the backend | Unchanged: no results |

## Not established

Real graphics card speed, Firefox, Safari, physical phones or screen readers. CUMULUS is the heaviest and the first to try on a weak card.

## For integration

Registration is one separate commit after this note. Merge without rebasing or squashing: the catalog entries point at the sample commit. Complete experiences that combine these places with motion and type wait for phases 2 and 3.
