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

- **Full-shortlist swapping (P1/P2):** closed without adoption. The gallery it was meant to recover now appears through word matching, beside the complete portfolio instead of replacing it. Runtime selection only fills empty places, so a role-aware swap rule has nothing to protect.
- **Reusable source versus reference-only:** each focused result already carries source rights, form evidence and any reviewed role. No separate field was added.
- **Remaining source inventories** (Trickle, Motion Primitives, UI Layouts, Hyperiux, Cursify): not continued. The plan says finishing inventories is not an objective, and no current gap needs them.
- **Museum and craft-showroom requests** still miss some hoped-for references. Retained as known limits.

## Verified

Linux: 445 Python tests (1 skipped), 20 Cursor, 9 VS Code. Repeat builds of all packages were byte-identical. The unpacked Claude plugin ran lookup and staged delivery correctly. GitHub Actions shows the parent `fb8917a` passing 2 of 2 checks.

## Not verified

- Windows and GitHub CI had not run on these commits when this was written.
- The release approval against live GitHub. It is tested with a disposable repository and simulated responses.
- Use inside an installed host application. The [practical cases](V17-PRACTICAL-VALIDATION.md) are prepared, not run.

## Open items, none of them a release request

1. Confirm Linux and Windows CI on draft PR #46 once the commits are there.
2. When a release is eventually wanted, create the `release` environment first ([steps](RELEASING.md#owner-approval-from-v17)).
3. Close #38, #39 and #40 if satisfied.
4. Version, merge and release wait for the owner. Manifests still say 1.6.0.

Outside v1.7 by earlier decision: Review Parity, Marketplace publication, new specialists, canonical AIPF changes.
