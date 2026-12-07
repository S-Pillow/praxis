# Shared technology and service capability index

This independently usable index serves any specialist or agent. It contains original discovery records, not approved dependencies, operational integrations, pricing guarantees or an exhaustive provider directory. Start from the question; no external service is assumed. Read only relevant groups and [QUALIFICATION.md](QUALIFICATION.md) when decision-sensitive facts matter. [SOURCES.md](SOURCES.md) records rights and evidence classes.

## [Application delivery and hosting](hosting.md)
First alternatives: No hosted service for offline/local tools; retain existing approved host or self-managed static/app server if it meets deployment, maintenance and traffic needs. Distinguish static assets from server runtime and background work.

- [CAP-H01 — Cloudflare Pages / Workers](hosting.md#cap-h01)
- [CAP-H02 — Vercel](hosting.md#cap-h02)
- [CAP-H03 — GitHub Pages](hosting.md#cap-h03)

## [Structured data and persistence](relational-data.md)
First alternatives: No persistence if not authorized; in-memory for ephemeral state; existing database before a new one; embedded or self-managed stores where suitable.

- [CAP-D01 — SQLite](relational-data.md#cap-d01)
- [CAP-D02 — PostgreSQL](relational-data.md#cap-d02)
- [CAP-D03 — Neon](relational-data.md#cap-d03)
- [CAP-D04 — Supabase](relational-data.md#cap-d04)
- [CAP-D05 — Cloudflare D1](relational-data.md#cap-d05)

## [Files and object data](object-storage.md)
First alternatives: Keep files local if authorized and usable; use existing object store when already approved; no media store if data not needed.

- [CAP-O01 — Cloudflare R2](object-storage.md#cap-o01)

## [Identity and account services](identity.md)
First alternatives: Avoid accounts for local single-user tools where appropriate. Reuse approved identity provider; consider self-hosted identity only if the team can maintain it. Do not implement bespoke password handling merely to avoid a service.

- [CAP-I01 — Supabase Auth](identity.md#cap-i01)

## [Caching and admission control](cache-rate.md)
First alternatives: Do not add shared state by default; use bounded in-process cache/rate controls for single process or existing shared store if necessary. Establish staleness and failure policy.

- [CAP-C01 — Redis](cache-rate.md#cap-c01)
- [CAP-C02 — Upstash Redis](cache-rate.md#cap-c02)

## [Deferred work and scheduling](async-work.md)
First alternatives: Direct bounded calls, in-process workers or durable SQL work records may suffice. Keep existing scheduler/queue if it fits. No queue solely for retries.

- [CAP-Q01 — Cloudflare Queues](async-work.md#cap-q01)

## [Outbound notifications](messaging.md)
First alternatives: No email when in-app/local notification is sufficient. Reuse existing approved mail relay; self-host only if deliverability, abuse and operations are sustainable.

- [CAP-M01 — Resend](messaging.md#cap-m01)

## [Network naming, delivery and perimeter](network-boundary.md)
First alternatives: Keep existing authoritative DNS/CDN/security policy where fit; local/offline apps may need none. DNS hosting and recursive resolution are distinct decisions.

- [CAP-N01 — Cloudflare DNS / CDN](network-boundary.md#cap-n01)

## [Diagnostic signals and operations evidence](observability.md)
First alternatives: Use existing application logs and local tracing first. Choose signals from actual incident/release questions; no collection or export solely because available.

- [CAP-V01 — OpenTelemetry](observability.md#cap-v01)
- [CAP-V02 — Sentry](observability.md#cap-v02)
- [CAP-V03 — Interfere](observability.md#cap-v03)

## [Build, verification and engineering review](engineering-quality.md)
First alternatives: Use local tests and existing CI/review before adding a product. Distinguish automated review findings from independent acceptance or authorization. Review Parity remains deferred.

- [CAP-B01 — GitHub Actions](engineering-quality.md#cap-b01)
- [CAP-B02 — Claude Ship](engineering-quality.md#cap-b02)
- [CAP-B03 — Playwright](engineering-quality.md#cap-b03)
- [CAP-B04 — Hypothesis](engineering-quality.md#cap-b04)
- [CAP-B05 — Stryker](engineering-quality.md#cap-b05)
- [CAP-B06 — Pact](engineering-quality.md#cap-b06)
- [CAP-B07 — EvalView](engineering-quality.md#cap-b07)
- [CAP-B08 — Promptfoo](engineering-quality.md#cap-b08)

## Other discovery candidates
Netlify, Render, Clerk, Firebase, QStash, Postmark, deSEC, UptimeRobot, Grafana Cloud, GitLab CI and other S3-compatible stores are names from the approved shortlist only. No factual provider record, license or approval asserted. Locate and qualify official sources if a real use case warrants adding one. No full Free-for-Dev import.

## [Security and privacy capabilities](security-privacy.md)

First alternatives: manual scoped review, existing tools, no collection, approved local processing and small reviewed correction. No installation or scanning implied.

- [CAP-S01 — Safe Anything](security-privacy.md#cap-s01)
- [CAP-S02 — DevToys](security-privacy.md#cap-s02)
- [CAP-S03 — Umami](security-privacy.md#cap-s03)
- [CAP-S04 — OpenRewrite](security-privacy.md#cap-s04)

Other security candidates (OSV-Scanner, Semgrep, Gitleaks, GitHub security features, CycloneDX / Dependency-Track and aeo.js) remain discovery only pending concrete need and exact version, rights, data and coverage qualification. See [security source register](../../skills/security-privacy/SOURCES.md).

## [Operational and repository quality](operations.md)
First alternatives: retain approved existing operations and native/local checks; no new service or external scan unless a real need and permission exist. These are source-linked discovery candidates, not selected dependencies.

- [CAP-R01 — OpenSSF Scorecard](operations.md#cap-r01)
- [CAP-R02 — Actionlint](operations.md#cap-r02)
- [CAP-R03 — Lychee](operations.md#cap-r03)
- [CAP-R04 — OpenTofu](operations.md#cap-r04)
- [CAP-R05 — Ansible](operations.md#cap-r05)
- [CAP-R06 — Restic](operations.md#cap-r06)
- [CAP-R07 — Prometheus](operations.md#cap-r07)
- [CAP-R08 — Argo CD](operations.md#cap-r08)
- [CAP-R09 — Infracost](operations.md#cap-r09)

## [Motion and interactive graphics](motion-graphics.md)
First alternatives: compare no new motion, static/native media and the existing stack for the same intended design. Choose the medium, orchestration and authoring tools only when material.

- [CAP-G01 — Native and platform motion](motion-graphics.md#cap-g01)
- [CAP-G02 — GSAP](motion-graphics.md#cap-g02)
- [CAP-G03 — Motion](motion-graphics.md#cap-g03)
- [CAP-G04 — Vector and 2D canvas media](motion-graphics.md#cap-g04)
- [CAP-G05 — three.js and React Three Fiber](motion-graphics.md#cap-g05)
- [CAP-G06 — Theatre.js](motion-graphics.md#cap-g06)
- [CAP-G07 — Rive](motion-graphics.md#cap-g07)
- [CAP-G08 — Lottie](motion-graphics.md#cap-g08)
- [CAP-G09 — Motion Canvas](motion-graphics.md#cap-g09)
- [CAP-G10 — Remotion](motion-graphics.md#cap-g10)

## [Mobile engineering](mobile-engineering.md)
First alternatives: retain the approved native or web stack, use the smallest sufficient device capability and existing test/build path. Consult only material platform, lifecycle, device, distribution or native UX questions; a mobile viewport or unrelated cosmetic edit is not a trigger for a stack change or new dependency.

- [Platform and build compatibility](mobile-engineering.md#platform-and-actual-build-compatibility-mob-c0102)
- [Persistence and offline sync](mobile-engineering.md#persistence-process-termination-and-offline-sync-mob-c0304)
- [Device capabilities, permissions and trust](mobile-engineering.md#device-capabilities-permissions-and-trust-mob-c05c08)
- [Signed distribution, upgrades and OTA](mobile-engineering.md#signed-distribution-upgrades-and-ota-mob-c10)
- [Native interaction and accessible UX](mobile-engineering.md#native-interaction-and-accessible-ux-mob-c11)
- [Target-specific verification](mobile-engineering.md#target-specific-verification-mob-c12)

## [Mobile AI and health](mobile-ai-health.md)
First alternatives: no AI, existing deterministic logic and no new health-data collection when sufficient. Consult only material inference, model, speech or health-data access/semantics decisions; a cosmetic health screen or ordinary calculation is not a reason to add AI or health integration.

- [Inference placement](mobile-ai-health.md#inference-placement-mob-c06)
- [Model, runtime and speech qualification](mobile-ai-health.md#model-runtime-and-speech-qualification-mob-c07)
- [Health-data access and semantics](mobile-ai-health.md#health-data-access-and-semantics-mob-c09)
