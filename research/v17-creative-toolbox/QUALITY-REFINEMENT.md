# Quality and speed refinement

A pass over the v1.7 samples that had no verdict from Steven on 2026-12-30. The bar was the ATRIUM and ADIT overhauls. Samples Steven had already approved were left alone.

## Ranking

Judged by the author from pictures, so an opinion and not a test.

| Sample | Finding | Done |
|---|---|---|
| DOORWAY, SEACHANGE, OVERTURE | Weakest looks: plain ground, faceted trees, block stones, pin figures | New scenery and surfaces |
| FILAMENT | Good lamp in an empty room | Desk, wall, window light and objects |
| CUMULUS | Good look, slowest of all | Cheaper drawing, same look |
| GLASSWORK, NAVE, MELD, TRACE, TARE, HAWSER, REVERSAL, component kits | Good enough | Unchanged |
| ASCENT, RELAY, the underwater and accessible landscape samples, older single-file examples | Not properly reviewed | Unchanged |

`shared-nature-kit` is new and holds the scenery and surface patterns the four rebuilt samples share. All original code, with no new library, image or model file. DOORWAY's opening also lost its inner walls before, because its hole was wound the wrong way; that is fixed.

## Cost

Milliseconds to draw one moving frame at 640 by 480 in Chromium with software rendering. Useful only for comparing before with after.

| Sample | Before | After |
|---|---|---|
| CUMULUS, first view | 424 | 310 |
| CUMULUS, low in the cloud | 336 | 287 |
| CUMULUS, above the valley | 633 | 392 |
| NAVE (shares the volume pass) | 168 | 168 |
| DOORWAY, walking up to the door | 145 | 449 |
| SEACHANGE, midway through a change | 279 | 1052 |
| FILAMENT, changing daylight | 56 | 163 |

The new scenes cost about 3 to 4 times more to draw at full detail. When DOORWAY, SEACHANGE or OVERTURE falls behind while moving, it lowers sharpness and thins its grass, then returns to full detail at rest. In the same software test at one pixel per point, that brought DOORWAY's walk from about 430 to 300 ms and a SEACHANGE change from about 1010 to 660 ms. Windows under 600 pixels wide start with 60 percent of the grass; in pictures at phone size the difference is hard to see. CUMULUS also draws its clouds smaller in flight when frames take longer than about 26 ms, then returns to full detail at rest. OVERTURE took 37 ms after; its old version was not timed.

## DOORWAY on a phone

On 2026-12-31 Steven kept all five looks, tried on a phone, and saw a stutter only in DOORWAY. Measured at 390 by 844 with software rendering:

| | Before | After |
|---|---|---|
| Materials compiled again while crossing | 8, in two steps right at the door | 0 |
| Triangles a frame, walking up | about 813,000 | about 315,000 |
| Triangles a frame, past the door | about 813,000 | 120,000 to 175,000 |
| Full-size smoothed pictures kept | 2, plus a smoothed canvas | 1 with a clean edge |
| Milliseconds a frame, walking up | 340 to 463 | 214 to 264 |

The compiling came from switching a clipping plane on and off. The camera now starts at the opening instead. The clean-edged opening is drawn in one picture, scenery out of view is skipped, and a narrow screen draws at up to 1.5 pixels per point rather than 2. Pictures at desktop size differ from the old ones in at most 12 pixels. A soft edge still uses a second picture.

## Checked

- Chromium suites covering the five changed samples and NAVE pass.
- Firefox 162: all five changed samples opened, drew correctly and answered a slider, by a hand-written script. The official suites were not run in Firefox here; the workflow does that.
- Phone-sized window in Chromium for the four new looks.
- The DOORWAY crossing check now averages 16-pixel blocks, so grass cancels out, and compares the step through the door with an ordinary step of the same length. An ordinary step differs by about 2.7 levels. Three deliberate faults each failed it: a 25 cm sideways shift (5.6), a 50 cm leap ahead (8.3) and 12 percent more brightness (7.1).

## Tried by Steven

On 2026-12-31 Steven tried the five refined samples on their own PC in Firefox and reported that they all run very well. On a phone, all but DOORWAY ran without a stutter, and with the fix above DOORWAY "runs great on mobile now".

## Not established

Measured frame rates on a graphics card or phone, Safari and screen readers. Which phone and browser Steven used is not recorded.
