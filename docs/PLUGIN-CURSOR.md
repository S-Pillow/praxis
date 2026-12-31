# Praxis in Cursor

<!-- release-status -->
**Version:** the downloads below are the published [Praxis 1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) with AIPF v8.11. Praxis 1.7 with AIPF v8.12 is not released yet.

The plugin adds one skill and two commands. It has no server, hook, token or dependency to install, and does nothing until you select it.

## Install

1. Download the [Cursor plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Cursor_Plugin_v1.6.0.zip) and compare it with the [published checksums](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt).
2. If you already have Praxis in Cursor, move the old copy outside the `plugins` folder as a backup. Turn off any other Praxis plugin.
3. Extract the ZIP, then put **everything** from it into a new folder named `praxis`:
   - macOS and Linux: `~/.cursor/plugins/local/praxis/`
   - Windows: `%USERPROFILE%\.cursor\plugins\local\praxis\`

   The ZIP contains a small folder called `.cursor-plugin`. That is only the label Cursor reads, not the plugin. Don't copy it, or its contents, on its own.
4. Compare the result with this. These all sit directly inside `praxis`, beside other files and folders:

   ```text
   praxis/
     .cursor-plugin/
       plugin.json
     catalog/
     commands/
     framework/
     knowledge/
     packaging/
     rules/
     scripts/
     skills/
     PRAXIS.md
     README.md
   ```

5. Reload Cursor and look for Praxis under Customize. Cursor loads this folder by itself, so there is nothing to add there. Don't use **Add plugin source > From Local Repository**: it expects a Git repository.
6. Start a **local** chat (This PC). Cloud mode has not been qualified.

On Windows, PowerShell can do step 3 for you. Change the first path to where you saved the ZIP:

```powershell
Expand-Archive "$HOME\Downloads\Praxis_Cursor_Plugin_v1.6.0.zip" "$HOME\.cursor\plugins\local\praxis"
```

Use a real folder there, not a link to a checkout somewhere else. Your organization's policy may restrict local plugins.

### Listed in Cursor, but nothing works?

Seeing Praxis under Customize only proves that Cursor found the label. Look inside the `praxis` folder:

| You see | What happened | Fix |
| --- | --- | --- |
| `plugin.json` directly inside, and no `skills` or `framework` folder | Only the contents of `.cursor-plugin` were copied | Empty the folder and copy everything from the ZIP |
| Only `.cursor-plugin` | Only that folder was copied | The same |
| The right files, but a red error such as `Failed to resolve git ref "HEAD"` | You used **From Local Repository** on an unpacked ZIP | Skip that screen. The folder in `plugins/local` is enough |
| One folder with everything inside it | It was extracted one level too deep | Move the contents up into `praxis` |

Then reload Cursor and run the check below.

## Use

| Command | For |
| --- | --- |
| `/praxis` | Any task you want done with Praxis |
| `/recommend-design` | A read-only design catalog lookup |
| `/builder-payload` | A self-contained brief for a separate agent |

To check the installation, run `/praxis` and ask: *"Which framework version is loaded? Change nothing."* Then try one `/recommend-design` request. It needs Python; the rest does not. [Working with Praxis](USING-PRAXIS.md) has requests to copy.

## Remove

Uninstall the entry marked **Local** in Cursor, or delete the `praxis` folder yourself, then reload. **Uninstalling a Local entry makes Cursor delete that folder**, so keep the ZIP and never keep your only copy of anything there. If the commands are still listed, close Cursor completely and open it again.

## For maintainers

From the repository, run:

```bash
node scripts/validate-cursor-plugin.mjs
node --test tests/cursor/validator.test.mjs
```

These check the adapter's files, versions, activation settings and paths. They are not an official Cursor validator, a test of the real app or a signature check.

When a package or Cursor version changes, also confirm in the real app: actual framework and registry reads from the installed folder, one ranked lookup, and that nothing from Praxis runs in a fresh, unrelated chat. Record the source revision, Cursor version, scope and any failure.

**Evidence.** Candidate local discovery, explicit skill and recommend-design execution and removal passed with notes; builder-payload was not exercised and cloud execution remains unqualified. See [candidate evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7274568383). The final tagged archive was built and verified ([release closure](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368)); no fresh native reinstall of that artifact is asserted. Marketplace submission remains a separate owner-authorized decision; none was performed for v1.5.0. For the 1.7 candidate, the static checks pass, and on 31 December 2026 `/praxis` worked in Cursor 3.37.9 on Windows and reported AIPF 8.12. `/recommend-design` has not been confirmed there, and `/builder-payload` has not been tried.

References: [Cursor plugin reference](https://cursor.com/docs/reference/plugins), [local plugin testing](https://cursor.com/docs/plugins), [explicit skill invocation](https://cursor.com/docs/skills).
