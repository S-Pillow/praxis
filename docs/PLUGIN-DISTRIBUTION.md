# Praxis distribution and installation

**Current release:** [Praxis v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) includes AIPF v8.11. All seven packages and checksums were verified in the release runner. Historical host observations below remain bound to their tested versions; final native reinstall was not established. See [release evidence](releases/1.6.0.md).

Praxis is maintained in one Git repository and distributed through host-specific plugins, standalone Agent Skills and a VS Code extension. [Praxis v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) was published on December 23, 2026. All seven packages and two verification files are available; Marketplace publication is separate. [Releasing Praxis](RELEASING.md) documents the automated release process.

## Choose one installation path

Download the appropriate package from [v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) and verify it against the [SHA-256 checksum index](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt). The [distribution identity](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/DISTRIBUTION-IDENTITY.json) binds the packages to the exact source. Keep only one Praxis installation in each host/scope. A separate repository checkout is optional for packaged routes. The following installation options retain their host-dependent limits; see [qualification and publication evidence](releases/1.6.0.md).

| Host | Distribution and installation |
| --- | --- |
| Claude Code (standalone CLI) | Optional repository route: clone and pin `v1.6.0`; use `/plugin marketplace add <absolute-path-to-checkout>` and `/plugin install praxis@praxis`. Standalone CLI marketplace installation remains unqualified. A moving repository is not a pinned release. |
| Claude Desktop Code / Cowork | [Claude plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Claude_v1.6.0.plugin). Where custom plugin uploads are allowed, import it through Customize > Plugins. Shared plugin use was exercised in both environments on the candidate. |
| OpenAI / ChatGPT | Download the [OpenAI plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_OpenAI_Plugin_v1.6.0.zip) (the historical standalone builder uses the name `Praxis_ChatGPT_Plugin_*.zip`). Where custom plugin import is available and allowed, import the archive and select Praxis explicitly. No hosted app, MCP or public-directory approval is required by the package. |
| Codex | Use the full self-contained [Universal Agent Skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Agent_Skill_v1.6.0.zip) with a host-supported Agent Skill discovery directory, such as `.agents/skills/` in a test project, or explicitly load the canonical repository entry. Codex synchronized OpenAI plugin execution was observed; exact standalone archive identity/discovery remains unverified. The OpenAI ZIP is a portable plugin; only use a plugin import route if supported by the specific host. |
| VS Code desktop | Install the verified official [ForgeForward.praxis VSIX](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_ForgeForward_v1.6.0.vsix) using Extensions > Install from VSIX or `code --install-extension <path-to-vsix>`. The staging directory is not a VSIX. No Marketplace listing was published as part of v1.5.0. See [VS Code details](VSCODE-MARKETPLACE.md). |
| GitHub Copilot in VS Code | Verify and extract the [Copilot plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Plugin_v1.6.0.zip), then select its inner `praxis/` folder via Chat: Install Plugin from Source. Or place the entire `praxis/` directory from the [Copilot standalone skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Skill_v1.6.0.zip) in `.github/skills/` in a test workspace or `~/.copilot/skills/` for a supported personal installation. See [Copilot and skill details](AGENT-SKILLS.md). |
| Cursor | Verify and extract the complete [Cursor plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Cursor_Plugin_v1.6.0.zip) into a new `praxis` directory; use the host's local plugin directory `~/.cursor/plugins/local/praxis/` (Windows: `%USERPROFILE%\.cursor\plugins\local\praxis\`). Reload and inspect Customize. Do not overwrite an existing plugin. See [Cursor details](PLUGIN-CURSOR.md). |
| Other Agent Skill-compatible hosts | Verify and extract the complete `praxis/` directory from the Universal Agent Skill linked above into the host's documented skill directory. If the host has no compatible import, use the canonical entry in a readable pinned repository. |

Python is not required to read the framework, but is required for the optional canonical ranked lookup. VS Code's four standalone desktop commands use local Node.js extension-host APIs without Copilot or Python. Other assistants require their own authorized host capabilities and account access. Do not install additional dependencies or grant permissions merely to discover a skill.

## Activate and check your installation

Select Praxis explicitly. For a first-use check or a changed host environment, in a fresh disposable workspace ask the assistant to identify the bundled source commit, exact incorporated framework version, five specialists and shared knowledge from actual resources. Published v1.6.0 uses v8.11 and must establish the exact required Operational entry prerequisites before target observation. See [framework delivery](FRAMEWORK-DELIVERY.md). Authorize a bounded financial-dashboard lookup, then inspect the actual tool activity and results. Verify unrelated-task nonactivation, and distinguish host inference failure from Praxis resource or packaging failure. Do not infer execution from a discovered skill. Use verified canonical fallback for an unavailable selective framework view; stop affected work if required exact governance remains unavailable. For unavailable optional specialist resources or tools, use verified approved context and available craft only where sufficient. Catalog suggestions do not grant asset reuse or design approval. A separate Builder follows its authorized payload; optional access to Praxis grants no authority.

