# Praxis VS Code Marketplace candidate

ForgeForward.praxis contributes one explicitly selected Agent Skill and four read-only desktop commands (Doctor, Verify Installation, Browse Specialists, Search Design Catalog). It does not run a server, activate governance automatically, install dependencies, or modify the workspace. Offline keyword/ID filtering is distinct from the ranked Python helper. The supported API floor is VS Code 1.109; actual target-host coverage is recorded separately.

## Build and verify

From a reviewed committed checkout (Python, Git, Node.js required for development). The [consolidated candidate builder](PLUGIN-DISTRIBUTION.md#build-and-verify-candidate-distributions) also produces the same stage:

```sh
python scripts/package_vscode.py --ref HEAD --out ../praxis-vscode-stage
cd ../praxis-vscode-stage
npx --yes @vscode/vsce@4.1.1 package --no-dependencies --no-rewrite-relative-links --out ../praxis-candidate.vsix
```

Return to the source checkout and run `python scripts/package_vscode.py --ref HEAD --verify-vsix ../praxis-candidate.vsix`. All packaged bytes are checked (allowing only official filename aliases and equivalent manifest JSON). For an exact matching release tag add `--release` to staging and verification; see [release assembly](PLUGIN-DISTRIBUTION.md#tag-bound-release-assembly). The local unsigned `--local-test-vsix` option is candidate-only and is not an official Marketplace build. The snapshot anchor is mechanically generated from the selected Git commit, not a fixed candidate identity. The host reads every source file, including licensing and provenance; missing, added or altered files fail verification. Python bytecode caches inside the immutable snapshot also fail verification: do not mutate the installed snapshot. This is internal byte consistency, not publisher signature verification.

For local adapter tests, set `PRAXIS_TEST_STAGE` to the absolute stage directory and run `node --test tests/vscode/runtime.test.cjs` from the source checkout. A real-host test requires isolated VS Code user data and extensions directories and an official verified VSIX. The existing operator-tested harness is `tests/vscode/native-host.cjs`; the isolated real-host runner remains a separate native qualification gate. The standing CI runs the staged Node command-handler tests, not the real host. Do not claim that local tests establish native discovery or inference.

## Evidence and release boundary

Prior operator observations: version 1.4.1 source candidate `f0ed30f45dd0c585b18833d739322239ba017f69` passed Agents window skill activation, actual framework/registry/shared resource reads and ranked financial dashboard retrieval. Standard editor chat routing failed even without Praxis. The expanded adapter stage `ba97b766743799311e28d19ceb54f2dd3633bdf7e5904987da37c56a6079ae85` official VSIX SHA256 `b51ae971142073e34acb8dba88d3877968e241ebe047080bd893ef1e255c4090` passed operator Windows 9 local and 6 real-host checks. That evidence is specific to the old candidate, not a pass for this new integrated commit. Integrated candidate `07ecafdd28b5541d65e9c51fbf60bbd730136ea6` subsequently passed official VSCE packaging and operator-observed 359/359 installed inventory and six native checks after installer metadata reconciliation; [evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7244745197). Original VSIX/report bytes await independent readback. AI skill retrieval was reported in Agent mode; Ask mode lacked a runner. These observations are specific to the tested candidate. Do not upload, publish, merge, tag, replace the known-good installed extension, or promote a candidate to a published version until separately authorized.
