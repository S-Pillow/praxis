# Continue, resume, and stop — worked examples

Read this when work is resuming, something is blocked, or treatment is unclear. The canonical AIPF rules named here govern; these examples show how to apply them and add no requirement, form or status. No separate state file is needed.

## Small is not the same as Compact

Section 9.2 decides Compact, not size. Name the condition that fails, then see whether splitting the work leaves an eligible part. Managed is the default when a condition is false or unconfirmed.

| Request | Result |
| --- | --- |
| Correct a spelling mistake in help text, known file, no release | Compact can pass: one observable change, easy to reverse, nothing else affected. |
| Change one character in a restore path | Compact fails *Easy reversal* or *No boundary expansion* until its effect is established. One character can redirect data. |
| Fix the spelling mistake, and saving publishes the site | The save is a release. Section 9.2 *Release boundary* applies to the whole unit. |
| Ten copy corrections and one permission change | Split. The corrections may qualify as a Section 9.4 batch; the permission change is Managed. |

Harmless work outside a selected framework needs none of this. Section 10 bypass is a separate decision and is not another name for Compact.

## Resume the work, not the old permission

A record of what was allowed is history. Before acting after a reset, handoff or new session, confirm against the live project, not the summary:

1. **Same project and rules:** root, controlling AIPF identity, record revision and state guard still match.
2. **What is actually done:** compare recorded completion with files and results. Keep evidence whose exact source and claim are unchanged. Repeat only what a change could affect.
3. **Current authority:** who may do what now. An ended, stopped or superseded unit does not restart because a record mentions it.
4. **Rule text:** reread what the next decision needs. A list of earlier reads does not restore the text, and `--held` must be omitted.

> **Example.** The record says tests passed at commit A, and the next step is to edit the export screen. The project is now at commit B. B changed only the README, so the export test result still applies to unchanged code, and the edit may proceed if its authority is current. Had B changed the export module, that result would be stale: rerun it first. If the unit's authority ended with the last session, ask before editing either way.

## Stop only what is blocked

Section 5 *Scoped stopping* separates a hard stop, a blocked workstream and a local action. For each blocker, say what is blocked, why, and what would clear it. Continue only work that was already authorized and cannot be affected by the blocker.

> **Example.** One unit authorizes updating the report layout and importing a price file. The price file is missing. *Blocked: price import. Reason: the approved file is not in the agreed folder. Clears when: the owner supplies it.* The layout work continues, because it does not use the prices.
>
> If the missing file also decided the report's columns, the layout would depend on it, and both would stop. Unclear authority, unknown damage or unreliable project state stops everything.

Do not work around a blocker with a different tool, account, file or invented value.

## Report what happened

Use the canonical B2 outcomes. Say what was done, what was observed and where, and what was not checked. "Tests pass" on a simulated device is not a device result. When a change took effect but a later step failed, report both; see [the change committed but the next step failed](../../../knowledge/engineering-examples/OPERATION-INTEGRITY.md#the-change-committed-but-the-next-step-failed).

## A staged workspace is not Builder access

For a distinct Builder, Chapter 21.1 requires confirmed access for the *execution actor*, and Preflight records it as `existing-target-confirmed`, `creation-scope-confirmed`, `unconfirmed`, `blocked` or `n-a`. Copied files, matching hashes and a planned permission mode are facts about preparation. They do not show that the Builder can open and write the target.

| What is established | Access status | Preflight | Next step |
| --- | --- | --- | --- |
| The Builder already worked in this root with write access, or the owner or platform authoritatively confirms this Builder's access to it | `existing-target-confirmed` | May pass when everything else does | Issue the payload. |
| Files are staged and hashed; the Builder session has not been opened or confirmed | `unconfirmed` | NOT READY | Get an authoritative confirmation, or send a bounded read-only bootstrap. Then derive and issue. |
| The Builder reported that the folder is read-only | `blocked` | NOT READY | Resolve access or choose another authorized target. |

READY WITH CONDITIONS cannot cover the second row, because it does not allow a condition that depends on missing permission or unresolved discovery.

Even with confirmed access, the payload has the Builder check the effective root, unchanged baseline, write permission and allowed surfaces immediately before its first edit, and stop if any differ. That check protects a passed Preflight. It does not replace one. No extra probe is needed when access is already sufficiently established.

> **Read-only bootstrap, minimal form.** "Report the current working directory, whether these two files exist with these hashes, and whether this folder is writable according to your permission settings. Do not create, change or delete anything. Then stop."
