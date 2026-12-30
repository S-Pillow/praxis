# Browser verification and first B/C samples

2026-12-29. Parent bd8bf5bb735a33c0f1f9cfdc9c6be0f7a716b5a9; its CI run 52648682262 passed on Linux, Windows and retrieval. Catalog is now 5,523 records; the frozen 5,518 baseline is unchanged.

## The three earlier samples now have real browser evidence

Chromium 159, software rendering (llvmpipe). No console errors, no outside requests.

| Sample | Seen working | Limits found |
|---|---|---|
| SECTION | All sliders, reset, keyboard, phone width | None new |
| MengTo landscape | Renders; time, grass, grid and drag all change the picture | Never stops animating: no pause, keyboard control or reduced-motion handling. Upstream file left unmodified; add these when adapting |
| MengTo underwater | Shaders compile on r149; angle, sun, strength, quality, reset, play and pause; no-WebGL message; phone width | None new |

## Two new samples

| Sample | Queue source | What it adds |
|---|---|---|
| CARVE (`praxis:examples:carve-boolean-solid`) | C: three-bvh-csg, three-mesh-bvh | Real solid cutting. Left plus removed equals the whole for every part and tool, and a box cut matches exact arithmetic. SECTION only clips drawing |
| WAKE (`praxis:examples:wake-particle-trails`) | B: three.quarks | Sparks, mist and ribbons that follow a moving object |

Both use original Praxis pages with unmodified library builds. Upstream demo pages were not copied: they depend on outside textures, models and extra control libraries.

## Rights and versions

- three-bvh-csg 0.0.19 and three.quarks/quarks.core 0.18.0 were published to npm from the exact queue pins (npm gitHead).
- three-mesh-bvh 0.10.1 was published from 3db180e5, slightly earlier than queue pin 37ea8d77. Three source files differ (WebGL distance functions and two WebGPU files); CARVE uses none of them.
- The three-bvh-csg build contains cdt2d and eight helper packages (MIT, Mikola Lysenko) without notices. Their notices are included here.
- Both libraries need newer Three.js than the r149 already bundled, so r182 is shared by the two new samples. This adds about 1.6 MB unpacked.

## Search effect

Frozen probes against the previous commit: CTP04 "Let visitors drag to see inside a solid object" now leads with CARVE. All others are unchanged. No ranking code changed. An accidental match on CTP10 was removed by rewording the WAKE description. Requests that exclude WebGL do not return either sample.

## Not established

Real graphics cards and frame rate, Firefox, Safari, physical phones, screen readers, and independent review. The browser job's first GitHub run (52653585363) failed: the landscape page redraws non-stop, timed out without a graphics card, and was left running, which starved the later tests. The test now draws that page frame by frame and always closes pages. It passes locally, including under heavy load; GitHub confirmation is pending. Regression and retrieval jobs passed in the same run.

## Next

Batch B atmosphere (three-geospatial): its lookup tables and any data or service rights need checking before anything is bundled. Then Drei Vanilla and Emil motion work, as already queued. VESPER stays private until its rights are settled.


## Independent handover, green checkpoint and known defects

Remote 82a91550926210e859cd5c6e3e930ecad802cfdb, tree bb1f05c1c1bf3aad27a9bf623d3a4d0e36bf6705. Run 52664920161: all four jobs passed (browser 5/5; Linux and Windows 462 Python including one skipped, Cursor 20, VS Code 9, geometry/source 9; retrieval passed). Job conclusions independently read back; detailed counts and screenshot retention through 2027-03-30 reported by Claude. Screenshots not independently downloaded or inspected. Earlier failure preserved. Browser test uses smaller viewport, controlled landscape frames, afterEach cleanup and longer timeout, not production changes. Software rendering evidence only.

Claude's local documentation commit d6c9717 is not available on the remote; this handover records its reported findings without claiming to reproduce that commit. CARVE uncut parts reportedly passed strict edge tests; nine cut cases failed with 333–2752 unmatched edges despite volume agreement. T-junctions are a hypothesis, not proven. Do not claim watertightness, CAD or printable geometry. WAKE uses both time and distance emission; ribbons time only. Paused pointer changes target without immediate redraw. CARVE/WAKE lack full teardown. Preserve original MengTo landscape bytes and investigate separate accessible adaptation. Next: correct metadata and claims, topology diagnostics, paused pointer, teardown and lifecycle verification; continue source-level atmospheric, Drei Vanilla and Emil acquisitions and vocabulary. No release, merge, version bump, canonical changes or private VESPER distribution.
