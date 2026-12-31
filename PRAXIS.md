# Integrated Praxis usage and validation

## Entry and routing

Select Praxis, not the separate standalone AIPF plugin. Load `skills/praxis/SKILL.md` from the verified pinned resource root. This v1.7 development candidate incorporates AIPF v8.12. Published Praxis v1.6.0 incorporates AIPF v8.11; v1.5.0 remains a v8.10.1 recovery release. For v8.12, a selected Prompt Agent or direct executing agent follows the [Operational entry](framework/references/operational-entry.md), establishing required exact prerequisites before target observation and the applicable rule dependencies before decisions. Use [verified delivery and recovery](docs/FRAMEWORK-DELIVERY.md); never treat a startup packet, receipt or helper result as proof of authority or retained context. Keep the project's approved PRD/requirements separate; a reference is usable only when the actor can actually read it. Consult a registered specialist for material work, using its actual instructions before retrieval. The specialist is guidance, not a second governing framework or an independent actor.

| Active task | Applicable framework paths (illustrative) | Specialist action |
|---|---|---|
| New user-facing application | 11 + 14 | UI/UX build |
| Substantial redesign preserving behavior | 12 + 14 | UI/UX build |
| Material visual/usability review | 14 + applicable companions | UI/UX critique |
| Technical interface accessibility checks | 14 + applicable companions | UI/UX audit |
| Minor text-only correction | 12 + 14 where applicable | None unless concrete benefit |
| Routine backend-only repair | 12 | None unless a material architecture decision is involved |
| New system or material design decision | 11 or 12 | Architecture design |
| Structural change or review | 12 | Architecture evolve or critique |

The agent selects paths and materiality under AIPF; the table is not a replacement Path Selector. The registry maps task type to a specialist and its existing mode. For future specialists extend the registry, entry guidance and integration tests together; do not register unavailable modules or allow them to introduce new authority. The released v1.2.0 baseline registers UI/UX v0.3, Architecture v0.1 and Security & Privacy v0.1; see [release qualification](docs/releases/1.2.0.md). The v1.3.0 source adds QA & Engineering Quality v0.1, qualified and owner accepted; see [qualification](docs/releases/1.3.0.md).

The optional read-only helper is for agents, not a user workflow:

```sh
python scripts/praxis_context.py --task ui-build --chapter 11 --chapter 14
# after reading the selected specialist, if execution and catalog are available:
python scripts/praxis_context.py --task ui-build --chapter 11 --chapter 14 --platform web --request 'Build a financial dashboard with readable tables'
```

The second invocation delegates unchanged to the existing `recommend_design.py` CLI. It does not interpret arbitrary natural-language task classification, select an AIPF path, install anything, or execute a build. A `consult` result identifies a specialist, not proof an agent read or applied it. `completed`, `empty`, `unavailable` lookup statuses describe the actual command result. If Chapter 14 is missing for a material UI classification, the helper requests path recheck; it does not authorize the path. Unavailable specialist/lookup can fall back to approved context and craft where sufficient. A failed framework-integrity check blocks this helper; use the verified canonical delivery fallback where available and required, otherwise stop affected work. Never substitute a summary or another version for required rules. Preserve license restrictions, source evidence, existing design identity and scope.

In a two-agent workflow the Prompt Agent applies the [payload synthesis guidance](skills/praxis/references/builder-payload.md) and transports only the canonical authorized Builder Payload. Distill all necessary PRD, governance and specialist values so execution does not depend on Praxis, AIPF, catalogs or the PRD. Optional access is permitted but creates no additional authority. Verified accessible implementation inputs may be referenced under Chapter 21; stop if required operational meaning or access is missing. Distinct Builders do not choose subsequent work. For direct use, the executing agent follows AIPF directly, with no additional transport or handoff ceremony.

## Supported discovery

In a repository-aware agent, open the Praxis checkout (or make it readable from the target project), select Praxis, and use `AGENTS.md` / `.agents/skills/praxis/SKILL.md` to load `skills/praxis/SKILL.md`. If the host does not discover repository adapters, explicitly ask it to read that entry file. Cursor 3.31.15 validation reported repository-based activation; native skill-picker discovery was unavailable. No global installation or separate AIPF plugin is required. No native discovery claim is made for untested hosts. Use `python -X utf8` for manual Python CLI invocations on hosts with a non-UTF-8 default. Unknown helper task identifiers fail explicitly (exit 2); do not treat an error as non-activation.

## Validation

See [standing scenario regression strategy](docs/TESTING.md).

Run `python -m unittest discover -s tests -v` from the full Praxis repository. The integration tests cover complete canonical-projection integrity, routing to the existing specialist, skipping nonmaterial tasks, separate critique and audit modes, missing path, unavailable specialist, failed lookup, the existing live local Python catalog command, and entry-point/role instructions. A helper test is not a live host activation test; independent Prompt Agent and Builder testing remains separate from repository-level regression verification.

