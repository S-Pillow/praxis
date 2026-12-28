# V17 creative vocabulary refinement — P1

Prior candidate a22ab7421900c8339a2da7ea990f1d48b8a9bad7 passed Linux and Windows CI 52226532654 and coverage diagnostic 52226527436. The exact logged summary is retained in V17-CREATIVE-COVERAGE-PRE-REFINEMENT.json; original full artifact remains available via the run. Historical 5,500-record baseline and prior 36 creative probes are unchanged.

First pass: append 29 ordinary-language phrases to seven source-inspected first-party examples (UNDERTOW, PRISM, AURORA, FORMA, NEBULA, SOLSTICE, expanding gallery). All original metadata except keywords, source pins, HTML, IDs, evidence and license states remain unchanged. See the exact ledger in V17-CREATIVE-VOCABULARY-REFINEMENT.json. No increase to reference limit or new mandatory lookup. The independent native CSS renderer is described accurately, but the explicit prohibition filter still rejects mixed technology metadata mentioning WebGL. Do not loosen this filter or hide WebGL to improve the score. A path-specific model, if warranted, is a separate increment.

Replay original 48 technical/plain queries, 36 new creative queries, four historical gap cases and eight mixed/control scenarios; add 14 separately authored holdout phrasings (not blind or independently supplied). Compare holdout on exact parent and current corpus using unchanged production functions. Audit verifies every catalog record matches the parent except the declared keyword appends. Preserve every miss, including those in mixed groups and constraint-sensitive cases. No repeated tuning to holdout. No agent sessions, new release or canonical AIPF change.

Coverage and regression CI pending for the candidate. Reassess results before choosing further metadata or ranking changes. 

Reproduce the specific before/after check on this candidate using `python scripts/audit_creative_coverage.py --verify-refinement --out /tmp/praxis-creative-refinement.json` with the declared parent available in Git. The default audit remains usable on later catalogs; the workflow enables the strict ledger comparison only on a direct child of the declared parent.
