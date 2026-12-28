<p align="center">
  <img src="docs/assets/readme/praxis-hero.svg" alt="Praxis — Intelligence into action. Governance, specialist expertise and disciplined execution." width="100%" />
</p>

<p align="center">
  <strong>A unified AI-assisted development system: from requirements and engineering decisions to implementation and verified results.</strong>
</p>

**Current release:** [Praxis v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) · AIPF v8.11 · all seven distributions published 23 December 2026. See [verified release evidence and limitations](docs/releases/1.6.0.md). The next planned release is [Intelligent Autonomy](docs/ROADMAP.md). The development candidate incorporates AIPF v8.12; this is not a new published release.

**Maintainers and AI assistants:** For every new release, start with [Releasing Praxis](docs/RELEASING.md). The repository-owned runbook documents tag-triggered automation, required checks, exact GitHub CLI fallback and release readback; it does not depend on earlier chat context.

**Start here:** [Download Praxis v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) · [Choose your installation](#quick-start). Install a plugin, VS Code extension or standalone Agent Skill for your existing AI assistant, or use a pinned repository checkout. The v1.6.0 packages include AIPF v8.11 and five registered specialist disciplines.

<p align="center">
  <a href="https://github.com/S-Pillow/praxis/releases/tag/v1.6.0"><img alt="Praxis v1.6.0 published release" src="https://img.shields.io/badge/Praxis-v1.6.0-18364a?style=flat-square" /></a>
  <a href="framework/README.md"><img alt="AIPF v8.12 candidate" src="https://img.shields.io/badge/AIPF-v8.12%20candidate-006b59?style=flat-square" /></a>
  <a href="skills/README.md"><img alt="Five registered specialists" src="https://img.shields.io/badge/Specialists-5-18364a?style=flat-square" /></a>
  <a href="https://github.com/S-Pillow/praxis/actions/runs/51301230064"><img alt="v1.6.0 release verified on Linux and Windows" src="https://img.shields.io/badge/v1.6.0%20release-verified-28765e?style=flat-square" /></a>
  <a href="LICENSE"><img alt="Apache 2.0 for original materials" src="https://img.shields.io/badge/Original%20materials-Apache--2.0-18364a?style=flat-square" /></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#specialists">Specialists</a> ·
  <a href="#how-praxis-works">How it works</a> ·
  <a href="#knowledge-and-capabilities">Knowledge</a> ·
  <a href="#verification-and-evidence">Evidence</a> ·
  <a href="#documentation">Documentation</a>
</p>

---

## What is Praxis?

AI coding assistants can generate code, but generating code is only one part of engineering a dependable product. The harder questions are often what should be built, which approach fits, what must remain unchanged, whether the result actually works, and what evidence is sufficient to accept it.

**Praxis combines structured development governance, task-specific engineering expertise, source-linked knowledge and disciplined verification in one portable agentic engineering system.** It is ForgeForward's approach to helping the AI assistant you already use work through those questions, rather than treating every request as an isolated coding prompt.

Praxis is not a new model, IDE, hosted agent platform, or collection of mandatory autonomous agents. It is a portable agentic engineering system that a compatible assistant can read and apply to the project at hand. It supports planning, new development, existing-system changes, diagnosis and review. It is distributed as host-specific plugins, a VS Code extension, standalone Agent Skills and a readable repository. No Praxis API key, global installation or running service is required; individual hosts may require their own accounts or permissions.

### What it brings together

| Layer | Contribution |
| --- | --- |
| **Governance** | The complete, unchanged [AI Prompt-First Development Framework (AIPF) v8.12](framework/README.md) establishes scope, authorization, applicable paths, verification and stop conditions. |
| **Specialist intelligence** | Five registered disciplines supply practical, conditional engineering judgment when their expertise can improve the current task. |
| **Knowledge** | Original decision guides, source-linked design references and independent technology/service capability records support informed choices. |
| **Execution** | Work directly with one agent, or have a Prompt Agent derive an operationally complete payload for a separate Builder. |
| **Evidence** | Distinguish source inspection, actual execution, independent observations and unresolved gaps; reconcile results before acceptance or release. |

AIPF remains independently maintained and can be used without Praxis. Praxis incorporates it unchanged, adds domain expertise, and integrates those contributions into a single workflow. It does not replace project requirements or introduce a competing authority.

Learn about the standalone framework at [stevenpillow.com/aipf](https://stevenpillow.com/aipf).

## Quick start

### 1. Choose your installation

Praxis v1.6.0 was published on December 23, 2026. Choose **one installation per host and scope**. The packaged distributions include their own Praxis resources; a separate repository checkout is not required for these routes.

[Release notes and all downloads](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) · [SHA-256 checksums](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt) · [Distribution identity](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/DISTRIBUTION-IDENTITY.json)

| Environment | Download | Getting started |
| --- | --- | --- |
| Claude Desktop Code / Cowork | [Claude plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Claude_v1.6.0.plugin) | Import through the host's plugin management interface where custom imports are permitted. See [distribution guide](docs/PLUGIN-DISTRIBUTION.md). |
| ChatGPT / Codex | [OpenAI plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_OpenAI_Plugin_v1.6.0.zip) | Import where custom plugins are supported; explicitly select Praxis. The synchronized plugin was exercised in Codex Desktop. See [distribution guide](docs/PLUGIN-DISTRIBUTION.md). |
| VS Code desktop | [VSIX extension](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_ForgeForward_v1.6.0.vsix) | Use Extensions → Install from VSIX. Four offline commands work without Copilot or Python. See [VS Code guide](docs/VSCODE-MARKETPLACE.md). |
| GitHub Copilot | [Copilot plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Plugin_v1.6.0.zip) or [standalone skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Skill_v1.6.0.zip) | Install the extracted plugin from source, or place the standalone skill in a supported skills directory. See [Agent Skills guide](docs/AGENT-SKILLS.md). |
| Cursor | [Cursor plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Cursor_Plugin_v1.6.0.zip) | Install into the local plugin directory and use This PC mode. See [Cursor guide](docs/PLUGIN-CURSOR.md). |
| Agent Skill-compatible hosts | [Universal Agent Skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Agent_Skill_v1.6.0.zip) | Extract the complete `praxis/` skill folder into a host-supported discovery directory. See [Agent Skills guide](docs/AGENT-SKILLS.md). |

Verify the chosen download against the published checksum index before installing. On Windows, extract archives to a short directory such as `C:\PX` to avoid path-length problems. Host version, account and organization policy determine available installation routes. Marketplace listings are separate from the GitHub release and have not been published as part of v1.6.0.

<details>
<summary><strong>Alternative: use a pinned repository checkout</strong></summary>

For a repository-aware assistant, or when a host does not support packaged imports:

```bash
git clone https://github.com/S-Pillow/praxis.git
cd praxis
git checkout v1.6.0
```

For an existing checkout, run `git fetch --tags` first. Give the assistant access to this checkout and ask it to load [`skills/praxis/SKILL.md`](skills/praxis/SKILL.md). [`AGENTS.md`](AGENTS.md) and the [repository discovery adapter](.agents/skills/praxis/SKILL.md) help compatible hosts. Opening another repository does not install Praxis globally. Pinning the published tag makes guidance and evidence reproducible; v1.5.0 remains the previous recovery baseline.

</details>

### 2. Select Praxis and provide your task

In your AI assistant, explicitly select the installed Praxis skill or ask it to use the pinned repository entry. Provide the actual task and applicable project requirements. Praxis routes through AIPF and consults material specialist expertise when needed; you do not need to select every specialist or run retrieval commands yourself.

**Example direct request:**

> Use Praxis. Investigate why an older search response can overwrite a newer result. Preserve the existing interface and public behavior. Reproduce the failure, establish its cause, and propose a focused correction and regression checks within the authorized scope.

**Example separate Builder request:**

> Use Praxis to prepare a self-contained implementation-ready Builder Payload for the approved inventory dashboard. Consult relevant specialist expertise, preserve the approved architecture and access rules, define observable positive and negative tests, and identify any required browser or independent observations. Stop at the handoff.

These are starting requests, not blanket authorizations. The assistant must establish the actual scope, permissions, accessible inputs and prerequisites.

A separate Builder receiving an authorized payload does not need its own installation of Praxis. In a chat without file or command access, supply accessible governing inputs and do not claim retrieval or tests that cannot be performed. Missing required governance blocks governed work.

### 3. Understand host capabilities

The published v1.6.0 release includes all seven packages, but host capabilities are not identical. The observations below include historical v1.5.0 host evidence; no fresh final native reinstall is asserted for v1.6.0. Candidate host qualification and final release artifact verification are separate:

- VS Code desktop: native Windows candidate qualification passed; the final tagged VSIX was built with VSCE 4.1.1 and verified, including offline runtime tests. A final native reinstall was not performed.
- GitHub Copilot: local Agent-mode ranked retrieval was exercised through the plugin and standalone skill. Ask mode lacked a runner.
- Claude Desktop Code and Cowork: shared plugin use was exercised; standalone Claude CLI marketplace installation remains unqualified.
- Cursor: local This PC plugin execution was exercised; cloud execution remains unqualified.
- ChatGPT: skills-based resource access and fallback were observed, but executable ranked retrieval was unavailable. Codex Desktop executed the synchronized plugin; exact standalone universal skill discovery in Codex remains unverified.

Python is not required to read the framework and guides. The optional ranked retrieval helper requires Python and access to packaged resources; the VS Code extension's four offline commands use local Node.js extension-host APIs instead. The [distribution guide](docs/PLUGIN-DISTRIBUTION.md) describes installation, verification, removal and recovery. Some hosts require a complete application restart after removal.

## Specialists

Praxis has **five registered specialist disciplines**, retaining their established registry identities. The v1.6.0 release expands their guidance without adding a sixth specialist. They are complementary disciplines, not five independent agents, mandatory phases, or additional approval authorities. A single task may need one, several, or none.

| Specialist | Version | Consultation modes | Main question |
| --- | --- | --- | --- |
| [UI/UX & Design Intelligence](skills/aipf-ui-ux/SKILL.md) | 0.3 | build · critique · audit | Is the experience appropriate, usable and coherent? |
| [Software Architecture & Engineering Design](skills/architecture/SKILL.md) | 0.1 | design · evolve · critique | Is the solution structured appropriately for its requirements? |
| [Security & Privacy](skills/security-privacy/SKILL.md) | 0.1 | design · harden · review | Are trust boundaries, resources and data protected? |
| [QA & Engineering Quality](skills/qa-engineering-quality/SKILL.md) | 0.1 | plan · diagnose · review | Does the solution behave correctly, and what establishes that? |
| [DevOps & Reliability](skills/devops-reliability/SKILL.md) | 0.1 | plan · diagnose · review | What is the simplest suitable operating model, and how can it be delivered, observed and recovered safely? |

### UI/UX specialist (v0.3) — Design Intelligence

Consult for material user-facing design, interface improvement, visual/usability critique and technical UI audit. Use existing brand and behavior constraints before selecting new references.

- Layout, hierarchy, typography, design systems, components and responsive states.
- Usability, keyboard/focus, contrast and accessible interaction.
- Source-linked recommendations and design tokens from the catalog; reject unsuitable references instead of copying them blindly.
- Verify applicable contrast pairs before issuing design instructions; inspect actual rendered behavior where required.
- Conditional [motion craft](skills/aipf-ui-ux/references/motion-craft.md), [interactive graphics](skills/aipf-ui-ux/references/interactive-graphics.md) and [motion quality](skills/aipf-ui-ux/references/motion-quality.md), preserving expressive design, accessible alternatives and truthful state.
- Native mobile interaction, product voice and interface copy where material; consult shared guidance below.

**Knowledge:** 5,500 source-linked catalog records. The specialist can also be used independently; a material UI request triggers the bounded read-only lookup when the catalog and runner are available.

[Skill](skills/aipf-ui-ux/SKILL.md) · [Search contract](catalog/SEARCH.md) · [Design Index](ui/catalog-explorer/README.md)

### Architecture specialist (v0.1) — Engineering Design

Consult for material new-system design, existing-system evolution and structural critique. Choose the approach that best achieves the intended result within actual constraints; prefer simplicity among comparably effective options.

- System boundaries, responsibilities, data models, interfaces and integration contracts.
- Technology/service selection, quality attributes, workload and maintainability tradeoffs.
- Preserve accepted behavior during evolution; compare retaining, extending, refactoring and replacing only where justified.
- Consider failure behavior, migration, recovery and verification implications before implementation.
- Reconcile requirement coverage, producer/consumer contracts, functional dependencies and integration order without assuming multiple agents or parallel work.

**Knowledge:** 11 progressive guides, 33 original decision cards.

[Skill](skills/architecture/SKILL.md) · [Decision index](skills/architecture/INDEX.md) · [Sources](skills/architecture/SOURCES.md) · [Requirements](docs/PRD.md#8-architecture--engineering-design)

### Security & Privacy specialist (v0.1)

Consult for material secure design, hardening and source assessment. Derive controls from actual assets, actors, threats, resources, data flows and purpose—not a universal checklist.

- Authentication, authorization, ownership, tenant boundaries and least privilege.
- Input handling, secrets, cryptography, supply-chain and agent/tool trust.
- Data minimization, collection, retention, deletion, logging and disclosure.
- Positive and negative control checks, source-bound findings, counterevidence, verified remediation and explicit reporting of unresolved risk.

**Knowledge:** Nine progressive guides, 36 original decision cards. Source review is not authority to probe live systems, install scanners, disclose data or accept risk.

[Skill](skills/security-privacy/SKILL.md) · [Decision index](skills/security-privacy/INDEX.md) · [Sources](skills/security-privacy/SOURCES.md) · [Requirements](docs/PRD.md#13-security-and-privacy-specialist)

### QA & Engineering Quality specialist (v0.1)

Consult for material test strategy, diagnosis, regression and engineering-quality review. Verify meaningful behavior and the effectiveness of the tests themselves, not just whether a test command turns green.

- Risk and impact, independent oracles, boundary/property/state and contract testing.
- Browser and user-facing behavior, failure injection, retry, recovery, concurrency and flakiness.
- Causal diagnosis, comparable baseline/candidate checks, targeted mutation and regression.
- Data integrity, maintainability, AI/agent outcomes, tool constraints, evaluation validity and appropriate abstention.

**Knowledge:** Twelve progressive guide families, 38 original decision cards, including finding and evidence continuity. Different valid agent execution paths are acceptable; an unauthorized action is not. Actual verification requires suitable tools, observers and authority. No mandatory runner or evaluation service.

[Skill](skills/qa-engineering-quality/SKILL.md) · [Decision index](skills/qa-engineering-quality/INDEX.md) · [Sources](skills/qa-engineering-quality/SOURCES.md) · [Requirements](docs/PRD.md#14-qa--engineering-quality-specialist)

### DevOps & Reliability specialist (v0.1)

Consult for material operating-model choices, release and CI evidence, infrastructure/configuration, runtime, networking, observability, recovery and resource cost. Start with the existing or simplest adequate approach; do not introduce cloud, orchestration or a new service merely because a tool exists.

- Separate plan from apply, build from publication, green status from observed behavior, backup integrity from actual recovery, and missing samples from true zero.
- Diagnose the smallest discriminating observation, preserve target and permission boundaries, and reconcile partial effects before retrying.
- Evaluate source-linked tools, actual data flows, costs, rights and limits when relevant; no mandatory scanner, integration, runtime or hosting.

**Knowledge:** Twelve progressive guide families and 33 original decision cards. [Skill](skills/devops-reliability/SKILL.md) · [Decision index](skills/devops-reliability/INDEX.md) · [Sources](skills/devops-reliability/SOURCES.md) · [Requirements](docs/PRD.md#15-devops--reliability-and-shared-documentation--repository-quality)

### Shared Documentation & Repository Quality

Use [shared guidance](knowledge/repository-quality/INDEX.md) across the relevant disciplines for audience-appropriate README and onboarding, repository health, security reporting, operational documentation, truthful claims, link semantics and actual rendering. Nine decision cards and two original runnable illustrative profiles, plus [writing quality and product voice](knowledge/repository-quality/writing-voice.md) and stale-source reconciliation; not a sixth specialist, a mandatory template or a new approval process.

### How the disciplines work together

Consider a shared dashboard that lets an owner update inventory and view aggregate activity. This illustrative scenario is not a claim that Praxis includes an inventory application.

| Discipline | Concrete contribution |
| --- | --- |
| Architecture | Choose suitable component, data and API boundaries; define update and retry semantics. |
| Security & Privacy | Establish who can modify which resource, what data is necessary and what must not be disclosed or logged. |
| UI/UX | Define clear form, keyboard/focus, loading, error and recovery states within the approved design. |
| QA | Verify allowed and denied updates, actual state changes, zero-value handling, duplicate retry prevention and observable user feedback. |
| DevOps | Choose appropriate runtime and delivery; verify readiness, safe recovery, operational cost and the actual user outcome. |
| Shared repository quality | Describe actual setup, supported version, safe first use and operational boundaries; verify material claims and rendering. |

The agent synthesizes those decisions into one coherent strategy or authorized payload. AIPF controls authorization, evidence and acceptance throughout. A minor typo does not need this full consultation; a simple backend correction does not need UI/UX merely because the product has a UI.

## How Praxis works

```mermaid
flowchart TD
  U["Task + approved project context"] --> E["Praxis unified entry"]
  E --> G["AIPF v8.12: applicable paths and scope"]
  G --> M{"Material specialist decision?"}
  M -->|Yes| S["Consult relevant disciplines"]
  K["Decision guides + catalog + shared capabilities"] -.-> S
  M -->|No| P["Derive concrete work and verification"]
  S --> P
  P --> A{"Authority and preflight satisfied?"}
  A -->|No| H["Stop affected work / resolve prerequisite"]
  A -->|Yes| X{"Execution model"}
  X -->|Direct| D["Same agent executes"]
  X -->|Distinct| T["Portable Builder Payload"]
  T --> B["Builder executes, reports and stops"]
  D --> V["Verify and reconcile actual evidence"]
  B --> V
  V --> Q{"Required criteria satisfied?"}
  Q -->|No| F["Record outcome / authorized correction or observation"]
  Q -->|Yes| O["Accept bounded work and stop or seek next authorization"]
  O -. "separate authority where applicable" .-> R["Release and verify"]
```

This is an explanatory overview, not an alternative to the canonical AIPF Path Selector or issuance rules. For this source candidate, the [v8.12 Operational entry](framework/references/operational-entry.md) establishes required exact prerequisites before target observation, and applicable rules before each decision. Follow [framework delivery](docs/FRAMEWORK-DELIVERY.md) for selective delivery, fallback, later units and recovery; do not mix versions or infer that startup context confers authority.

### Direct or separate-agent execution

| Responsibility | Direct execution | Separate Prompt Agent and Builder |
| --- | --- | --- |
| Load governance and select relevant expertise | Executing agent | Prompt Agent |
| Derive implementation and verification requirements | Executing agent | Prompt Agent creates canonical operational payload |
| Implement within scope | Same agent | Builder using accessible target files and tools |
| Verify and reconcile | Agent and required observers | Builder reports; Prompt Agent reconciles, with required observers |
| Stop | At authorization boundary | Builder returns handoff and stops; Prompt Agent controls subsequent work |

A distinct Builder does not need its own copy of Praxis, AIPF, the catalog or the PRD. Optional access grants no extra authority. The payload must carry actual requirements, relevant design decisions, constraints, expected outcomes, evidence and stop conditions; the Builder still needs the implementation inputs and tools required for the task.

Correctness and operational completeness come before token efficiency. Direct execution needs no artificial self-handoff.

### Principles that apply throughout

- Access is not permission; the current authorization defines what may change.
- A PRD is not an open-ended work order; preserve accepted behavior and protected scope.
- Consult expertise when it can improve a material decision, not just because a chapter or keyword matches.
- A reference is not a license; a candidate tool is not an approved dependency.
- Passing tests establish only what their assertions and observed environment support.
- Implementation, acceptance and publication remain distinct where required.

See [integrated workflow](PRAXIS.md), [Builder context independence](docs/decisions/PRAXIS-DEC-002-builder-context-independence.md) and [quality-first prompts](docs/decisions/PRAXIS-DEC-003-quality-first-prompts.md).

## Knowledge and capabilities

| Resource | Consolidated candidate scope |
| --- | --- |
| Design catalog | 5,500 source-linked records, plus a separate starter file |
| Architecture, Security, QA and DevOps decision knowledge | 44 progressive guide families and 140 original decision cards (11/33, 9/36, 12/38 and 12/33 respectively) |
| UI/UX motion and interactive graphics | 16 motion decision cards and 12 original illustrative briefs |
| Shared Documentation & Repository Quality | 9 decision cards, 2 original illustrative README profiles and 5 writing-quality questions |
| Shared technology/service capability index | 49 numbered CAP records, including 10 motion/graphics records |
| Shared mobile engineering and AI/health | [Mobile engineering](knowledge/capabilities/mobile-engineering.md) and [mobile AI and health](knowledge/capabilities/mobile-ai-health.md); 49 mobile research source IDs (distinct from CAP record count) |
| Cross-specialist research | 14 retained leads for future decisions, not approved implementations |

Guidance is progressively loaded from question-led indexes rather than sending the entire corpus to every agent. Decision cards describe context, alternatives (including no change), tradeoffs, counterexamples, verification and source limitations. Shared capability records describe candidates, not a required stack. Verify material version, rights, access, data flow, pricing, limits and exhaustion behavior at point of use; a free-tier pointer is not a cost guarantee.

[Shared capability index](knowledge/capabilities/INDEX.md) · [Qualification guidance](knowledge/capabilities/QUALIFICATION.md) · [Deferred research](research/CROSS-SPECIALIST-RESEARCH-REGISTER.md)

### Design catalog and local Design Index

The design catalog normalizes references from [Hallmark](https://github.com/Nutlope/hallmark), [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [Open Design Agent Kit](https://github.com/feimacode/open-design-agent-kit), [Impeccable](https://github.com/pbakaus/impeccable) and [MengTo Skills](https://github.com/MengTo/Skills). It contains metadata, design guidance, style references and tokens. No third-party font files, photographs or screenshots are bundled; some upstream descriptions and tokens, including an embedded SVG texture, retain their original terms.

For manual browsing, run from the Praxis root:

```bash
python ui/catalog-explorer/server.py --port 8765
```

Visit `http://127.0.0.1:8765/` on the same computer. Search, filter, inspect source records, save references in browser-local storage or copy a brief. Stop the server with Ctrl+C.

The optional Design Index uses Python's standard library and binds to loopback. No account, AI connection, database or public deployment is needed. Local request logging remains a privacy consideration; avoid sensitive queries. The browser is not required for agent-side retrieval.

[Design Index guide](ui/catalog-explorer/README.md) · [Field map](catalog/mappings/source-field-map.md) · [Source/license register](research/licensing/source-license-register.md)

<details>
<summary><strong>Optional commands for technical users and agents</strong></summary>

Run from a pinned Praxis checkout. These are independent examples, not mandatory steps:

```bash
python scripts/recommend_design.py --mode build --platform web -- "Build a financial dashboard with readable tables"
python scripts/search_catalog.py --limit 3 -- "keyboard focus"
python scripts/check_contrast.py "#7F1D1D" "#FEE2E2" --minimum 4.5
python scripts/praxis_context.py --task architecture-design --chapter 11
python scripts/praxis_context.py --task security-design --chapter 12
python scripts/praxis_context.py --task qa-diagnose --chapter 12
python scripts/praxis_context.py --task devops-diagnose --chapter 12
```

Use the actual selected path and task. The helper resolves explicit task IDs and chapter eligibility; it neither classifies free text nor proves the agent read or applied the specialist. Architecture, Security, QA and DevOps have no required lookup subprocess. UI/UX uses one initial lookup when applicable and at most one justified targeted search within the same scope. The recommender defaults to three results, accepts limits 1–5, and returns candidates rather than approved designs. A contrast check evaluates one opaque sRGB color pair, not an entire interface. Use `python -X utf8` on non-UTF-8 hosts where needed.

</details>

## Verification and evidence

The project retains standing regressions, source-bound observations, disposable direct exercises, separate Builder handoffs and independent reviewer evidence. These support different claims; test counts are not interchangeable.

| Milestone | Representative integrated regression | Evidence |
| --- | --- | --- |
| Praxis v1.0.0 / UI/UX | 137/137 final pre-publication; historical QUALITY-01 134/134 per OS | [v1.0.0 record](docs/releases/1.0.0.md) |
| Praxis v1.1.0 / Architecture | 155/155 Linux and native Windows | [v1.1.0 record](docs/releases/1.1.0.md) |
| Praxis v1.2.0 / Security | 163/163 Linux and native Windows | [v1.2.0 record](docs/releases/1.2.0.md) |
| Praxis v1.3.0 / QA | 173/173 Linux and native Windows at accepted B4 commit `b36e6f5` | [B4 CI](https://github.com/S-Pillow/praxis/actions/runs/45847126856) · [v1.3.0 record](docs/releases/1.3.0.md) |
| Praxis v1.4.0 / DevOps and repository quality | 192/192 Linux and native Windows at owner-accepted B4 commit `44749d2` | [B4 CI](https://github.com/S-Pillow/praxis/actions/runs/46098432220) · [v1.4.0 record](docs/releases/1.4.0.md) |
| Praxis v1.5.0 / universal distribution | 260/260 test executions per OS (520 total), including nested release-mode tests, against the qualified source tree | [Linux and Windows CI](https://github.com/S-Pillow/praxis/actions/runs/46455938187) · [Release closure](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368) |
| Praxis v1.6.0 / AIPF v8.11 | 317 standing checks per OS plus 9 tag-bound VS Code checks per OS; seven verified packages and two verification files | [Release workflow](https://github.com/S-Pillow/praxis/actions/runs/51301230064) · [Receipt](docs/releases/1.6.0.md) |

The v1.5.0 release was built from the exact tagged source (346 files). Final verification recorded 367 staging checksums, nine tag-bound runtime checks, official VSIX payload verification, and byte-identical readback of all nine published assets. Historical candidate host qualification remains bound to its tested artifacts; it does not establish a new final native installation. See [release evidence](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368) for the verified identity and accepted limitations.

### Why tests alone are not enough

- **UI/UX:** Earlier browser and accessibility exercises exposed focus, filtering and contrast defects that the old checks missed. Targeted regression coverage was added; 17 frozen retrieval cases reproduced their original outputs.
- **Architecture:** A separate synthetic Builder exercise reached 25/25 after targeted correction, distinct from the standing Praxis regression.
- **Security:** An independent Builder's original 15 passing tests missed four reviewer findings. The corrected synthetic implementation reproduced 22/22 tests, plus 14/14 additional reviewer checks. This is not a live security audit.
- **QA:** The distinct inventory Builder reported 19/19 on Windows, reproduced 19/19 on Linux, and passed nine additional reviewer tests. A deliberately defective copy survived the original 19 tests but failed a reviewer receipt-integrity assertion. The submitted original was correct. The QA integration itself initially failed the inherited capability schema test (172/173 on each OS); the corrected B4 candidate passed all 173 without weakening assertions.

- **DevOps:** An independent synthetic checker review identified unsafe normalized filenames, weak boundary/disclosure tests and corrupt-data classification. The corrected artifact passed 63 specified verdicts (six additional observation-only fixtures), detected both deliberately defective variants, and was separately rechecked with no observed input mutation. This is not a deployed backup tool or proof of real application recovery. Native GitHub review also corrected mobile first-command placement.

The accepted QA candidate's 42 requirements and 18 acceptance criteria were reconciled in B4. Eight external behavioral requests used one shared agent context and an unknown host model version. They support bounded consultation and composition observations, not eight independent trials or universal agent reliability. The DevOps increment's 68 requirements and 28 acceptance criteria were reconciled; the owner accepted B4 PASS WITH NOTES. The separate Builder/reviewer used the same reported model in different sessions; advisory scenario overlap limits generalization. Private raw evidence is retained outside the public repository; release records retain provenance, identities and limitations.

### Run the standing suite

```bash
python -m unittest discover -s tests -v
```

The test suite verifies repository mechanisms and relevant standing behavior. Actual browser behavior, provider integrations, semantic agent decisions and independent execution require appropriate separate observations. Historical catalog-browser checks used isolated Chromium documents with synthetic API responses, not a full Windows browser/HTTP integration. Host-specific discovery and execution observations are summarized in [Quick start](#quick-start); unresolved routes remain explicitly limited. Manual enrichment workflow dispatch remains unverified. Residual disposable-dashboard focus/selection observations are recorded in earlier release evidence.

No claim is made of universal security, WCAG conformance, guaranteed cost, all-host activation or comparative superiority over AIPF alone. The [testing strategy](docs/TESTING.md) and [release records](docs/releases/1.6.0.md) distinguish scope, environment, observer and limitations. Published version identity comes from the [GitHub releases](https://github.com/S-Pillow/praxis/releases), not a badge or source version label. The [v1.6.0 release](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) includes all seven distribution packages and two verification files.

## Repository layout

| Path | Purpose |
| --- | --- |
| [`PRAXIS.md`](PRAXIS.md), [`AGENTS.md`](AGENTS.md) | Integrated usage and repository agent guidance |
| [`framework/`](framework/README.md) | Complete AIPF v8.12 projection and identity manifest |
| [`skills/`](skills/README.md) | Unified entry, specialist guidance, registry and progressive references |
| [`knowledge/capabilities/`](knowledge/capabilities/INDEX.md) | Independent capability discovery and qualification |
| [`knowledge/repository-quality/`](knowledge/repository-quality/INDEX.md) | Shared documentation, first-use and repository-quality guidance |
| [`catalog/`](catalog/SEARCH.md) | Design records, schema, field mapping and search contract |
| `scripts/` | Optional local lookup, verification, deterministic release packaging and maintenance tools |
| `packaging/` | Plugin, Agent Skill and VS Code distribution adapters |
| [`ui/catalog-explorer/`](ui/catalog-explorer/README.md) | Local Design Index |
| `tests/` | Standing regression and scenario fixtures |
| [`docs/`](docs/PRD.md) | Canonical requirements, architecture, decisions and release evidence |
| `research/` | Source provenance, licensing, historical evaluations and deferred investigations |

## Documentation

| I want to… | Read |
| --- | --- |
| Install in my coding environment | [Unified distribution and installation guide](docs/PLUGIN-DISTRIBUTION.md) |
| Understand the whole product | [Canonical product PRD v1.5](docs/PRD.md), [logical architecture](docs/ARCHITECTURE.md) |
| Use Praxis with my agent | [Integrated workflow](PRAXIS.md), [entry skill](skills/praxis/SKILL.md), [specialist registry](skills/specialists.json) |
| Understand the underlying framework | [AIPF identity and projection](framework/README.md), [AIPF introduction](https://stevenpillow.com/aipf) |
| Design a portable Builder handoff | [Context independence](docs/decisions/PRAXIS-DEC-002-builder-context-independence.md), [payload synthesis](skills/praxis/references/builder-payload.md) |
| Verify work and evidence | [Testing strategy](docs/TESTING.md), [scenario regression decision](docs/decisions/PRAXIS-DEC-001-scenario-regression.md) |
| Prepare or verify the next release | [Release plan](docs/RELEASE-PLAN.md), [consolidated candidate record](docs/releases/next-candidate.md) |
| Review release history | [Changelog](CHANGELOG.md), [v1.6.0 release](docs/releases/1.6.0.md), [v1.5.0 release](https://github.com/S-Pillow/praxis/releases/tag/v1.5.0), [qualification record](docs/releases/1.5.0.md), [v1.4.1](docs/releases/1.4.1.md), [v1.4.0](docs/releases/1.4.0.md), [v1.3.0](docs/releases/1.3.0.md), [v1.2.0](docs/releases/1.2.0.md), [v1.1.0](docs/releases/1.1.0.md), [v1.0.0](docs/releases/1.0.0.md) |
| Understand decisions and development history | [Development baseline](docs/DEVELOPMENT-BASELINE.md), [specialist expansion decision](docs/decisions/PRAXIS-DEC-004-specialist-expansion.md) |
| Contribute or report a security issue | [Contributing](CONTRIBUTING.md), [Security reporting](SECURITY.md) |

## Roadmap

See the [current release and development roadmap](docs/ROADMAP.md) and [detailed v1.6–v1.7 implementation plan](docs/IMPLEMENTATION-PLAN-v1.6-v1.7.md). [Praxis v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) was published on 23 December 2026 with [documented qualification limitations](docs/releases/1.6.0.md); v1.7, Intelligent Autonomy, is under development in [draft PR #46](https://github.com/S-Pillow/praxis/pull/46). Praxis supports and amplifies model intelligence; practical competence, judgment and adaptability—not competitive superiority—guide validation.

The long-term direction is a multidisciplinary engineering capability available to the assistant you already use. The v1.4.0 release implements all five planned specialist disciplines. The v1.5.0 release incorporates the v1.4.1 distribution foundation and delivers universal distribution without changing the underlying framework or specialist capabilities.

| Discipline or initiative | State |
| --- | --- |
| UI/UX & Design Intelligence v0.3 | Available since Praxis v1.0.0 |
| Software Architecture & Engineering Design v0.1 | Released in v1.1.0 |
| Security & Privacy v0.1 | Released in v1.2.0 |
| QA & Engineering Quality v0.1 | Released in v1.3.0 |
| DevOps & Reliability v0.1 | Released in v1.4.0; see [release record](docs/releases/1.4.0.md) |
| Shared Documentation & Repository Quality | Available since v1.4.0; shared knowledge, not a registered specialist |
| Design vocabulary and pattern intelligence (V17-07) | Implemented for v1.7, not yet released; enriches existing design knowledge, intent recognition and technique discovery without prescribing aesthetics or adding a specialist. See [v1.7 status](docs/V17-COMPLETION-STATUS.md) |
| Review Parity | Deferred cross-cutting assurance research, not a sixth domain specialist or implemented approval runtime |
| Universal distribution | [Released in v1.5.0](https://github.com/S-Pillow/praxis/releases/tag/v1.5.0): six archives and a VS Code extension; repository use remains available |
| Consolidated P2–P5 work | [Released in v1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0) through [PR #45](https://github.com/S-Pillow/praxis/pull/45); see the [release record](docs/releases/1.6.0.md) for owner-accepted residual risks. |
| Host qualification and Marketplace distribution | Further host-specific validation and Marketplace publication are separate future decisions; see [release limitations](https://github.com/S-Pillow/praxis/pull/21#issuecomment-7286302368) |

The [product roadmap](docs/PRD.md#6-specialist-expansion-roadmap) establishes direction, not delivery commitments. Future requirements, implementation and publication require separate decisions. Research leads are retained in the [cross-specialist register](research/CROSS-SPECIALIST-RESEARCH-REGISTER.md). Neither a larger catalog nor more process is an objective in itself.

## License and provenance

Original Praxis code, documentation and incorporated AIPF materials are licensed under [Apache-2.0](LICENSE), including commercial use, modification and redistribution subject to its terms. Third-party materials retain their own terms; references, tokens and source metadata do not grant blanket rights to photographs, fonts, icons, code or brand assets.

See [NOTICE](NOTICE), [third-party notices](THIRD_PARTY_NOTICES.md) and the [source/license register](research/licensing/source-license-register.md) for attribution, item-level restrictions and provenance. The incorporated AIPF framework remains unchanged and independently maintained.

---

**Praxis — Intelligence into action.** Govern the work, apply the expertise that matters, and establish what the evidence actually supports.

### Next: Intelligent Autonomy (v1.7)

Less friction. Better judgment. Reliable execution. Meaningful governance. See the [roadmap](docs/ROADMAP.md) and [implementation plan](docs/IMPLEMENTATION-PLAN-v1.6-v1.7.md). The roadmap includes design vocabulary and pattern intelligence (V17-07); see the [practical validation preparation](docs/V17-PRACTICAL-VALIDATION.md). Development increments are not qualification or publication.
