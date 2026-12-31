# Framework delivery

This page is for assistants and integrators. It explains how the exact AIPF text reaches an agent without loading all of it at once.

- **Most hosts:** [progressive delivery](#progressive-delivery-all-accessible-command-hosts), one checked page at a time.
- **Text still in context:** [reuse it](#reuse-of-text-still-in-context---held) instead of reading it again.
- **Codex Desktop, optional:** [prepared startup](#explicit-codex-startup-preparation).

In five practical tests of 1.7, no agent followed the prescribed reading order; they read in large parallel pieces. Expect that, and check what was actually read. Simplifying this is planned for after 1.7.

The optional startup stage is a project-local preparation, not a new plugin or a requirement for every host.

The v8.12 Operational entry is authoritative for the current development candidate. Delivery, activation, consultation, permission and preflight are distinct. The independent Builder receives only its payload. The helper does not inspect target state, decide a path, install anything, or grant authority. Published Praxis v1.6.0 incorporates v8.11; v1.5.0 remains the v8.10.1 recovery anchor.

## Explicit Codex startup preparation

For a new disposable governed workspace, an authorized operator can generate a startup packet from the pinned Praxis checkout **before** opening a new session. Run from the Praxis root (Python 3.10+):

`python -B -m scripts.host_initialization --selected --role direct --baseline unknown --chapter21 unknown --out ../praxis-startup-stage`

Supply `11`/`12` and `active`/`inactive` only for established preliminary facts; they do not replace canonical route confirmation. `--metadata` prints the expected identity, not a delivery receipt. The optional `--out` stages `AGENTS.md`, project-local configuration and expected metadata in a **new** directory. Existing destinations are rejected; an incomplete stage is not usable. Without `--out` the exact UTF-8 instruction packet is stdout. Install a complete stage only in the intended, authorized workspace without overwriting existing instructions, trust settings or project configuration. The tested project-local `.codex/config.toml` sets `project_doc_max_bytes = 262144`. Preserve inherited instructions and account for the effective aggregate cap; the 16 KiB reserve is not proof of host delivery. If an existing project cannot safely compose instructions and fit the host budget, do not use this method without resolving the conflict. No global setting changes. Explicit selection in the initial user message is still required; do not use this prepared workspace for an independent Builder or unrelated work.

In the new session verify actual available canonical text and the required prerequisites before any target observation. A marker alone is not proof. Do not treat startup inclusion as authorization. If incomplete, use verified exact bounded delivery before discovery, or stop. Use the same Operational entry recovery route after loss of reliable context; regenerate for a new session or explicitly retrieve the current prerequisite plan before recovery observations. Automatic native compaction-hook reinjection has not been implemented or qualified. Do not rely on prior receipts or revive ended authority.

## Progressive delivery (all accessible command hosts)

`python -B scripts/framework_delivery.py plan --projection framework/references --stage prerequisites --baseline unknown --chapter21 unknown`

Follow the plan with `page` and the exact same selection arguments plus the returned plan ID and requested page number (see `--help` for the command contract). For additional rules use `--stage rules --view <exact-view-id>` after canonical applicability and dependency selection; the manifest contains exact locators, not semantic dependency closure. Use `--stage full` if the selective index is unavailable or the entry requires full fallback. Do not skip or truncate a rule to meet a budget. Compare captured output with the complete plan (`check`); transport metadata is not proof of agent attention. If identity or required text remains unavailable, stop dependent work.

For incomplete native startup or any progressive recovery, use one page per model-visible tool response; do not concatenate page commands, parallel batches or multiple pages into a wrapper response. Reconcile actual visible page sequence, plan identity, range contents and host truncation warnings before counting coverage. Re-request the specific missing or incomplete page before reading the PCR or observing the target. If necessary, reduce `--max-output` within the supported range and establish coverage against the new plan, or use verified bounded canonical fallback; stop when required text cannot be delivered. A footer alone is insufficient. `check-page` takes the same selection arguments, `--plan-id`, `--page`, and the actual captured raw page on stdin; it rejects missing, changed, truncated, wrong or aggregated bytes. `check` retains the complete ordered-transcript contract. Neither check of locally regenerated stdout nor a local file proves what reached the model. If actual raw response bytes cannot be captured, do not claim exact transport verification; reconcile actual visible content and stop if completeness is uncertain. After context loss establish coverage anew, not from an old receipt.

Cursor, VS Code, portable Agent Skills and ChatGPT use their canonical Praxis entry and actual authorized resource reader/runner. Native startup injection is demonstrated only for the isolated Codex Desktop configuration, not assumed for these other hosts. If their reader cannot supply complete required text, follow the canonical stop/fallback route. No new hooks, permissions, server or global install are provided.

## Part 1 applicability navigation

The optional startup producer includes a line-numbered Part 1 locator derived from the verified canonical projection, including headings, first table-cell labels and abbreviated prose prefixes. It is navigation only, separate from the exact framed canonical text. Screen all relevant rows, retrieve complete applicable rules and dependencies, and reconcile visible coverage before Preflight. For non-native readers use verified canonical locators and actual rule text. This aid is not a rule selector, an attention receipt, or a substitute for the canonical Step 4 applicability decision. Startup cap, fallback and explicit role exclusion remain unchanged.

## v1.7 route navigation (V17-02/03)

Use the existing prerequisite plan before target observation. v8.12 includes the complete Section 5.3 discretion family early, before material implementation selection, classification or delegation. After authorized observation and route confirmation, the optional treatment plan supplies Sections 9.1/9.2 (and 9.4 for a batch):

`python -B scripts/framework_delivery.py plan --projection framework/references --stage treatment --baseline 12 --role direct`

After actual eligibility and applicability decisions, an explicitly selected route plan locates known dependencies:

`python -B scripts/framework_delivery.py plan --projection framework/references --stage route --baseline 12 --role direct --treatment compact --view s7 --view s5.4`

These are examples, not a recommendation to use Compact or only these views. Add each applicable companion using `--chapter 13` through `--chapter 20`; select `--group platform` only when active, and `--role prompt-agent --group orchestration` for a distinct Builder workflow. Select both groups when both apply. Use `--visual` only when Chapter 14 and the applicable Chapter 21 visual controls are active, and `--batch` only for an eligible Compact batch. A proposed batch may select `--batch` at the treatment-reading stage; a Managed batch route is rejected. Apply Sections 9.2 and 9.4 to split invalid authorization shapes rather than changing treatment to bypass eligibility. Supply task-sensitive Part 1 and shared dependencies using repeated `--view`. The complete applicability screen and all referenced dependencies remain the reader's responsibility. The helper does not determine eligibility, authority, retained context, semantic closure or readiness. A distinct Builder does not use this route.

Use identical selection arguments and returned plan ID for each page. Overlapping selected canonical ranges are deduplicated in first-occurrence order; the prerequisite, rules and full stage interfaces remain; v8.12 source and prerequisite changes invalidate previous plan and startup identities. If selective verification fails, use the canonical full-load fallback. Do not use a partial route plan in place of required fallback.

Optional `recover` with the same selection arguments and plan ID accepts an ordered JSON list on stdin containing `{"page":1,"raw_hex":"..."}` entries (actual captured frame bytes encoded as hex). It reports the verified ordered prefix, remaining pages, next page and issues. Do not supply regenerated output or assume a successful check proves model-visible attention. Reconcile errors and real context before continuing; no new mandatory receipt, state database or report. After context loss recover current authority and actual available rule text under the Operational entry. Existing check and check-page commands remain strict.

### Reuse of text still in context (`--held`)

A route overlaps the prerequisites and treatment text already delivered. Measured on the pinned v8.11 projection with an 8,192-byte cap, that is 32,578 bytes: 36% of a Compact or Managed direct route and 26% of a UI route. The Operational entry permits reuse of exact, still-valid material in reliable context, so the route can skip it:

`python -B scripts/framework_delivery.py plan --projection framework/references --stage route --baseline 12 --role direct --treatment managed --change-verification --held <prerequisite-plan-id> --held <treatment-plan-id>`

The summary lists `held_plan_ids` and every omitted range. IDs are matched against current prerequisite and treatment plans; a guessed, stale or other plan ID is rejected. `--held` is the reader's statement that the text is still available. The helper cannot verify that, so leave it out after a reset, rollover or any doubt. Page, check and recover commands take the same `--held` arguments. Without the option, the full current plan is used. Prior-version plan IDs are not valid for v8.12.

### Shared locator and common route dependencies (increment 2)

For any compatible command reader, `python -B scripts/framework_delivery.py locator --projection framework/references` returns a bounded locator identity and page count. Repeat with `--plan-id <locator_id> --page <n>` and the same cap to retrieve one navigation page per response. The locator covers every meaningful Part 1 source line, including all Section 7 rows. It is the same navigation source as the native startup packet, not canonical rule text. Use actual complete selected rules before decisions.

The route plan now includes the common Section 3, Section 5 universal and named Section 5.3/5.4, and Section 10 families named in Step 4. Include `--change-verification` for change/verification work to locate the three expressly named Section 7 rows; still screen the entire Section 7 inventory and select all applicable rows with `--view`. Select applicable conditional dependencies using `--condition semantic-negative`, `artifact-deployment`, `rollback`, `third-party-diagnosis`, `stop-conflict`, `correction`, `constraints`, `acceptance-challenge`, `recurrence`, or `supplemental-gate`. Stop/conflict selection supplies Sections 5.1 and 5.2; explicitly select Chapter 20 when Section 8 Order 5 activates it. Routine mixed-source evidence alone does not activate Chapter 20. Other dependencies, including T2–T8 and affected verification, remain explicit. No complete semantic dependency claim. A new route identity reflects these selections; prior-version evidence remains historical and does not qualify the new startup bytes.
