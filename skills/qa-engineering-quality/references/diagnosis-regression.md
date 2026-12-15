# Diagnosis and regression

Original conditional QA guidance. Examples below are illustrative, not executed qualification. Source IDs resolve via [SOURCES](../SOURCES.md); use current official evidence for material volatile facts. AIPF and approved requirements govern.

## QA-D19 — How do I find the actual cause?

**Applicability / context:** Observed failure with uncertain code, test, data, environment or dependency cause.

**Decision and alternatives:** Freeze exact source/config/fixture, reproduce failing assertion and reduce stimulus without losing cause. Form competing falsifiable explanations and choose one discriminating observation (trace, controlled input, known-good environment). Honor diagnostic breakpoint under AIPF, no speculative multi-fix. If reproduction unavailable, report unknown. For material findings that survive a correction or interruption, see [QA-D38](#qa-d38--how-do-i-preserve-finding-and-evidence-continuity).

**Counterexample:** Changing app code when fixture uses stale schema makes tests pass for wrong reason.

**Observable verification:** Record failing output and actual cause evidence, compare one changed variable; distinguish hypothesis from confirmed cause. Verify minimal correction and unaffected behavior.

**Sources and limits:** QA-S03, QA-S32. Reference-only observations; no upstream runtime, benchmark or blanket rights claim. See source register.

## QA-D20 — When is candidate comparison meaningful?

**Applicability / context:** A regression or improvement claim changes a decision; no obligatory paired experiment for every test.

**Decision and alternatives:** Pin baseline and candidate plus relevant dependencies/config, scenario/seed, data, runtime, oracle and environment. Test absolute criterion independently. Normalize only incidental IDs/time if irrelevant and retain raw values. Classify regression, improvement, equivalent valid/invalid, approved intended difference or incomparable; no baseline equality waiver.

**Counterexample:** Both implementations drop explicit zero, so identical output is equivalent invalid.

**Observable verification:** Show original intended failure and corrected pass, protected behavior, parity or why not comparable. Different fixture/versions may invalidate relative claim; no claim beyond observed tests.

**Sources and limits:** QA-S03, QA-S09. Reference-only observations; no upstream runtime, benchmark or blanket rights claim. See source register.

## QA-D21 — What evidence establishes a correction?

**Applicability / context:** Material defect and accepted expected behavior; target-controlled execution separately authorized.

**Decision and alternatives:** Retain original source/fixture/raw failure, specific cause and smallest complete correction. Use same meaningful oracle, rerun relevant negative and positive plus preserved path, then required full suite. No weakened test, changed expectation or hidden skipped case. Reuse unaffected prior evidence only with identity/scope justification. For material findings that survive a correction or interruption, see [QA-D38](#qa-d38--how-do-i-preserve-finding-and-evidence-continuity).

**Counterexample:** Baseline test fails from import error; later fix installs dependency, not behavior.

**Observable verification:** Ensure baseline fails for intended reason, correction passes same assertion and unaffected invariant. If not feasible, report exact gap; preserve original report and corrected identity.

**Sources and limits:** QA-S03, QA-S25, QA-S33. Reference-only observations; no upstream runtime, benchmark or blanket rights claim. See source register.


## QA-D38 — How do I preserve finding and evidence continuity?

**Applicability / context:** A material finding, correction, or acceptance claim spans revisions, review rounds, handoffs or interruption. Skip when existing evidence suffices for the final state; no extra review for a harmless unrelated edit.

**Decision and alternatives:** Use the existing Project Control Record and evidence records, not a new ledger. Reference each material finding by the intended criterion, affected target/fixture, triggering input or condition, source identity and observed effect. Keep the original evidence and counterevidence. A renamed file, moved assertion or missing report line is not resolution: correlate by behavior and scope, and keep uncertain matches separate. Distinguish a verified correction, refuted suspicion, unresolved defect and owner-approved residual risk. Risk acceptance does not establish corrected behavior or waive a hard prerequisite.

After a change compare the final source, configuration, relevant dependencies and acceptance criteria to the last verified state. Recheck affected claims with a meaningful current oracle; carry unaffected evidence forward only with a dependency rationale and retain standing required gates. Preserve actual failures even if a later run is green. A mock that bypasses the actual decision point cannot prove the route's behavior; a test failing at setup cannot demonstrate the intended defect. See QA-D20/21 and QA-D32–34.

If repeated repairs are foreseeable, an explicitly authorized cumulative correction ceiling may be useful. Retain attempts, elapsed start and applicable measured allowance across resets and handoffs; do not invent a universal round count or new allowance type. Remaining capacity is not permission to keep trying. Apply the canonical diagnostic breakpoint: after materially unsuccessful same-family attempts, identify a falsifiable cause and the next discriminating authorized observation rather than speculative edits. Without a numeric limit, a well-supported one-step correction needs no additional review machinery.

On interruption, re-establish actual root, source/configuration, checkpoint revision and guard, active authority, remaining limits, unresolved findings and required observations before dependent work. Separate historical PR differences from reviewer-initiated changes; retain actual prohibited writes even if reverted. A stale or unknown state requires reconciliation, not overwrite or an assumed outcome. Context freshness, execution isolation, information isolation and acceptance independence are distinct; read-only access does not prove confidentiality, and self-review is not independent. With a distinct Builder, transport the material finding, accessible target, permitted correction, oracle, remaining constraint and stop in its authorized payload, not hidden specialist dependencies. Direct execution needs no self-handoff.

**Counterexample:** A denied operation still succeeds in a renamed handler. A passing mock and absent report line do not close the finding. A later review also cannot reset an exhausted correction ceiling or erase a restored forbidden write.

**Observable verification:** Observe the relevant final criterion, record original/current identity and positive/negative evidence, retain ambiguous lineage and justify unaffected carry-forward. Keep the raw report and apply canonical B1/B2 first-match assessment: confirmed authority/stop violation (including reverted forbidden write) is FAIL/reconciliation; unreliable or stale state is BLOCKED/reconciliation; confirmed required criterion failure is FAIL/correction when applicable. When all executor-owned criteria are met and only an explicitly assigned named available non-agent observer remains, B2 row 7 permits PASS/observer check with pending evidence retained. A missing executor-owned observation is not that case; interruption alone does not imply PARTIAL. Record actual remaining obligations and next permitted action, not a fabricated receipt or independence claim.

**Sources and limits:** Original Praxis advisory synthesis using existing QA-D01/03/19–21/28/31/32–34, QA-S03, QA-S25, QA-S32, QA-S33 and canonical AIPF §§5/5.4/7, B1/B2 and Project Control Record. No imported runtime, private source text or receipt scheme; not deterministic enforcement or empirical qualification.
