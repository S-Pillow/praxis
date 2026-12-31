# Install Praxis

<!-- release-status -->
**Version:** the downloads below are the published [Praxis 1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0), released on December 23, 2026 with AIPF v8.11. Praxis 1.7 with AIPF v8.12 is not released yet. Praxis is distributed on GitHub only and is not listed in any marketplace.

- [Choose your package](#choose-one-installation-path)
- [Check that it works](#activate-and-check-your-installation)
- [Update, remove or go back](#update-uninstall-and-recovery)
- [Fix a problem](#troubleshooting)
- [What has been tested](#what-has-been-tested)
- [Build the packages yourself](#build-and-verify-candidate-distributions)

## Choose one installation path

Install **one** package per app. Two copies make `/praxis` appear twice, and you can't tell which one answered. Each package contains all of Praxis, so you only need this repository where the table says so.

| App | Package | How |
| --- | --- | --- |
| Claude Desktop (Code) and Cowork | [Claude plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Claude_v1.6.0.plugin) | Customize > Plugins, then import the file |
| Claude Code in a terminal | This repository | Clone it at the tag `v1.6.0`, then `/plugin marketplace add <full-path-to-the-clone>` and `/plugin install praxis@praxis` |
| ChatGPT | [OpenAI plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_OpenAI_Plugin_v1.6.0.zip) | Import it where custom plugins are allowed, then select Praxis |
| Codex | This repository, at tag `v1.6.0` | Give it access and ask it to read `skills/praxis/SKILL.md`. [Why not a package](#codex) |
| VS Code | [Extension](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_ForgeForward_v1.6.0.vsix) | Extensions > Install from VSIX. [Guide](VSCODE-MARKETPLACE.md) |
| GitHub Copilot | [Plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Plugin_v1.6.0.zip) or [skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Skill_v1.6.0.zip) | [Guide](AGENT-SKILLS.md) |
| Cursor | [Cursor plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Cursor_Plugin_v1.6.0.zip) | Extract everything into the local plugin folder. [Guide](PLUGIN-CURSOR.md) |
| Anything else that supports Agent Skills | [Universal skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Agent_Skill_v1.6.0.zip) | Extract the `praxis/` folder into the app's skills directory |
| Any assistant that can read a folder | This repository | Give it access and ask it to read `skills/praxis/SKILL.md` |

Before installing, compare the file with the [published checksums](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt): `sha256sum <file>` on Linux, `shasum -a 256 <file>` on a Mac, or `Get-FileHash <file>` in PowerShell. The [distribution identity](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/DISTRIBUTION-IDENTITY.json) ties each package to its exact source.

### Codex

**With 1.6.0,** use the repository. The OpenAI plugin ZIP can't be installed in Codex CLI. The universal skill is found, but Codex also lists six bundled copies of the skills inside it, which may start in work where you never selected Praxis.

**From 1.7,** both are fixed, and the OpenAI plugin ZIP is the route to use:

1. Extract the whole ZIP somewhere it can stay. Codex remembers the path, so don't move or delete the folder.
2. Run these two commands, with the full path to the extracted `praxis` folder:

   ```text
   codex plugin marketplace add <path-to-the-extracted-praxis-folder>
   codex plugin add praxis@praxis
   ```

3. Start a new chat, type `@` and pick Praxis.

1.7 is not released, so there is no 1.7 download yet.

**What you need.** Reading the guides needs nothing extra. The ranked design lookup and the bundled samples need Python 3 on the machine where the assistant runs commands. Whether your app accepts custom plugins depends on its version, your account and your organization's policy.

## Activate and check your installation

Praxis does nothing until you select it. Open a new chat in a scratch folder and send:

> Use Praxis. Tell me which framework version, source commit and specialists you actually loaded. Change nothing.

A 1.6.0 installation should name AIPF v8.11 and five specialists. Then try the design lookup:

> Use Praxis. Run one design lookup for a financial dashboard and show me the command and the results.

Look at what the assistant ran, not only what it says it did. Finally, ask something unrelated in a fresh chat. Praxis should stay out of it.

[Working with Praxis](USING-PRAXIS.md) covers what to ask next.

## Update, uninstall and recovery

**Update.** Note the version you have and keep its file. Remove the old copy, install the new one, then repeat the check above. Nothing updates by itself.

**Remove.** Use the same plugin or extension screen you installed from. For a folder you copied by hand, delete only that folder. Claude Desktop Code and Cowork share one installation, so check both.

**Go back.** Reinstall the file you kept. The [1.5.0 release](https://github.com/S-Pillow/praxis/releases/tag/v1.5.0) with AIPF v8.10.1 also remains available. Going back this way has not been rehearsed in every app. Don't use a moving branch as your fallback.

If an app updates private plugins by copying over the old files, check that no old files are left behind.

## Troubleshooting

| Problem | Try |
| --- | --- |
| Praxis is still listed after you removed it | Close the app completely and reopen it. Reloading the window wasn't enough in Claude Desktop and VS Code |
| Extraction fails on Windows | Extract to a short path such as `C:\PX`. Don't skip files |
| `/praxis` does not appear | Check that `SKILL.md` sits at the exact path in your app's guide, that you opened the project folder itself, and that policy allows custom skills |
| It reads the guides but can't run a lookup | Use the mode that can run commands (Agent mode in Copilot) and check Python. In the ChatGPT session we tested, files could be read but not run |
| Cursor lists Praxis, but no commands or guides are found | Usually only the `.cursor-plugin` folder was copied. [Check the folder](PLUGIN-CURSOR.md#listed-in-cursor-but-nothing-works) |
| Cursor shows a red Git error | You don't need **Add plugin source**. [Why](PLUGIN-CURSOR.md#listed-in-cursor-but-nothing-works) |
| Two Praxis entries | Remove one |
| It says required rules are missing | That stop is deliberate. Reinstall from a verified download |

## What has been tested

These are separate observations. None of them means "works everywhere".

- **Published 1.6.0:** all seven packages and their checksums were verified during the release. The final files were not reinstalled in every app. See the [release record](releases/1.6.0.md).
- **1.7 development packages:** all seven build on Linux and Windows and serve their 38 bundled samples. They were installed in clean Linux containers with no account signed in: VS Code 1.151.1 (six of six in-app checks), Copilot CLI 1.0.129 (plugin and both skills) and Claude Code 2.1.358. No AI conversation was run in any of them. In Cursor 3.37.9 on Windows, the owner confirmed `/praxis`, which reported AIPF 8.12, and the design lookup.
- **Codex, 1.7 development packages:** the OpenAI ZIP installs in Codex CLI 0.180.0 on Linux as shipped. The universal skill still shows its six bundled copies by name there, but no longer offers them unless you select them. No AI conversation was run in those checks. Separately, on 31 December 2026, the owner used an earlier, hand-prepared 1.7 package in Codex on Windows: it reported AIPF 8.12, and the design lookup returned results. The ZIP as shipped has not been tried on Windows, in the Codex desktop app or as a ChatGPT upload.
- **Known change ahead:** Copilot CLI warns that installing a plugin from a local folder is deprecated.
- **Size:** 1.7 packages are about 30 MB, twice the size of 1.6.0, because the samples and their libraries are included.
- **Earlier versions:** the shared plugin was used in Claude Desktop Code and Cowork, and Codex ran a synchronized OpenAI plugin. Those results belong to the builds in the [1.5.0 record](releases/1.5.0.md).

Official documentation: [Claude marketplaces](https://code.claude.com/docs/en/plugins/create-marketplace), [Claude app plugins](https://support.claude.com/en/articles/13837440-use-plugins-in-claude), [VS Code plugins](https://code.visualstudio.com/docs/agent-customization/agent-plugins), [Agent Skills](https://agentskills.io/specification), [Cursor plugins](https://cursor.com/docs/reference/plugins).

---

The rest of this page is for maintainers.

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
