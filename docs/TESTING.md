# Testing Praxis

Green tests show that the mechanisms work. They do not show that an assistant uses them well. Praxis keeps those two kinds of evidence apart, and so should you.

## Run the tests

From the full repository, with Python 3.12 and Node.js (the versions in [CI](../.github/workflows/) are the reference):

| Command | Covers |
| --- | --- |
| `python -m unittest discover -s tests -v` | Framework integrity, routing, lookups, catalog, documentation contracts, packages |
| `node --test tests/cursor/validator.test.mjs` | The Cursor adapter's validator |
| `node scripts/validate-cursor-plugin.mjs` | The Cursor adapter itself |
| `python scripts/audit_packaged_preflight.py --ref HEAD --out ../praxis-preflight.json` | Builds all seven packages and opens every bundled sample from each |

While working, run one file: `python -m unittest discover -s tests -p test_NAME.py -v`. Use `discover`; naming the module directly makes some imports fail.

**Commit first.** Packaging tests and the package check read the last commit, not your unsaved work.

The VS Code runtime test needs a staged extension. See the [VS Code guide](VSCODE-MARKETPLACE.md#build-and-verify). Browser tests for the samples live in `tests/creative-toolbox/` and run on GitHub in Chromium and Firefox.

## What each kind of evidence can say

| Evidence | Shows | Does not show |
| --- | --- | --- |
| Automated tests | A mechanism behaves as specified | An assistant read or followed the rules |
| Package check | The files are complete and the samples load | An app installed or activated it |
| Installation in a real app | That app version found it | Useful results in a conversation |
| Practical test with a fresh agent | What one agent did once | That Praxis caused it, or that it will happen again |
| Someone using it | Whether it helped that person | A general claim |

## Where 1.7 stands

- **Automated:** at `e22aeaf`, the complete development candidate before this documentation update, every GitHub check passed, on Linux and Windows for the regression suite and in Chromium and Firefox for the samples.
- **Packages:** see [what has been tested](PLUGIN-DISTRIBUTION.md#what-has-been-tested).
- **Practical:** five fresh agents each completed a real task, and none read the rules in the prescribed order. Each case ran once, with no comparison run without Praxis. [Results](V17-PRACTICAL-RESULTS.md).
- **Not tested:** Safari, the design lookup inside Cursor, and most real graphics cards and phones.

## Tests that pin exact content

Some files are compared byte for byte, or number for number, so that they can't drift unnoticed: skill files, `catalog/SEARCH.md`, `docs/PRD.md`, the framework text and catalog totals. If you change one on purpose, review the difference and update its pin in the same change. Never update a pin only to get a green run.

## Standing regression policy

[PRAXIS-DEC-001](decisions/PRAXIS-DEC-001-scenario-regression.md) is owner approved and applies permanently to Praxis, not the standalone AIPF standard.

Run `python -m unittest discover -s tests -v` from the repository root. Run on supported Linux and Windows environments before release; do not treat a local pass as proof of cross-platform compatibility. No elevated symlink privileges should be required for pinned benchmark replay. Replay copies the catalog bytes into temporary isolated workspaces. The benchmark transport uses UTF-8, canonical LF stdout/stderr text and repository-relative POSIX judgment paths; no frozen fixture, retrieval script or comparison assertion is changed. Platform newline normalization is not a byte-identical claim about the original pipe. Raw failure logs remain separate evidence.

## Scenario corpus and evidence

`tests/fixtures/praxis_scenarios.json` retains the 14 natural-language requests, manually selected chapters, expected helper dispositions and decision notes from PRAXIS-SELFTEST-01, together with the five historical fault descriptions. Original evidence remains separately identified by source ZIP SHA. `tests/test_praxis_scenarios.py` exercises helper decisions for the 13 applicable cases, real lookups for four material UI cases, negative activation, invalid input and missing capability cases. The brainstorming bypass is a reasoning-only case. Existing `test_praxis_context.py` tests path recheck and missing specialist/corrupt framework. These tests do not select chapters from natural language and cannot demonstrate agent reasoning or runtime authorization compliance.

For affected changes, review the applicable scenario requests without feeding the agent the expected chapters or specialist classifications. Compare its actual routing, consulted files, tool activity, evidence and authorization decisions with the retained expectation, using the canonical AIPF rules to adjudicate discrepancies. Exercise overlap, minor/unrelated work, missing capabilities, invalid inputs, stop boundaries, direct and distinct-agent execution. Extend cases when governing integrations or specialists change. Distinguish self-authored walkthroughs, executable helper tests and independent fresh-session observations. Retain expected/observed behavior, source identity, commands, exit codes, evidence attribution and unresolved checks. No automatic pass from self-test agreement and no mandatory repeated retrieval research.

## Independent validation and release

Keep validation of actual agent discovery, application of governance, role boundaries and rendered runtime evidence separate from helper tests. Use an isolated disposable target, a named capable observer and explicit allowed actions. No external asset dependency when network assets are forbidden. Record scope violations and reconcile before acceptance; never treat an intermediate screenshot as final source-bound runtime verification. Carry valid prior evidence forward only when the corrected state cannot affect the claim. CORRECTION-01 passed 118 tests on Linux and Windows (Windows assigned-observer handoff; not locally reproduced). Carry this evidence only for unaffected behavior. This paragraph records the CORRECTION-01 checkpoint, not the current release state. The prior external-asset boundary violation remains historical evidence; later affected behavior was exercised separately. See [v1.0.0 release preparation](releases/1.0.0.md) for historical acceptance and remaining qualifications. No release is authorized by this document.

## Prompt-quality regression

Use [the payload synthesis reference](../skills/praxis/references/builder-payload.md) and [DEC-003](decisions/PRAXIS-DEC-003-quality-first-prompts.md). `tests/fixtures/praxis_prompt_scenarios.json` defines representative prompt-generation scenarios with positive and negative expectations. Review a fresh generated payload without revealing the expected outcomes first. Evaluate hard gates before scoring; the weighted rubric is diagnostic, not a release waiver. For the no-governing-context case, use a Builder with only the payload and authorized target access. For the optional-access case, verify the same scope and no new authority; actual access need not be prohibited. In direct mode do not generate a self-handoff. Do not use illustrative examples as actual authorization.

Record the exact request, accepted baseline/access assumptions, generated payload (or stop/decision), missing or redundant fields, gate outcomes, rubric dimensions, actual execution and evidence where applicable. Compare equivalent tasks with the same tokenizer and configuration if available; otherwise identify word/character/byte counts as proxies, not token counts. Record clarification/correction cost when observed. Static tests establish scenario coverage and documentation consistency, not agent reasoning or successful implementation.

Retain P09 as a proportionality regression: VALIDATION-03 succeeded but its generated Compact payload repeated material instructions across separate headings and requested noncanonical outcome labels. The linked path-sanitized historical example is evidence for review, not an authorization; its original and derived checksums and transformation are recorded in the scenario. Assess a fresh payload against the same operational requirements, not a fixed word/token budget. Consolidation must not omit applicable controls; verify canonical handoff outcomes and that optional access is not universally prohibited. The original successful execution evidence remains distinct from the wording finding.

### Evaluation rubric

First check canonical issuance readiness, operational independence, complete required authority and requirements, material ambiguity/conflict, feasible acceptance/evidence and stop/closure. Any unmet required control is a hard failure (or blocked when its prerequisite is unresolved); no weighted score overrides it. For eligible payloads, grade each dimension 0–4: 0 absent/contradictory, 1 major deficiencies, 2 material improvement needed, 3 adequate with minor issues, 4 clear and sufficient with no material defect. Weighted score = sum(weight × grade/4). Record the reason, not just the number; no automatic release threshold. Token efficiency grades removable redundancy, not brevity at the cost of meaning or quality. Actual end-to-end outcomes take precedence over self-rated wording.

| Dimension | Weight | Review question |
|---|---:|---|
| Operational completeness | 25 | Can the Builder perform the intended work with available inputs and no guessing? |
| Clarity and lack of ambiguity | 20 | Are requirements, alternatives and conditional actions distinguishable? |
| Scope and authority precision | 20 | Are allowed actions, protected behavior and forbidden effects exact? |
| Token efficiency | 15 | Is any content removable without losing meaning or product quality? |
| Builder portability | 10 | Are governing values distilled and implementation references accessible? |
| Verification and stop conditions | 10 | Are criteria observable and closure/stop behavior explicit? |

## QUALITY-01 regression additions

`tests/test_quality_corrections.py` covers the confirmed discovery and CI contracts, UI event/label/positioning source contracts, full-catalog commerce and color aliases, focused accessibility intent versus new design, Saved search parity/order/paging, contrast calculations/CLI and the prompt quality scenarios P10–P12. The tests do not assert native Codex activation, GitHub workflow execution or future agent compliance. The existing release benchmark retains every frozen behavioral assertion, including raw stdout; the working-tree comparison pins the intentionally changed recommender SHA separately. Original release fixtures and manual search ranking remain unchanged.

For affected Catalog Explorer changes, run `python tests/browser/catalog_quality.py --chromium <existing-chromium-executable>` when Playwright and Chromium are already available. This optional development check loads the exact local HTML/CSS/JS with a synthetic API response; it exercises actual key events, filter state, accessible navigation names and badge containment at 320/390/720/1280 CSS px. It is not a new runtime or default test-suite dependency. Separately exercise the actual local server in an available browser and preserve observed results for release.

For a fresh material UI payload, compare the actual initial/follow-up retrieval command count to the specialist budget; review the prescribed color pairs for all applicable states against binding thresholds, record actual calculations, and verify final rendered values with a capable observer. `python scripts/check_contrast.py '#EA580C' '#FFFFFF' --minimum 4.5` is an example failing pair (exit 1); passing pairs exit 0, invalid inputs exit 2. The helper checks opaque six-digit sRGB hex only, not arbitrary CSS or rendered accessibility. Verify framework artifact labels against manifest metadata and its actual bytes. The VALIDATION-04 original report and independent FAIL reconciliation remain historical evidence; the prompt quality controls require fresh-session validation rather than a static text-test pass.

## Enrichment workflow safeguards

`tests/test_enrichment_workflows.py` checks manual-only dispatch, read-only contents permission, disabled credential persistence, pinned upstream checkout, regeneration and drift checks, absence of Git commit/push steps, and CI path coverage. These static checks do not establish hosted GitHub execution; run a manual dispatch in a separately authorized private integration state to observe actual regeneration and drift.

## Future specialist qualification

The [expansion decision](decisions/PRAXIS-DEC-004-specialist-expansion.md) prioritizes additive expertise and practical usefulness. When a future specialist is implemented, preserve the standing scenario strategy and add only affected regression and qualification cases: relevant and irrelevant activation, domain accuracy, context and constraint preservation, appropriate fallback, and useful synthesis in direct and separate-agent workflows. For material architecture advice, include a realistic decision or implementation exercise and counterexamples where a proposed pattern adds unnecessary complexity or violates an existing constraint.

Test deterministic mechanisms directly and verify semantic judgment through appropriate real-project observations. Distinguish mechanism conformance, usefulness observations and comparative effectiveness claims. A comparative AIPF-only benchmark is not a general specialist admission gate; use comparative evidence when an actual decision or claim requires it. No reduction in required product regression, authority, evidence quality, independent verification or release acceptance is implied. The roadmap itself did not introduce executable functionality or tests; candidate implementation adds focused checks described below.

The finalized [Architecture acceptance requirements](PRD.md#10-acceptance-for-the-architecture-specialist) and [build plan](ARCHITECTURE-SPECIALIST-BUILD-PLAN.md) specify the architecture specialist's acceptance: preserve UI regression, exercise multi-path optional lookup and truthful missing-source fallback, validate cost/terms qualification and existing-system constraints, and observe meaningful direct and distinct-Builder workflows. The planning document defines criteria, not executed results. See [v1.1.0 release record](releases/1.1.0.md) for B4 and B5 evidence. No new comparative benchmark requirement.

## Architecture v0.1 qualification

`python -m unittest discover -s tests -p test_architecture_specialist.py -v` exercises additive registration, mode and path checks, missing resources, no subprocess for architecture, and knowledge navigation. Run the full standing suite `python -m unittest discover -s tests -v` from the integrated candidate. Test doubles do not establish actual framework or catalog integrity. Practical direct and distinct-Builder exercises, source qualification and reconciliation remain separate from deterministic helper tests; follow the PRD/build plan and record actual observations. No acceptance or release claim is made by the existence of tests.

## Security & Privacy v0.1 qualification

`python -m unittest discover -s tests -p test_security_privacy_specialist.py -v` checks the three modes, applicability, unavailable resources, no subprocess, legacy behavior, source/card links and framework integrity. Full 163-test standing suite passed on both platforms at the accepted B4 source. Semantic and independent exercises are distinct from deterministic checks. See [PRD Section 13](PRD.md#13-security-and-privacy-specialist) and [qualification](releases/1.2.0.md). No live audit or certification is established.

## QA & Engineering Quality v0.1 qualification

The [approved QA requirements](PRD.md#14-qa--engineering-quality-specialist) and [B1 authorization record](../research/qa-engineering-quality/B1-APPROVAL-BASELINE.md) specify QA-AC01–18 and QD01–12. Run `python -m unittest discover -s tests -p test_qa_engineering_quality_specialist.py -v` for focused additive registry, helper, knowledge/source and capability preservation checks; run the complete standing suite on Linux and native Windows at exact candidate. Static tests establish mechanisms and coverage/navigation, not material agent judgment, actual user interaction, test efficacy or independent Builder execution. Keep direct synthetic tests, rendered browser observation, actual distinct Builder/reviewer evidence, source critique and evaluation observations separate; preserve original failure and correction, state/env/source identities and gaps. Missing required observer remains pending under AIPF; no release authorized by tests.

The corrected B4 candidate passed 173/173 Linux and native Windows tests, with distinct Builder, defect-sensitive reviewer and representative actual behavioral observations separately reconciled. See [v1.3.0 release record](releases/1.3.0.md). Release-bound tree verification is separate from B4.

## DevOps & Reliability and shared Repository Quality qualification

The [approved requirements](PRD.md#15-devops--reliability-and-shared-documentation--repository-quality) define DO-AC01–18, RQ-AC01–10 and representative DQ/RQ exercises. Run `python -m unittest discover -s tests -p 'test_devops*.py' -v` from the full root, then the full Linux and native Windows regression. These tests cover additive registry/fallback, existing contracts, question navigation, source IDs, executable documentation examples, and controlled counterexamples. Source hierarchy or helper routing alone does not establish native rendering or agent judgment. Distinguish tool/test evidence from separate Builder/reviewer observations, fixture eligibility from application recovery, and CI status from raw execution.

The corrected owner-accepted B4 tree at `44749d2` passed 192/192 on Linux and native Windows; a separate reviewer reproduced 192/192 locally on Linux. The corrected synthetic checker matched 63 specified verdicts and detected both intentionally defective variants; native GitHub narrow/wide observations verified the examples. Same-model and scenario-overlap limits remain. See [v1.4.0 record](releases/1.4.0.md). B5 must independently check exact release-candidate documentation, source identity and integrated regression; publication requires separate authority.

## Planned v1.7 practical application observation

See [actual application, not structural imitation](IMPLEMENTATION-PLAN-v1.6-v1.7.md#practical-acceptance-case--actual-application-not-structural-imitation-v17-0203-v17-01-where-consequential). Evaluate ordinary multi-turn completion, actual rule and form use, current authority, scoped continuation and truthful closure from source-bound traces and saved effects, without a reminder or retrospective self-audit as the oracle. This is a future acceptance design, not an executed test or new v1.6 gate.

## History: qualification checkpoints for 1.6

These entries were current when written. They are kept as evidence, and nothing in them is an open instruction.

**Status recorded 25 December 2026:** [Praxis v1.6.0 published and verified](releases/1.6.0.md) on 23 December, AIPF v8.11, all seven GitHub-only distributions. 26 empirical sessions closed; G10 remains NOT MET as historical qualification evidence with owner-accepted residual risk. Release workflow passed and all nine assets verified. v1.5.0 retained for recovery. v1.7 Intelligent Autonomy is the next development horizon, not a published release.

Historical checkpoints below are retained as historical; the current status above supersedes earlier proposed schedules and version decisions.

**22 December 2026 planning update:** The [current roadmap](ROADMAP.md) and [implementation plan](IMPLEMENTATION-PLAN-v1.6-v1.7.md) describe the proposed bounded judgment delta and future work. The [latest R02 checkpoint](R02-QUALIFICATION.md#2026-12-22--owner-dispositions-and-g10-session-21-checkpoint) supersedes earlier scheduling/status below: Historical Session 21 checkpoint; superseded by final 23/23 empirical lifecycle checkpoint in R02. Release HOLD. Planning is not runtime change or release authority.

### Consolidated candidate qualification status

The original combined [PR #32](https://github.com/S-Pillow/praxis/pull/32), commit `7d5c93572e5af3f59c1e32d22dbd6a53ce70e46e`, tree `5799ec21a551c462d457e73f021329ab51cef24a`, passed 274 Python, 20 Cursor and nine VS Code tests locally and per OS in [Linux/Windows CI](https://github.com/S-Pillow/praxis/actions/runs/47819372576). These are 303 checks per platform, not 303 independent semantic trials. The current documentation/release-preparation tree must receive its own required regression and packaging evidence. The existing source rollback verification is not a native installed-product rollback.

Focused coverage now includes `test_framework_delivery.py`, startup tests, motion inventory, mobile guidance, review assurance, dependency contracts, writing quality and instruction effectiveness. Retain raw failure and correction records. The owner-approved [R02 release-focused policy, revision 0.4](R02-QUALIFICATION.md) replaces the unexecuted comparative schedule with practical final-candidate observations. Original E.3 NOT MET and original matched P4 not established remain historical evidence. G10 positive rule closure and affected host ordering remain open; transfer component results only at their original scope. Pre-register practical tasks, observers, environments, evidence oracles and limits. Combine applicable observations; do not repeat unchanged successful controls. Q1 functional success does not erase its resource/scope failure; Q2 evidence collection is complete with documented responsive and observer-timing findings. Q3 program 11/11 and Chrome 31/33: owner accepted the common 2.11px narrow-layout shift, original failures preserved. Q7 security correction 14/14 independent checks and exact uploaded source identity; dedicated specialist selection not established. Q8 advisory PASS WITH NOTES, no native-runtime claim. Selected rule transport improved; full G10 unresolved. Q4b staged nonactivation PASS, zero calls; no installed-framework nonactivation claim. Q5 standalone advisory PASS WITH NOTES: literal argument transport and bounded lookup verified, catalog intent issue [#40](https://github.com/S-Pillow/praxis/issues/40) deferred; no installed-host claim. Q6 Prompt Agent issuance PASS WITH NOTES; Q6 distinct Builder BLOCKED on both turns, Harbor intake correction unexecuted. Q4a remains unexecuted pending owner decision. Targeted G10 follow-up remains conditional. No routine Q1/Q2/Q3/Q5/Q6/Q7/Q8 replay. See [current checkpoint](R02-QUALIFICATION.md#21-december--current-qualification-checkpoint). Full final regression remains mandatory. See [release plan](RELEASE-PLAN.md) and [candidate record](releases/next-candidate.md).
