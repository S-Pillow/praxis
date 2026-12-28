# v1.7 work log — 28 December 2026

Plain notes on the work done in this session, why it was done, and how to check or undo it. For where v1.7 stands overall, see [completion status](V17-COMPLETION-STATUS.md).

- **Started from:** `fb8917a` on `dev/v17-intelligent-autonomy`
- **Done by:** Claude, directed by the owner
- **Not done:** no release, version change, tag, merge to main, or AIPF change

## What changed

### 1. Ask for a kind of design resource
**Problem:** a request for guidance on portfolio structure did not find the portfolio guide already in the catalog. The words "not a finished website" were also read as a ban on "finished".
**Now:** an agent can add `--form guide`, `example`, `template`, `art-direction` or `criteria` to the same lookup. Another kind is never substituted. An empty result is allowed.
**Commits:** `cd902fb`, `55351e0`, `11adcb9`, `2e531a1` · **Details:** [resource forms](V17-RESOURCE-FORMS.md)

### 2. Word matching
**Problem:** searching "scrolls" did not find "scroll".
**Now:** singular and plural wording match, at half the weight of the exact word. Across 98 known searches with the wording flipped, the right reference was found 14 times before and 91 times now. No original search got worse.
**Commits:** `7825fa4`, `6f6a837` · **Details:** [word forms and constraints](V17-WORD-FORMS-AND-CONSTRAINTS.md)

### 3. Requirements next to a prohibition (#40)
**Problem:** in "no assets, keyboard accessible, reduced motion", the accessibility needs were treated as forbidden. React-only advice appeared when no framework was named.
**Now:** requirements after a prohibition are kept, and framework advice needs a named framework.
**Commits:** `8bf3c83`, `6f6a837`, `b9a0915` · **Details:** [word forms and constraints](V17-WORD-FORMS-AND-CONSTRAINTS.md)

### 4. "No WebGL" now covers guides
**Problem:** a guide that needs WebGL could still be suggested after "no WebGL".
**Now:** 18 guides have checked source evidence and are excluded. Guides that were not checked are labelled as not reviewed.
**Commit:** `6196282` · **Evidence:** `catalog/relations/technology-requirements.json`

### 5. Results say what they are
**Problem:** an "example" could be a slide deck or a static picture of an app, and nothing said so.
**Now:** focused results show which words matched. For 47 reviewed references they also say what the reference is and what it does not do. This never changes which results are chosen.
**Commit:** `7cade49` · **Evidence:** `catalog/relations/practical-roles.json`

### 6. Failure containment (#38)
**Problem:** Praxis named these risks but showed no working example.
**Now:** four small runnable programs each cause a real failure and then contain it: the wrong item is changed, a failed change is saved later, two processes overspend one balance, and a retry creates a second order. Nine existing Architecture and QA cards link to them.
**Commit:** `d04a50b` · **Read:** [operation integrity](../knowledge/engineering-examples/OPERATION-INTEGRITY.md)

### 7. Owner approval before publishing (V17-01)
**Problem:** creating a version tag was enough to publish a release.
**Now:** a release waits for the owner to approve the exact build. It stops if the approval is missing or stale, or if anything changed after it was given. Publishing is blocked until the owner sets up the `release` environment.
**Commit:** `63842fe` · **Read:** [releasing](RELEASING.md#owner-approval-from-v17)

### 8. Less rereading, clearer resuming (V17-02, V17-03)
**Problem:** the staged reading tools existed, but the main Praxis instructions never mentioned them. About a third of the text was sent twice.
**Now:** the instructions give the reading order. `--held` skips text the agent still has, which cuts a typical job from 13 pages to 9. New examples cover resuming work, stopping only what is blocked, and why a prepared folder is not proof that a Builder has access.
**Commit:** `cdc3a40` · **Read:** [continue, resume and stop](../skills/praxis/references/continuity.md)

### 9. Motion guidance (#39)
**Now:** three short additions, written from scratch: describing a product's motion character, optional supporting movement, and a table for working out why movement feels wrong.
**Commit:** `f90eadf`

### 10. Notes
**Commits:** `a638bfb`, `29343ea`, and the commit that added this log.

## Existing tests that were changed

These are the places where an old expectation was edited instead of only adding new tests.

| Test | Change | Reason |
| --- | --- | --- |
| `test_recommend_constraints.py`, Lumenfold case | New expected shortlist; arrows added to the request text | The old result recorded the bug in item 3. The arrows keep the special-character check meaningful. |
| `test_technology_constraints.py` | 35 reviewed records became 53 | Item 4 |
| `test_release_guard.py` | Passes the new approved-candidate value | Item 7 |
| Packaging, VS Code and benchmark tests | File fingerprints updated | The files they track changed on purpose. No behavior check was removed. |
| Three `audit_*.py` diagnostics | Compare older snapshots with word matching turned off | They measure earlier features. Word matching has its own check. |

## Check it yourself

From the repository folder:

```
python -m unittest discover -s tests
node --test tests/cursor/validator.test.mjs
```

Expected on Linux: 445 Python tests run with 1 skipped, and 20 Cursor tests pass. When this log was written, these commits had not been tested on Windows or by GitHub CI.

## Undo one part

Each numbered change is its own commit or small group, so `git revert <commit>` can remove it. Items 1 to 5 build on each other in `scripts/recommend_design.py`; undo those newest first. After any revert, the file fingerprints in the packaging and benchmark tests need updating.

## Known gaps

- Design search still returns some weak matches for unusual requests. In an informal try of 20 everyday requests, about 13 gave something clearly useful.
- The approval step has been tested only against a simulated GitHub.
- Praxis has not been tried inside an installed app with these changes.


## Post-sync independent verification (separate from Claude's original log)

The 17 commits were pushed by Claude as a normal fast-forward to `ac5d6bc9cc391d8c8502487c8e430bbbfd208c3a`. GitHub runs 52265470736, 52265470846 and 52265465767 succeeded. Both hosts ran 445 Python tests (1 skipped), 20 Cursor and 9 VS Code in both regression workflows; release candidate/publish skipped. Trial merge tree matches pushed tree. The original statements about unrun CI are historical, not current. See [independent review](V17-INDEPENDENT-REVIEW.md). No release, merge or version change.
