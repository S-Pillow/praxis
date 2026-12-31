# V17 creative coverage reassessment — current candidate

The original 5,500-record direct-search baseline and 24 paired probes remain frozen in research/v17-design-vocabulary. Reuse production Python rank_entries and recommend. New predeclared probes in V17-CREATIVE-COVERAGE-PROBES.json cover 18 first-party records (36 technical/plain requests), plus eight mixed and control scenarios. Original 48 queries and four gap queries remain separate from new probes. Compare typed top five and broad top five with historical results; report focused top three on current corpus only because the frozen report has no focused baseline. Each focus is a diagnostic alternative, not authorization to make multiple lookups in a live task.

Run from repository root:
`python scripts/audit_creative_coverage.py --out /tmp/praxis-creative-coverage.json`

The isolated, read-only dev-branch GitHub Actions diagnostic retains complete observations as an artifact and logs the compact summary with exact commit/tree. It does not modify the production ranker, existing CI gates, historical research or canonical AIPF. Reference group hits are illustrative rather than exhaustive; assess returned IDs and constraints before adopting any repairs. Distinguish corpus reach, metadata retrieval, source implementation and real agent effectiveness. No agent evaluation allowance consumed. Initial current report pending execution; preserve all misses.


## Completed first audit

Exact a22ab74 diagnostic passed, 5,518 exact-ID hits, no unresolved relationships. Historical probes current typed 48/48, broad 46/48, focused 46/48; new creative typed 32/36, broad 31/36, focused 30/36. The exact logged summary and run/artifact provenance are retained in V17-CREATIVE-COVERAGE-PRE-REFINEMENT.json. See [P1 refinement](V17-CREATIVE-VOCABULARY-REFINEMENT.md) for bounded next pass.
