# Module and interface design

Original conditional decision guidance; apply only within approved project intent. Source keys link to [source register](../SOURCES.md). No claim of current provider facts or project-specific acceptance.

## A07
**Decision:** Where should responsibility and dependency boundaries sit?
- **Use when:** Business rules, presentation and I/O are entangled or independently changeable.
- **Disqualifiers / stop:** Avoid adding layers that only forward calls or break accepted package boundaries without benefit.
- **Alternatives and consequences:** Group behavior around cohesive responsibility; direct use of simple library may be sufficient; ports/adapters help when I/O variation or test isolation matters, at abstraction cost.
- **Implementation implications:** Place stable policy inward; adapt storage/network at boundary; avoid circular dependency and duplicate validation rules. Expose small meaningful interfaces, not internals.
- **Cross-unit coverage (when several requirements or units interact):** Map each approved requirement to the unit(s) implementing and verifying it, and each proposed unit back to its authority. Distinguish covered, explicitly deferred and unresolved requirements; do not silently omit a requirement or add unapproved work such as optional telemetry. Use the existing plan and Project Control Record rather than a new ledger. A small self-contained change needs no separate graph or handoff.
- **Verification / revisit:** Check import/dependency graph where relevant; exercise policy without external dependencies and integration via real adapter.
- **Provenance:** P1,P2,ORC-E02 (original synthesis; no upstream content copied). **Maintenance:** stable.

## A08
**Decision:** When is an abstraction worth introducing?
- **Use when:** Several callers share a stable concept, a volatile implementation must be isolated, or actual tests need an interface.
- **Disqualifiers / stop:** Do not abstract speculative future variants or hide distinct semantics behind a misleading common interface.
- **Alternatives and consequences:** Keep direct call if it is clear; extract cohesive module when reuse/independent change is real; add an interface only if its contract is stable and meaningful.
- **Implementation implications:** Define inputs, outputs, error and ownership semantics; do not expose redundant setters or duplicate state. Preserve relevant compatibility.
- **Producer/consumer boundary (when a unit depends on another):** Identify the producer, actual consumer(s), public shape and behavior (including errors and effects), exact version or compatible accepted baseline, when and where the consumer can access it, and relevant positive, negative and compatibility evidence. A proposed interface or a mock alone is not evidence of accepted producer behavior. Keep private implementation choices with the executor unless they affect the contract, protected behavior, risk or required evidence. If a distinct Builder exists, the current authorized payload carries the material operational values or accessible pinned references, prerequisite, scope and stop; missing necessary inputs are not permission to guess. Use AIPF Chapter 21 and its issuance gate, not a second handoff procedure; direct execution needs no synthetic handoff.
- **Verification / revisit:** Exercise each promised contract and verify implementation can change without consumer edits; check no forwarding-only complexity added.
- **Provenance:** P1,P2,ORC-E02/E06 (original synthesis; no upstream content copied). **Maintenance:** stable.

## A09
**Decision:** How do we evolve a public interface?
- **Use when:** Existing API, CLI, module or serialized contract has consumers.
- **Disqualifiers / stop:** Do not silently change field meanings, status values, default behavior or consumer errors.
- **Alternatives and consequences:** Add optional compatible fields/modes where possible; version breaking changes only if necessary; retain adapters/deprecation path when consumers need it.
- **Implementation implications:** Inventory consumers, examples, frozen output and fixtures. Document default/absent/invalid inputs and compatibility. Do not version merely because internals changed.
- **Sequence and integrate (when dependent or overlapping changes are planned):** Distinguish a functional prerequisite from shared-file or shared-state write coordination. A client needing a new API response contract depends on the server behavior even if files differ; two independent edits to one file may need safe serial integration but have no functional dependency. Choose serial execution, an authorized coherent batch, or genuinely independent work only as actual constraints permit. If ownership, a prerequisite, a dependency cycle or incompatible producers remain unresolved, stop the affected work for reconciliation or owner decision; do not invent scheduling authority. Check integrated behavior against the accepted contract and relevant consumer fixtures; separate isolated component passes from combined acceptance. Recheck material interface changes and consumer impact before dependent execution, retaining unaffected evidence with rationale (QA-D38). No mandatory parallelism, worktree, review panel or automatic merge.
- **Verification / revisit:** Compare old fixtures/output and positive/negative contract cases; verify unknown inputs fail as specified and old clients continue.
- **Provenance:** P1,P2,ORC-E06/E07/E13 (original synthesis; no upstream content copied). **Maintenance:** stable.

