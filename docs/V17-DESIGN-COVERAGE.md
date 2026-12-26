# V17-07 — Knowledge coverage and gap analysis, baseline 1

Parent `1b16084811b87618a1b247219a6fa0ca65800f7c`, tree `46e11aab802a37f673531662d3f887896dd8883b`; [CI 51895023868](https://github.com/S-Pillow/praxis/actions/runs/51895023868) passed. Owner-approved transition from small enrichment batches to measurable knowledge coverage. All 30 production datasets retrieved at this exact commit, 5,500 unique records; each dataset blob retained in the baseline report. No new upstream imports, empirical agent sessions, or operational policy.

## What was measured

[Probe specification](../research/v17-design-vocabulary/coverage-probes-v1.json) defines 24 preselected metadata targets (technical term and plain-language intent, 48 queries) across nine entry types, plus four open gap probes. [Baseline report](../research/v17-design-vocabulary/coverage-baseline-v1.json) retains actual ranked top-five IDs and target positions for both unrestricted and type-filtered direct search, individual lexical tags for all 341 template/example records, source dataset blobs, and full technique-screen hit IDs. Baseline generated using an independent JavaScript implementation of the existing Python direct-search tokenizer, weighting and BM25; production Python parity is a new CI assertion, not yet observed. Target hits are known-item recall, NOT precision, exclusive relevance, practical agent effectiveness or random held-out performance. Many queries deliberately reuse reviewed terms or close paraphrases; target selection is not independent of prior enrichment. Unrestricted and type-filtered direct searches are distinct from decision-focused recommendation; do not conflate their counts.

| Query form | Type-filtered top 5 | Unrestricted top 5 |
| --- | ---: | ---: |
| Technical | 24/24 | 23/24 |
| Plain language | 23/24 | 21/24 |
| Total | 47/48 | 44/48 |

The magnetic motion plain-language query "button follows the pointer" does not retrieve the known motion preset uupm:motion:3 at any rank; its original metadata uses magnetic and cursor follow. Staggered cards plain-language query retrieves uupm:motion:7 with type filter but ranks it 132 unrestricted; scroll-scrubbed word reveal ranks ninth unrestricted. Editorial theme target ranks eighth unrestricted for the technical query. These are real retrieval misses under this diagnostic, not grounds for weakening filters or adding arbitrary aliases. Check source-backed aliases for magnetic pointer vocabulary and preserve focus/keyboard compatibility; do not assume the motion card is a functioning magnetic button example.

## Inventory distribution

All records remain exact-ID reachable; 2,009 source_inspected, 3,446 reported_by_upstream and 45 candidate_unverified. Those are evidence labels, not quality ratings. All 341 composition records (148 templates, 193 examples) were lexically screened with overlapping genre labels; 297 matched at least one label, 44 unclassified (e.g. memos, changelogs, cards, diagrams and research workflows). No label is asserted to be actual implemented behavior. The baseline retains per-ID results, not just totals.

| Genre | Metadata matches (overlap allowed) |
| --- | ---: |
| Presentation | 138 |
| Editorial | 43 |
| Commerce/conversion | 40 |
| Product/operations | 47 |
| Mobile | 16 |
| Portfolio/showcase | 24 |
| Documentation/education | 27 |
| Motion/media | 58 |
| Immersive graphics | 28 |
| Wireframe/prototype | 18 |
| Interactive controls | 26 |

Technique screen: 1,949 records after excluding font families and the two icon inventories to reduce incidental matches. All 5,500 still participate in unrestricted retrieval. Counts are narrow regular-expression matches, not verified techniques or proof of missing knowledge.

| Technique | Metadata matches |
| --- | ---: |
| Hover reveal | 2 |
| Masked text | 2 |
| Text animation | 15 |
| Expressive controls | 6 |
| Scroll choreography | 45 |
| Advanced graphics | 67 |
| Design judgment | 28 |
| Interaction state | 117 |

## Reconciled gap queue

| Priority | Observed gap / existing knowledge | Next evidence action |
| --- | --- | --- |
| P1 | Hover caption reveal gap probe produces no clearly demonstrated match in typed top five; MengTo reveal-hover-effect describes a different spotlight/two-image technique, uupm:styles:interactive-product-demo is direction metadata. UX-M03 state/interaction and UX-M09 pointer guidance are relevant. | Inspect actual hidden-content reveal component and verify focus, touch and dismissal alternatives; link rather than conflate hover lift or spotlight. |
| P1 | Masked glyph gap probe returns related text effects but no established glyph clipping example. MengTo masked-reveal and staggered-word-reveal, UX-M05 and CAP-G02 already cover word choreography. | Inspect pinned Motion Primitives/Trickle implementations; distinguish masked word and glyph entrance, static gradient clip and edge-faded marquee. Prioritize concrete example/relationship over duplicate technique prose. |
| P1 | Magnetic button natural-language known-target miss; uupm:motion:3 exists, cinematic-gsap-lenis-motion-system and interactive cursor style are related. UX-M03 and native motion/GSAP options CAP-G01/G02. | Verify source motion card semantics and add evidence-backed ordinary-language alias; inspect complete bounded pointer/keyboard-safe example separately. |
| P2 | Portfolio query returns portfolio-grid recipe and unrelated decks; MengTo editorial-portfolio-chapters and cinematic scroll storytelling exist. UX-M04/M06 and CAP-G02/G05 inform transitions. | Find a complete site implementation in pinned resources, compare genre/composition and adaptable behavior, not another deck title. |
| P2 | 44 unclassified compositions and presentation-heavy metadata. Existing design judgment source reviews and style cards already cover broad visual approaches. | Review unclassified resources, refine diagnostic genre labels, inspect complete product/showcase compositions and useful judgment cases. |
| P2 | Existing GPU/scroll records are numerous lexical matches but performance, access and compatibility remain unqualified. UX-M07–M16 and CAP-G04/G05/G06 already supply relevant criteria. | Compare candidate implementations and actual runtime constraints; no bulk shader import. |

This is a metadata/known-target audit and heading-level advisory reconciliation, not a completed item-by-item source/rights comparison against all motion and capability bodies. The original pinned source/gap register remains intact. No claim that a gap is a globally absent resource. All open gap-probe top-five results retained for further review.

## Reproduction and continuation

```bash
python scripts/audit_design_coverage.py --verify-baseline
python scripts/audit_design_coverage.py --focused
```

The first command compares all structural counts, lexical classifications and direct ranking observations to this exact corpus baseline. The second records focused top-three results separately, using actual existing recommender functions with unspecified platform, not inferred user stack. It makes no calls to external sources, builds nothing, and uses no empirical agent allowance. Tests validate scope and baseline parity at the same dataset identity, plus bounded focused diagnostics; future corpus changes retain the original report and should be measured against it, not force identical rankings. CI pending. Next: obtain focused diagnostic results, source-inspect the P1 candidates, implement magnetic alias and only evidence-backed component links, extend genuinely independent held-out queries, then continue issue #40 and route delivery. No release authority.

## P1 implementation continuation

Baseline parity verified by CI 51898469972. See [P1 interaction studies](V17-P1-INTERACTION-STUDIES.md) for three original implementations and source-backed alias repair. Original diagnostic baseline retained; current corpus now has 5,503 records. Compare new typed and focused observations separately after candidate CI; do not overwrite baseline or claim empirical agent quality.
