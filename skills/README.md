# Praxis skills

Start with [Praxis](praxis/SKILL.md). It loads the framework, decides whether a specialist would help and brings in only what is needed. You don't need to choose a specialist yourself.

| Skill | Ask it about | Modes | Guides |
| --- | --- | --- | --- |
| [Praxis](praxis/SKILL.md) | Any software task | | [Builder payload](praxis/references/builder-payload.md), [continuity](praxis/references/continuity.md) |
| [UI/UX](aipf-ui-ux/SKILL.md) | Interfaces, motion, graphics, accessibility | build, critique, audit | [Motion craft](aipf-ui-ux/references/motion-craft.md), [graphics](aipf-ui-ux/references/interactive-graphics.md), [motion quality](aipf-ui-ux/references/motion-quality.md) |
| [Architecture](architecture/SKILL.md) | Boundaries, data, integrations, change | design, evolve, critique | [Questions](architecture/INDEX.md) |
| [Security & Privacy](security-privacy/SKILL.md) | Access, secrets, personal data, AI risk | design, harden, review | [Questions](security-privacy/INDEX.md) |
| [QA & Engineering Quality](qa-engineering-quality/SKILL.md) | Test strategy, diagnosis, regressions | plan, diagnose, review | [Questions](qa-engineering-quality/INDEX.md) |
| [DevOps & Reliability](devops-reliability/SKILL.md) | Delivery, monitoring, incidents, recovery | plan, diagnose, review | [Questions](devops-reliability/INDEX.md) |

Specialists give advice. They do not grant permission, accept risk, install anything or replace AIPF v8.12. The machine-readable list is [`specialists.json`](specialists.json).

## UI/UX specialist (v0.3)

This is the one specialist with a lookup, and it also works without the rest of Praxis. For a material design decision, the assistant runs the search itself:

```sh
python scripts/recommend_design.py --mode build -- "Build an accessible dashboard"
```

It passes your request unchanged, makes one search, and at most one targeted follow-up. Results can include up to two [runnable samples](../docs/CREATIVE-TOOLBOX.md) and the command that opens each. If the catalog or Python is unavailable, the assistant works from your project and says that no lookup happened.

Results are references. They are not permission to copy fonts, photos, brand assets or somebody else's code. To browse the catalog yourself, use the [Design Index](../ui/catalog-explorer/README.md).

## The other four

They work by question. Open the index, find the question that matches your decision and read that card: when it applies, what to weigh, a counterexample and how to verify it. They have no lookup and need no tools.

What each was tested for, and the limits, is in the release records: [Architecture](../docs/releases/1.1.0.md), [Security & Privacy](../docs/releases/1.2.0.md), [QA](../docs/releases/1.3.0.md), [DevOps](../docs/releases/1.4.0.md).

## Shared knowledge

Not skills, and available to every specialist:

- [Technologies and services](../knowledge/capabilities/INDEX.md), [mobile engineering](../knowledge/capabilities/mobile-engineering.md), [mobile AI and health](../knowledge/capabilities/mobile-ai-health.md)
- [Documentation and repository quality](../knowledge/repository-quality/INDEX.md), [writing quality](../knowledge/repository-quality/writing-voice.md)
- [Operation integrity](../knowledge/engineering-examples/OPERATION-INTEGRITY.md), four failures you can run

## Discovery inside this repository

Codex and similar agents look in `.agents/skills`. The files there are short adapters that point to the skills in this folder, and [`AGENTS.md`](../AGENTS.md) limits when they apply. This works inside a checkout. It does not install Praxis on your machine, and it does not guarantee that a particular agent will find it. To use Praxis in other projects, [install a package](../docs/PLUGIN-DISTRIBUTION.md).
