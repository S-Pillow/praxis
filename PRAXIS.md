# Using Praxis: guide for assistants and integrators

This page explains how the parts of Praxis fit together for the assistant that runs it. If you are a person looking for prompts and examples, read [Working with Praxis](docs/USING-PRAXIS.md) instead.

**Versions.** This source is the Praxis 1.7 development candidate and incorporates AIPF v8.12. The published Praxis 1.6.0 incorporates v8.11, and 1.5.0 (v8.10.1) remains available for recovery. Do not mix rule text from different versions.

## Entry and routing

1. **Select Praxis**, not the separate standalone AIPF plugin. Load `skills/praxis/SKILL.md` from the verified, pinned resource root.
2. **Follow the [Operational entry](framework/references/operational-entry.md).** A selected Prompt Agent or direct executing agent establishes the required exact prerequisites before observing the target, and the applicable rules and their dependencies before each decision. Use [verified delivery and recovery](docs/FRAMEWORK-DELIVERY.md). A startup packet, receipt or helper result is never proof of authority or of retained context.
3. **Keep the project's approved requirements separate.** A reference is usable only when the actor can actually read it.
4. **Consult a registered specialist for material work**, using its actual instructions before any retrieval. A specialist is guidance, not a second governing framework or an independent actor.

| Active task | Framework chapters (illustrative) | Specialist |
|---|---|---|
| New user-facing application | 11 + 14 | UI/UX build |
| Substantial redesign that preserves behavior | 12 + 14 | UI/UX build |
| Material visual or usability review | 14 + applicable companions | UI/UX critique |
| Technical interface accessibility checks | 14 + applicable companions | UI/UX audit |
| Minor text-only correction | 12 + 14 where applicable | None unless there is a concrete benefit |
| Routine backend-only repair | 12 | None unless a material decision is involved |
| New system or material design decision | 11 or 12 | Architecture design |
| Structural change or review | 12 | Architecture evolve or critique |
| Permissions, secrets or personal data | 11 or 12 + applicable companions | Security & Privacy design, harden or review |
| Test strategy, unclear cause or regression risk | 11 or 12 + applicable companions | QA plan, diagnose or review |
| Delivery, infrastructure, reliability or recovery | 11 or 12 + applicable companions | DevOps plan, diagnose or review |

The agent selects chapters and materiality under AIPF. This table is not a replacement for the framework's Path Selector. The [registry](skills/specialists.json) maps each task type to a specialist and mode.

## Specialist consultation

| Specialist | Start with | Modes | Lookup |
|---|---|---|---|
| UI/UX v0.3 | [Skill](skills/aipf-ui-ux/SKILL.md) | build, critique, audit | One initial catalog lookup, at most one targeted follow-up |
| Architecture v0.1 | [Skill](skills/architecture/SKILL.md), [index](skills/architecture/INDEX.md) | design, evolve, critique | None |
| Security & Privacy v0.1 | [Skill](skills/security-privacy/SKILL.md), [index](skills/security-privacy/INDEX.md) | design, harden, review | None |
| QA & Engineering Quality v0.1 | [Skill](skills/qa-engineering-quality/SKILL.md), [index](skills/qa-engineering-quality/INDEX.md) | plan, diagnose, review | None |
| DevOps & Reliability v0.1 | [Skill](skills/devops-reliability/SKILL.md), [index](skills/devops-reliability/INDEX.md) | plan, diagnose, review | None |

Open the question that matches the decision, not the whole index. When several specialists apply, combine their advice once into one decision or one payload.

Shared knowledge, available with or without a specialist:

- [Technology and service index](knowledge/capabilities/INDEX.md). It lists candidates, not approved dependencies.
- [Motion and graphics](knowledge/capabilities/motion-graphics.md), [mobile engineering](knowledge/capabilities/mobile-engineering.md), [mobile AI and health](knowledge/capabilities/mobile-ai-health.md).
- [Documentation and repository quality](knowledge/repository-quality/INDEX.md), including [writing quality](knowledge/repository-quality/writing-voice.md).
- [Operation integrity](knowledge/engineering-examples/OPERATION-INTEGRITY.md): four runnable failures and one way to contain each.

Particular boundaries:

- **Security:** reviewing source gives no authority to probe live systems, install scanners, disclose data or accept risk.
- **QA:** tests can pass while defects remain. Choose oracles that fit the risk, and keep the original failure, the correction and the unaffected behavior on record. Verify only within the authorization.
- **DevOps and repository quality:** neither creates authority or requires external tools.

