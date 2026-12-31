# V17-05 increment 1 — mixed-clause constraint interpretation

25 December 2026. Bounded development for issue [#40](https://github.com/S-Pillow/praxis/issues/40), on reviewed parent `a175ce43b4482270087276be880a3af36d784e72`, tree `569f0ccbe1edafa7361912c31a56e1dd89715f9a`; parent CI [51773108879](https://github.com/S-Pillow/praxis/actions/runs/51773108879) successful.

## Evidence and change

The negative-scope regex absorbed affirmative requirements following a prohibition. An isolated Python reproduction of the pinned regex, tokenization and scope function observed:

- "No parallax, must support keyboard and reduced motion." Before: parallax, support keyboard, reduced motion. After: parallax only.
- Synthetic public-finding analogue "No assets or dependencies, keyboard navigation and reduced motion required." Before: assets, dependencies, keyboard navigation, reduced motion required. After: assets and dependencies only.
- "No parallax and must support keyboard, no flashing." Before: parallax, support keyboard, flashing. After: parallax and flashing only.

The fix recognizes explicit affirmative modal/ensure boundaries after comma or "and", and a conservative comma-delimited phrase ending in "required" without explicit negation. It leaves the delimiter available to scan subsequent negative clauses. No new classifier, runtime dependency, lookup group, budget, schema, catalog, identity logic, platform filter, transport or canonical AIPF change.

## Verification and remaining scope

11 isolated parser checks executed using the source excerpts (not a full checkout): reported cases, compound negatives, preservation, exclusive reliance and unchanged ambiguous fragment behavior. The runtime container cannot resolve github.com for a checkout; repository changes use the authenticated GitHub API. Seven new unittest methods exercise the actual imported implementation, positive query terms, preserved identity and synthetic recommendation behavior. Full exact-head Linux/Windows CI is required before claiming qualification.

The working-tree benchmark's recommender SHA-256 pin changes only from `88182acdfee24b47eca00a2b17ac08081711a4207e822cd264ceb8bf020a5a9f` to `448f7ae739fbb3144636e7bec37495e79fc171f3ebf7199394dd85fd72dfb8b6`. Historical scripts, fixture hashes, retained results, release baseline and all behavioral comparisons (including raw stdout) remain unchanged. Parent source hash was independently calculated and matched the previous pin. New hash is for the exact replacement source, not a result-derived acceptance threshold.

Issue #40 remains open: explicit affirmative clause handling is one bounded increment; bare comma fragments without explicit affirmative cues (e.g. "no assets or dependencies, responsive keyboard accessible reduced motion"), unknown-stack ranking, and actual native literal transport qualification require further consideration. Do not treat the synthetic public-finding analogue as the private Q5 trace. Do not remove original negative/positive regressions or claim new empirical qualification. Next: read exact-head CI and reconcile any failures, then audit 5,500 production records separately from nine illustrative entries, decision-aware retrieval and remaining #40 concerns. Keep current allowance; no additional empirical sessions, publication or main merge.
