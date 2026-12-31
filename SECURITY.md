# Security

## Report a problem

Use [GitHub Security Advisories](https://github.com/S-Pillow/praxis/security/advisories) and select **Report a vulnerability**. That reaches the maintainers privately. Please don't open a public issue.

"Praxis let an assistant do something I hadn't authorized" is a valid report.

## Details

Praxis is repository-based guidance and local tooling. It does not operate a hosted execution service, authentication system, or automatic deployment pipeline. The optional Design Index and the sample server listen only on your own machine; do not expose it publicly without separately reviewing and authorizing that change.

Report suspected vulnerabilities or unintended authority expansion privately. Use [GitHub Security Advisories](https://github.com/S-Pillow/praxis/security/advisories) and select **Report a vulnerability** to send a private report to the maintainers. The repository owner confirmed enabling private vulnerability reporting on November 27, 2026. Sign in to GitHub if required. If the private reporting option is unavailable, do not disclose sensitive details publicly; use an existing authorized private channel if available. Do not post exploit details, private project data, credentials, API keys, cookies or tokens in public issues or pull requests.

Include the affected version or commit, affected component, minimal reproduction, expected and observed behavior, and any relevant execution or access conditions. Use sanitized evidence and a disposable target where possible. Do not test against third-party or production systems without appropriate permission.

Historical releases are retained as evidence, not a promise of continuing support. No response or remediation SLA is established by this document.

For a candidate or installed package, include the exact source commit/tree, package checksum, host and scope when available; distinguish a source finding from actual native execution. Do not upload private health data, model inputs, transcripts or credentials as part of a report. See [release qualification](docs/RELEASE-PLAN.md) for the distinction between advisory guidance, verified package integrity and security evidence.