The incorporated canonical source is `Neutral_AIPF_v8_11.docx`, recorded and previously verified SHA-256 `5dd85d892c9ad6725aacda763aa567b87b7681cd9c4806537424baa504ba09f6`. The actual bundled `framework/references/canonical.md` SHA-256 is `b7fe3fc32e6c2efbeda68af9ca7119bfdf138d16395ad663fcd3c9ba5415e4ba`; `framework/references/manifest.json` (selective navigation index) is `e1870c20431286edd212bfebd37a86ece71971e545165ab4aecd4f081e4c6cbb`; `framework/projection-manifest.json` (distribution manifest) is `6625dc148f66ff558778b570b57532d89a3d302813d88e18d57a4593897b7ae7`. These are different artifact identities. The 22 contiguous partitions preserve exact canonical bytes; no normative changes are introduced. The older v8.10.1 identity is preserved in the [published v1.5.0 record](docs/releases/1.5.0.md) and prior tagged source.

## Architecture consultation (v0.1)

For a material architecture task, consult `skills/architecture/SKILL.md` and its index directly. An optional helper example is `python scripts/praxis_context.py --task architecture-design --chapter 11 --request "Design a local import and reporting utility"`. Use the actual selected chapter and mode. `lookup_status: not_applicable` means no lookup process, not proof of consultation. No Python is required to read the guides. The independently usable [capability index](knowledge/capabilities/INDEX.md) is not an approved dependency list.

## Security & Privacy consultation (v0.1)

For material security or privacy work, consult `skills/security-privacy/SKILL.md` after canonical routing and use design, harden or review. Example: `python scripts/praxis_context.py --task security-design --chapter 12 --chapter 15 --request "Design resource isolation for an authorized shared feature"`. Use the actual selected paths. No lookup subprocess; no guide consultation or security assurance inferred from helper output. Source-review boundaries, Builder independence and AIPF authority remain binding.

## QA & Engineering Quality consultation (v0.1)

After canonical path selection, consult [QA](skills/qa-engineering-quality/SKILL.md) for material planning, diagnosis or review; use its [question index](skills/qa-engineering-quality/INDEX.md). Example: `python scripts/praxis_context.py --task qa-diagnose --chapter 12 --request "Reproduce a stale result"`. The helper resolves only the explicit task and chapter; no QA subprocess or lookup. Actual semantic activation and evidence remain separate. Tests can pass while defects remain; select risk-relevant independent oracles, preserve original failure/correction and unaffected behavior. Verify only within authorization; direct agent has no self-handoff, distinct Builder receives complete T1 with accessible implementation inputs. See [approved QA requirements](docs/PRD.md#14-qa--engineering-quality-specialist) and [B1 authorization record](research/qa-engineering-quality/B1-APPROVAL-BASELINE.md). Publication identity is verified separately.

## DevOps & Reliability consultation (v0.1)

After canonical routing, consult [DevOps](skills/devops-reliability/SKILL.md) and its [question-led index](skills/devops-reliability/INDEX.md) for material operational plan, diagnosis or review. Example: `python scripts/praxis_context.py --task devops-diagnose --chapter 12 --request "Investigate the failed service readiness check"`. The helper resolves explicit tasks and chapter eligibility, not semantic classification or actual consultation; no DevOps subprocess. Use the [shared Documentation & Repository Quality](knowledge/repository-quality/INDEX.md) for material README, onboarding, repository health, runbooks and source/release parity independently of DevOps activation. Neither creates authority or requires external tools. The owner accepted B4 PASS WITH NOTES. See [canonical PRD Section 15](docs/PRD.md#15-devops--reliability-and-shared-documentation--repository-quality), [B1 approval and baseline](research/devops-reliability/B1-APPROVAL-BASELINE.md) and [release preparation and qualification](docs/releases/1.4.0.md). Actual publication identity is verified separately.

## Conditional capability extensions in the consolidated candidate

Select only guidance that could change the current material decision: [motion/graphics](knowledge/capabilities/motion-graphics.md), [mobile engineering](knowledge/capabilities/mobile-engineering.md), [mobile AI and health](knowledge/capabilities/mobile-ai-health.md), [writing quality](knowledge/repository-quality/writing-voice.md). QA-D38 preserves evidence continuity; Security SD33–36 distinguish findings from warnings and verification from remediation; Architecture A07–09 and Repository Quality RQ-D04/D08 clarify dependencies and stale claims. Consult through the existing indexes. No new specialist, provider, scanner, model, runtime, mandatory multi-agent workflow or lookup allowance. See [candidate scope and limitations](docs/releases/next-candidate.md).
