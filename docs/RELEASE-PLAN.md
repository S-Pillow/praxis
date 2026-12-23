# Praxis — next release and plugin distribution plan

**Operational release entry:** [Releasing Praxis](RELEASING.md) is the permanent maintainer/assistant runbook for the approved tag-triggered workflow. Use it for current execution; retain this plan's historical evidence and acceptance boundaries. The manual operator procedure below remains fallback.

**23 December 2026 — current release freeze:** Praxis v1.6.0 / AIPF v8.11, seven GitHub-only packages, owner approved the documented empirical residual risk (G1/G3, G10, P4). 26 fresh empirical sessions consumed; no more. G10 remains NOT MET as an empirical result, not a retroactive pass. Runtime feature scope and canonical text frozen. Final CI, rights, packages, affected-host evidence, acceptance and publication remain outstanding. v1.5.0 remains the published recovery release; no v1.6.0 downloads are claimed yet.

Historical checkpoints below are retained as historical; the current status above supersedes earlier proposed schedules and version decisions.

Proposed consolidated v1.6 candidate: V16-01–03 (Best Means, decision-led specialist consultation, canonical T1-first synthesis) plus a narrowly scoped Part 1 navigation aid generated from the unchanged verified canonical projection. Three bounded practical sessions proposed (direct rule applicability, Prompt Agent planning and payload issuance, independent Builder execution). Preserve all previous adverse results; do not infer semantic compliance from static tests, successful outputs or locator inclusion. Version remains 1.5.0 until freeze approval. No publication authorization.

