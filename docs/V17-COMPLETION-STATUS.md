# v1.7 completion status

**Not ready to release (owner, 28 December 2026).** v1.7 stays in development. Do not prepare a version, merge, tag or release until the owner says so.

For what was changed and why, see the [work log](V17-WORK-LOG.md).

28 December 2026. Start here. This replaces the open-work lists in earlier v1.7 notes; those remain as history.

The acceptance question for v1.7 is whether Praxis works as described. It is an assistant to the agent's judgment, for all software work, not a UI tool or a contest.

| Package | State | Where |
| --- | --- | --- |
| V17-01 Release enforcement | Implemented. Publishing needs the owner's approval of the exact candidate; every tested denial wrote nothing. **Needs one owner setup step before any future release.** | [Releasing](RELEASING.md#owner-approval-from-v17) |
| V17-02 Proportionate execution | Implemented. Staged reading is in the entry skill. Reusing text still in context cuts a direct route from 13 pages to 9 without losing a rule. Compact and Managed examples added. | [Delivery](FRAMEWORK-DELIVERY.md), [examples](../skills/praxis/references/continuity.md) |
| V17-03 Authority and evidence continuity | Implemented as worked examples: resume, scoped blockers, truthful completion, staged Builder access. | [Examples](../skills/praxis/references/continuity.md) |
| V17-04 Failure containment (#38) | Implemented. Four executable examples reproduce each failure against a real database or file and show one containment. Linked from nine existing cards. No canonical AIPF change. | [Examples](../knowledge/engineering-examples/OPERATION-INTEGRITY.md) |
| V17-05 Mixed constraints and matching (#40) | Implemented. | [Record](V17-WORD-FORMS-AND-CONSTRAINTS.md) |
| V17-06 Motion gap research (#39) | Research was already complete. Its three small recommended additions are in UX-M02, UX-M05 and UX-M16, in original wording. | [Source register](../knowledge/capabilities/SOURCES.md#mot-02-supplementary-source) |
| V17-07 Design vocabulary and discovery | Implemented to its acceptance scope: vocabulary, examples, resource forms, practical roles, guide dependency evidence. | [Record](V17-RESOURCE-FORMS.md) |

## Dispositions

- **Full-shortlist swapping:** the trial remains unadopted. Practical-utility investigation OPEN: architectural-archive now retrieves the guide, OFFSET and Expanding Gallery; the separate original editorial-exhibition request lost OFFSET across all three focuses after word-form matching. Retain the improved matching; do not automatically swap or force a role quota.
- **Reusable source versus reference-only:** each focused result already carries source rights, form evidence and any reviewed role. No separate field was added.
- **Remaining source inventories** (Trickle, Motion Primitives, UI Layouts, Hyperiux, Cursify): not continued. The plan says finishing inventories is not an objective, and no current gap needs them.
- **Museum and craft-showroom requests** still miss some hoped-for references. Retained as known limits.

## Verified

Original local evidence: Linux 445 Python tests (1 skipped), 20 Cursor, 9 VS Code; repeat package builds byte-identical; unpacked Claude plugin lookup/staged delivery tested. Independent GitHub verification for `ac5d6bc`: all three workflows passed, four regression jobs on Linux/Windows each ran 445 Python tests (444 pass, 1 skip), 20 Cursor, 9 VS Code. PR trial merge tree identical; candidate/publish jobs skipped. Full live word-form evidence: 97/98 original targets, 91/98 mechanical variants, 25/28 mixed-intent groups, 12/13 explicit-form targets. See [review](V17-INDEPENDENT-REVIEW.md).

## Not verified

- The original local-only verification limit has been resolved for exact tree `7c271942069b7f2b6353d29a0dcd193f2641d7a7`; both regression hosts and release PR validation passed, plus live coverage. See [independent review](V17-INDEPENDENT-REVIEW.md). The changed candidate requires its own CI.
- The release approval against live GitHub. It is tested with a disposable repository and simulated responses.
- Use inside an installed host application. The [practical cases](V17-PRACTICAL-VALIDATION.md) are prepared, not run.

## Open items, none of them a release request

1. Preserve the verified ac5d6bc baseline. Validate the scoped technology-disclosure and form-only repair candidate and full live-runtime replay.
2. Investigate practical usefulness across mixed requests, including the lost editorial composition; do not optimize only aggregate hit counts.
3. Harden the final publication boundary and qualify the live release approval before any release; owner-only environment setup remains required.
4. Installed-host validation remains outstanding; review #38, #39 and #40 individually, not automatic closure.
5. Version, merge and release wait for the owner. Manifests still say 1.6.0.

Outside v1.7 by earlier decision: Review Parity, Marketplace publication, new specialists, canonical AIPF changes.


## Review reconciliation

All seven packages have implementation work, not blanket final acceptance. See [independent review](V17-INDEPENDENT-REVIEW.md) for residual constraints, the original editorial-exhibition regression, and release-boundary limitations. The historical accessibility replay was skipped on changed relations; the new live-runtime diagnostic executes the original cases without disabling word credit. No release authorization.


## Candidate verification and practical relevance continuation

Exact d36c4ee coverage 52267936920 passed: full live runtime 25/28 groups, 19/19 controls, 13/13 preservation, 5/5 form-only, zero invariant issues and no unexpected selection changes against ac5d6bc. Word credit 0.5 retained, 97/98 original and 91/98 mechanically altered targets, 12/13 explicit-form targets; 12/12 technology checks. Catalog validation 52267945886 passed both hosts. Release PR validation state at capture: completed/success. Exact log summaries preserved in V17-LIVE-RUNTIME-EVIDENCE.json. No release authorization.
Practical relevance investigation now proceeds separately, see V17-PRACTICAL-RELEVANCE.md. No production ranking change.


## Practical relevance disposition and next validation layer

Phrase and omission trials completed and not adopted; known tradeoffs retained in V17-PRACTICAL-RELEVANCE.md. Production selection unchanged. Further lexical tuning deferred pending practical evidence. Candidate packaged-resource preflight now covers all six archives and VS Code stage, separate from actual installed-host/model validation. No release authorization. Previous workflow state at capture: Praxis release completed/success; Catalog validation completed/success; V17 weak-match omission investigation completed/success.


## Packaged-resource preflight outcome

Exact 3188e5e tree 87ede6a707da22c27be60077a0acf92f48bf60ed: run 52270603042 passed Windows job 161646374714 and Ubuntu job 161646375137. All seven resource roots passed on each OS, 600 checksum entries per OS, 61 subprocess calls per root (427 per OS). All six archive hashes and the VS Code stage identity hash matched across hosts. Exact summaries and artifact provenance in V17-PACKAGED-PREFLIGHT-EVIDENCE.json. Candidate manifests 1.6.0, framework 8.11, catalog 5518. These are extracted-package CLI observations only; not an installed host, official VSIX installation, model-visible transport or agent execution. No session allowance consumed. Previous regression workflow state at capture: Catalog validation completed/success; Praxis release completed/success; V17 packaged resource preflight completed/success.

Publication-boundary hardening candidate: revalidate approved candidate, source and tag, protected environment, current main, first remote run attempt, unchanged approval and draft identity after download before publishing; late denial leaves draft for owner reconciliation. Offline fixture tests only; live approval and installed-host validation remain open. See [publication boundary](V17-PUBLICATION-BOUNDARY.md). No release authorization.


## AIPF v8.12 adoption (candidate)

Owner-authorized sequence: publication-boundary baseline 216fb27a2c46084aa42e36cd33aadf8b85913b62, tree 33ce0e699e75145e14b71725877248c0f9683ce3, green catalog run 52271293566 and release PR validation 52271293567 on both OS; candidate/publish skipped. No material baseline failures identified. Exact supplied DOCX SHA-256 ab0254a51dac238adc9c0fb567e21828afd0be8e20f0b76d1af334b9ae4567bf; generated Markdown ed01643faeb850a519e0ec043887417d118b39100af0f47c2f2c4b62b055cb56. Existing v8.11 projection was reproduced byte-for-byte with Pandoc before migration. The canonical source document is not edited; repository continues to distribute its verified projection, not the original DOCX. See [adoption impact and verification](V17-AIPF-812-ADOPTION.md). Installed-host empirical work remains held; no release/merge/version change. Prior evidence is retained at its proven scope, not promoted to v8.12 host qualification.


## 29 December 2026 — practical evidence and owner-approved extension

This addendum supersedes earlier statements that no practical cases ran, without promoting historical evidence to blanket qualification. Exact candidate 1b05e7df9e67d7b134be2cc95d3077dc13f48ed6 remains frozen on PR #46. PV01/PV02 functional successes with governance/evidence caveats; PV03 closed accepted unit with notes; PV04 recovery objective PASS, final workspace unchanged, reported sequencing deviation; PV05 strong preliminary creative outcome and owner endorsement, time allowance exceeded then continuation authorized, full workspace/verifier/browser independent review pending. See PR comments 8178340226 and 8179990460. V17-07 original scope implemented; owner now extends it to sample-first Creative Toolbox and concurrent vocabulary intelligence. [Plan](V17-CREATIVE-TOOLBOX-PLAN.md), [source register](../research/v17-creative-toolbox/SOURCE-REGISTER.md). Isolated branch dev/v17-creative-toolbox; CT-01/02 next, CT-03–09 pending. No source sample imports or new tests at planning checkpoint; remaining PV06–10 deferred until integration review and explicit allowances. Preserve other release blockers, original candidate evidence and v1.6 closure. No release authority.


## CT-01/02 research checkpoint

See [checkpoint](../research/v17-creative-toolbox/CT-01-02-CHECKPOINT.md) and [frozen probe inputs](../research/v17-creative-toolbox/CT-PROBES.json). Exact 5,518 production records parsed; 44 files, within-file unique. New source-level shadow/caustics/portal and motion evidence; existing MengTo implementation leads. Cross-file uniqueness, live baseline, rights clearance and sample integration pending. No runtime/release change.


## CT acquisition expansion and implementation checkpoint

[Expanded queue](../research/v17-creative-toolbox/EXPANDED-ACQUISITION-QUEUE.md) owner approved. At aeb5a720, 5,520 registered records; SECTION/landscape integrated, underwater module and host present but not catalog integrated. Run 52643011587 retrieval success; both platform regressions failed, reconciliation pending. No browser acceptance, full package qualification or release readiness claimed. VESPER private rights boundary and PV06–10 hold retained. CT-03 in progress, CT-04–09 not closed.


## CT browser evidence and first B/C samples

This supersedes the earlier "5,520 records, regressions failing, no browser acceptance" checkpoint. Run 52648682262 passed at bd8bf5bb. Five toolbox samples have now been exercised in software-rendered Chromium; real GPU, other browsers, phones and screen readers remain untested. Details: [checkpoint](../research/v17-creative-toolbox/BROWSER-AND-BATCH-BC-CHECKPOINT.md). CT-03 is still in progress, CT-04–09 are open, and v1.7 is not ready to release.


## Green Creative Toolbox handover

All four jobs passed at 82a9155 (run 52664920161), five software-rendered browser samples, 5523 records. See [handover and limitations](../research/v17-creative-toolbox/BROWSER-AND-BATCH-BC-CHECKPOINT.md). CARVE topology and WAKE semantics/lifecycle corrections pending; no release authority.


## Landscape adaptation integrated

Catalog 5,524. Details and limits: [record](../research/v17-creative-toolbox/LANDSCAPE-ADAPTATION.md). CT-03 is still in progress and v1.7 is not ready to release.


## Atmosphere sample added

Catalog 5,525. Rights, limits and findings: [record](../research/v17-creative-toolbox/ASCENT-ATMOSPHERE.md). CT-03 is still in progress and v1.7 is not ready to release.


## Doorway and glass samples added

Catalog 5,527. Rights, limits and findings: [record](../research/v17-creative-toolbox/DREI-DOORWAY-GLASSWORK.md). CT-03 is still in progress and v1.7 is not ready to release.


## 3D object samples added

Catalog 5,529 once combined with the doorway and glass samples. Sources, limits and findings: [record](../research/v17-creative-toolbox/PROCEDURAL-AND-REFERENCE-OBJECTS.md). v1.7 is not ready to release.


## Audio samples added

Catalog 5,532 combined. Rights, limits and findings: [record](../research/v17-creative-toolbox/AUDIO-REACTIVE.md). Sound has been measured but not listened to. v1.7 is not ready to release.


## Typography samples added

Five records, catalog 5,537 combined. Rights, limits and the typography lookup gap: [record](../research/v17-creative-toolbox/TYPOGRAPHY-SAMPLES.md). Owner review pending; v1.7 is not ready to release.


## Components and complete templates added

Catalog 5,543 combined. Sources, findings and limits: [record](../research/v17-creative-toolbox/COMPONENTS-AND-TEMPLATES.md). v1.7 is not ready to release.


## Asset optimization sample added

Catalog 5,544 combined. Sources, measurements and limits: [record](../research/v17-creative-toolbox/ASSET-OPTIMIZATION.md). v1.7 is not ready to release.


## Physics and interactive environments added

Catalog 5,547 combined. Sources, checks and limits: [record](../research/v17-creative-toolbox/PHYSICS-AND-ENVIRONMENTS.md). v1.7 is not ready to release.


## Motion and interaction samples added — 30 December 2026

HAWSER, RELAY, OVERTURE and REVERSAL, with shared motion code; catalog 5,551 combined. See [record](../research/v17-creative-toolbox/MOTION-INTERACTION.md). CT-04 is not closed until the parallel phase branches are combined and checked together.

## Environment samples added

Catalog 5,555 combined. Rights, limits and findings: [record](../research/v17-creative-toolbox/ENVIRONMENTS.md). v1.7 is not ready to release.

## Immersive website template added

Catalog 5,556 combined. Limits: [record](../research/v17-creative-toolbox/COMPONENTS-AND-TEMPLATES.md). Owner review pending; v1.7 is not ready to release.

## Star flight sample added

Catalog 5,557 combined. Star data terms and limits: [record](../research/v17-creative-toolbox/OUTBOUND.md). Owner review pending; v1.7 is not ready to release.

## Practical cases PV06 to PV10 run

All five ran once on 31 December 2026 and did the work asked for. None followed the Praxis reading order, and the lookup did not help either design. Not an installed host. This replaces the hold on PV06 to PV10 recorded above. [Results and limits](V17-PRACTICAL-RESULTS.md). v1.7 is not ready to release.
