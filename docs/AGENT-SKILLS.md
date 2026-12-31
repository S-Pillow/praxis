# Praxis for GitHub Copilot and Agent Skills

<!-- release-status -->
**Version:** the downloads below are the published [Praxis 1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) with AIPF v8.11. Praxis 1.7 with AIPF v8.12 is not released yet.

Each package is self-contained. There is no server, API key or automatic activation. Install **one**:

| Package | Choose it for |
| --- | --- |
| [Copilot plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Plugin_v1.6.0.zip) | Copilot in VS Code, managed from the plugin screen |
| [Copilot skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Skill_v1.6.0.zip) | Copilot, as a folder in your project or home directory |
| [Universal Agent Skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Agent_Skill_v1.6.0.zip) | Any other assistant that supports [Agent Skills](https://agentskills.io/specification) |

Compare your download with the [published checksums](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt). On Windows, extract to a short path such as `C:\PX`, and don't skip files if extraction reports an error.

## Install the Copilot plugin

1. Extract the ZIP into a new folder. You need the inner `praxis` folder, the one that contains `plugin.json`.
2. In VS Code, open the Command Palette and run **Chat: Install Plugin from Source**. Choose that folder and read the trust prompts. Whether this is available depends on your VS Code and Copilot versions, account and organization.
3. Start a new Copilot chat in **Agent mode** and pick Praxis from the slash menu, normally `/praxis:praxis`. Ask mode may read the guides but can't run the design lookup.

## Or install a skill folder

Extract the whole `praxis/` folder into one of these places. Don't overwrite an existing one.

| Package | One project | All your projects |
| --- | --- | --- |
| Copilot skill | `<project>/.github/skills/` | `~/.copilot/skills/` |
| Universal skill | `<project>/.agents/skills/`, or your assistant's own skills folder | See your assistant's documentation |

`SKILL.md` should end up at `.../skills/praxis/SKILL.md`. Open the project itself, not the skill folder, start a new chat and select `/praxis`. In PowerShell you can check the path with `Test-Path "C:\PX\Test\.github\skills\praxis\SKILL.md"`.

The Copilot skill can't be started by the model on its own. The universal skill uses the standard's minimal format, so another host may load it automatically, but its instructions forbid activation unless Praxis is selected. Some hosts also search subfolders and list the bundled copies as separate skills. In Codex CLI 0.180.0, the copies in 1.6.0 may also start unasked; from 1.7 they don't. For Codex, [use the route in the installation guide](https://github.com/S-Pillow/praxis/blob/main/docs/PLUGIN-DISTRIBUTION.md#codex).

## Check it, and remove it

Ask: *"Which AIPF version, specialists and source commit are loaded? Change nothing."* Then ask for one design lookup, which needs Python. In a new, unrelated chat, Praxis should stay silent.

To remove it, use the same plugin screen or delete the folder you added. If it still appears, close VS Code completely; reloading the window may not be enough.

[Working with Praxis](https://github.com/S-Pillow/praxis/blob/main/docs/USING-PRAXIS.md) has requests to copy. The [installation guide](https://github.com/S-Pillow/praxis/blob/main/docs/PLUGIN-DISTRIBUTION.md) covers other hosts, updates and recovery.

## For maintainers

```bash
python scripts/package_agent_skills.py --ref HEAD --out ../praxis-skills-candidate
```

This builds from the exact committed source, keeps every source file and adds no hook or MCP server. It installs and publishes nothing. `--release` requires the exact matching version tag. The plugin uses Agent Plugins 1.0 with one skill directory.

VS Code also documents installs from a Git repository and marketplace links. Do not advertise either until installing, updating and removing Praxis that way has been observed.

**Evidence.** The v1.5.0 candidate Copilot plugin and standalone skill both exercised local Agent-mode ranked lookup; Ask mode did not provide a runner. Plugin removal was confirmed; standalone discovery required a full restart, with post-restart absence not independently established. Negative-control traces were incomplete. See [candidate evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7282630994) and [release closure](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368). The final tag-bound packages were built and verified, not freshly installed in every host.

For 1.7, both Copilot packages and the universal skill were installed in Copilot CLI 1.0.129 in a clean Linux container, without running an AI session. Copilot CLI warned that installing plugins from a local folder is deprecated and that only marketplace installs will remain.

When a host or package changes, record the archive checksum, source commit, host version, scope, visible skill, actual framework and registry reads, lookup result, silence in an unrelated chat and removal. A static check is not a pass in the real app.

References: [VS Code agent plugins](https://code.visualstudio.com/docs/agent-customization/agent-plugins), [VS Code Agent Skills](https://code.visualstudio.com/docs/agent-customization/agent-skills), [Copilot plugin reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference).
