# Praxis distribution and installation

Praxis is maintained in one Git repository. Praxis v1.5.0 adds multiple host adapters without changing AIPF v8.10.1, the five registered specialists, shared knowledge or the 5,500-record design catalog. Check [published releases](https://github.com/S-Pillow/praxis/releases) for actual publication status. A manifest version, draft PR or passing test is not a published release. Use candidate packages for authorized evaluation; verify any 1.5.0 download or Marketplace listing separately.

## Choose one installation path

Use the exact reviewed commit or a verified published release. Obtain archives and expected checksums from the trusted source, verify them before extraction, and keep only one Praxis installation in each host/scope. The following paths are intended integration routes, not claims of final native qualification.

| Host | Distribution and installation |
| --- | --- |
| Claude Code | Clone and pin the reviewed full source; use `/plugin marketplace add <absolute-path-to-checkout>` and `/plugin install praxis@praxis`. Standalone CLI marketplace installation remains unqualified. A moving repository is not a pinned release. |
| Claude app / Cowork | Verify the `Praxis_Claude_*.plugin` archive. Where custom plugin uploads are allowed, import it through Customize > Plugins. |
| OpenAI / ChatGPT | Verify `Praxis_OpenAI_Plugin_*.zip` (the historical standalone builder uses `Praxis_ChatGPT_Plugin_*.zip`). Where custom plugin import is available and allowed, import the archive and select Praxis explicitly. No hosted app, MCP or public-directory approval is required by the package. |
| Codex | Use the full self-contained `Praxis_Agent_Skill_*.zip` with a host-supported Agent Skill discovery directory, such as `.agents/skills/` in a test project, or explicitly load the canonical repository entry. Codex synchronized OpenAI plugin execution was observed; exact standalone archive identity/discovery remains unverified. The OpenAI ZIP is a portable plugin; only use a plugin import route if supported by the specific host. |
| VS Code desktop | Install the verified official `ForgeForward.praxis` VSIX using Extensions > Install from VSIX or `code --install-extension <path-to-vsix>`. The staging directory is not a VSIX. A Marketplace listing is a separate future publication step. See [VS Code details](VSCODE-MARKETPLACE.md). |
| GitHub Copilot in VS Code | Verify and extract the Copilot plugin archive, then select its inner `praxis/` folder via Chat: Install Plugin from Source. Or place the entire Copilot skill `praxis/` directory in `.github/skills/` in a test workspace or `~/.copilot/skills/` for a supported personal installation. See [Copilot and skill details](AGENT-SKILLS.md). |
| Cursor | Verify and extract the complete Cursor archive into a new `praxis` directory; use the host's local plugin directory `~/.cursor/plugins/local/praxis/` (Windows: `%USERPROFILE%\.cursor\plugins\local\praxis\`). Reload and inspect Customize. Do not overwrite an existing plugin. See [Cursor details](PLUGIN-CURSOR.md). |
| Other Agent Skill-compatible hosts | Verify and extract the complete `praxis/` directory from the universal Agent Skill archive into the host's documented skill directory. If the host has no compatible import, use the canonical entry in a readable pinned repository. |

Python is not required to read the framework, but is required for the optional canonical ranked lookup. VS Code's four standalone desktop commands use local Node.js extension-host APIs without Copilot or Python. Other assistants require their own authorized host capabilities and account access. Do not install additional dependencies or grant permissions merely to discover a skill.

## Activate and qualify

Select Praxis explicitly. In a fresh disposable workspace, ask the assistant to identify the bundled source commit, AIPF v8.10.1, five specialists and shared knowledge from actual resources. Authorize a bounded financial-dashboard lookup, then inspect the actual tool activity and results. Verify unrelated-task nonactivation, and distinguish host inference failure from Praxis resource or packaging failure. Do not infer execution from a discovered skill. Missing required governance resources block affected governed work; use canonical fallback for unavailable optional tools. Catalog suggestions do not grant asset reuse or design approval. A separate Builder follows its authorized payload; optional access to Praxis grants no authority.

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

After separate tag authorization, from the accepted checkout with the exact matching `v1.5.0` tag already present:

```bash
python scripts/package_distributions.py --ref v1.5.0 --release --out ../praxis-release-stage
cd ../praxis-release-stage/vscode-stage
npx --yes @vscode/vsce@4.1.1 package --no-dependencies --no-rewrite-relative-links --out ../../Praxis_ForgeForward_v1.5.0.vsix
```

Return to the source checkout:

```bash
python scripts/package_vscode.py --ref v1.5.0 --release --verify-vsix ../Praxis_ForgeForward_v1.5.0.vsix
python scripts/package_distributions.py --ref v1.5.0 --release --vsix ../Praxis_ForgeForward_v1.5.0.vsix --out ../praxis-release-assets
```

The final asset directory contains six archives, the supplied verified VSIX, identity and checksum index (no staging files). Verify every checksum. Release mode does not create tags or establish publication. Retain official VSCE build provenance separately; byte verification does not prove tool origin or publisher signature. Claude and Cursor preserve the raw source-root layout, bound to the external identity and checksums. Do not rename candidate assets or substitute an unsigned trial VSIX.

## Update, uninstall and recovery

Keep a record of the installed source commit, version, archive/VSIX checksum, host version and scope. Qualify a new version in an isolated profile or disposable workspace before replacing a working installation. Use the same host's plugin or extension manager to remove or disable only Praxis. For manually installed skills or local plugins, remove only the directory you installed; do not delete a workspace or another plugin. Reload and verify that the entry is gone, and restore the verified prior package if needed. If a cached skill or slash command remains, fully exit and restart the host (observed in Claude Desktop Code and VS Code). Claude Code and Cowork shared the installed plugin; check both after removal. In ChatGPT/Codex, disable state appeared synchronized, but disabled UI does not prove inaccessible resources. Disable, uninstall and delete owned plugin are distinct. Private update tooling may overlay files and regenerate managed manifests; preserve prior releases and verify inventory. Rollback was not rehearsed.

On Windows, extract into a short root such as `C:\PX`; never skip files on extraction errors. Verify complete inventory. Open the actual workspace root and use the exact skill layout in [Agent Skills](AGENT-SKILLS.md). Ask mode may permit reads but not command execution. Use authorized Agent mode where supported. ChatGPT resource-reader access did not expose an executable resource root in the tested session; use the documented fallback without claiming ranked results. Do not use a moving branch as rollback identity. The published v1.4.0 source remains the recovery anchor; earlier native evidence applies only to the specific tested artifacts. Preserve source and third-party notices and restrictions. No automatic updater or persistent service is supplied.

See [v1.5.0 candidate qualification](releases/1.5.0.md) and [historical v1.4.1 scope](releases/1.4.1.md). Final native host evidence and release approval remain separate gates.
