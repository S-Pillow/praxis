# Releasing Praxis — start here for every release

Repository-owned instructions for maintainers and AI assistants, including fresh chats without prior context. Approved permanent automation: 23 December 2026. This is the operational release runbook; historical plans and qualification records retain their original evidence. Read [RELEASE-PLAN.md](RELEASE-PLAN.md) for acceptance boundaries and [ROADMAP.md](ROADMAP.md) for scope. A release instruction is not permission to invent missing evidence.

## Before triggering publication

1. Inspect repository status, open PRs, owner-approved scope/risks, versioned release record, and actual previous release. Use one integration route; never merge superseded component PRs separately.
2. Align the three source manifests (.claude-plugin/plugin.json, .claude-plugin/marketplace.json, .cursor-plugin/plugin.json), version-specific docs and package templates. Confirm intended stable version, all seven distributions, rights/notices and native-host evidence or explicit owner disposition. Preserve historical failures and prior releases.
3. Verify PR CI and the release-workflow pull-request dry run on the exact final tree. Integrate only the approved candidate into main; confirm integrated tree matches tested tree and main CI passes. Record exact integrated main SHA and tree. Confirm owner authorization for this specific release and any remaining acceptance limitations; do not reopen closed empirical qualification.
4. Inspect .github/workflows/release.yml on main and confirm the workflow is active. Its publication trigger is creation of a stable lightweight vMAJOR.MINOR.PATCH tag at current main HEAD. Pull requests run read-only validation. Manual dispatch is for a pre-existing authorized tag with no existing draft or published release.
5. Use the GitHub API to confirm the tag and release are absent (actual 404, not an authentication or network error). Inspect authenticated release collection for drafts too. Verify repository, current main SHA, version and tag immediately before creation.
6. If the assistant connector cannot create tags, give the owner the exact command below with verified values substituted. No local clone is required. Never reuse the illustrative placeholders or tag an unmerged branch.

```powershell
gh api --method POST repos/S-Pillow/praxis/git/refs -f ref=refs/tags/VERSION -f sha=COMMIT_SHA
```

The owner needs authenticated GitHub CLI with repository contents write access; never request tokens in chat. Tag creation starts the release run, which then waits for owner approval; it is not a dry run. Do not force-update/delete tags, recreate existing tags, overwrite prior releases, or bypass checks.

### Switch the documentation to the new version

Do this in the release candidate, before the tag, so that the tagged source describes itself correctly. The download links will not work until publication, so merge and publish in one sitting, or expect a short gap.

1. `README.md`: update the two marked blocks, `release-status` and `release-downloads`, and change the tag in the clone command.
2. `docs/PLUGIN-DISTRIBUTION.md`, `docs/AGENT-SKILLS.md`, `docs/PLUGIN-CURSOR.md`, `docs/VSCODE-MARKETPLACE.md`: update the `release-status` line, every download link and the framework version. Find leftovers with `grep -rn "1\.6\.0" README.md PRAXIS.md docs/*.md`.
3. `docs/releases/VERSION.md`: replace the draft banner. The release guard stops if this file is missing. The workflow copies this file onto the GitHub release page, so its links must be absolute.
4. `CHANGELOG.md`, `docs/README.md`, `docs/ROADMAP.md`, `PRAXIS.md`, `CONTRIBUTING.md`: replace "not released" and branch names.
5. After publication, add the verified release ID, digests and links to the release record.

## Owner approval (from v1.7)

Creating the tag starts validation. It no longer publishes by itself. After both platforms and the bundled sample tests (every sample, in Chromium and Firefox) pass, a read-only `candidate` job lists the exact commit, tree, nine SHA-256 values and one candidate identity in the run summary. The `publish` job then waits for the owner.

**One-time setup, owner only:** GitHub → Settings → Environments → New environment → name it `release` → tick *Required reviewers* → add `S-Pillow` → clear *Allow administrators to bypass configured protection rules* → click *Save protection rules*, then reload the page and confirm that `S-Pillow` is still listed. Ticking the boxes alone saves nothing; that stopped the first v1.7.0 run. Leave *Prevent self-review* off, because the owner is the only reviewer. No assistant should do this on the owner's behalf. Until it exists, a release stops during preflight with "Environment 'release' is not configured" and writes nothing.

**For each release:** open the run, read the candidate summary, choose *Review deployments*, then *Approve and deploy* or *Reject*. An assistant may prepare and explain a candidate. It must not approve one.

The guard checks the decision again instead of trusting the wait. It stops, before any write, when:

