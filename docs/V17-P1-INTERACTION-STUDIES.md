# V17-07 — P1 interaction and text-animation reference studies

26 December 2026. Coverage parent `c1a109d480f73f1601153133ed507d00fabca864` passed [CI 51898469972](https://github.com/S-Pillow/praxis/actions/runs/51898469972), including exact direct-search baseline parity. Original source commit `f89e8134f7b0d3c4d8bbd644d8ec4735df730f96`; exact HTML blob `a2a68b9137745fe86ec53177b117cef33e5f8f2d`.

## Results and provenance

[Implementation](../catalog/examples/p1-interactions.html) is original Praxis HTML/CSS/JS, not imported upstream code. Three distinct anchors are indexed as three first-party, source-inspected, reference-only examples. No external assets, third-party dependencies, tool installs or network access. Apache-2.0 repository license applies; retain notices. No adoption rights for inspected upstream sources are implied.

| P1 gap | Implemented reference | Evidence limit |
| --- | --- | --- |
| Hidden-content hover reveal | Fine-pointer supplementary caption, native toggle, keyboard and touch activation, Escape dismissal, persistent explicit open, no-JS visible content | Not a generic hover tooltip or accessibility certification |
| Masked glyph entrance | Explicit replay, grapheme segmentation, per-glyph clipping wrapper and staggered transform, unsplit accessible text, static fallback | Short Latin-script headline; complex-script shaping and screen-reader behavior not qualified |
| Magnetic controls | Fixed native button hit area, bounded decorative label translation (six CSS pixels per axis), eased neutral return, keyboard and touch activation, reduced-motion neutral state | CSS eased return, not a physical spring; real-device performance unmeasured |

[Source evidence](V17-P1-INTERACTION-EVIDENCE.json) preserves inspected UI Layouts, Motion Primitives, Trickle and MengTo pinned paths and blobs. The hover-only upstream card lacks equivalent keyboard/touch disclosure, Motion Primitives LICENSE.md was unavailable at its pin, clipped line/word references are not individual glyph examples. No upstream source was copied or promoted. Existing UUPM motion row 3 describes bounded magnetic pointer tracking, row 7 sequential stagger; add five source-supported phrases across these two existing records, link row 3 to the first-party example. Existing MengTo masked-word and spotlight records retain their separate identities. Related IDs point to existing applicable knowledge and guideline records.

## Local behavior validation

Exact HTML source checked using locally available Chromium/Playwright (set_content because file navigation is blocked by environment); mouse hover, Escape, Enter, focus retention, 23 glyph wrappers and original accessible source, fixed button geometry and bounded movement, neutral reset, Space activation, live reduced-motion change, 390px emulated touch and no horizontal overflow, no-JS visibility and no page errors all passed. Reproduction: `PRAXIS_CHROMIUM=/usr/bin/chromium python tests/browser/p1_reference_check.py`. This is mechanical browser evidence, not an empirical AI agent session, screen-reader evaluation, rendered aesthetic judgment or multi-browser certification.

## Catalog and distribution reconciliation

Add three differentiated first-party examples, bringing current production inventory to 5,503 (196 examples). Original 5,500 IDs and source identities preserved; original UUPM motion file retained byte-exact for historical replay, and new dataset excluded from historical manifest. Frozen corpus remains 5,500, not rewritten. Update only current inventory assertions, explicit package inventory guard (retain old 5,500 path, require exact new IDs/source), current native runtime assertions and catalog tree pins. New regression methods test original source identity, all three previously open example queries through typed and focused lookup, and source-backed alias/metadata delta. Candidate full CI pending. Existing release tag unchanged, no release authorization. No canonical AIPF or existing retrieval algorithm change.

Next: verify candidate CI and run diagnostic against current corpus; retain misses and focused results. Additional device, assistive technology and integrated route validation remain separate.