For host-specific reference and exact qualification steps, consult the linked adapter documents and official host documentation: [Claude marketplace](https://code.claude.com/docs/en/plugins/create-marketplace), [Claude plugin manifest](https://code.claude.com/docs/en/plugins/manifest-reference), [Claude app plugins](https://support.claude.com/en/articles/13837440-use-plugins-in-claude), [VS Code plugins](https://code.visualstudio.com/docs/agent-customization/agent-plugins), [VS Code Agent Skills](https://code.visualstudio.com/docs/agent-customization/agent-skills), [Agent Skills standard](https://agentskills.io/specification), and [Cursor plugins](https://cursor.com/docs/reference/plugins). Host policy and installed version determine availability.

## Build and verify candidate distributions

From the reviewed source checkout, using Git and Python 3.12 (the standing CI runtime):

```bash
python scripts/package_distributions.py --ref HEAD --out ../praxis-candidate
```

Use the exact authorized commit instead of `HEAD` when appropriate. The output directory must be new and outside the source checkout. The builder pins a single commit and verifies all raw Git blobs, manifest version parity, the framework projection, five specialists and catalog inventory. It produces six candidate archives (Claude, OpenAI, Cursor, Copilot plugin, Copilot skill and universal skill), a `vscode-stage/` directory, `DISTRIBUTION-IDENTITY.json` and `SHA256SUMS.txt`. All include the same complete tracked source (Claude and Cursor use it at the archive root; other adapters bundle it under their skill). No host installation, service, tag, upload or publication is performed. The legacy individual builders remain available for their documented use; default builds remain candidate-only; explicit `--release` requires the exact existing matching version tag.

Verify `SHA256SUMS.txt` from the output directory using `sha256sum -c SHA256SUMS.txt` on Linux or compare each file with `Get-FileHash -Algorithm SHA256 <file>` on Windows. The checksum index covers all six archives, every staged file and the shared identity file. Obtain expected checksums from the trusted source; this verifies consistency, not a publisher signature. Archives have deterministic ordering, timestamps and stored bytes. Repeat a build from the same commit to verify reproducibility. Candidate source-release fields are null; no release label is asserted.

Build the official VSIX separately with the pinned VSCE tool and verify its complete payload as documented in [VS Code details](VSCODE-MARKETPLACE.md). Source-mode CI, unsigned trial VSIX tests, and offline command tests do not substitute for official packaging and installed real-host behavior. Final release assets must be separately authorized, rebuilt from the accepted source and reconciled with its release identity.

### Tag-bound release assembly

The automated tag-triggered workflow is the normal route. Use [Releasing Praxis](RELEASING.md). The commands below illustrate manual tag-bound assembly for v1.6.0; do not recreate a tag or existing release.

After separate tag authorization, from the accepted checkout with the exact matching `v1.6.0` tag already present:

```bash
python scripts/package_distributions.py --ref v1.6.0 --release --out ../praxis-release-stage
cd ../praxis-release-stage/vscode-stage
npx --yes @vscode/vsce@4.1.1 package --no-dependencies --no-rewrite-relative-links --out ../../Praxis_ForgeForward_v1.6.0.vsix
```

Return to the source checkout:

```bash
python scripts/package_vscode.py --ref v1.6.0 --release --verify-vsix ../Praxis_ForgeForward_v1.6.0.vsix
python scripts/package_distributions.py --ref v1.6.0 --release --vsix ../Praxis_ForgeForward_v1.6.0.vsix --out ../praxis-release-assets
```

The final asset directory contains six archives, the supplied verified VSIX, identity and checksum index (no staging files). Verify every checksum. Release mode does not create tags or establish publication. Retain official VSCE build provenance separately; byte verification does not prove tool origin or publisher signature. Claude and Cursor preserve the raw source-root layout, bound to the external identity and checksums. Do not rename candidate assets or substitute an unsigned trial VSIX.

## Update, uninstall and recovery

Keep a record of the installed source commit, version, archive/VSIX checksum, host version and scope. Qualify a new version in an isolated profile or disposable workspace before replacing a working installation. Use the same host's plugin or extension manager to remove or disable only Praxis. For manually installed skills or local plugins, remove only the directory you installed; do not delete a workspace or another plugin. Reload and verify that the entry is gone, and restore the verified prior package if needed. If a cached skill or slash command remains, fully exit and restart the host (observed in Claude Desktop Code and VS Code). Claude Code and Cowork shared the installed plugin; check both after removal. In ChatGPT/Codex, disable state appeared synchronized, but disabled UI does not prove inaccessible resources. Disable, uninstall and delete owned plugin are distinct. Private update tooling may overlay files and regenerate managed manifests; preserve prior releases and verify inventory. Installed-product rollback was not rehearsed in the historical v1.5.0 qualification; the combined candidate passed isolated source-tree reversal, which is not installed rollback evidence.

On Windows, extract into a short root such as `C:\PX`; never skip files on extraction errors. Verify complete inventory. Open the actual workspace root and use the exact skill layout in [Agent Skills](AGENT-SKILLS.md). Ask mode may permit reads but not command execution. Use authorized Agent mode where supported. ChatGPT resource-reader access did not expose an executable resource root in the tested session; use the documented fallback without claiming ranked results. Do not use a moving branch as rollback identity. v1.5.0 remains the previous recovery anchor; v1.6.0 is the current released distribution. Earlier native evidence applies only to the specific tested artifacts. Preserve source and third-party notices and restrictions. No automatic updater or persistent service is supplied.

See [v1.6.0 qualification and release closure](releases/1.6.0.md), [v1.5.0 qualification and release closure](releases/1.5.0.md) and [historical v1.4.1 scope](releases/1.4.1.md). The GitHub release was completed with owner-accepted native limitations; final artifact verification did not include a new native installation on every host. Further host qualification and Marketplace publication require separate decisions.

Current v1.6.0 package and publication evidence: [verified release record](releases/1.6.0.md). Prior native observations do not establish a new installation or universal host support.


For an unreleased v1.7 development candidate adopting v8.12, use the actual candidate identity and current [framework delivery](FRAMEWORK-DELIVERY.md); published v1.6.0 still uses v8.11. Do not infer installed-host qualification from extracted-package preflight.
