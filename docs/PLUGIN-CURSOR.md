# Praxis Cursor plugin

This native Cursor source adapter was developed in the v1.5.0 integration workstream. Its manifest version matches the selected source; that alone does not establish a published release or Marketplace listing. See the [unified installation guide](PLUGIN-DISTRIBUTION.md). The canonical framework, five specialist guides, registry, catalog, notices and lookup scripts are unchanged. No separate service, MCP server, hook, token or dependency installation is supplied.

## Source validation

From the reviewed checkout, use Node.js to run `node scripts/validate-cursor-plugin.mjs` and `node --test tests/cursor/validator.test.mjs`. The validator checks this adapter's required inventory, version parity, explicit skill discovery and activation settings, relative component paths, frontmatter, and resource presence. It is not an official Cursor validator, native activation test or publisher signature check. Use the existing Praxis regression and source-integrity checks for canonical resources.

## Local native qualification (bounded candidate observations)

Use a pinned, reviewed, complete checkout or the verified full Cursor archive from the consolidated builder, not the overlay by itself. Copy the complete plugin directory into `~/.cursor/plugins/local/praxis/` (Windows: `%USERPROFILE%\.cursor\plugins\local\praxis\`). Do not overwrite an existing installation; keep a recovery copy and remove duplicate marketplace/local installations before the isolated test. Do not symlink to a checkout outside the local plugin directory. Reload Cursor and inspect Customize. Select This PC (local) in the tested environment; cloud mode was not qualified. Local import availability depends on the host and organization policy.

- Select `/praxis` explicitly and verify actual framework and registry reads from the installed root, then one authorized ranked design lookup. The manifest points to a dedicated explicit-only skill adapter; canonical specialist guides remain resources, not separately registered Cursor plugin skills. Do not infer native behavior from the static configuration.
- Select `/builder-payload` for a distinct Builder handoff, or `/recommend-design` for an authorized read-only lookup. The lookup uses the actual mode and platform, omitting an unspecified platform. Python is optional for reading the framework but is needed for the ranked script.
- In a fresh unrelated session, confirm no Praxis governance, rule or lookup runs. Record actual skill/command activity, the exact source revision, Cursor version, scope and observed failures. Remove only the test plugin directory to uninstall; reload and confirm it is gone.

Local discovery, explicit skill and recommend-design execution and removal passed with notes; builder-payload was not exercised. See [candidate evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7274568383). Public submission is a separate owner-authorized release transition, after native qualification and integrated regression. No submission has been made. References: [Cursor plugin reference](https://cursor.com/docs/reference/plugins), [local plugin testing](https://cursor.com/docs/plugins), [explicit skill invocation](https://cursor.com/docs/skills).
