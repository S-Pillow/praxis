# Praxis Cursor plugin

**Current release:** [Praxis v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) includes AIPF v8.11. All seven packages and checksums were verified in the release runner. Historical host observations below remain bound to their tested versions; final native reinstall was not established. See [release evidence](releases/1.6.0.md).

The native Cursor plugin is available in the [published Praxis v1.6.0 release](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0). Download the [Cursor plugin ZIP](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Cursor_Plugin_v1.6.0.zip) and verify it against the [SHA-256 checksum index](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt). GitHub distribution is not a Cursor Marketplace listing. See the [unified installation guide](PLUGIN-DISTRIBUTION.md). The published v1.6.0 expands advisory guidance and uses v8.11; exact source and package identity determine which version is installed. No separate service, MCP server, hook, token or dependency installation is supplied.

## Source validation

From the reviewed checkout, use Node.js to run `node scripts/validate-cursor-plugin.mjs` and `node --test tests/cursor/validator.test.mjs`. The validator checks this adapter's required inventory, version parity, explicit skill discovery and activation settings, relative component paths, frontmatter, and resource presence. It is not an official Cursor validator, native activation test or publisher signature check. Use the existing Praxis regression and source-integrity checks for canonical resources.

## Install and use locally

Use the verified complete Cursor archive or a pinned, reviewed, complete checkout, not the overlay by itself. Copy the complete plugin directory into `~/.cursor/plugins/local/praxis/` (Windows: `%USERPROFILE%\.cursor\plugins\local\praxis\`). Do not overwrite an existing installation; keep a recovery copy and remove duplicate marketplace/local installations before installation or an isolated qualification test. Do not symlink to a checkout outside the local plugin directory. Reload Cursor and inspect Customize. Select This PC (local) in the tested environment; cloud mode was not qualified. Local import availability depends on the host and organization policy.

- Select `/praxis` explicitly and verify actual framework and registry reads from the installed root, then one authorized ranked design lookup. The manifest points to a dedicated explicit-only skill adapter; canonical specialist guides remain resources, not separately registered Cursor plugin skills. Do not infer native behavior from the static configuration.
- Select `/builder-payload` for a distinct Builder handoff, or `/recommend-design` for an authorized read-only lookup. The lookup uses the actual mode and platform, omitting an unspecified platform. Python is optional for reading the framework but is needed for the ranked script.
- For qualification of a changed host or package, in a fresh unrelated session confirm no Praxis governance, rule or lookup runs. Record actual skill/command activity, the exact source revision, Cursor version, scope and observed failures. Remove only the installed Praxis plugin directory to uninstall; reload and confirm it is gone. Fully restart the host if discovery remains cached.

## Qualification and publication

Candidate local discovery, explicit skill and recommend-design execution and removal passed with notes; builder-payload was not exercised and cloud execution remains unqualified. See [candidate evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7274568383). The final tagged archive was built and verified ([release closure](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368)); no fresh native reinstall of that artifact is asserted. Marketplace submission remains a separate owner-authorized decision; none was performed for v1.5.0. References: [Cursor plugin reference](https://cursor.com/docs/reference/plugins), [local plugin testing](https://cursor.com/docs/plugins), [explicit skill invocation](https://cursor.com/docs/skills).

Current v1.6.0 package and publication evidence: [verified release record](releases/1.6.0.md). Prior native observations do not establish a new installation or universal host support.