**Status: preparation only — December 7, 2026. Proposed product version: v1.6.0.** The owner requested documentation refresh and a plan for issuing the next release and all plugins. This plan does not itself approve a version, change governed requirements, authorize a merge/tag/publish, or establish product acceptance. Current source manifests remain at 1.5.0 until version selection. Latest published release is [v1.5.0](https://github.com/S-Pillow/praxis/releases/tag/v1.5.0) (AIPF v8.10.1); the combined development candidate incorporates AIPF v8.11.

**Current checkpoint (22 December 2026):** [R02 final empirical lifecycle checkpoint](R02-QUALIFICATION.md#2026-12-22--final-empirical-lifecycle-checkpoint-sessions-2223). 23/23 fresh empirical sessions consumed. U1/U2/U3 functional corrections, successive authorization and fresh-context recovery verified; G10 remains NOT MET because complete applicable-rule closure and remaining affected-host evidence are not established. Q4a OMITTED; Q6 distinct Builder BLOCKED without automatic retry; G6 PASS WITH ACCEPTED FINDINGS. Release HOLD; no automatic further empirical runs. Candidate runtime remains pinned; final version, exact-source CI, rights, package and native host verification, acceptance and publication remain separate.

## 1. Release intent and source of truth

Release one coherent Praxis product with all P2–P5 improvements and all seven existing distribution forms from one immutable accepted commit. Preserve the existing product and specialist identities; no mandatory runtime, scanner, model, orchestration service or new governance. A minor version, **1.6.0**, is proposed because the intended changes are additive capabilities and internal governance/delivery improvements. Check actual compatibility and migration before choosing it; a breaking public contract may require another version decision. Keep AIPF version 8.11 and specialist identities separate from the Praxis product version.

- Combined source: [draft PR #32](https://github.com/S-Pillow/praxis/pull/32), original head `7d5c93572e5af3f59c1e32d22dbd6a53ce70e46e`, tree `5799ec21a551c462d457e73f021329ab51cef24a`, 368 tracked files. Its component PRs #23, #25 and #31 are parents. Do not independently merge those PRs on top of the combined tree.
- Published v1.5.0 source: `7eb4d4d5d96301a13e10e21e77a68516ad04722f`; tag and assets remain the primary recovery anchor; retain v1.4.0 as the older anchor.
- Approved requirements remain in [PRD](PRD.md), the owner's consolidated implementation plan v0.4 and subsequent scoped decisions. The [candidate record](releases/next-candidate.md) reconciles status without rewriting historical requirements. Review P1 maintenance and deferred items; do not silently claim the entire roadmap closed.
- Qualification follows the owner-approved [release-focused R02 protocol revision 0.4](R02-QUALIFICATION.md), preserving G1–G10, approved product requirements and canonical AIPF. The former unexecuted experimental schedule is superseded; original observations and outcomes remain historical evidence.

## 2. Execution sequence and decision gates

| Unit | Deliverable and exit criterion | Authority / evidence |
|---|---|---|
| R01 Documentation | Refresh active product, usage, installation, architecture, testing, release and package-facing guides; create current candidate record and audit; preserve historical/canonical content. Verify relative links, real example commands, counts, meaning, packaging templates, rendered README/first use where material. | Current requested preparation; owner reviews intended changes. No release action. |
| R02 Evidence closure | Reconcile G1–G10 and practical P4 evidence under the approved revised R02 policy. Use practical application work for decision-changing new observations, carrying forward prior valid evidence; preserve negative controls and blocked findings. | Approved case/observer/host, task and tool/resource budget before empirical work. No substitute of static tests for behavior. |
| R03 Version and final documentation | Select version, compatibility policy, seven asset names, release wording and explicit Marketplace scope. Update the three source manifest versions together and generated template metadata, candidate record/notes and version-specific links. Preserve approved PRD; if requirements change, obtain explicit PRD revision approval. Freeze documentation, source and expected package inventory. | Owner version/scope acceptance. No publication. |
| R04 Candidate package and host qualification | Full required Linux and Windows CI on exact final candidate, verified deterministic six archives + VS Code stage, official candidate VSIX, checksum/identity verification, affected real-host reads/activation/nonactivation and removal/recovery. Reuse unaffected native evidence only with explicit dependency rationale; record version/host limitations. | Candidate-only build, authorized environment/tool access. Resolve blockers or obtain explicit bounded owner disposition where permissible; do not waive mandatory controls. |
| R05 Acceptance and integration | Review the final tree, qualification and rollback. Owner accepts exact candidate and authorizes main integration. Verify merge tree equals accepted tree, required checks and current `main`; retain input PRs as superseded by integration rather than merging them again. | Separate recorded acceptance and merge authority. Stop for drift or failed mandatory evidence. |
| R06 Tag and final build | After explicit tag/build authorization, create an immutable exact product tag on accepted integrated commit. Build all seven final packages using existing exact-tag packagers and official VSCE. Verify expected inventory and every digest; retain build provenance and final tag-bound tests. | Explicit tag/build authorization, not inferred from merge. No publish yet. |
| R07 Draft release | After upload authorization, create a GitHub draft bound to the exact tag, attach the nine files and release notes, independently download every draft asset and compare bytes/checksums; reconcile release identity and scope. | Upload is an external action. Verify authentication and destination before using any runner; no secret in logs. |
| R08 Publish and verify | Owner explicitly authorizes publication of verified draft. Publish once; verify actual non-draft/non-prerelease status, tag, asset IDs/names/sizes/digests, download bytes, visibility and installation links. Record actual publication receipt and communication. | Separate publish authority. A created tag/draft/green CI is not publication. |
| R09 Upgrade and recovery | Provide user installation/update/removal paths for each host; verify exact installed identity and no duplicate selection. Confirm previous release remains obtainable; observe scoped reinstall/rollback where required. | Host access/installation authority; separate optional public marketplace submission. |

R02–R04 can be prepared together, but evidence must bind the actual affected final source and artifact. If final documentation or metadata changes affect an observed route, retest that affected route. Full standing release regression is not optional. Stop on identity drift, unresolved governing authority, rights issues, missing mandatory evidence, failures or unapproved external effects. Do not automatically retune or issue additional releases.

## 3. Qualification remaining before acceptance

| Gate | Existing evidence to retain | Minimum remaining disposition |
|---|---|---|
| G1 / G3 selection, authority, reads and fallback | Prior actual scoped agent traces, CLI argument and retrieval tests | Observe affected real reader/runner, selection/nonactivation, stop and fallback, one initial plus one justified follow-up, no extra authority, distinct Builder completeness. |
| G2 integrity and contracts | Combined tree and exact package/rollback checks | Verify final exact source/manifest/registry/catalog identities, allowed effects, corrupt and mixed identity rejection, unaffected pins and package inventory. |
| G4 facts and writing | Original source and historical record preservation | Verify final document meaning, versioned links, claims, rendered presentation and safe first use. |
| G5 QA/SEC/ORC continuity | Prior scoped trial logs and source tests | Observe material guard/failure reason, corrected and legitimate behavior, evidence continuity and stale-state invalidation; accepted risk is not a fix. Preserve negative controls. |
| G6 / P2 motion | Original E.3 NOT MET; historical observations preserved | Absolute practical quality on expressive/interactive and stateful application tasks, actual browser/temporal/keyboard/touch/reduced-motion evidence, approved visual intent and no material correctness/accessibility defects. Revised policy is not a historical comparative pass. |
| G7 mobile and domain integration | 49 source records, conditional guides, focused regression and historical source limitations | Material scenario decision evidence and actual target-specific observations only when making actual device/AI/health/runtime claims. Do not introduce models, health data, permissions or dependency adoption just to package advisory guidance. |
| G8 rights | Dated references, catalog provenance, private source exclusion, unchanged notices | Confirm new distribution inventory and reference-only status, exclusions and applicable notices. No inferred rights for weights/assets/editors/private research. |
| P4 / instruction effectiveness | Static/CLI tests, PR25 compatibility, protected roles and budget | Practical comprehension, actual required reads, bounded retrieval, scope preservation, operationally complete portable payload, truthful verification and stop. Use existing evidence or targeted final-candidate probes. No comparative efficiency claim. |
| G10 / v8.11 | Exact projection, startup text, bounded delivery, native isolated Codex startup, functional recovery/Builder evidence with deviations | Actual independent integrated later-unit and context-loss recovery, current state/authority, required rule ranges before decisions and affected host reads; retain missing/truncated/mixed/stale/ended negative cases. Automatic compaction hooks are not mandatory; verified procedural reload is acceptable. |
| G9 / release | Original combined tree: 303 checks per OS, prior candidate package/native history, source-only inverse rollback | Required CI on accepted exact tree; final official VSIX, all seven package identities/checksums, relevant native discovery/reads/lookup/fallback/removal, published byte receipt, installed recovery where claimed. Source, staged, mocked, native and marketplace evidence are distinct. |

Use [R02 revision 0.4](R02-QUALIFICATION.md) for pre-registration: exact identities, task, tools, observer, scope, budget, expected/negative effects and every result including blocked. Combine practical probes and reuse valid evidence; 0–2 further sessions is a ceiling, not a quota. The original E.3 result remains NOT MET and the original matched P4 result is not established. No comparative superiority, universal accessibility/security, device compatibility or measured context-saving marketing claim without evidence. Record per-host limitations and owner dispositions without turning unresolved required gates into a pass.

## 4. Documentation and version freeze

Use [documentation inventory](DOCUMENTATION-AUDIT.md) for this pass. After approving the version:

1. Align `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` (plugin version) and `.cursor-plugin/plugin.json`. Generated OpenAI, Copilot, Agent Skill and VS Code adapters must use the existing version substitution; retain `ForgeForward.praxis`, plugin/skill names and supported host constraints. Do not manually edit a generated archive or install two copies.
2. Complete `README.md`, `PRAXIS.md`, `skills/README.md`, user/host guides, architecture, testing, changelog and release note for the approved version, with full feature and limitation coverage. Maintain the [PRD](PRD.md) and historical decision/acceptance evidence unchanged unless separately authorized. Record new delivery status in the release note. Keep the standalone AIPF product independent; this scope is Praxis's seven forms, not a separate AIPF plugin publication.
3. Update candidate/release labels, badges, commands, asset names and versioned links in a single reviewed pass. Use the release listing for unverified future availability; label intended tagged assets as such until publication. A release-bound source snapshot cannot truthfully contain its future upload receipt or self-hash. Put post-publication facts in actual GitHub release metadata and a later source-bound closure record; never retag to change a receipt. Keep older release/install links clearly labeled as recovery history.
4. Verify generated README/changelog/resource maps and actual manifest parity in all wrappers, exact relative resource paths and meaningful first-use flow; check desktop/narrow GitHub rendering and host-facing rendered documentation with an observer where material. Test copy/paste examples in a disposable environment with literal safe request arguments. Do not globally replace historical versions or weaken tests/pins.

## 5. Distribution inventory (proposed v1.6.0 names)

| Artifact | Host / intended installation | Specific evidence |
|---|---|---|
| `Praxis_Claude_v1.6.0.plugin` | Claude Desktop Code/Cowork; pinned local repository for Claude Code CLI | Root layout, plugin/marketplace parity, real resource access and removal in supported scope. CLI separately if claimed. |
| `Praxis_OpenAI_Plugin_v1.6.0.zip` | ChatGPT custom plugin import where allowed; synchronized Codex plugin where supported | Single discoverable skill, resource-only fallback, exact canonical prerequisites, actual runner or honest blocked lookup; synchronization/disable limitations. |
| `Praxis_Cursor_Plugin_v1.6.0.zip` | Cursor local This PC plugin | Root/manifest, actual lookup argv, selected skills, removal; cloud only if qualified. |
| `Praxis_Copilot_Plugin_v1.6.0.zip` | VS Code Copilot plugin from source (inner `praxis/`) | Correct layout, actual Agent mode/read/lookup; no Ask-mode runner assumption. |
| `Praxis_Copilot_Skill_v1.6.0.zip` | Full `praxis/` under supported Copilot skill directory | Separate discovery, explicit activation, restart/removal; do not infer from plugin success. |
| `Praxis_Agent_Skill_v1.6.0.zip` | Codex and other supported standalone Agent Skill discovery | Exact wrapper and resource root, complete required reads, no duplicate discovery. Host-specific capability caveats. |
| `Praxis_ForgeForward_v1.6.0.vsix` | VS Code desktop, Install from VSIX | Official VSCE provenance, exact payload, four native offline commands, cancel/failure, uninstall and AI skill separately. Not a Marketplace listing. |
| `DISTRIBUTION-IDENTITY.json` | Exact source manifest across distributions | Source commit/tree, version, framework hashes, raw source inventory. |
| `SHA256SUMS.txt` | Trusted expected checksums | Covers seven artifacts + identity (eight entries; excludes itself); compare all nine downloaded file bytes. |

One release containing nine assets (seven packages + two verification files). Do not substitute candidate ZIPs for final artifacts. Host versions and installation paths must be confirmed at time of actual qualification. No separate plugin release streams or marketplace listing implied. The VS Code extension contains one explicit-use skill and four read-only commands; do not promise a fifth command, server or automatic updater. No separate Codex startup plugin: the optional project-local producer is included in the same source.

## 6. Candidate build and final tag-bound runbook

Commands are illustrative for an authorized clean runner. Use new output directories outside the checkout; Python 3.12 and Node 22 as standing CI; record actual Git/VSCE/OS versions. Start with exact commit, not a moving branch. Do not change global settings. No tag, network tool acquisition, host install or upload is performed by this document.

**Candidate preparation** (before version release):

```bash
python -m unittest discover -s tests -v
node --test tests/cursor/validator.test.mjs
python scripts/package_distributions.py --ref HEAD --out ../praxis-candidate-stage
```

Use the `vscode-stage/` subdirectory for the runtime suite (`PRAXIS_TEST_STAGE` environment points to its absolute path). Verify every indexed checksum from the output root on Linux and Windows, compare deterministic rebuild bytes for the six archives and stage, ensure all identities match the exact candidate. Obtain approved official VSCE (previous release used 4.1.1); build candidate VSIX in stage with `package --no-dependencies --no-rewrite-relative-links`, verify with `scripts/package_vscode.py --ref <candidate-commit> --verify-vsix <candidate-vsix>`. Test official candidate artifact in isolated supported hosts. A staged or unsigned local-test VSIX is not an official artifact. The final CI suite includes tag-bound fixture tests; those are not release publication or native execution.

**Only after version, exact tree, integration and tag/build authorization**, use the approved tag (example assumes 1.6.0; tag must already exist and match accepted commit and manifests):

```bash
TAG=v1.6.0
python scripts/package_distributions.py --ref "$TAG" --release --out ../praxis-release-stage
cd ../praxis-release-stage/vscode-stage
npx --yes @vscode/vsce@4.1.1 package --no-dependencies --no-rewrite-relative-links --out ../../Praxis_ForgeForward_v1.6.0.vsix
```

The `npx` command may fetch tooling and requires approved network/tool access; use the verified pinned tool on an authorized runner. Return to the source checkout:

```bash
python scripts/package_vscode.py --ref "$TAG" --release --verify-vsix ../Praxis_ForgeForward_v1.6.0.vsix
python scripts/package_distributions.py --ref "$TAG" --release --vsix ../Praxis_ForgeForward_v1.6.0.vsix --out ../praxis-release-assets
```

Verify the final directory contains exactly the nine planned files, not `vscode-stage/`. Verify the eight checksum entries, identity/source parity and exact VSIX payload. Preserve official VSCE command/version/output provenance separately. No manifest rewrite inside artifacts. Verify final tag commit/tree, package state and artifact identities; compare rebuilt archives if necessary and preserve a release receipt with actual hash/size for each output. Do not count mocked runtime tests as native installation or checksum as publisher signature.

**Draft upload and publish:** use authorized GitHub CLI/API and exact `S-Pillow/praxis` repository, verify authentication and tag first. Create draft using the approved tag/notes, attach only the nine verified files. Read back draft ID/status/assets; download from GitHub into a fresh directory and compare all nine to trusted locally verified bytes. Stop for missing or mismatched assets. Obtain explicit publication authorization, publish that same draft, re-read status and tag, repeat download/verification (including anonymous access only if actually authorized/claimed). Record exact release ID, published timestamp, tag SHA/tree, asset identifiers, names, sizes, SHA-256, actual methods, observer and limitations; update actual release note/closure and installation references without rewriting tag or historical release. No self-hash in source. If publication fails or is partial, stop and reconcile actual state before retry.

## 7. Upgrade, recovery and marketplace boundaries

Current v1.5.0 stays available until the new release and after it for recovery. Back up installed identity, scope and any project-local configuration; verify checksums. Install the approved new artifact into an isolated profile/workspace, select Praxis, check actual framework version and complete resources before work, then verify nonactivation for unrelated tasks and bounded lookup/fallback. Use one installation per host/scope. Replace only the authorized old installation through the same host manager; remove old local directory only after checking identity. Do not overwrite project AGENTS/config or silently install global hooks; the optional Codex startup stage uses a new directory. Test remove/restart if discovery is cached. On failed migration disable/remove the exact new instance, restore verified v1.5.0 and previous local settings, confirm old resource identity and behavior. Keep existing published tags/assets immutable; if a published defect occurs, assess and authorize corrective release/advisory instead of retagging.

GitHub distribution is the proposed publication channel for all seven packages. Claude, Cursor, ChatGPT and VS Code public directories/marketplaces, publisher accounts, listings, terms, verification or submissions require separate explicit decisions and current official host requirements. No automatic Marketplace submission or standalone AIPF release. If authorized later, reuse the verified versioned artifacts and separately verify listing identity, availability, update and rollback behavior.

## 8. Immediate decisions and stop

Proceed with documentation/qualification preparation; propose 1.6.0, GitHub-only initial release, all seven forms together, explicit acceptance and publication gates, preservation of v1.5.0. Owner decision before version freeze: confirm version and distribution scope, and approve the bounded remaining empirical qualification resources; do not request repeated manual runs for evidence already valid. Actual affected native host/official VSCE access and required practical evidence are outstanding. No release date or guarantee is asserted. Report genuine blockers and the smallest decision-changing next observation. No main merge, tag, upload, installation or publication authorized by this plan.
