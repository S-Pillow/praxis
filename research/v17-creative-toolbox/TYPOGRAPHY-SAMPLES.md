# Typography and text animation: sources, rights and results

2026-12-30. Roadmap phase 3, branch `claude/project-thread-70cpu5` from `dev/v17-creative-toolbox` at 173b5e9. Sample source commit e4e1ab3c7c75fa2b2df9acc2358cb8125f30f425. This branch adds five records: 5,525 to 5,530.

## What was missing

The catalog had one animated type study (AURORA), a text scramble, a masked single glyph and written guides. It had no reusable split-text kit, nothing using a variable font's axes, nothing that sets text around a shape, no 3D lettering and no working example of careful article typography.

| Sample | Fills |
|---|---|
| CADENCE | Letter, word and line entrances that reverse; scroll reading; word swap; rolling figures; text on a curve |
| ELASTIC | Full-width lines with shared width; bold on hover without movement |
| SLIPSTREAM | Live columns around a dragged shape |
| MONOLITH | Typed words as standing 3D letters with long shadows |
| FOLIO | Restrained article page, no JavaScript |

## Rights

| Part | License | Decision |
|---|---|---|
| Anybody, Fraunces, Literata (Fontsource packages) | OFL-1.1, no reserved font name declared | Included unmodified in `shared-type`; Anybody outlines also converted for MONOLITH |
| number-flow 0.6.2, esm-env 1.2.2 | MIT | Included, joined into one file |
| @chenglou/pretext 1.0.0 | MIT, plus Chromium, WebKit, ICU and Unicode notices | Included with the full notice file |
| Three.js r182 FontLoader | MIT | Included unmodified; uses the existing shared r182 |
| Motion Primitives at 120f64f6 | MIT | Text components inspected, not copied: React and Motion only. Its line mode splits on typed line breaks, not on the rendered lines |
| Trickle at 51d33487 | MIT, demos CC0 | Text reveal inspected, not copied: React only |
| GSAP 3.15.1 | "Standard no charge" license, not open source | Not used |

## Found while testing

- Text beside a shape: the layout library chops a word when a gap is too narrow for it. `flow.mjs` now leaves that gap empty.
- Variable font outlines overlap themselves. Extruding them directly puts walls inside the letters, so `convert.py` joins them first.
- The figures in FOLIO's table were counted from its own text, not estimated.

## Discovery

[Probe results](TYPOGRAPHY-PROBES.json). The seven motion and graphics requests all return the intended sample. With the typography focus, none of the eight requests returns any example, because that focus only searches font pairings, families, guides and guidelines. Adding `--form example` returns the intended sample for seven of the eight; the plain "blog post, no JavaScript" request returns another page. The security, dashboard and font-pairing controls are unchanged.

Ranking code was not changed: it is shared by every phase and pinned by tests. Letting the typography focus return examples is recommended for the retrieval step (CT-06).

## Not established

Safari, Firefox, physical phones, screen readers, real graphics card speed, printed output. Owner review of the look is pending.
