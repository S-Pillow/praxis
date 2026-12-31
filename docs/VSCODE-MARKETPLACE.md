# Praxis for VS Code

<!-- release-status -->
**Version:** the download below is the published [Praxis 1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) with AIPF v8.11. Praxis 1.7 with AIPF v8.12 is not released yet. Praxis is not listed on the VS Code Marketplace, so install it from the file.

The extension adds the Praxis skill for Copilot chat and four commands that work offline. It runs no server, changes nothing in your workspace and never activates by itself.

## Install

1. Download the [extension file](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_ForgeForward_v1.6.0.vsix) and compare it with the [published checksums](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt).
2. In VS Code (1.109 or later), open **Extensions**, then the `…` menu, then **Install from VSIX**. Or run `code --install-extension <path-to-vsix>`.
3. Run **Praxis: Verify Installation** from the Command Palette.

Avoid installing the Copilot plugin or skill as well, or Praxis will appear twice.

## Use

**With Copilot:** open a chat in Agent mode and choose `/praxis`. The design lookup also needs Python.

**Without Copilot or Python**, from the Command Palette:

| Command | Does |
| --- | --- |
| Praxis: Doctor | Checks the setup and says what is missing |
| Praxis: Verify Installation | Compares every bundled file with its recorded fingerprint |
| Praxis: Browse Specialists | Opens the specialist guides |
| Praxis: Search Design Catalog | Filters by keyword or ID. Simpler than the ranked lookup an assistant runs |

Results appear in the Praxis output channel. Don't edit files inside the installed extension: Verify Installation will report them, including caches that Python leaves behind.

## Remove

Uninstall it from Extensions. If commands or skills linger, close VS Code completely.

## Build and verify

From a reviewed committed checkout (Python, Git, Node.js required for development). The [consolidated candidate builder](PLUGIN-DISTRIBUTION.md#build-and-verify-candidate-distributions) also produces the same stage:

```sh
python scripts/package_vscode.py --ref HEAD --out ../praxis-vscode-stage
cd ../praxis-vscode-stage
npx --yes @vscode/vsce@4.1.1 package --no-dependencies --no-rewrite-relative-links --out ../praxis-candidate.vsix
```

Return to the source checkout and run `python scripts/package_vscode.py --ref HEAD --verify-vsix ../praxis-candidate.vsix`. All packaged bytes are checked (allowing only official filename aliases and equivalent manifest JSON). For an exact matching release tag add `--release` to staging and verification; see [release assembly](PLUGIN-DISTRIBUTION.md#tag-bound-release-assembly). The local unsigned `--local-test-vsix` option is candidate-only and is not an official Marketplace build. The snapshot anchor is mechanically generated from the selected Git commit, not a fixed candidate identity. The host reads every source file, including licensing and provenance; missing, added or altered files fail verification. Python bytecode caches inside the immutable snapshot also fail verification: do not mutate the installed snapshot. This is internal byte consistency, not publisher signature verification.

For local adapter tests, set `PRAXIS_TEST_STAGE` to the absolute stage directory and run `node --test tests/vscode/runtime.test.cjs` from the source checkout. A real-host test requires isolated VS Code user data and extensions directories and an official verified VSIX. The existing operator-tested harness is `tests/vscode/native-host.cjs`; the isolated real-host runner remains a separate native qualification gate. The standing CI runs the staged Node command-handler tests, not the real host. Do not claim that local tests establish native discovery or inference.

## Evidence history

For 1.7, the packaged extension was installed in VS Code 1.151.1 in a clean Linux container and passed all six in-app checks. No AI session was run. The records below are from earlier versions and apply only to the builds they name.

Prior operator observations: version 1.4.1 source candidate `f0ed30f45dd0c585b18833d739322239ba017f69` passed Agents window skill activation, actual framework/registry/shared resource reads and ranked financial dashboard retrieval. Standard editor chat routing failed even without Praxis. The expanded adapter stage `ba97b766743799311e28d19ceb54f2dd3633bdf7e5904987da37c56a6079ae85` official VSIX SHA256 `b51ae971142073e34acb8dba88d3877968e241ebe047080bd893ef1e255c4090` passed operator Windows 9 local and 6 real-host checks. That evidence is specific to the old candidate, not a pass for a later revision. Integrated candidate `07ecafdd28b5541d65e9c51fbf60bbd730136ea6` subsequently passed official VSCE packaging and operator-observed 359/359 installed inventory and six native checks after installer metadata reconciliation; [evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7244745197). The original candidate VSIX and all four verification reports were subsequently recovered and checked ([recovery evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7284175399)). AI skill retrieval was reported in Agent mode; Ask mode lacked a runner. These observations are specific to the tested candidate. The final v1.5.0 VSIX was built using VSCE 4.1.1 from tag `v1.5.0`, commit `7eb4d4d5d96301a13e10e21e77a68516ad04722f`, tree `6e8ddfce2eae6d391c446e251ac1b760bc58ed82`, 346 source files. Payload verification and nine final tag-bound runtime checks passed; the operator runner verified the uploaded draft and published downloads byte-for-byte. Final VSIX SHA-256: `fbe26cbf9543e9c31bc442e301ba606fe1541271dc28d62e975e8693da9fa439`. See [release closure](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368). No new final native installation or publisher-signature verification is asserted. Marketplace submission and future changes remain separately authorized.

Published 1.6.0 evidence is in the [release record](releases/1.6.0.md).
