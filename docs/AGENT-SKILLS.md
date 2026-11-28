# Praxis for VS Code and GitHub Copilot — distribution candidate

This is part of the v1.5.0 distribution candidate, based on the unmerged v1.4.1 packaging work. See the [unified installation guide](PLUGIN-DISTRIBUTION.md). Packages retain the selected source version and carry candidate filenames; no v1.5.0 release or supported-host claim is made. AIPF v8.10.1, specialist bodies, registry, catalog, knowledge and notices are unchanged. No public marketplace approval, extension, server, API key or automatic activation is required by Praxis.

## Try the Copilot plugin

1. Verify the ZIP against the accompanying SHA256SUMS.txt from the trusted candidate source. Extract it into a new directory. Choose the `praxis` folder containing `plugin.json`, not the ZIP itself or the outer folder.
2. In VS Code select the Copilot harness. Open the Command Palette and run **Chat: Install Plugin from Source**. Choose the extracted local plugin folder (or use Chat: Open Customizations > Plugins > add under User or Workspace). Review trust prompts. Availability depends on VS Code/Copilot version, account and organizational policy.
3. Start a fresh Copilot chat in a disposable workspace. Select the Praxis skill from the slash menu (plugin-prefixed name, normally `/praxis:praxis`). Ask it to report the loaded framework version, specialist registry and source commit without changing files. Then explicitly authorize one representative design-catalog lookup. Inspect the actual file/tool activity. Python is needed only for the ranked helper. Do not infer tool access from successful skill discovery.
4. In an unrelated fresh chat, confirm that Praxis does not activate. Uninstall using the same plugin management interface. Keep only one Praxis installation to avoid duplicate skill resolution.

## Skill-only alternative

Use the Copilot Skill ZIP for VS Code/Copilot. Extract the full `praxis/` directory to `<project>/.github/skills/` for a project or `~/.copilot/skills/` for personal use. Do not replace an existing directory. Restart/reopen the chat and select `/praxis`. Remove only the installed directory to uninstall. The Copilot loader sets `disable-model-invocation: true`. The separate Agent Skill ZIP uses the open standard's minimal frontmatter; other hosts may use different discovery paths and may load it automatically, but the loader expressly forbids activation unless Praxis is selected. Other hosts remain unqualified.

## Build and GitHub distribution

From the reviewed checkout, use `python scripts/package_agent_skills.py --ref HEAD --out ../praxis-skills-candidate`. This reuses the v1.4.1 raw Git blob and framework verification and deterministic archive primitives. It reads the exact committed source, preserves every source file in the skill directory, and includes no executable hook or MCP server. It does not install, update or remove anything. The candidate version is derived from the selected source; publication remains separately authorized. The portable plugin uses Agent Plugins 1.0, with one immediate skill directory.

VS Code also documents direct Git repository installs and marketplace deep links. The existing Claude-format repository marketplace is a compatibility path to evaluate after its separate qualification and integration; it is not yet a verified VS Code install route. Do not publish a live install badge or advertise remote installation until exact native installation, update and uninstall are observed. A generated portable artifact or separately approved distribution ref can be selected after that evidence. No OpenAI publisher approval is involved.

References: [VS Code agent plugins](https://code.visualstudio.com/docs/agent-customization/agent-plugins), [VS Code Agent Skills](https://code.visualstudio.com/docs/agent-customization/agent-skills), [Copilot plugin reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference), [Agent Skills specification](https://agentskills.io/specification).

## Qualification gate VS-NATIVE-01

Record exact archive checksum and source commit, VS Code version, Copilot harness, user/workspace scope, visible skill, actual framework and registry resource access, catalog helper result, unrelated-task nonactivation and uninstall. Record any blocked or unsupported step; a static archive or external Python test is not a native pass. Keep PR #20 unchanged and do not merge, tag, publish or submit to a marketplace without separate approval.
