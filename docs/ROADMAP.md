# Praxis development roadmap

**Updated 31 December 2026.** This is direction, not permission to implement or publish. Requirements are in the [PRD](PRD.md).

| Horizon | State |
| --- | --- |
| **1.6.0** | Published 23 December 2026. [Record](releases/1.6.0.md) |
| **1.7** | Built and merged on `dev/v17-creative-toolbox`. **Not released.** [Draft notes](releases/1.7.0.md) |
| **After 1.7** | Simplify how the rules are read. More below |

### Left before 1.7 can be released

1. The design lookup in the real Cursor app. `/praxis` already works there (3.37.9, Windows).
2. The one-time GitHub `release` environment, set up by the owner. [Steps](RELEASING.md#owner-approval-from-v17).
3. The owner's approval to release. Then the version number, documentation switch, merge to `main` and tag, as in [Releasing](RELEASING.md).

The approval step has never run against live GitHub. The first real release is its first real use.

### After 1.7

- **Simpler rule reading.** Every agent in the [practical tests](V17-PRACTICAL-RESULTS.md) did the work, and none followed the prescribed reading order. An instruction nobody follows needs a redesign, not a louder voice. The owner chose to do this after 1.7.
- **A fair comparison.** We have good results with Praxis and no matched run without it. Until there is one, we can't say how much of the result is Praxis.
- **Deferred:** Review Parity and additional specialists. No commitment.

---

# Development record

What follows is the running log from 1.6 and 1.7, oldest first. Phrases like "current status", "CI pending" and "next" were true on the day they were written.

**Status recorded 25 December 2026:** [Praxis v1.6.0 published and verified](releases/1.6.0.md) on 23 December, AIPF v8.11, all seven GitHub-only distributions. 26 empirical sessions closed; G10 remains NOT MET as historical qualification evidence with owner-accepted residual risk. Release workflow passed and all nine assets verified. v1.5.0 retained for recovery. v1.7 Intelligent Autonomy is the next development horizon, not a published release.

Written 25 December 2026. This is planning direction, not an implementation, qualification or publication authorization. Approved requirements remain in [PRD](PRD.md); see the [detailed implementation plan](IMPLEMENTATION-PLAN-v1.6-v1.7.md), [R02 evidence ledger](R02-QUALIFICATION.md) and [release plan](RELEASE-PLAN.md).

| Horizon | Work | State |
| --- | --- | --- |
| Published v1.5.0 | Five specialist disciplines, shared repository quality, universal distribution | Released; preserve recovery anchor |
| Published v1.6.0 | Consolidated P2–P5, AIPF v8.11, motion, mobile, evidence and portable instructions | Released; exact tag and all nine assets verified |
| v1.6.0 final delta | Best Means, Knowledge Funnel, T1-first | Integrated in PR #44; positive practical evidence with findings |
| v1.6.0 release closure | R03–R08 and permanent release automation | Published; residual native/empirical limitations preserved; R09 isolated upgrade/recovery not asserted |
| v1.7 — Intelligent Autonomy | V17-01 release enforcement, V17-02 proportionate execution, V17-03 authority/evidence continuity, V17-04 context/failure integrity (#38), V17-05 constraints and matching (#40), V17-06 motion additions (#39), V17-07 design vocabulary and discovery | In development; planned work implemented on the development branch. Not ready to release (owner, 28 December 2026). See [completion status](V17-COMPLETION-STATUS.md) |
| Research | Review Parity, external capabilities and remaining P1 leads | Deferred; no adoption or new specialist implied |

Product intent: amplify model intelligence, creativity and execution under AIPF; establish competence, judgment and adaptability, not competitive superiority. Practical outcome, appropriate knowledge use, correctness, reliability, protected boundaries and proportionate resource cost are success criteria. No comparison arm is a release prerequisite unless separately required for a specific claim.

Pending PR disposition: #45 was the sole integrated release route; #34/#42–44 retain constituent historical evidence; #23 and #25–#33 are retained historical inputs, not independent merges; #35/#36 are isolated optional previews; #37 is non-mergeable orchestration evidence by policy. Preserve all branches/results until integrated coverage and owner disposition. #38/#40 remain open; #39 research only. See the detailed plan for closure rules.

V1.7 acceptance case: [actual application, not structural imitation](IMPLEMENTATION-PLAN-v1.6-v1.7.md#practical-acceptance-case--actual-application-not-structural-imitation-v17-0203-v17-01-where-consequential). Owner-reported retrospective self-audit is a diagnostic lead, not a qualified failure. Test ordinary multi-turn work, actual derivation and state/authority continuity, scoped continuation and genuine stops without reminders. No additional v1.6 scope.

## Intelligent Autonomy — v1.7

Less friction. Better judgment. Reliable execution. Meaningful governance.

Owner endorsed the theme and authorized isolated development. Start with V17-02 and V17-03 (route-aware delivery and continuity); proceed to V17-04, V17-01, V17-05 as evidence and dependency scope warrant. V17-06 remains research. V17-07 is owner-requested roadmap scope: audit and enrich the existing design knowledge and retrieval architecture, coordinated with V17-05; sequence implementation according to demonstrated gaps and dependencies, without interrupting V17-02/03. See [V17-07 details](IMPLEMENTATION-PLAN-v1.6-v1.7.md#v17-07--design-vocabulary-and-pattern-intelligence) and [practical validation](V17-PRACTICAL-VALIDATION.md). This is development sequencing, not authorization to change canonical AIPF or publish v1.7. Use [Releasing Praxis](RELEASING.md) for the next release. No reopening v1.6 empirical qualification.

V17-07 includes owner-approved vocabulary-linked resource discovery: connect inspected templates, sections, components and examples to shared design concepts and aliases through existing retrieval. See [source and gap register](../research/v17-design-vocabulary/SOURCE-AND-GAP-REGISTER.md). Research gates precede adoption.

**V17-07 progress (25 December 2026):** [Design Taste review](V17-DESIGN-TASTE-REVIEW.md) and [Trickle text-animation register](V17-TRICKLE-REVIEW.md) recorded; research in progress, no production imports. See [development continuation handoff](V17-CONTINUATION-HANDOFF.md) for current engineering and research sequence.

## 25 December 2026 — review-driven sequencing and constraint placement

Prioritize V17-05/#40 mixed-constraint correctness and decision-aware retrieval jointly with V17-07 before broad production enrichment; prototype evidence-backed metadata on existing records, then validate useful discovery and complete examples. Continue V17-02/03 entry integration independently when ready. Retain owner research priorities; no quota, indiscriminate ranking, automatic source import or new work package. See [review reconciliation](V17-REVIEW-RECONCILIATION.md) for evidence distinctions, revised sequence and limits. [Continuation handoff](V17-CONTINUATION-HANDOFF.md) reconciles next work; this is not blanket implementation authority.

**V17-05 increment 1 (25 December 2026):** focused mixed-clause parser correction and additive regression coverage submitted on the development branch; see [constraint correction](V17-CONSTRAINT-CORRECTION.md). Exact-head CI pending; #40 remains open for ambiguous fragments and unknown-stack behavior. No catalog expansion or release change.

**V17-05/07 knowledge reachability (25 December 2026):** owner emphasized meaningful discoverability across the full production inventory. [Audit and recovery increment](V17-KNOWLEDGE-REACHABILITY.md): 799/5,500 structurally eligible for ordinary recommendation, 242 Open Design block-scalar description defects (107 templates, 135 design-knowledge records), eight pinned source samples. Explicit mixed-clause CI passed. Shared extractor fixed and read-only recovery manifest prepared; production migration and decision-aware retrieval remain pending. Preserve historical catalog reproduction and existing lookup allowance.

**V17-05/07 recovery increment 2:** extractor CI passed on Linux/Windows; [description migration](V17-DESCRIPTION-MIGRATION.md) restores 18 of 242 affected records with individually pinned source evidence. Remaining 224. Historical catalog isolated with exact original bytes and unchanged frozen oracles; current retrieval behavior remains independently testable. Candidate CI pending, recommendation coverage unchanged.

**V17-05/07 migration CI reconciliation:** run 51786845322 had one stale portability assertion failure on both hosts; 319 of 320 Python tests passed per host, including historical benchmark replay and direct-search cases. Corrected portability test retains strict checks for both corpus variants; exact follow-up CI pending. No catalog or runtime mutation in this follow-up.

**V17-05/07 decision-aware retrieval increment 1:** migration portability CI passed (51787263373). [Decision-aware recommendation](V17-DECISION-AWARE-RETRIEVAL.md) adds optional agent-selected focus across all schema types using the existing ranker, direct/context CLI and specialist guidance. Source and suitability restrictions retained; ordinary frozen outputs remain the compatibility oracle. New candidate CI pending. Remaining 224 metadata repairs and vocabulary links continue separately.

**V17-05/07 continuation:** decision-focused retrieval and corrected literal argv passed CI 51793564659. Recovery increment 3 restores 45 further descriptions (63/242 cumulative; 179 remain), emphasizing design judgment, motion, immersive graphics and complete compositions. Catalog tree pin reconciled; new candidate CI pending. Next: continue source-backed recovery and validate evidence-backed vocabulary/relationship linking, without filename-only technique claims.

**V17-07 vocabulary pilot:** recovery increment 3 passed CI 51793981832. [Source-backed vocabulary pilot](V17-VOCABULARY-PILOT.md) enriches six existing examples with 30 phrases and seven directed links; original historical examples retained. Candidate CI pending. Description recovery remains 63/242; continue remaining 179 and expand template implementation evidence.

**V17-07 metadata recovery completion:** vocabulary pilot CI 51794959111 passed. All remaining 179 identified descriptions restored, cumulative 242/242 (107 templates, 135 design knowledge); exact description delta and historical corpus preserved. New candidate CI pending. Continue source-backed vocabulary, relationships, actual template inspection and reachability evaluation; not a claim of complete design knowledge quality.

**V17-07 exact-ID navigation:** completed description recovery introduced a legitimate sixth native financial-dashboard match; test correction committed separately. [Exact-ID reachability](V17-EXACT-ID-REACHABILITY.md) adds opt-in direct inspection of related IDs with unchanged evidence, rights, filters and lookup allowance. Exhaustive 5,500-record identity regression and CLI relationship tests added; candidate CI pending. Continue meaningful vocabulary discovery separately.

**V17-07 approved priority continuation:** exact-ID portability CI passed. Six more pinned examples enriched (12 cumulative, 56 phrases, 15 catalog links), including animated gradient text and advanced GPU graphics. Motion/capability card cross-references recorded in evidence manifest; not runtime-linked yet. Candidate CI pending; proceed with actual template inspection and discovery coverage.

**V17-07 interaction/composition increment 3:** prior CI 51798777234 passed. Seven further inspected examples, 32 phrases and six catalog links added (19/88/21 cumulative); 13 advisory card mappings. Candidate CI pending. Distinguish observed interaction from source claims. Actual template and runtime-visible advisory integration remain next.

**V17-07 increment 4:** prior CI 51892712616 passed. Existing 13 advisory mappings now exposed as 39 evidence-bound local card pointers in focused recommendation and exact-ID responses. No ranking or lookup budget change. Candidate CI pending; actual template indexing and broader discovery evaluation remain next.

**V17-07 template intelligence increment 1:** advisory integration passed CI 51893431005. Nine existing template recipes enriched from recipe plus corresponding pinned gallery evidence (33 phrases, nine gallery links). Runtime context discloses standalone implementation not verified. Candidate CI pending. Continue broader template/genre coverage and real interaction technique gaps.

**V17-07 template increment 2:** initial template CI 51894352334 passed. Eight additional recipe/gallery pairs enriched (17 templates/66 phrases/17 gallery links cumulatively); 30 runtime-mapped resources, 43 card pointers. Candidate CI pending. Next stratified coverage and true interaction technique gaps.

**V17-07 coverage baseline 1:** prior template CI 51895023868 passed. Audit all 5,500 production records, classify metadata of all 341 template/example records, retain 48 paired known-target and four open-gap queries. Independent direct-search baseline 47/48 typed top-five vs 44/48 unrestricted; Python parity and bounded focused diagnostics pending CI. See [coverage and prioritized gap queue](V17-DESIGN-COVERAGE.md). Prioritize true hidden-content reveal, masked glyph entrance, magnetic motion aliases and full portfolio/showcase evidence before further adoption.

**V17-07 P1 gap implementation:** coverage baseline CI 51898469972 passed. Three original dependency-free browser reference examples (caption disclosure, masked glyph entrance, magnetic control) added with local Chromium behavior evidence, plus five aliases for two existing motion presets. Current catalog 5,503; historical 5,500 retained. Candidate CI pending; see [P1 studies](V17-P1-INTERACTION-STUDIES.md). No release.

**V17-07 expressive reference increment:** P1 CI 51902280327 passed. Three additional original browser-checked studies: text scramble, pointer-origin reveal, gallery opening geometry. 5,506 records; historical 5,500 preserved. Candidate CI pending. See [expressive references](V17-EXPRESSIVE-REFERENCES.md).

**V17-07 art direction reference:** expressive studies CI 51907490426 passed. Owner-approved Atmospheric Botanical Editorial added as an optional first-party style; corrected gallery and modal color labels, no CSS change. Exact palette, composition and related working examples preserved. Current inventory 5,507. Candidate CI pending.

**V17-07 complete composition:** art direction CI 51909423329 passed. LUMEN original product showcase combines SVG product hero, live synchronized finish/glow preview, editorial narrative and optional modal geometry. One new catalog example, 5,508 records. Local Chromium checks passed; candidate CI pending. See [LUMEN showcase](V17-LUMEN-SHOWCASE.md).

**V17-07 OFFSET:** LUMEN CI 51910667162 exposed one broad focused-retrieval miss (retained); test scope reconciled explicitly. Original OFFSET creative portfolio adds scroll-linked decoration, project filtering and complete composition; local Chromium checks passed. One new example, 5,509 records. Candidate CI pending. See [OFFSET](V17-OFFSET-PORTFOLIO.md).

**OFFSET motion correction:** CI 51933100705 passed, but owner saw no motion. CSS-only ring playback with native pause, stronger scripted parallax and static preference notice; local rendered-frame and no-JS playback checks passed. Same catalog identity; candidate CI pending.

**Experiential motion judgment:** OFFSET correction CI 51935211679 passed; owner reported improved experience. UX-M01/M16 now distinguish implementation, perceptibility and experiential purpose. Conditional guidance only; no additional gate or lookup. Continue immersive graphics and cinematic storytelling with this distinction.

**V17-07 immersive composition:** experiential guidance CI 51936156347 passed. NOCTILUCA original procedural SVG landscape, sticky scroll-linked narrative and pointer lighting/manual controls added as one example (5,510 records). Local rendered-frame and control checks passed; candidate CI pending. See [NOCTILUCA](V17-NOCTILUCA.md).


**V17-07 current-field graphics:** NOCTILUCA CI 51936951714 passed both hosts; owner reported three desktop browsers. UNDERTOW original 2,400-particle and 44-ribbon study, native Canvas 2D, locally browser-checked, one new reference; 5,511 expected. See [UNDERTOW](V17-UNDERTOW.md). Candidate CI pending; no release.


**GPU graphics preparation:** UNDERTOW candidate CI 52187812087 passed both hosts and owner reported positive desktop testing in Chrome/Edge/Firefox. PRISM standalone WebGL shader draft created outside repository; Mesa software shader diagnostic passed; browser WebGL unavailable in local runner, static fallback verified. Actual browser testing pending before catalog adoption. See continuation handoff. Catalog remains 5,511.


**PRISM WebGL reference:** owner reports all quality modes work across desktop browsers; Firefox screenshot confirms active WebGL. Exact draft indexed as one original reference (5,512 expected). See [PRISM](V17-PRISM.md). Prior CI passed; candidate CI pending. No release.


**Organic shader preparation:** PRISM exact candidate CI 52193224716 passed both hosts. VESPER texture-free fBm/domain-warp atmosphere draft, Mesa rendered parameter diagnostics and browser fallback passed; actual browser WebGL pending before adoption. [Draft evidence](V17-VESPER-DRAFT.md). Catalog remains 5,512.


**VESPER adoption / reflective material preparation:** previous CI 52194803432 passed. Owner-reported VESPER browser success; exact source indexed (5,513 expected). [MERCURY draft](V17-MERCURY-DRAFT.md) adds reflective relief shading, Chrome/Bronze, diagnostics and fallback; browser testing pending. No release.


**MERCURY adoption:** VESPER candidate CI 52199360369 passed. Owner reported MERCURY desktop success at all quality settings; exact source indexed, 5,514 expected records. [Evidence](V17-MERCURY.md). Candidate CI pending.


**AURORA adoption / FORMA preparation:** MERCURY candidate CI 52205289634 passed; owner preferred WebGL typography after positive cross-browser quality testing. Exact AURORA source indexed (5,515 expected). [FORMA draft](V17-FORMA-DRAFT.md) introduces actual 3D geometry and camera with software diagnostic and static fallback checks; browser testing pending.


**FORMA adoption / NEBULA preparation:** AURORA candidate CI 52208063369 passed; owner reported FORMA desktop success at all quality settings. Exact FORMA source indexed (5,516 expected). [NEBULA draft](V17-NEBULA-DRAFT.md) introduces 48k vertex-shader particles and shape morphing; software diagnostic and static fallback passed; browser testing pending.


**NEBULA adoption / SOLSTICE preparation:** FORMA candidate CI 52210762129 passed; owner reported NEBULA desktop success at all quality settings and favorite so far. Exact NEBULA source indexed (5,517 expected). [SOLSTICE draft](V17-SOLSTICE-DRAFT.md) combines narrative, typography, atmosphere and shared particle world; illustrated fallback browser checks passed; integrated WebGL experience pending.


**SOLSTICE adoption:** NEBULA candidate CI 52216354137 passed; positive owner experience, exact SOLSTICE source indexed (5,518 expected). [Evidence](V17-SOLSTICE.md). Next comprehensive retrieval coverage reassessment; no release.


**P1 creative vocabulary:** previous candidate passed coverage and both CI hosts. 29 source-backed keyword appends, unchanged 5,518 records, exact parent comparison and holdout diagnostic. [Refinement](V17-CREATIVE-VOCABULARY-REFINEMENT.md). No ranker changes or release.


**P1 measured, still open:** 36/36 original creative queries in each retrieval scope; alternate focused 14/14. Mixed composition regressions prevent closure. Next bounded complementary discovery investigation. [Results](V17-CREATIVE-VOCABULARY-REFINEMENT.md).


**P1 complementary selection:** two measured trials confirmed relative cutoff regression; candidate retains primary references and adds evidence-backed complements only to empty slots in default focused creative shortlist. See [results](V17-COMPLEMENTARY-INTELLIGENCE.md). P1 open; no release.


**Complementary CI reconciliation:** runtime coverage matched trials; regression CI failed only on reviewed recommender source identity pin. Update exact test pin, retain frozen outputs and cases. Full-shortlist runtime work waits for green baseline.


**Full-shortlist diversification investigation:** read-only trial preserves primary and existing lexical clause coverage, requires a new clause and near-relevance; no runtime change. [Trial](V17-SHORTLIST-DIVERSIFICATION.md).


**Full-shortlist trial measured:** benchmark pin repair green; diversification recovered gallery but displaced complete portfolio reference, plus two individual shortlist changes. Trial retained, no runtime adoption. [Evidence](V17-SHORTLIST-DIVERSIFICATION.md). Next optional technology-path investigation; P1 open.


**Optional technology awareness:** AURORA native-only pinned derivative and evidence-bound path selection in focused motion/implementation requests; unchanged catalog inventory and original renderer. [Pilot](V17-OPTIONAL-TECHNOLOGY-AWARENESS.md). No release; candidate verification pending.


**Optional technology pilot measured:** coverage passed both native-only focuses and preserved 98 individual shortlists. Source-bound alternative, no global filter relaxation. [Results](V17-OPTIONAL-TECHNOLOGY-AWARENESS.md). Candidate CI tracked separately; next independent mixed-intent assessment.


**Mixed-intent assessment:** AURORA Native owner feedback reconciled; prior regression CI green. Frozen author-generated queries across creative, functional and constrained intents, three paired stages, read-only diagnostic. [Assessment](V17-MIXED-INTENT-ASSESSMENT.md). No runtime change or release.


**Mixed-intent results:** 23/28 illustrative knowledge groups vs 20/28 before refinement, 17/19 automated controls. Source review exposed incompatibilities beyond narrow controls; next P1 constraint correctness (technology requirements/families and scoped alternatives), then preservation-aware accessibility repair routing. [Evidence](V17-MIXED-INTENT-ASSESSMENT.md). No runtime change, release or agent evaluation.


**Technology constraint intelligence:** directional WebGL versions, four pinned source requirements and AURORA script-free alternative for JavaScript exclusion. No catalog count change. [Candidate](V17-TECHNOLOGY-CONSTRAINTS.md); frozen replay and CI pending.


**Technology evidence expansion:** initial 9507a7a green; replacement source conflicts motivate cohort review rather than per-example suppression. 35 source-bound records, no runtime/catalog entry changes. [Evidence](V17-TECHNOLOGY-CONSTRAINTS.md). Candidate validation pending.


**Preservation-aware accessibility:** 35-record technology cohort green, additional dependency gap retained. Focused correction distinguishes protected style nouns from active style requests, preserves ordinary routing. [Candidate](V17-ACCESSIBILITY-PRESERVATION.md). No release.


**Knowledge utility:** initial research-only practical role profiles and 12 frozen probes; revisit role loss in historical diversification without imposing quotas or modifying selection. [Investigation](V17-KNOWLEDGE-UTILITY.md).


**Knowledge utility measured:** 23 reviewed profiles and one alternate path; 10/11 role-bearing requests, nonvisual control passed. Portfolio guide missed; role loss detected in prior editorial swaps. Next explicit resource-form discovery; no runtime adoption. Preservation repair green.

**Explicit resource-form discovery:** agents can state the kind of resource wanted in the same focused lookup; no substitution, quota or default change. Missed editorial portfolio guide recovered. Word-form matching gap measured and left for a separate comparison. [Record](V17-RESOURCE-FORMS.md). Candidate CI pending; no release.


**v1.7 implementation complete on the development branch (28 December 2026):** all seven packages have their planned work; see [completion status](V17-COMPLETION-STATUS.md) for evidence, limits and open items, and the [work log](V17-WORK-LOG.md) for what changed and why. The owner has said v1.7 is not ready to release. No canonical AIPF change.


**Independent review and continuation:** `ac5d6bc` green on both regression hosts and coverage. Seven implemented packages do not imply release acceptance. P1 technology-specific disclosure, full live mixed/repair replay and practical-utility investigation (editorial-exhibition composition loss); final publication boundary remains open. [Review and candidate](V17-INDEPENDENT-REVIEW.md). No version, merge or release.


**Practical relevance investigation:** exact live runtime verified at d36c4ee; read-only phrase-level scoring experiment against the full live ranker. Preserve word matching and constraints. [Protocol](V17-PRACTICAL-RELEVANCE.md). No runtime adoption or release.


**Practical relevance:** phrase trial gains editorial/gallery but loses LUMEN in product inspection; not adopted. Next examine weak-match omission without replacement or forced quotas. [Evidence and protocol](V17-PRACTICAL-RELEVANCE.md). No runtime or release change.


**Practical validation transition:** phrase and weak-match omission trials not adopted; preserve current runtime and evidence. Candidate-only extracted resource preflight across six archives and VS Code stage on both CI hosts, without installing a host or consuming agent sessions. [Validation preparation](V17-PRACTICAL-VALIDATION.md). Actual installed-host evaluation and final publication hardening outstanding.


**Publication boundary:** packaged-resource preflight 3188e5e green across all seven resource roots on Linux/Windows. Scoped release guard revalidation after draft readback and before publication; offline late-change controls. [Candidate](V17-PUBLICATION-BOUNDARY.md). No release or owner environment changes; actual installed host and live release approval remain unqualified.


## AIPF v8.12 adoption (candidate)

Owner-authorized sequence: publication-boundary baseline 216fb27a2c46084aa42e36cd33aadf8b85913b62, tree 33ce0e699e75145e14b71725877248c0f9683ce3, green catalog run 52271293566 and release PR validation 52271293567 on both OS; candidate/publish skipped. No material baseline failures identified. Exact supplied DOCX SHA-256 ab0254a51dac238adc9c0fb567e21828afd0be8e20f0b76d1af334b9ae4567bf; generated Markdown ed01643faeb850a519e0ec043887417d118b39100af0f47c2f2c4b62b055cb56. Existing v8.11 projection was reproduced byte-for-byte with Pandoc before migration. The canonical source document is not edited; repository continues to distribute its verified projection, not the original DOCX. See [adoption impact and verification](V17-AIPF-812-ADOPTION.md). Installed-host empirical work remains held; no release/merge/version change. Prior evidence is retained at its proven scope, not promoted to v8.12 host qualification.


## 29 December 2026 — owner-approved Creative Toolbox and Vocabulary Intelligence extension (V17-07)

Owner accepts schedule impact; working sample acquisition and vocabulary enrichment must proceed concurrently. PV05 VESPER creative result strongly owner-endorsed, 35-minute allowance exceeded with subsequent explicit continuation; catalog lookup reportedly generic and unused, motion/graphics guides useful. Independent full-workspace/browser review remains pending. Preserve exact pre-extension candidate 1b05e7df9e67d7b134be2cc95d3077dc13f48ed6 on draft PR #46. Isolated branch dev/v17-creative-toolbox. See [implementation plan](V17-CREATIVE-TOOLBOX-PLAN.md) and [repository acquisition register](../research/v17-creative-toolbox/SOURCE-REGISTER.md). CT-01 inventory/second-pass audit and baseline; CT-02 item overlap/rights/vocabulary/frozen probes; CT-03 graphics samples+vocabulary; CT-04 motion/interaction samples+vocabulary; CT-05 complete experiences/components/templates+vocabulary; CT-06 retrieval reconciliation; CT-07 behavior/regressions; CT-08 packaging/independent review; CT-09 owner integration decision and remaining practical cases. Planning checkpoint only. No new runtime, imported samples, canonical changes, new sessions, version, merge or release. Existing open items and historical results retained.


## CT-01/02 research checkpoint

See [checkpoint](../research/v17-creative-toolbox/CT-01-02-CHECKPOINT.md) and [frozen probe inputs](../research/v17-creative-toolbox/CT-PROBES.json). Exact 5,518 production records parsed; 44 files, within-file unique. New source-level shadow/caustics/portal and motion evidence; existing MengTo implementation leads. Cross-file uniqueness, live baseline, rights clearance and sample integration pending. No runtime/release change.


## CT expanded acquisition queue — 29 December 2026

Owner approved expanded graphics, physics, geospatial, modeling, particle, audio and asset-workflow sources. [Pinned acquisition queue](../research/v17-creative-toolbox/EXPANDED-ACQUISITION-QUEUE.md) records 16 new/refreshed pins and preserves Three.js/Drei prior pins. SECTION and landscape catalog integrated; underwater host acquired but registration and browser/CI qualification outstanding. CT gates, earlier motion/experience queue and VESPER rights boundary unchanged. No release.


## CT browser evidence and first B/C samples — 29 December 2026

SECTION, landscape and underwater now have real browser evidence. CARVE (true solid cutting) and WAKE (particle trails) added; catalog 5,523. See [checkpoint](../research/v17-creative-toolbox/BROWSER-AND-BATCH-BC-CHECKPOINT.md). Next: three-geospatial atmosphere, after a rights check. No release, version or canonical AIPF change.


## Green Creative Toolbox handover

All four jobs passed at 82a9155 (run 52664920161), five software-rendered browser samples, 5523 records. See [handover and limitations](../research/v17-creative-toolbox/BROWSER-AND-BATCH-BC-CHECKPOINT.md). CARVE topology and WAKE semantics/lifecycle corrections pending; no release authority.


## Landscape adaptation integrated — 30 December 2026

The motion-optional landscape is registered, packaged and browser-checked beside the untouched original; catalog 5,524. See [record](../research/v17-creative-toolbox/LANDSCAPE-ADAPTATION.md). Next: atmospheric rendering, Drei Vanilla, Emil motion.


## Atmosphere sample added — 30 December 2026

ASCENT, a ground-to-space atmosphere with no data files; catalog 5,525. See [record](../research/v17-creative-toolbox/ASCENT-ATMOSPHERE.md). Next: Drei Vanilla, Emil motion.


## Doorway and glass samples added — 30 December 2026

DOORWAY, GLASSWORK and a one-command sample starter; catalog 5,527. See [record](../research/v17-creative-toolbox/DREI-DOORWAY-GLASSWORK.md). Next: not chosen yet. Emil motion is already being worked on separately, as the owner confirmed on 30 December 2026; do not start it again here.


## 3D object samples added — 30 December 2026

FILAMENT (an object built from numbers) and TRACE (one picture to an editable object); catalog 5,529 once combined with the doorway and glass samples. See [record](../research/v17-creative-toolbox/PROCEDURAL-AND-REFERENCE-OBJECTS.md).


## Audio samples added — 30 December 2026

TIDEBELL (generated music and landscape), DETENT (interface sounds) and PRESSING (reacts to a song or microphone), catalog 5,532 combined. See [record](../research/v17-creative-toolbox/AUDIO-REACTIVE.md).


## Typography and text animation samples — 30 December 2026

Phase 3: CADENCE, ELASTIC, SLIPSTREAM, MONOLITH and FOLIO; catalog 5,537 combined. See [record](../research/v17-creative-toolbox/TYPOGRAPHY-SAMPLES.md).


## Components and complete templates added — 30 December 2026

Four runnable templates (QUAY, TIDEHOUSE, LOUDFIELD, MARGIN) and two component kits (TACTILE, WORKING PARTS); catalog 5,543 combined. See [record](../research/v17-creative-toolbox/COMPONENTS-AND-TEMPLATES.md).


## Asset optimization sample added — 30 December 2026

TARE makes 3D files lighter for the size they are shown at, as a page, a module and a command line; catalog 5,544 combined. TRELLIS.2 and UniRig are written records only. See [record](../research/v17-creative-toolbox/ASSET-OPTIMIZATION.md).


## Physics and interactive environments added — 30 December 2026

HEFT, TETHER and ATRIUM; catalog 5,547 combined. See [record](../research/v17-creative-toolbox/PHYSICS-AND-ENVIRONMENTS.md).


## Motion and interaction samples added — 30 December 2026

HAWSER, RELAY, OVERTURE and REVERSAL, with shared motion code; catalog 5,551 combined. See [record](../research/v17-creative-toolbox/MOTION-INTERACTION.md). CT-04 is not closed until the parallel phase branches are combined and checked together.

## Environment samples added — 30 December 2026

CUMULUS (clouds), NAVE (light shafts), MELD (shapes that melt together) and SEACHANGE (one place becoming another); catalog 5,555 combined. See [record](../research/v17-creative-toolbox/ENVIRONMENTS.md).

## Immersive website template added — 30 December 2026

ADIT, a complete website that scrolls down through one 3D place; catalog 5,556 combined. See [record](../research/v17-creative-toolbox/COMPONENTS-AND-TEMPLATES.md).

## Star flight sample added — 30 December 2026

OUTBOUND, a scroll-driven flight from the night sky through 5,080 real stars to the galaxy; catalog 5,557 combined. See [record](../research/v17-creative-toolbox/OUTBOUND.md).