- the environment is missing, has no required reviewer, or names a reviewer outside `APPROVERS`;
- GitHub records no approval for this run (an administrator bypass leaves none), a rejection, or an approval from another account or a bot;
- the run is a re-run, belongs to another workflow, or is for another commit;
- the tag or main moved while waiting;
- the artifacts, workflow, guard or packaging scripts differ from the candidate that was shown.

After a stop **before draft creation**, start a new run only if the prerequisites and authorization still hold; do not re-run an approved one. A browser job that fails for no reason in the code also needs a new run, by manual dispatch with the same tag, because the guard rejects re-runs. After draft creation, stop and reconcile that exact draft with the owner; no automatic retry, deletion or publication. The receipt records who approved, the run and the candidate identity.

**Limits:** this controls the repository's release workflow. Someone holding the owner's own GitHub credentials could still approve or publish as the owner, so do not give assistants or tools a token that can. A tag ruleset limiting `v*` creation to the owner is a useful second control. The gate is tested offline against a disposable repository and simulated GitHub responses. Its first live use was v1.7.0: it stopped one run whose environment had no saved reviewer, then published after the owner's approval.

## Workflow execution and evidence

[Release workflow](../.github/workflows/release.yml) uses [release guard](../scripts/release_guard.py) and the existing packagers. Linux/Windows regression and tag-bound builds must both succeed. Both build six deterministic archives and an official VSCE VSIX; Linux provides the selected final VSIX, Windows verifies its own payload (ZIP metadata can differ). The publication job checks exact nine-file inventories, all eight indexed SHA-256 entries, source identity and cross-platform parity of non-VSIX assets. It creates a new draft, uploads once without overwrite, downloads all nine and compares bytes, then immediately revalidates the local source/tag, exact approved candidate, protected environment, first remote workflow attempt, original approval record, current main, remote tag and verified draft/asset identities. Only then does it publish once and repeat readback. A detected change before publication records `publication_boundary_blocked` and leaves the draft for owner reconciliation. The separate API observations and publication PATCH are not an atomic transaction; changes after the final observation remain a residual race. Live GitHub approval remains unqualified. The workflow keeps a release-receipt artifact. A passing workflow is not a native installation test or publisher signature.

Seven packages: Claude, OpenAI, Cursor, Copilot plugin, Copilot standalone skill, universal Agent Skill, ForgeForward VSIX; plus DISTRIBUTION-IDENTITY.json and SHA256SUMS.txt. GitHub only; no Marketplace publishing.

After tag creation, obtain run ID and monitor actual results:
```powershell
gh run list -R S-Pillow/praxis --workflow release.yml --limit 5
gh run view RUN_ID -R S-Pillow/praxis
gh run download RUN_ID -R S-Pillow/praxis -n release-receipt
gh release view VERSION -R S-Pillow/praxis --json tagName,isDraft,isPrerelease,publishedAt,assets,url
```
Replace placeholders with actual verified values. Review the receipt and logs; confirm published_verified, exact commit/tree, tag, all nine remote assets, sizes, digests and downloaded byte comparisons. Independently check public release API state and downloads where accessible. Record CI/workflow links, SHA, tree, tag, asset names/sizes/digests, release ID/timestamp and remaining limitations in docs/releases/VERSION_WITHOUT_V.md (post-publication documentation commit); update current README/install links after verifying actual publication. Do not modify the published tag or embed a future receipt in the tag-bound snapshot.

## Failure and recovery

Stop on source drift, absent authorization, failed checks, mismatched bytes, an existing draft/release, or ambiguous external state. No automatic rerun or deletion. Inspect the actual remote state and receipt before deciding what to do. Manual dispatch is only safe before any draft/release exists and with the same authorized tag still at main HEAD. If a draft exists or publication occurred before readback failed, reconcile that exact release with the owner; never automatically create another or overwrite assets. Preserve previous release and checksums for rollback. Native host qualification and rights review remain separate from automated checks. If no eligible automation is available, the authenticated operator GitHub CLI procedure in RELEASE-PLAN.md is the fallback.

## Fresh-chat instruction

For the next release (including v1.7), tell the assistant: "Read docs/RELEASING.md on main, inspect the current repository and release workflow, reconcile the authorized version and exact main commit, verify CI and absence of the tag/release, then give me the exact tag API command if you cannot create it. I approve the candidate myself in GitHub; never approve it for me. Monitor and verify publication before updating the release evidence. Do not repeat closed qualification or overwrite existing releases."

This file is the durable handoff, not a reliance on prior chat memory. The release workflow is introduced with v1.6 preparation; verify its actual active state and run evidence before use.
