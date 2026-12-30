# Motion and interaction: sources, gaps and result

2026-12-30. Roadmap phase 2 (CT-04). Built on dev/v17-creative-toolbox 173b5e9, on its own branch. Sample source commit 876faedb63a0fe01a7f43695aa3d9e34cc2326be. Four new catalog entries, 5,529 on this branch.

## Sources read at their queue pins

| Source | Pin | Rights | Decision |
|---|---|---|---|
| emilkowalski/skills | 3ee2f065beba5b627beba0217d79d17b9c2a8423 | MIT, one notice for the repository | Written recipes in Markdown, mostly React with the Motion library; there are no runnable examples in it. Release rules, the removal pattern and the interruption test were adapted to plain modules. Notice shipped as `shared-motion/LICENSE-EMIL.txt`. Its agent rules were not imported |
| Phantom-Con-Artist/jatraa | 36e2d3a1fdc8f0aa36140e8a51567fce51e18912 | MIT; fonts, colour data and tools carry their own terms | Nothing copied. Its analyser (`src/analyze.ts`, `src/easing.ts`) is a good lead for naming an unknown easing from recorded frames, but it is tied to a desktop film editor |

Read in full from Emil: choreograph recipes, gestures, INTERRUPT, emil-design-eng techniques and recipes, animation-vocabulary, break-ui catalog. Not read closely: animate-expo, write-swift, mobile-native, apple-design, ask-sonner, learn-taste, ui-research.

## What was missing

The motion guides UX-M01 to UX-M16 already advise on interruption, continuity and reduced motion. Working code did not follow: the expanding gallery opens but does not animate closed, and nothing covered dragging with momentum, snap points, rearranging, one timeline for camera, light and text, or measuring motion.

| Sample | Fills |
|---|---|
| HAWSER | Sheet with resting heights, catching a moving object, throwing, swipe with undo, hold to confirm |
| RELAY | Shared element both ways, reversal at any point, filter, sort and rearrange in motion, direction-aware paging |
| OVERTURE | Camera, light, objects and text on one reversible timeline |
| REVERSAL | Recording real motion and detecting jumps, ignored clicks and abrupt turns |

`shared-motion` holds the reusable part: about 250 lines, no outside dependencies.

## Found while testing

- Reversing RELAY showed a double step and then a held frame. The spring restarted from the current clock time instead of the time of the frame on screen. `clock()` in `loop.mjs` fixes it for every sample.
- After swiping the large picture, Escape did nothing, because pressing the picture had moved focus out of the dialog. Fixed.

## Search, before and after

Ten plain-language requests were run against 173b5e9 and again with the entries. Each now returns a matching sample first; before, seven returned nothing usable. Examples: "press and hold a button to confirm deleting", "why does my menu jump when I close it while opening", and frozen probes CTP08, CTP09 and CTP10. Five controls (restrained dashboard, backend authorization, preserved identity, no parallax, coordinated type) returned exactly the same results as before. The keywords and the requests have the same author, so this shows that the samples can be found, not how strangers will phrase things. No ranking code changed.

RELAY first pushed an existing Open Design example out of the three results for the exact term "shared element transition", which an existing test protects. The test stands; RELAY's entry no longer uses that exact term and is found through plain descriptions and its links.

## Not established

Real phones, Firefox, Safari, screen readers and frame rate. Touch was emulated. OVERTURE has not run on a real graphics card.

## Left for other phases

Text animation is phase 3 and component sets are phase 4. Emil's break-ui catalog of worst-case values suits phase 4 or the practical validation phase.
