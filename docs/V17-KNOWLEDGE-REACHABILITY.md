# V17-05/07 — knowledge reachability and description recovery, increment 1

25 December 2026. Bounded development on parent `f0022fbf0b23af59757f49afb0982318f3fefd1a`, tree `5487555360ae39e9033f79a963f946fec1bfda2b`. Exact parent [Linux/Windows CI 51776969992](https://github.com/S-Pillow/praxis/actions/runs/51776969992) completed success: Python regression suite (including frozen retrieval outputs), Cursor, VS Code and tracked-source integrity. V17-05 explicit mixed-clause correction is mechanically verified; #40 remains open for ambiguous fragments and unknown-stack behavior. No new empirical session.

## Owner direction and audit

The owner emphasized that Praxis should be capable of discovering its entire design knowledge inventory when relevant. Treat meaningful reachability as a V17-05/07 product objective, not a requirement to rank every record in every request. Preserve Best Means, the one initial recommendation plus one material targeted follow-up allowance, evidence, compatibility, rights, protected identity, and agent discretion. No separate search engine, forced catalog use or catalog-size target.

All 31 JSON catalog arrays were retrieved from the parent through the GitHub connection in bounded batches, parsed and compared to the existing source groups and evidence/use filters. Production has 5,500 records in 30 arrays; starter contains nine illustrative records and is excluded by load_catalog(). Potential eligibility means the union of ordinary build (including conditional usability), critique and audit pools before task-specific filtering. It is not a ranking or application metric.

| Type | Production count | Potentially eligible |
| --- | ---: | ---: |
| theme | 50 | 50 |
| style | 89 | 89 |
| design_system | 198 | 198 |
| palette | 192 | 192 |
| font_pairing | 74 | 74 |
| guideline | 196 | 196 |
| template | 148 | 0 |
| example | 193 | 0 |
| motion_preset | 17 | 0 |
| chart_type | 25 | 0 |
| illustration_style | 14 | 0 |
| font_family | 1934 | 0 |
| design_knowledge | 2370 | 0 |
| Total | 5500 | 799 |

799/5500 (14.5%) potentially eligible, versus 805/5509 if illustrative records are mistakenly included. This confirms the external structural count with denominator clarified. Individual font families and icon records account for much of the excluded inventory; keep them accessible for relevant decisions without indiscriminate recommendation. Direct search supports every declared type, but this does not establish effective plain-language discovery or useful ranking. No populated related_entry_ids observed; separately maintained catalog/relations/overlaps.json already exists, so do not characterize all relationships as absent.

The existing `open-design:examples:webgl-caustic-pool` record is source-inspected, build, reference_only, unresolved assets; its description identifies interactive WebGL2 water caustics. Its type excludes it from ordinary recommendation groups. The exact reported shortlist for "an immersive WebGL caustic pool" has not been reproduced in Python against the whole catalog.

## Confirmed extraction defect: 242 records, not 107

| Dataset | Count | Literal marker | Folded marker | Total deficient |
| --- | ---: | ---: | ---: | ---: |
| open-design-templates.json | 114 | 105 | 2 | 107 |
| open-design-skills.json | 197 | 134 | 1 | 135 |
| Total | 311 | 239 | 3 | 242 |

The previous regex captures the first line after description: and stores the YAML scalar marker instead of its indented text. Body fallback does not replace a populated marker. All three folded-marker records and five representative literal-marker records were independently retrieved at the original upstream commit `1b3832c3452720f028a96b1bdab805ecc1aa3213`. Source block text was present for each. No upstream instructions, assets or code are adopted; the samples are evidence of recoverable descriptions, not rendered validation or rights clearance.

| Existing catalog ID (open-design: prefix) | Source blob SHA-1 | Source content observed |
| --- | --- | --- |
| templates:kami-landing | 276d3153eed2347d3907c318e9209522fc7fb426 | Folded, print-like multilingual single-page composition |
| templates:open-design-landing | deef850a5fe09d7723b9096916935071c375e741 | Folded, editorial collage and scroll-reveal landing composition |
| templates:blog-post | 2eed0aa73871faa09a21d4f31cfccf206e0039a2 | Literal, editorial article composition |
| templates:dashboard | fd66edffbafab30e16c02d05a845c8deba99269a | Literal, sidebar, KPI grid and charts |
| templates:webgl-experience | 7517405cfb7896f32c6f661be38c8f27ea9f6b47 | Literal, WebGL/WebGL2 shaders, GPU scenes and particles |
| skills:web-clone | 9f71c3260e98e8b2a0fceceac8f02061cc15f40a | Folded, multilingual source-inspection methodology; not permission to copy a site |
| skills:8-bit-orbit-video-template | e08190fa6449b2da53d10ff9d526c6e40c503097 | Literal, pixel deck video composition |
| skills:after-hours-editorial-template | 73002addbc3a6590dbb912cb605c60b1c4214576 | Literal, dark editorial cinematic storyboards |

## Implemented recovery mechanism

Correct the shared metadata extractor for top-level literal/folded scalar blocks, flatten whitespace for search, support block modifiers, CRLF and Unicode, retain ordinary inline values and existing body fallback. Deliberately not a complete YAML implementation. The explicit recovery preview is stricter than generic enrichment: only existing block-marker descriptions, exact upstream Git blobs (not dirty worktree text), validated source paths and source pin, catalog SHA-256 and source blob identity, previous and recovered description, no body fallback, no catalog mutation. Unresolved markers are emitted and produce nonzero exit status.

Run from an exact Praxis checkout with the original upstream checked out at its pinned commit:

```bash
python scripts/enrich_open_design_references.py --upstream-root ../upstream --preview-descriptions > ../open-design-description-recovery.json
```

The existing manual read-only Open Design reference workflow now uploads that preview manifest before its existing enrichment/validation/drift check. The drift check remains strict; it is expected to detect the intentionally pending catalog migration if dispatched before recovery is adopted. No automatic remote writes or new service. A run has not been dispatched by this session (available GitHub connection exposes reads and Git object writes, not workflow dispatch). Use the artifact or exact local manifest to review all 242 sources; eight samples are not a complete recovery.

Local Python execution: eight focused unittest methods passed against the exact original importer blob patched locally; tested file identities independently match GitHub tree blobs `7380808e49fbf3cde30147847b991f33bf9f008b` (script) and `78f2f8be1463181d305e131e2bfcf2b96d89edbc` (tests). No full local checkout: git ls-remote failed DNS resolution. Full exact-head CI pending. Catalog, research, schema, canonical AIPF, specialist instructions and frozen benchmark data unchanged in this increment. No production records restored yet.

## Next coherent objectives

1. Obtain and inspect the full recovery manifest; require exact row IDs, original descriptions, source ref/blob, and all unresolved cases accounted for. Restore descriptions only, not names, source identity, rights, evidence or unrelated metadata. Recover source-declared prose as metadata, not new operational rules; do not infer rendering or actual asset clearance.
2. Before production migration, preserve the exact original catalog for historical benchmark reproduction (catalog_identity and historical implementation runner currently depend on live catalog bytes). Use an explicit immutable historical snapshot or verified lossless reconstruction, never replace historical hashes or discard raw stdout or judgment assertions. Separately test the current catalog's reachability, ranking and behavior with appropriate new fixtures. Reconcile exact changed protected-tree pins only after actual diff review.
3. Add decision-aware retrieval using existing ranking infrastructure. Every resource type needs a suitable retrieval path, not universal default ranking. Prefer explicit technique/example/composition discovery for the material decision; keep source, platform, rights and identity filters, bounded output and existing allowance. Test known caustic pool, gradient text, hover reveal, plain-language synonyms, no-match, unknown stack and mixed positive/negative constraints. Source metadata alone does not prove visual quality.
4. Prototype evidence-backed aliases and navigable relationships on representative existing records, then complete examples and judgment knowledge. Continue route-aware entry integration independently. Do not expand catalog indiscriminately or launch additional empirical agent sessions.

The owner direction is a product objective within V17-05/07; it is not a new AIPF rule, release waiver or permission to merge/publish.

## Coverage baseline 1 (later increment)

See [design coverage diagnostic](V17-DESIGN-COVERAGE.md). All 5,500 production records structurally audited, 341 composition records lexically classified, 48 paired queries and four open gap queries measured with an independent direct-search reproduction. Current direct-search Python parity and focused diagnostic checks await CI. Prior exact-ID and template CI passed. Structural reachability, known-item recall and practical agent usefulness remain separate properties.