## The design lookup and bundled samples

For material interface work, the assistant runs the lookup itself. A build lookup may name up to two `runnable_samples` from [`catalog/examples/`](docs/CREATIVE-TOOLBOX.md). Read the sample's source, and use its `run` command from the Praxis root to see it working. Adapt the technique, not the look, and keep the license files beside anything you reuse. See the [search contract](catalog/SEARCH.md).

## The optional helper

The read-only helper is for agents, not a step for users:

```sh
python scripts/praxis_context.py --task ui-build --chapter 11 --chapter 14
# after reading the selected specialist, if execution and the catalog are available:
python scripts/praxis_context.py --task ui-build --chapter 11 --chapter 14 --platform web --request 'Build a financial dashboard with readable tables'
python scripts/praxis_context.py --task architecture-design --chapter 11
python scripts/praxis_context.py --task security-design --chapter 12 --chapter 15
python scripts/praxis_context.py --task qa-diagnose --chapter 12
python scripts/praxis_context.py --task devops-diagnose --chapter 12
```

Use the task and chapters you actually selected. The second command passes the request unchanged to `recommend_design.py`. The helper does not classify free text, choose an AIPF path, install anything or execute a build.

- `consult` identifies a specialist. It is not proof that anyone read it.
- `completed`, `empty` and `unavailable` describe the actual lookup. `not_applicable` means no lookup ran, not that a guide was consulted.
- If Chapter 14 is missing for material interface work, the helper asks for the path to be checked again. It does not authorize the path.
- An unknown task identifier fails with exit code 2. Do not treat an error as "not activated".
- If a specialist or lookup is unavailable, approved context and craft may be enough. If the framework integrity check fails, the helper is blocked: use the verified canonical fallback where it is available and required, otherwise stop the affected work. Never substitute a summary or another version for required rules.

Use `python -X utf8` where the default encoding is not UTF-8. Reading the guides needs no Python.

## One agent or two

**Direct use.** The executing agent follows AIPF itself. There is no transport or handoff ceremony.

**Prompt Agent and distinct Builder.** The Prompt Agent applies the [payload guidance](skills/praxis/references/builder-payload.md) and sends only the authorized Builder Payload. Distill every requirement, rule and specialist value the work needs, so the Builder does not depend on Praxis, AIPF, the catalog or the requirements document. Access to them is optional and creates no additional authority. Verified, accessible implementation inputs may be referenced under Chapter 21. Stop if required meaning or access is missing. A distinct Builder does not choose the next piece of work.

To resume, handle a partial blocker or decide between Compact and Managed treatment, see the [continuity examples](skills/praxis/references/continuity.md).

## Discovery

In a repository-aware agent, open the Praxis checkout or make it readable from the target project. Use `AGENTS.md` or `.agents/skills/praxis/SKILL.md` to load `skills/praxis/SKILL.md`. If the host does not find the adapters, ask it to read that entry file. No global installation or separate AIPF plugin is required, and no discovery claim is made for untested hosts. [Installation guide](docs/PLUGIN-DISTRIBUTION.md).

## Framework identity

These are four different things. Do not label one as another.

| Item | SHA-256 |
|---|---|
| Canonical source, `Neutral_AIPF_v8_12_final.docx` (not distributed here) | `ab0254a51dac238adc9c0fb567e21828afd0be8e20f0b76d1af334b9ae4567bf` |
| Full text, `framework/references/canonical.md` | `ed01643faeb850a519e0ec043887417d118b39100af0f47c2f2c4b62b055cb56` |
| Navigation index, `framework/references/manifest.json` | `cadb99f8ad1e5ee0726696d89bf4c8f9096e697a0d81b193877b467a8072cbe9` |
| Distribution manifest, `framework/projection-manifest.json` | `7635696e0dadd3379e513dbbd0f8fd8366c628bac89f044d87b28bfccfb6466f` |

The 22 contiguous partitions preserve the exact canonical text with no normative change. Identities of earlier versions are in their [release records](docs/README.md#release-records).

## Validation

Run `python -m unittest discover -s tests -v` from the full repository. The suite checks mechanisms: framework integrity, routing, missing paths and specialists, failed lookups, entry points and role instructions. It does not show that a live host activates Praxis or that an agent follows it. See the [testing strategy](docs/TESTING.md).

When you add a specialist, extend the registry, entry guidance and integration tests together. Do not register a module that is not available, and do not let one introduce new authority.
