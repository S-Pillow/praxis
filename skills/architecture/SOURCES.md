# Architecture knowledge source and rights register

All cards are independently authored conditional engineering guidance against the approved Praxis requirements and build plan; no copied third-party skills, templates, assets or code. Project licensing applies to original contributions (repository Apache-2.0; existing notices and separate material restrictions are unchanged). External URLs are reference-only; no source license or redistribution permission inferred from public access. No external text is vendored. No claim that all source links have been freshly opened in this runner. Project research is dated 2026-11-25; current verification is required when a claim changes a decision.

| Key | Identity / scope | Evidence and rights disposition |
|---|---|---|
| P1 | [PRD v1.2](../../docs/PRD.md), 2026-11-25, planning commit `4377f984ae5b4366685243f7e4dfaea389a47db1` | Controlling project requirements AR, KI, NFR, AS-AC; original synthesis; no third-party material imported. |
| P2 | [Build plan v1.0](../../docs/ARCHITECTURE-SPECIALIST-BUILD-PLAN.md), same pin | Approved scope, modes, guides, service shortlist, compatibility and scenario basis; original synthesis. |
| K1 | [SQLite appropriate uses](https://www.sqlite.org/whentouse.html) | Primary-source pointer in P2; reference only; recheck version-sensitive behavior. |
| K2 | [PostgreSQL transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html) | Primary-source pointer in P2; reference only; actual version matters. |
| K3 | [HTTP Semantics RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) | Standards reference pointer; no text copied; recheck normative requirements before use; official RFC Editor search result inspected 2026-11-25 for title and idempotent-method section; no full normative review. |
| F0 | [Free-for-Dev](https://free-for.dev/) / [repository](https://github.com/ripienaar/free-for-dev) | P2 reports no identified repository license. Discovery only; no directory categories/descriptions imported wholesale. Independently authored records. |
| F1 | [Vercel terms](https://vercel.com/legal/terms), [pricing](https://vercel.com/pricing), [Resend pricing](https://resend.com/pricing) | P1/P2 dated observations; volatile, reference-only; point-of-use recheck. |
| F2 | [Neon](https://neon.com/pricing), [Supabase](https://supabase.com/pricing), [Upstash](https://upstash.com/pricing/redis) | P1/P2 dated observations; no current quota assertions. |
| F3 | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/) | P1/P2 dated observations; no current quota assertions. |
| E1 | [Interfere docs](https://interfere.com/docs), [MCP](https://interfere.com/docs/integrations/mcp) | Provider-stated capabilities in P2; reference-only; pricing, access, actual behavior unqualified. |
| E2 | [OpenTelemetry](https://opentelemetry.io/docs/what-is-opentelemetry/) | P2 reference; no code copied or runtime integration. |
| E4 | [Introducing Claude Ship](https://claude.com/resources/articles/introducing-claude-ship), 2026-11-23 per P2 | Provider-stated candidate, including possible charges/beta features; reference only; no live qualification. |
| Q42 | [arc42 quality model](https://quality.arc42.org/) | P1/P2 report CC BY-SA 4.0; reference only, no copied quality model or adaptation. |

Maintenance: **stable** = revisit on changed project drivers or evidence; **version-sensitive** = verify relevant version/contract before reliance; **volatile-at-use** = current official plan/terms/feature/limit facts required if decision-sensitive. Unverified pointers are not factual verification. Distinguish general engineering reasoning, documented facts, observed behavior, assumptions and candidate advice. No claim of independent comparative effectiveness.

## Orchestration research (reference only)

ORC-01, observed 2026-12-01; upstream pin `fd5f1133e1f962c60483c53dd1470dfc71bd19ca`, Apache-2.0 root as recorded in research; component and third-party rights require separate qualification. The following are dated reference leads, not adopted implementation or current capability claims. No upstream code, text, schema, agent, runtime or dependency redistributed. The reported Ubuntu offline CI is not independent evidence of isolation, Windows compatibility or product benefit. The research reports lost updates, recurring settled findings and merge at a review cap with unresolved issues; no such automation is adopted.

| Key | Pinned reference / blob | Recorded evidence scope |
|---|---|---|
| ORC-E02 | [resources/document_standards/handoff-standard.md](https://github.com/gsVAM/SuperEGM/blob/fd5f1133e1f962c60483c53dd1470dfc71bd19ca/resources/document_standards/handoff-standard.md); `00c05f65574df6514be2d30f54c3db9a942b7e17` | Bidirectional coverage, dependencies, readiness vs proportion; assumes spec range access; guidance, not independent runtime proof. |
| ORC-E06 | [skills/plan/references/handoff_plan.md](https://github.com/gsVAM/SuperEGM/blob/fd5f1133e1f962c60483c53dd1470dfc71bd19ca/skills/plan/references/handoff_plan.md); `516ddf39b5058bcece53eb172bcc14250bbd7c56` | Pinned public contracts, build blockers vs merge order, scope and private choices; guidance, not independent runtime proof. |
| ORC-E07 | [skills/plan/scripts/superegm/graph.py](https://github.com/gsVAM/SuperEGM/blob/fd5f1133e1f962c60483c53dd1470dfc71bd19ca/skills/plan/scripts/superegm/graph.py); `6ca6056c99f05f008b959e072e344c802fbcc384` | Graph renders body hashes and predecessors/merge_after in unit records; implementation excerpt, not independent runtime proof. |
| ORC-E13 | [tests/unit/test_plan.py](https://github.com/gsVAM/SuperEGM/blob/fd5f1133e1f962c60483c53dd1470dfc71bd19ca/tests/unit/test_plan.py); `e8e12dd946fe7e49c93f1c7d4c50ce0c695601d3` | Approval identity, cycle/unknown reference/contradiction fixture checks; test source, not independent runtime proof. |
