# Expressive components and complete templates

2026-12-30. Roadmap phase 4. Sample source commit f40d331dccf97ce0e0259bfb4be0d5781960cf31. Baseline: dev/v17-creative-toolbox at 173b5e9, 5,525 records.

## The gap

All 114 template records were references: none shipped a page that runs. Asked for a restaurant or festival template, the lookup returned nothing.

## Added

| Sample | Kind | What it covers | Outside material |
|---|---|---|---|
| QUAY | Template | Restrained operations dashboard | None |
| TIDEHOUSE | Template | Restaurant or small local business | Young Serif, OFL 1.1 |
| LOUDFIELD | Template | Festival, conference or other event | Big Shoulders Display, OFL 1.1 |
| MARGIN | Template | Long article, report or case study | Literata, OFL 1.1 |
| TACTILE | Component kit | Eight controls that feel like objects | Eight Uiverse Galaxy elements, MIT |
| WORKING PARTS | Component kit | Compare, hold to confirm, undo notices, reorder, command search, price switch | None |

Plain HTML, CSS and JavaScript with no build step. Content stays readable without JavaScript.

## Source decisions

**Uiverse Galaxy**, uiverse-io/galaxy at adbd2adde0a299a3956ea288fb444ec01891ca41, MIT. Eight elements were rebuilt around native controls. Authors are credited in the sample's README. A repository licence only covers what each author had the right to submit, so these were left out:

- Elements that look like known work by other people elsewhere: the pencil loader, hamster wheel, typewriter, lit rocker switch, AM/FM radio and the three-dimensional "learn more" button.
- Elements that credit an outside author, or contain icons from SVGRepo or Font Awesome.

This was a judgement from reading the source and recognising the work, not a full ownership search.

**taste-skill**, Leonxlnx/taste-skill at 033b4aa63209158a6a8dd90c8a20bc2e782efbca, MIT. Inspected and not copied. Its parts depend on its own effect system, and its notes ask people not to copy its example pages. The shader effects are a lead for phase 5.

## Found while testing

- MARGIN's contents links did not scroll on wide screens, because their targets had no layout box. Fixed, and all six pages are now checked for this.
- MARGIN's year slider had no accessible name. Fixed.
- A quick drag in WORKING PARTS dropped the row one place short, because moving it in the page ended its pointer capture. GitHub's browser run found this. Fixed, with a check for quick drags.
- In forced colours mode the chosen price and the key cap edges were invisible, and some headings were clipped. Fixed after viewing.

## Lookup change

Records of type `template` were always described as "structural pattern row; no implementation" unless they pointed to a Markdown recipe. That would be false here, so a template that points to an HTML file is now described as HTML source. No earlier template record points to one, so existing results are unchanged.

## Not established

Safari, Firefox, real phones, screen readers and printed paper. The booking form and ticket links are not connected to any service. The first four templates are not immersive 3D sites; ADIT, added after the graphics phases were combined, is.

## ADIT, the immersive 3D website

First sample source commit 93445ebf7a91b551a1906c1dd0cda0c8ad889519. One place, a slate mine, is traveled by scrolling. Original code and geometry using the bundled Three.js r182 and shared open typefaces.

- Each page section owns one camera stop. A scene module can be swapped without touching the page.
- Found while testing: the first camera path cut through the hill and the rock, so stops can now name points to pass through, and a check proves the camera stays inside the shaft. The 3D view also kept drawing behind the visitor information.
- Steven asked on 2026-12-30 for the same graphics overhaul ATRIUM got. Sample source commit d30d214ed29668d95f1394cf04fba5b88fa6234a is that version: lamp and sky light traced through the shaft once at the start, split slate with wet, rust and moss, a clear lit lake and a hall floor with real reflections, and new grass, mountains, tower, stair, piano, boat and audience. Everything is still built from numbers.
- The bake takes about a second in Node here and the floor and lake are each drawn a second time for their reflection. A device that falls behind gets fewer pixels while moving.
- Not established: speed on real phones and graphics cards, Safari and screen readers. Steven has not reviewed the new look.
