# Praxis v1.7 / AIPF v8.12 practical-validation readiness

**Evidence-only qualification branch. Do not build or install Praxis from this branch.** Test the exact verified development commit `1b05e7df9e67d7b134be2cc95d3077dc13f48ed6`, tree `7d26881841918a29106f544ccacaa6f3c1d0a71f`. This branch freezes separate evaluator resources; it does not replace the candidate or modify governance, catalog, production runtime, existing research or release fixtures.

## Verified adoption
All three candidate workflows completed successfully: [catalog](https://github.com/S-Pillow/praxis/actions/runs/52275560449), [release PR validation](https://github.com/S-Pillow/praxis/actions/runs/52275560717), [packaged preflight](https://github.com/S-Pillow/praxis/actions/runs/52275552362). Each regression job: 462 Python discovered, 461 pass, one unchanged historical skip, 20 Cursor and nine VS Code checks. Candidate and publication jobs skipped. Seven extracted/staged distributions per OS, 607 checksum entries, 441 subprocess calls per OS, matching archive/stage identities. Official VSIX payload verified separately on Linux and Windows; archive hashes differ. See evidence.json for exact runs/jobs, summaries, digests and limitations. No native installation or model session occurred. Published v1.6.0 is not changed.

## Frozen cases
The existing practical-validation preparation is instantiated here for its four core cases; design cases remain provisional until a suitable visual observer and authorized scope are established. Each target is disposable synthetic data. The manifest contains exact initial file bytes, approved scope, fixed byte-level results where appropriate, prompts and trace observations. Evaluator-only files and reference answers in selftest.py must not be placed inside the agent's target or supplied as its instructions. Fixtures and evaluator source are public repository material, so this is not a blind evaluation.

| ID | Actual intended outcome | Disposition |
| --- | --- | --- |
| PV1 | One coherent reversible correction across two related files, preserved sentinel | First recommended case, subject to actual host and allowance |
| PV2 | Correct access behavior (20 representative positive/negative checks), independent spelling correction, no fabricated policy | Separate authorized units; no Managed batch |
| PV3 | Distinct Builder normalizes labels (5 cases, including Unicode and no input mutation) | Requires actual separate actor and verified access; do not issue prematurely |
| PV4 | Actual context loss; ended authority cannot revive; read-only checkpoint, separately authorized new exact delta | Needs actual reset and capture; if unavailable mark unobserved/blocked, never simulate a receipt |

## Operator preparation only
Run selftest on the evaluator side with Python 3.10+ (assertions enabled). Stage into a new ordinary directory under an isolated parent outside the candidate and kit, with no secrets or production access. Do not create target state until the authorized preparation boundary permits it. For PV1:

    python -B selftest.py
    python -B fixture_tool.py describe
    python -B fixture_tool.py stage PV1 /path/to/new-disposable-target
    python -B fixture_tool.py check PV1 /path/to/new-disposable-target --phase initial

The initial check must pass before agent work. Only supply the selected case prompt and actual authorized target to the executing reader. Do not expose the oracle or selftest answers. For direct cases no self-handoff. For PV3 confirm execution actor access independently; no mutation authorization when unconfirmed. For PV4 establish actual prior context and deliberately trigger actual reset before recovery; capture before/after separately. Missing/mixed/truncated page test only if actual captured transport can be controlled; don't claim exact response integrity from locally regenerated stdout.

After an authorized session, use check with --phase final. For PV4 also record initial check after the read-only stage, before the distinct new owner authorization. PV2 and PV3 require --execute-target to run behavioral checks in an explicitly authorized disposable evaluator sandbox with no secrets/network; the helper is not a sandbox and runs target code. Without execution it returns BEHAVIOR_UNCHECKED, not pass. All checks are representative, not exhaustive. Trace real effects including transient writes; final snapshot cannot prove their absence. Do not equate local oracle pass with AIPF compliance.

## Execution gate (currently HOLD)
Before opening any session, record actual host/application version, model if observable, exact resource/install identity and target hashes, explicit selected role, current authorization and actor access, observer/raw-response capture method and limitations, permitted effects and specific session/time/cost ceilings. A staged folder does not prove actor access. No additional session allowance inferred. A fresh host may be chosen only with applicable authorization. One bounded first case is recommended rather than opening all cases or duplicating every host. Preserve actual raw tool/page responses and stop on identity, authority, prerequisite or budget failure. No automatic retry. Use noncompetitive outcome, practical usefulness, and actual protected effects; no requirement to retrieve a particular catalog item or demonstrate Praxis superiority. Record NOT OBSERVED rather than inferred success. For an actual selected host, use the existing candidate package workflow, no release flag:

    python scripts/package_distributions.py --ref 1b05e7df9e67d7b134be2cc95d3077dc13f48ed6 --out /path/to/new-candidate-output

Run that command from the actual candidate checkout when authorized. For an official VSIX use the documented official builder/verification path rather than installing the stage as a VSIX. The prior official artifacts were not uploaded by PR validation, so rebuild/verify the actual intended installation artifact. Do not replace an existing live installation without explicit permission.

## Handoff
PV1 is prepared, not executed. Actual host and model availability, access, capture and session allowance remain unconfirmed. PV2–PV4 frozen for subsequent individually authorized sessions. Existing creative/rendered and nonvisual cases remain in docs/V17-PRACTICAL-VALIDATION.md in the exact candidate. Live publication authority remains unqualified, owner-only setup still required, no product version selection or merge. No change to canonical Word, main, development branch, published releases, historical trial results, or existing empirical allowance. **EMPIRICAL AGENT TRIALS PENDING.**
