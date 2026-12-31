# Praxis documentation

This folder holds two different things: guides that describe Praxis now, and records of how it got here. If you are new, you only need the first table.

## Guides

| Guide | Read it to |
| --- | --- |
| [Working with Praxis](USING-PRAXIS.md) | Write good requests, understand the replies, fix common problems |
| [Creative toolbox](CREATIVE-TOOLBOX.md) | See every sample and template, and reuse the code |
| [Installation](PLUGIN-DISTRIBUTION.md) | Choose a package, install, update and remove it |
| [Copilot and Agent Skills](AGENT-SKILLS.md) · [Cursor](PLUGIN-CURSOR.md) · [VS Code](VSCODE-MARKETPLACE.md) | Follow the steps for one app |
| [Architecture](ARCHITECTURE.md) | Understand the parts and why they are separate |
| [Design Index](../ui/catalog-explorer/README.md) | Browse the design catalog yourself |

## For assistants and integrators

| Document | Use |
| --- | --- |
| [`AGENTS.md`](../AGENTS.md), [`PRAXIS.md`](../PRAXIS.md) | Entry points and routing |
| [Entry skill](../skills/praxis/SKILL.md), [specialists](../skills/README.md) | What an assistant loads |
| [Framework delivery](FRAMEWORK-DELIVERY.md) | Reading the exact rules in stages |
| [Catalog search](../catalog/SEARCH.md) | The lookup's contract |
| [Builder payloads](../skills/praxis/references/builder-payload.md), [continuing and stopping](../skills/praxis/references/continuity.md) | Handoffs, resuming and blockers |

## For maintainers

| Document | Use |
| --- | --- |
| [Contributing](../CONTRIBUTING.md), [testing](TESTING.md) | Change something safely |
| [Releasing](RELEASING.md) | **Start every release here** |
| [Product requirements](PRD.md) | What Praxis has to do. Owner-approved |
| [Roadmap](ROADMAP.md) | What is done, next and deferred |
| [Decisions](decisions/) | Why the important choices went the way they did |

## Release records

[1.7.0 (draft, not released)](releases/1.7.0.md) · [1.6.0](releases/1.6.0.md) · [1.5.0](releases/1.5.0.md) · [1.4.1](releases/1.4.1.md) (not released separately) · [1.4.0](releases/1.4.0.md) · [1.3.0](releases/1.3.0.md) · [1.2.0](releases/1.2.0.md) · [1.1.0](releases/1.1.0.md) · [1.0.0](releases/1.0.0.md) · [Changelog](../CHANGELOG.md)

## Development records

Everything else here is history, kept because it is evidence. These files say what was true on their date, including results that were later improved. **Don't read them as current instructions.**

| Files | About |
| --- | --- |
| [`V17-COMPLETION-STATUS.md`](V17-COMPLETION-STATUS.md) | Start here for 1.7's history. The newest entries are at the end |
| [`V17-PRACTICAL-RESULTS.md`](V17-PRACTICAL-RESULTS.md) | Five practical tests, their results and their limits |
| [`V17-CREATIVE-TOOLBOX-PLAN.md`](V17-CREATIVE-TOOLBOX-PLAN.md) and the [research notes](../research/v17-creative-toolbox/) | How each sample was made, checked and licensed |
| [`V17-AIPF-812-ADOPTION.md`](V17-AIPF-812-ADOPTION.md) | The move to AIPF 8.12 |
| Other `V17-*` files | Single experiments and reviews, with their data. Automated tests read some of them, so they stay where they are |
| `R02-QUALIFICATION.md`, `RELEASE-PLAN.md`, `IMPLEMENTATION-PLAN-v1.6-v1.7.md`, `releases/next-candidate.md` | Planning and testing for 1.6 |
| `ARCHITECTURE-SPECIALIST-BUILD-PLAN.md`, `DEVOPS-RELIABILITY-PRD.md`, `DEVELOPMENT-BASELINE.md`, `DOCUMENTATION-AUDIT.md` | Earlier builds and reviews |
