# Praxis — skills

For integrated governed development, select [Praxis](praxis/SKILL.md). Its framework selects the path before consulting the specialist below. The original UI/UX skill remains independently usable.

## UI/UX specialist (v0.3)

`aipf-ui-ux/SKILL.md` is the optional design specialist entry; relevant motion and graphics references are consulted conditionally. It helps a coding AI **design while building**, then **critique and audit** meaningful results. It does not replace AIPF v8.11, install dependencies, create a second project state, or publish anything.

When supported by the host, use the skill entry through its normal discovery mechanism. For a material catalog decision with an accessible runner, the assistant performs the bounded read-only lookup itself from the verified Praxis root. Example for a build decision: `python scripts/recommend_design.py --mode build -- "Build an accessible dashboard"`. Select build, critique or audit by actual intent; pass the actual request as one literal data argument using safe argv transport. One initial lookup and at most one justified targeted follow-up; no extra lookup for mobile, motion or writing guidance. The user need not run Python, launch the Design Index, choose templates or copy a prompt. No silent background service or execution authority is implied.

If the catalog or command runner is unavailable, the assistant works from accessible approved project context and must not claim a lookup occurred. The Design Index and its copy-prompt button remain optional for browsing and manual handoffs.

Example request: **"Use the AIPF UI/UX specialist to improve this dashboard's hierarchy and mobile layout without changing its functionality. Use the existing brand tokens and inspect the rendered result if tools are available."**

The catalog is reference-only: search results are recommendations, not permission to copy fonts, photos, brand assets or third-party code. No installation, runtime deployment, or independent visual-performance improvement is implied by this release. See [CHANGELOG.md](../CHANGELOG.md) for v0.3 changes and known limitations.

Smoke checks: `python -m unittest discover -s tests -v`.

## Codex repository discovery (no manual catalog setup)

Codex discovers skills from `.agents/skills` in the repository hierarchy. This repository includes `.agents/skills/aipf-ui-ux/SKILL.md`, a **short adapter** that loads the single authoritative specialist at `skills/aipf-ui-ux/SKILL.md`; `AGENTS.md` scopes its intended use to material UI tasks. A coding agent launched inside this repository can choose the specialist from a normal user request and run the read-only catalog lookup itself.

**Boundary:** This is a **repository-local** discovery setup, not a system-wide installation or a guarantee that every AI tool will automatically activate it. To use the specialist from a different application repository, the target coding agent must be given access to this specialist and catalog through its supported skill/plugin mechanism. The full catalog remains in this repo and should not be copied into every target app by default.

These checks validate file discovery layout and executable retrieval, **not** whether a live Codex runtime selected and used the skill. That final activation test requires a Codex session with this checkout open.

## Architecture v0.1

Use the integrated Praxis entry for material architecture decisions after canonical routing. See [architecture skill](architecture/SKILL.md), [decision index](architecture/INDEX.md) and the independent [capability index](../knowledge/capabilities/INDEX.md). No standalone installation or lookup command is required. Architecture v0.1 is qualified for v1.1.0; see [release qualification](../docs/releases/1.1.0.md).

## Security & Privacy v0.1

Use integrated Praxis after canonical routing for material security/privacy design, harden or review. See [skill](security-privacy/SKILL.md), [index](security-privacy/INDEX.md) and [sources](security-privacy/SOURCES.md). No mandatory tool or standalone installation; source review confers no live execution authority. See [qualification](../docs/releases/1.2.0.md).

## QA & Engineering Quality v0.1

[Skill](qa-engineering-quality/SKILL.md) · [question index](qa-engineering-quality/INDEX.md) · [sources](qa-engineering-quality/SOURCES.md). Material plan/diagnose/review after canonical routing; no executable lookup or separate dependency. Compose actual tests and oracles with relevant UI/UX, Architecture and Security. No acceptance authority or mandatory test platform; see [qualification and limits](../docs/releases/1.3.0.md).

## DevOps & Reliability v0.1

[Skill](devops-reliability/SKILL.md) · [question index](devops-reliability/INDEX.md) · [sources](devops-reliability/SOURCES.md). Material plan, diagnose and review after canonical AIPF routing, with twelve guide families and 33 original decision cards. No executable lookup or mandatory operational platform. Compose actual operational requirements, permissions, recovery and evidence with the other relevant disciplines. See [qualification and limits](../docs/releases/1.4.0.md).

## Shared Documentation & Repository Quality

[Shared guidance](../knowledge/repository-quality/INDEX.md) for material README, safe onboarding, repository health, runbooks, source parity and rendering. Nine decision cards and two illustrative profiles; available independently of DevOps activation, not a sixth specialist or replacement for Chapter 13.

## Expanded guidance in the consolidated candidate

- UI/UX: [motion craft](aipf-ui-ux/references/motion-craft.md), [interactive graphics](aipf-ui-ux/references/interactive-graphics.md), [motion quality](aipf-ui-ux/references/motion-quality.md).
- Shared: [mobile engineering](../knowledge/capabilities/mobile-engineering.md), [mobile AI and health](../knowledge/capabilities/mobile-ai-health.md), [writing quality](../knowledge/repository-quality/writing-voice.md).
- QA-D38 and Security SD33–36 extend finding continuity and verified remediation. Architecture A07–09 and Repository Quality RQ-D04/D08 extend dependency and stale-source decisions. Existing indexes remain the navigation points.

Use the [v8.11 delivery guide](../docs/FRAMEWORK-DELIVERY.md) for selected candidate readers. The prior qualification links describe their historical releases; the consolidated candidate is not yet a published replacement.
