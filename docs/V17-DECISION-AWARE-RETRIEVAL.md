# V17-05/07 — decision-aware recommendation increment 1

25 December 2026. Parent `0ef8a3add9ae5a54128fcc75592ec1225412f6fa`, tree `75f4de5d05fd4a5b2f7ef6785254d918e4e7274f`. [CI 51787263373](https://github.com/S-Pillow/praxis/actions/runs/51787263373) completed success on Linux and Windows, closing the historical-catalog portability correction. The previous failed run remains retained. Eighteen source descriptions are restored; 224 marker-only descriptions remain (98 templates, 126 design knowledge). Current knowledge inventory remains 5,500 production and nine illustrative.

## Implementation

Introduce an optional agent-selected `--decision` on the existing recommender and integration helper. Ordinary requests without a selected focus retain their exact existing shortlist mechanism, source hash updated in the frozen benchmark test without changing any behavioral oracle. For a material focused decision, use one relevance-ranked pool, not separate visual-direction/palette/type slots. Reuse the existing rank_entries implementation. Do not add a mandatory classifier, index, model call or lookup. The specialist guide now teaches the choice and preserves one initial lookup plus one materially useful targeted direct follow-up. The integration helper passes the literal request as a single argument after --. Native manual keyword search remains distinct.

| Decision | Eligible type scopes (before evidence/use/platform/task filters) |
| --- | --- |
| direction | theme, style, design system, brand reference, palette, font pairing |
| composition | template, example, design knowledge |
| interaction | example, motion preset, design knowledge, guideline, anti-pattern |
| motion | motion preset, example, template, design knowledge, guideline |
| graphics | example, template, illustration style, design knowledge |
| typography | font pairing, font family, example, design knowledge, guideline. Examples are left out when the request picks a font |
| data-visualization | chart type, example, template, design knowledge, guideline |
| implementation | example, design knowledge, guideline, anti-pattern |
| verification | guideline, anti-pattern, design knowledge |
| icons | individual icon records from the existing identified import families |

Every schema type has an appropriate scope. This is not a claim every record is source-inspected or eligible for recommendation. Reported/unverified font and Phosphor icon metadata remains available via direct search/ID inspection rather than promoted to source-inspected advice. Known individual icon inventory prefixes are excluded from general technique pools. Other broad design_knowledge groups can still produce incidental lexical matches; future vocabulary/metadata work should refine this without creating compulsory classifications.

Focused retrieval retains source-inspected evidence, relevant specialist-use and platform filters, identity precedence, nonvisual abstention and focused accessibility correction. It excludes recognized framework-labelled records without a known matching framework, including when platform is unspecified. Positive fields only; generic type/taxonomy tags do not qualify a record by themselves. Explicit technique prohibitions are screened conservatively from positive metadata; guideline warnings are not treated as advocacy. Source license, specialist use, preview reference and populated relationships are returned with focused results, without changing ordinary wire output. No record is approved for copying or implementation by ranking.

```bash
python scripts/recommend_design.py --mode build --platform web --decision graphics -- "An immersive WebGL caustic pool"
python scripts/recommend_design.py --mode build --decision composition -- "masthead pull quotes author byline related posts"
python scripts/praxis_context.py --task ui-build --chapter 14 --decision graphics --request "GLSL ray marching fluid simulation"
```

## Validation

Eight new unittest methods cover all schema types, real Caustic Pool, recovered shader/editorial metadata, synthetic prohibitions, evidence/rights, no-match, icon isolation, stack/platform, preservation, nonvisual/accessibility priority, actual context lookup, literal transport and CLI. Full exact-head CI pending; do not claim ranking outcomes until it runs. Previous ordinary frozen outputs remain the same acceptance target. Existing source script SHA-256 changes from `448f7ae739fbb3144636e7bec37495e79fc171f3ebf7199394dd85fd72dfb8b6` to `1f7fe41308b8d0d0d6fdf6948f059868266bab2daff7dca4ecb7ceac2a1fa58f`; exact specialist body pin changes from `d9b56402185f9ba7d05185213a0a60579ee04c0d` to `278c122d003a9a405fb88ac5ce1851e3b8814920` after stripping the existing resource-root note using the packaging test's procedure. No assertion is removed. No catalog, framework, research, other specialist or packaging runtime mutation.

## Next

Verify exact commit CI and reconcile any actual regression. Continue the 224 missing descriptions using the original upstream pin, and prototype evidence-backed aliases/relationships for specific techniques and plain-language equivalents. The decision option is intentionally agent-selected: the bare historical query without a focus still uses ordinary legacy recommendation; no new automatic inference or practical agent session is claimed. Test whether ordinary agents select an appropriate focus and use actual results in separately authorized practical validation. Address remaining #40 ambiguous clause/stack behavior for ordinary mode separately. Preserve route delivery work and existing owner priorities; no release, main merge, canonical AIPF change or extra empirical session.

## CI reconciliation (25 December 2026)

Run [51788150849](https://github.com/S-Pillow/praxis/actions/runs/51788150849), exact commit 71b2648a0602fb04a5e93b85cc41865f4ca0b9c6, ran 328 Python tests on each of Linux and Windows: five subtest failures in `test_legacy_lookup_outcomes`, no other failures or errors. All eight new decision-aware methods passed, including actual Caustic Pool, shader and editorial retrieval, and the frozen replay tests passed. The legacy mock expected task before options, whereas the new literal-safe argv uses options then `--` then task. Correct the exact argv assertion; retain all completed/empty/unavailable outcomes, and strengthen with single invocation and no shell assertions. No runtime or catalog change in this correction. Later CI steps were skipped; follow-up exact-head CI required. Retain original failed run.

The exact corrective commit `407db8201359564d8be22e980b795c077ba7d7f3` passed [CI 51793564659](https://github.com/S-Pillow/praxis/actions/runs/51793564659). Decision-aware retrieval is mechanically verified, including legacy outcome and literal-safe invocation checks. No practical agent adoption or visual-quality claim.

## Working samples in an ordinary build lookup

A real build test on 2026-12-30 asked for an immersive planetarium website. The ordinary lookup, with no `--decision`, returned a style, a palette and fonts, and no working sample. The agent found the ADIT template only by listing the examples folder.

An ordinary build lookup now also returns `runnable_samples`: at most two bundled samples or templates, each with its file to open and the request words it matched. A sample needs at least two matching words. The list sits beside `references`, so it never replaces or reorders them. It is left out when nothing matches, when an existing identity must be kept, and in audit, critique and focused lookups.

Matching is by words, so a long request can still name a weak sample. The matched words are there so that the agent can judge that.

## Directions, palettes and fonts chosen by subject

The planetarium test also got a palette for remote work and an Android font, because "work" and "you" matched. Other ordinary requests had the same two faults: everyday words counted as topics, and the catalog's own names were missed ("dentist" did not reach Dental Practice, "law firm" did not reach Legal Services).

`SUBJECT_WORDS` in `scripts/recommend_design.py` now maps ordinary subjects to the words the catalog uses. A record filed under the request's subject comes first. Otherwise the earlier winner stays, unless only an everyday word chose it. A slot stays empty when nothing fits.

Checked on 2026-12-30 with 32 requests used while writing the rule, 28 more seen before the vocabulary was finished, and 24 written after the rule was fixed. The planetarium now gets the space direction Rim, the Space Tech palette and a technical font. Among the last 24, no pick became less fitting, and most changes removed a construction direction or a directory palette that had matched the word "site".

Known limits: subjects outside the list still depend on shared words. A furniture maker still gets a meme maker palette, and a page with a quote form gets the form builder palette. Add a subject to the list for such cases, never a rule for one request.

Words with several everyday meanings, such as "space", "star" and "galaxy", name a subject only inside a phrase (`SUBJECT_PHRASES`): "outer space" is astronomy, while a coworking space, a star rating and a Galaxy phone are not. The first version got these wrong; the star flight thread found it.

`runnable_samples` now keeps its second place for a complete template when one matches, so a single effect does not hide a whole page that fits. Everyday words no longer count towards the two matching words.

"3D" and "2D" now count as evidence. Before 30 December 2026 every word under three letters was dropped, so a request for "3D text for a hero" was read as "text hero" and missed MONOLITH. They do not choose the direction, palette or font, because 3D is a medium and not a look. "big" counts for nothing, because it matched a "Big-Four" slide deck. Limit: "big bold animated heading" still finds no lettering sample, because the catalog says "headline".

"No 3D" rules 3D out since the independent review of 30 December 2026. Until then it was dropped as a short word, and counting "3D" as evidence made it worse: a request for lettering with "no 3D" was offered MONOLITH. Most 3D samples never say "3D", so a record whose reviewed technology includes WebGL is excluded too. That also removes flat shader pieces; naming a 3D scene to someone who refused one is the worse mistake. "No 3D charts" rules out only 3D charts, and "not just 3D" rules out nothing. A place does not narrow it: "no 3D on the homepage" rules out 3D, unless the request also asks for 3D elsewhere. "Skip the 3D", "nothing 3D", "3D is not allowed" and "the client hates 3D" work for 3D only. Limit: for other things, such as "skip the gradients" or "video is not allowed", that wording is not read as a prohibition; "no", "without", "avoid" and "do not use" are.

Each `runnable_samples` entry now also has `run`, the `start.py` command that shows the page. 29 sample pages stay blank when the file is opened directly.
