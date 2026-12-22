# Assessment and remediation

Advisory decisions; examples use dummy inputs and require actual authorization and safe observation. No blanket requirements.

## SD33

**Decision:** Scope, coverage and evidence plan

**Context / use when:** Requested critique, assessment or remediation.

**Alternatives and tradeoffs:** Focused source review by default; broaden only if authorized and decision-relevant. File listing not coverage.

**Constraints / unsuitable conditions:** Record exact revision/config, principal/resource, authorized actions, reviewed/unreviewed surfaces, observer, exclusions and unknowns. No live probe/untrusted execution by implication. Where coverage matters, map the approved actor/action/resource and forbidden effect to each material entry point, actual enforcement boundary and downstream effect. Trace relevant alternate callers, bulk/export/background paths and shared policy; compare registered operations and call relationships against the review inventory, not just filenames. Separate approved policy from inferred or unresolved intent. Challenge omitted material paths and assumptions independently of whether a particular finding is proven; narrow to the decision-relevant source for a focused question.

**Verification / revisit:** Trace dummy endpoint actual guard and source lines; list excluded alternate paths/runtime assumptions. No coverage percentage without denominator. Revisit when source, threat, data flow, environment or authorization materially changes.

**Provenance and limits:** SR-06; SR-09; PS-02; original Praxis synthesis, reference-only. See [source register](../SOURCES.md). Qualify exact version/clauses before decision-sensitive use; no claim of completed verification.

## SD34

**Decision:** Finding classification and refutation

**Context / use when:** Source trace, scanner warning or suspected control failure.

**Alternatives and tradeoffs:** Confirmed for sufficiently established concrete failure; needs validation for plausible lead; rejected for refuted concern; hardening for optional improvement.

**Constraints / unsuitable conditions:** Retain ID, actor/resource, expected control, exact trace, observer, counterevidence, bounded impact, unknown/recheck. AIPF lifecycle is separate. No unsupported severity. Challenge the actual role, resource, expected policy, reachable path, strongest applicable guard, configuration and source identity. A scanner signal is a lead; refute only the bounded concern supported by counterevidence. A test must exercise the real decision point (or a faithful substitute for the precise claim), with the intended assertion and failure reason. Setup errors, fake guards or denial due to an unrelated invalid prerequisite are not proof. Distinguish source-confirmed behavior from runtime behavior; name missing runtime/configuration evidence instead of inventing it. Use [QA test effectiveness](../../qa-engineering-quality/references/test-effectiveness.md) for oracle sufficiency.

**Verification / revisit:** Synthetic missing ownership guard, unknown alternate path, parameterized path refuting lead and optional defense. Reconcile duplicate root cause and preserve uncertainty. Revisit when source, threat, data flow, environment or authorization materially changes.

**Provenance and limits:** SR-06; SR-09; PS-01 V8/V15; original Praxis synthesis, reference-only. See [source register](../SOURCES.md). Qualify exact version/clauses before decision-sensitive use; no claim of completed verification.

## SD35

**Decision:** Remediation and security regression

**Context / use when:** Confirmed defect or authorized hardening.

**Alternatives and tradeoffs:** Prefer specific guard or bounded config/patch; retain effective current control where sufficient. Avoid opportunistic refactor.

**Constraints / unsuitable conditions:** State intended behavior, exact negative case, allowed delta, recovery, evidence and residual risk. Preserve original/corrected identity; actual independent check when required.

**Verification / revisit:** Owner succeeds, forbidden actor denied without side effect, unaffected behavior preserved. Unavailable required observation stays pending, not corrected acceptance. Retain the original meaningful failure and corrected result on the same criterion, with allowed behavior unchanged and actual run denominator, skips, expected failures and quarantine visible. A green aggregate cannot close an unresolved criterion. For moved findings, stale evidence, cumulative limits or interrupted correction, use [QA-D38](../../qa-engineering-quality/references/diagnosis-regression.md#qa-d38--how-do-i-preserve-finding-and-evidence-continuity). No repair or test is authorized by consultation; use synthetic inputs and actual confinement when separately authorized. Revisit when source, threat, data flow, environment or authorization materially changes.

**Provenance and limits:** SR-05; SR-06; SR-09; PS-03; original Praxis synthesis, reference-only. See [source register](../SOURCES.md). Qualify exact version/clauses before decision-sensitive use; no claim of completed verification.

## SD36

**Decision:** Responsible disclosure and residual risk

**Context / use when:** Unresolved finding, disclosure or material acceptance.

**Alternatives and tradeoffs:** Private owner-approved channel, minimized redacted evidence; track risk owner/revisit. No public disclosure or certification by default.

**Constraints / unsuitable conditions:** Separate impact, uncertainty, scope and mitigation; never accept risk for owner or provide legal determination. Name missing observation and authorized observer. Report source/configuration identity, reviewed and excluded operations, coverage denominator where defined, actual observation strength, contrary evidence, residual gap and risk disposition separately. An absent report line is not resolution; accepted risk is not a correction. Use existing B1/B2 and the Project Control Record, not a new status system or independent approval. No ship verdict, certification, credentials or disclosure permission from a review. Self-review is not independent; read-only access is not proof of information isolation.

**Verification / revisit:** Synthetic report contains no secret/private markers and separates dispositions. Verify intended recipient and scope before authorized transmission. Finding count not assurance. Revisit when source, threat, data flow, environment or authorization materially changes.

**Provenance and limits:** PS-03; PS-04; SR-06; SR-09; original Praxis synthesis, reference-only. See [source register](../SOURCES.md). Qualify exact version/clauses before decision-sensitive use; no claim of completed verification.
