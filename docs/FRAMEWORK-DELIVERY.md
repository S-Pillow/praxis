# Framework delivery — integration candidate

For the full consolidated release-preparation sequence and host-specific evidence, see [release plan](RELEASE-PLAN.md). The optional startup stage is a project-local preparation, not a new plugin or a requirement for every host.

The v8.11 Operational entry is authoritative. Delivery, activation, consultation, permission and preflight are distinct. The independent Builder receives only its payload. The helper does not inspect target state, decide a path, install anything, or grant authority. Current published Praxis v1.5.0 remains v8.10.1.

## Explicit Codex startup preparation

For a new disposable governed workspace, an authorized operator can generate a startup packet from the pinned Praxis checkout **before** opening a new session. Run from the Praxis root (Python 3.10+):

`python -B -m scripts.host_initialization --selected --role direct --baseline unknown --chapter21 unknown --out ../praxis-startup-stage`

Supply `11`/`12` and `active`/`inactive` only for established preliminary facts; they do not replace canonical route confirmation. `--metadata` prints the expected identity, not a delivery receipt. The optional `--out` stages `AGENTS.md`, project-local configuration and expected metadata in a **new** directory. Existing destinations are rejected; an incomplete stage is not usable. Without `--out` the exact UTF-8 instruction packet is stdout. Install a complete stage only in the intended, authorized workspace without overwriting existing instructions, trust settings or project configuration. The tested project-local `.codex/config.toml` sets `project_doc_max_bytes = 262144`. Preserve inherited instructions and account for the effective aggregate cap; the 16 KiB reserve is not proof of host delivery. If an existing project cannot safely compose instructions and fit the host budget, do not use this method without resolving the conflict. No global setting changes. Explicit selection in the initial user message is still required; do not use this prepared workspace for an independent Builder or unrelated work.

In the new session verify actual available canonical text and the required prerequisites before any target observation. A marker alone is not proof. Do not treat startup inclusion as authorization. If incomplete, use verified exact bounded delivery before discovery, or stop. Use the same Operational entry recovery route after loss of reliable context; regenerate for a new session or explicitly retrieve the current prerequisite plan before recovery observations. Automatic native compaction-hook reinjection has not been implemented or qualified. Do not rely on prior receipts or revive ended authority.

## Progressive delivery (all accessible command hosts)

`python -B scripts/framework_delivery.py plan --projection framework/references --stage prerequisites --baseline unknown --chapter21 unknown`

Follow the plan with `page` and the exact same selection arguments plus the returned plan ID and requested page number (see `--help` for the command contract). For additional rules use `--stage rules --view <exact-view-id>` after canonical applicability and dependency selection; the manifest contains exact locators, not semantic dependency closure. Use `--stage full` if the selective index is unavailable or the entry requires full fallback. Do not skip or truncate a rule to meet a budget. Compare captured output with the complete plan (`check`); transport metadata is not proof of agent attention. If identity or required text remains unavailable, stop dependent work.

Cursor, VS Code, portable Agent Skills and ChatGPT use their canonical Praxis entry and actual authorized resource reader/runner. Native startup injection is demonstrated only for the isolated Codex Desktop configuration, not assumed for these other hosts. If their reader cannot supply complete required text, follow the canonical stop/fallback route. No new hooks, permissions, server or global install are provided.
