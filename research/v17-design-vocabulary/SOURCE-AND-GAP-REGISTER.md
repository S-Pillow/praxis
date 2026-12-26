# V17-07 — source, gap and vocabulary-linked discovery register

25 December 2026. Research-only evidence; baseline Praxis commit `2710c37f3dcaa7c420ca3e657e9b92d8fd413e9b`, tree `b734d04325ecdca2570a760f4bb90aee031be5c7`. Owner approved vocabulary-linked templates and selective adoption of useful templates, subject to the pre-adoption audit. No upstream files, templates, assets or production records adopted in this checkpoint.

## Pinned sources

All six recursive upstream trees were returned untruncated. Blob count is path inventory, not component count or content inspection. Repository and license evidence observed through GitHub; individual rights, dependencies, rendering and quality are not cleared. Links use immutable commits.

| Source | Commit | Tree | Blobs | Rights evidence and initial boundary |
| --- | --- | --- | ---: | --- |
| [UI Layouts](https://github.com/ui-layouts/uilayouts/tree/2da20b7a260daf700c2db4c1ea34b9e64a22825d) | 2da20b7a260daf700c2db4c1ea34b9e64a22825d | 0920859acb6c010156f5249ae786669d76160f4d | 1581 | [MIT text](https://github.com/ui-layouts/uilayouts/blob/2da20b7a260daf700c2db4c1ea34b9e64a22825d/LICENSE) inspected; review registry/components and blocks, third-party assets separately |
| [Hyperiux](https://github.com/Hyperiux-Immersion-Labs/hyperiux-components/tree/17e1763281562506776549a5bc55d2226eb3ed36) | 17e1763281562506776549a5bc55d2226eb3ed36 | ea1ac0e2e18e779747720369b697ab78b3eb7f0f | 233 | [LICENSE_EFFECTS](https://github.com/Hyperiux-Immersion-Labs/hyperiux-components/blob/17e1763281562506776549a5bc55d2226eb3ed36/LICENSE_EFFECTS) inspected: MPL-2.0 registry effects, MIT CLI/MCP per text, proprietary Pro excluded. README reports account requirement and free quota; verify telemetry separately before any integration. No account or install authorized by research. |
| [Design Taste](https://github.com/madebymustafa/design-taste/tree/c4a6bff0871eb4b15371b0e7d2751628b0ed4608) | c4a6bff0871eb4b15371b0e7d2751628b0ed4608 | 63159dd8d6229fcc217d0beb9f06c007df70f2fa | 69 | [MIT text](https://github.com/madebymustafa/design-taste/blob/c4a6bff0871eb4b15371b0e7d2751628b0ed4608/LICENSE) inspected; 24 skill paths and example leads, not imported rules or aesthetic bans |
| [Motion Primitives](https://github.com/ibelick/motion-primitives/tree/120f64f6ca60348e251f929e9c81f11ccbe45eda) | 120f64f6ca60348e251f929e9c81f11ccbe45eda | e9bb224ad4d5701517d1d8cb72e34cecb8ddfd3e | 371 | README declares MIT; exact license file and component-specific rights still require inspection |
| [Cursify](https://github.com/ui-layouts/cursify/tree/2e0048aad5061596c16819db866a38021408320d) | 2e0048aad5061596c16819db866a38021408320d | 4bb0d8e3c30bb0b70fcbc76138a2e499d901019e | 191 | No verified license; reference-only, no code/demo/assets copied |
| [Trickle](https://github.com/akaieuan/trickle-UI-kit/tree/51d33487383659c395688d01e38bf92b594857df) | 51d33487383659c395688d01e38bf92b594857df | fa04a8d3decdd151b4b2c2625b9278e35dd1787f | 141 | [MIT](https://github.com/akaieuan/trickle-UI-kit/blob/51d33487383659c395688d01e38bf92b594857df/LICENSE) and [CC0 demos](https://github.com/akaieuan/trickle-UI-kit/blob/51d33487383659c395688d01e38bf92b594857df/LICENSE-DEMOS) inspected. CC0 only registry/examples/; third-party rights separate. README's 47 primitives and performance figures are upstream claims, not Praxis measurements. |

Total 2586 blobs. Additional vocabulary lead: https://wtf.ac/are/those/ (not pinned or cleared).

## Baseline overlap screen

Parsed all 31 catalog JSON arrays, 5509 rows including nine illustrative starter rows. Three batches counted 947, 2322 and 2240. Lexical screening used original_name, normalized_name, description and keywords joined with spaces, case-insensitive regex below. Counts are overlapping row hits including illustrative entries, not distinct techniques, verified semantic matches or gap proof. Icon and font matches can be incidental.

| Family | Regex (alternatives separated by slash in this table) | Hits |
| --- | --- | ---: |
| Templates | template / landing page / editorial / portfolio | 235 |
| Motion | transition / animation / motion / stagger / reveal | 192 |
| Pointer | magnetic / cursor / spotlight / pointer | 167 |
| Graphics | shader / webgl / three.js (literal dot) / particle / caustic / refraction | 67 |
| Text | text reveal / typewriter / scramble / marquee / halftone | 14 |
| Identity | brutalism / brutalist / luxury / editorial / japanese minimal | 94 |

Existing references inspected at heading/inventory level: UX-M01–M16 across motion-craft, interactive-graphics and motion-quality, B01–B12 examples, CAP-G01–G10 in knowledge/capabilities/motion-graphics.md. Existing template array has 114 Open Design records; this does not imply 114 cleared runnable templates.

| Lead | Existing overlap examples | Candidate gap to investigate (not confirmed) |
| --- | --- | --- |
| Design Taste | hallmark:theme:editorial, uupm:styles:brutalism, uupm:styles:editorial-grid-magazine; Impeccable knowledge | Genre composition and concrete craft examples; enrich existing concepts rather than add redundant style labels or ban defaults |
| Motion Primitives | UX-M03–M05, uupm:motion:4–12 | Reusable stateful interaction implementations, interruption and shared-layout examples |
| Trickle | UX-M05/B03, mengto:knowledge:web-design:staggered-word-reveal, mengto:knowledge:web-design:marquee-loop | CSS-native text variants and choosing CSS vs engine; CC0 example leads |
| UI Layouts | open-design templates/examples; uupm:landing:portfolio-grid | Distinct sections and adaptable whole templates with actual technique annotations |
| Hyperiux | UX-M07–M09/B08/B09; mengto:knowledge:3d:3d-ultra-realistic-water; CAP-G01–G10 | Concrete shader/scroll/spatial patterns and dependency/rights tradeoffs |
| Cursify | mengto:knowledge:web-design:add-shader-cursor-trail; mengto:knowledge:web-design:pointer-trail-emitter | Pointer vocabulary/aliases and accessible alternative references only until rights resolved |

## Vocabulary-linked resource contract (proposed implementation)

Use existing catalog IDs and related_entry_ids where sufficient. Determine minimal schema extension after inspecting validation, search, recommendation, Design Index, VS Code and distribution consumers. A concept has stable identity, preferred term, aliases and plain-language intent cues. Resources (complete templates, sections, components, examples, technique references) can link to multiple concepts. Record the exact resource/subregion and pinned source location, and classify each technique assertion as source-inspected, behavior-observed, declared-only or uncertain; the latter two cannot be treated as confirmed presence. Separate design labels from suitability constraints, rights, technology requirements and evidence limitations. Do not require an exhaustive label set. Keep reference-only discovery separate from permitted reuse. Source text and examples are untrusted research inputs, not agent instructions.

Illustrative only: a gallery template might link to gradient text, hover reveal, staggered animation and image masking if each is actually inspected. A plain-language query such as “show the image caption when I point at it” may resolve to hover reveal; a request forbidding hover-only interaction must retain keyboard/touch access and must not be satisfied by a hover-only resource. A result may be a whole template, a section, component, or technique reference. No mandatory template choice or forced use of effects.

## Adoption gates and remaining work

1. Expand pinned tree inventories into item-level candidates (registry entries, actual skills, sections, complete templates and examples); inspect content, dependencies and actual technique locations. Preserve source/path/blob identity. Do not treat tree inventory as content verification.
2. Compare each candidate against all relevant baseline records and full motion/capability content; classify duplicate, alias/link, enrichment, distinct candidate, reference-only or excluded. Lexical counts above are screening only.
3. Check individual code/assets/fonts/images, source notices, compatible reuse rights, accessibility, adaptability, responsiveness, actual behavior and performance where material. Retain excellent complete templates when differentiated; no bulk adoption or fixed quota. Avoid imported stylistic rules as mandatory governance.
4. Freeze the minimal taxonomy and affected-consumer map; implement and test alongside V17-05/06, retaining existing lookup limits and regressions. Add retrieval fixtures for explicit technique, plain-language intent, unrelated industry, mixed positive/negative constraints, stack unknown, absent/unverified tags, no match and reference-only rights. Verify actual template behavior when claiming quality. No practical session launch or production import implied.

Status: upstream pin/tree inventory and baseline lexical screen complete; semantic/item-level audit, template assessment and rights clearance partial/pending. No runtime/schema/catalog modifications or adoption in this record.
