# V17-07 — exact catalog ID navigation and reachability

25 December 2026. Parent `872d142b768f2a17fefdff76da28979f1df5359d`, tree `e4b5e2ea61778fbc1862f82c047a656d942d6fc9`. Complete description recovery candidate `cfe7312f5261e8f6e5df6b141924bc00b8d16364` had one Python wrapper failure per host, caused by two native keyword-count assertions. The restored trading dashboard description legitimately adds the sixth result; corrected native assertions retain strict count, old/new IDs, provenance, restrictions and command parity. Corrective CI 51796703602 was in progress when this independent increment was prepared; do not claim it passed yet. All 242 identified descriptions remain recovered.

## Navigable relationships

Focused recommendations already expose related_entry_ids, but the Python direct search previously treated a supplied ID as ordinary keyword input. Add an explicit exact lookup to the existing search_catalog.py CLI, not a new subsystem:

```bash
python scripts/search_catalog.py --id -- "open-design:templates:webgl-experience"
```

Case-insensitive exact ID, surrounding whitespace ignored, no fuzzy or keyword fallback, at most one record. Explicit type/source/use filters still apply. A nonpositive limit retains existing empty-result semantics. Return existing reference fields plus keywords, related IDs and review notes in exact mode; null relevance score and explicit unranked selection method. Evidence status and redistribution restrictions are unchanged. Reported-by-upstream fonts/icons are inspectable without being promoted to recommendation evidence. Ordinary keyword and recommendation behavior remains unchanged. Exact inspection counts as the existing materially useful targeted follow-up, not another automatic lookup or new allowance. The native manual keyword/ID filter already supports exact IDs and remains unchanged. Update catalog/SEARCH.md to reflect implemented decision/vocabulary features rather than describing them as planned.

## Acceptance evidence

Four new unittest methods assert exact identity resolution for each of the 5,500 production records, unknown ID and filter behavior, real CLI relationship navigation from Caustic Pool and reported font evidence, and no keyword fallback. These are assertions prepared for CI, not executed results yet. Exact reachability is a necessary structural property, not a measure of natural-language relevance, practical agent use, or knowledge quality. No empirical agent sessions run.

Search script SHA-256 changes from `f3a5c885cb510f55769d94999f93a2c0a7752bf45f52050aa3c2397808a0c128` to `1276170fa0f00147df1efb22c094b231edb5ca304a2c79df70ab4825e9904903`. Explicit working-tree replay source identity override only; all frozen raw stdout, cases and judgments preserved. Catalog tree changes solely because SEARCH.md changes: `f7659bd0954dbe91dd89a11465389321bc239c76` to `ec9495d872276f7c412e37816cd19370cf0b7012`. Production datasets and historical corpus unchanged. Reconcile two packaging tree pins after exact tree verification.

Next: verify exact HEAD CI and any parent failures, broaden source-backed template and example vocabulary and relationship coverage, quantify meaningful discovery using representative type/technique queries (separate from exact ID reachability), resolve stack and ambiguous-clause issue #40, continue route integration independently. No canonical AIPF change, release, main merge or additional empirical authorization.

## CI reconciliation

Exact commit 3866877b63f1337ca466b7034d40ed4c31dcf27a, CI [51797011085](https://github.com/S-Pillow/praxis/actions/runs/51797011085): Linux passed; Windows ran 336 tests with one error, a subprocess UTF-8 decode failure on CP1252 byte 0x97 while following the WebGL template ID. Exhaustive 5,500-record resolution passed on both hosts; native runtime suite passed. Exact-ID JSON now escapes non-ASCII characters so the wire is ASCII and decoding restores original Unicode, independent of host codepage. Ordinary keyword output remains unchanged. Add explicit CP1252 transport regression and update only the reviewed search-source hash override (1276170fa0f00147df1efb22c094b231edb5ca304a2c79df70ab4825e9904903 -> 693eabe38c1e2483c56d33b2733948e5feb69c535f7395b8a21f8b4c01b43efb); frozen outputs remain intact. Follow-up CI pending. No catalog mutation or new empirical session.

Exact corrective commit 3b9212eb861dfe6d6b50ce1b2d1786514d8b1850 passed CI 51797460734 on both hosts. Cross-platform exact-ID CLI and codepage regression verified.
