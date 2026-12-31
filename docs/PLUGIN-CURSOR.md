# Praxis in Cursor

<!-- release-status -->
**Version:** the downloads below are the published [Praxis 1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) with AIPF v8.11. Praxis 1.7 with AIPF v8.12 is not released yet.

The plugin adds one skill and two commands. It has no server, hook, token or dependency to install, and does nothing until you select it.

## Install

1. Download the [Cursor plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Cursor_Plugin_v1.6.0.zip) and compare it with the [published checksums](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt).
2. If you already have Praxis in Cursor, move the old copy outside the `plugins` folder as a backup. Turn off any other Praxis plugin.
3. Extract the complete archive into a new folder, so that `README.md` sits directly inside it:
   - macOS and Linux: `~/.cursor/plugins/local/praxis/`
   - Windows: `%USERPROFILE%\.cursor\plugins\local\praxis\`
4. Reload Cursor and look for Praxis under Customize.
5. Start a **local** chat (This PC). Cloud mode has not been qualified.

Use a real folder there, not a link to a checkout somewhere else. Your organization's policy may restrict local plugins.

## Use

| Command | For |
| --- | --- |
| `/praxis` | Any task you want done with Praxis |
| `/recommend-design` | A read-only design catalog lookup |
| `/builder-payload` | A self-contained brief for a separate agent |

To check the installation, run `/praxis` and ask: *"Which framework version is loaded? Change nothing."* Then try one `/recommend-design` request. It needs Python; the rest does not. [Working with Praxis](USING-PRAXIS.md) has requests to copy.

## Remove

Delete only the `praxis` folder you installed, then reload. If the commands are still listed, close Cursor completely and open it again.

## For maintainers

From the repository, run:

```bash
node scripts/validate-cursor-plugin.mjs
node --test tests/cursor/validator.test.mjs
```

These check the adapter's files, versions, activation settings and paths. They are not an official Cursor validator, a test of the real app or a signature check.

When a package or Cursor version changes, also confirm in the real app: actual framework and registry reads from the installed folder, one ranked lookup, and that nothing from Praxis runs in a fresh, unrelated chat. Record the source revision, Cursor version, scope and any failure.

**Evidence.** Candidate local discovery, explicit skill and recommend-design execution and removal passed with notes; builder-payload was not exercised and cloud execution remains unqualified. See [candidate evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7274568383). The final tagged archive was built and verified ([release closure](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368)); no fresh native reinstall of that artifact is asserted. Marketplace submission remains a separate owner-authorized decision; none was performed for v1.5.0. For 1.7, the static checks pass; a test in the real Cursor app has not been recorded yet.

References: [Cursor plugin reference](https://cursor.com/docs/reference/plugins), [local plugin testing](https://cursor.com/docs/plugins), [explicit skill invocation](https://cursor.com/docs/skills).
