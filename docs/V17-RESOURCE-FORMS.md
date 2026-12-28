# V17 explicit resource-form discovery

28 December 2026. Parent `fb8917adb2d057826d001469afc829e1e97f9f8e`. Implements the P1 "explicit resource-form discovery" item left open by [knowledge utility](V17-KNOWLEDGE-UTILITY.md). Local verification only; GitHub CI has not run on this change.

## Why the portfolio guide was missed

Two separate causes, reproduced on the parent:

1. The guide was fifth in the eligible list (16.13). Product and reasoning table rows for photography studios ranked first (22.21) and third, and the relative cutoff did the rest. Nothing let the agent say it wanted a guide.
2. "I need guidance, not a finished website" was parsed as a design prohibition on "finished". That also disables complementary selection for the request.

## Change

`recommend_design.py` and `praxis_context.py` accept an optional, agent-selected `--form` on the same lookup, with or without `--decision`:

| Form | Evidence used | Source-inspected records |
| --- | --- | --- |
| guide | design knowledge whose pinned source is a Markdown instruction document | 322 |
| example | declared example; HTML source and manifest-only pointers are labelled differently | 210 |
| template | declared template; written recipe or structural pattern row | 148 |
| art-direction | theme, style, design system, brand reference, illustration style | 352 |
| criteria | guideline, anti-pattern, or review-use document | 198 |

797 source-inspected records (mostly product, reasoning, icon, palette and font rows) have no form and are never given one. Form comes from the declared type and the shape of the pinned source, not from words in a name or description. It is not a role profile, a quality score or a readiness claim, and no form outranks another.

- An explicit form replaces the decision's type scope and never substitutes another kind. An empty result is a valid answer.
- With three or more request terms, a record must match at least two. A narrower pool otherwise promotes incidental single-word matches.
- Results expose `resource_form.evidence`, `matched_terms` and top-level `request_terms` so the agent can judge relevance itself.
- Under a technology exclusion, a record without reviewed dependency evidence carries `technology_unreviewed_for`. This does not exclude it. Example: with "no WebGL", a Three.js paper-material guide remains eligible because renderer dependencies are not inferred.
- Nonvisual abstention is unchanged. A focused accessibility repair never returns a template or art direction, and returns only criteria when the request protects existing identity.
- "not a finished website", "not a template" and similar contrastive phrases no longer become prohibitions. "Do not use a template", "not a landing page" and "not a dark page" still do.

No automatic form inference, additional lookup, quota, catalog edit, dependency or change to direct search. `catalog/SEARCH.md` is deliberately untouched to keep the protected catalog tree and frozen replay snapshots valid; the option is documented in the UI/UX specialist.

## Measured

Probes were committed (`cd902fb`) before any form code. Their author also wrote the implementation, and the portfolio case had already been diagnosed.

| Check | Result |
| --- | --- |
| Frozen form cases | 19/21 clean |
| Known-item targets | 11/13 with form, 9/13 without |
| Declined-deliverable parser cases | 7/8 |
| Same requests without a form, parent vs change | 102 compared, 0 shortlist changes; one request loses its false "finished" prohibition |
| Earlier mixed-intent requests crossed with all five forms | 130 inspected by eye, 44 empty |
| Regression | 409 Python (1 skipped), 20 Cursor, 9 VS Code, Linux only |
| Existing v1.7 diagnostics | creative, complementary, diversification, technology, accessibility and knowledge utility all complete with prior counts |

Retained misses:

- `scroll-method` returns nothing and `word-entrance-method` returns neighbouring guides. The ranker matches exact tokens, so "scrolls" does not match "scroll" and "words" does not match "word". A read-only trial applying the existing plural normalizer to form requests moved targets 11 to 12 and turned the empty scroll result into three relevant scroll guides. Not adopted here: it changes ranking and needs its own frozen comparison.
- "No parallax, and I want notes, not a complete working demo" still prohibits "notes", because "and I want" is not a recognized affirmative boundary. Pre-existing #40 behaviour, not widened here.

The first implementation allowed guides and examples during an identity-preserving accessibility repair. Inspection of the 130 crossed results showed style-bearing documents matched on the protected nouns themselves, so precedence was tightened before adoption.

The crossed results also show the limit of this feature: where a good record exists the form finds it (scroll-scrubbed word reveal, editorial portfolio chapters, orbit inspection); where none exists, two-term matches can still be irrelevant. That is why matched terms are exposed instead of a confidence claim.

## Not yet checked

Windows, GitHub CI, and the option being used from an installed Praxis package in an ordinary session. The acceptance question is whether it works as described: the requested kind comes back, nothing is substituted, constraints hold and an empty result is reported honestly. It is an assistant to the agent's judgment, not a contest against an unassisted agent. No release, main merge or canonical AIPF change.

## Next

1. Word-form matching for focused lookups, with frozen before/after comparison. It affects every request, not just forms.
2. Dependency evidence for guides that surface under technology exclusions, starting with those built on Three.js.
3. Confirm `--decision` and `--form` work end to end from an installed package.
4. Praxis is broader than UI retrieval: continue V17-04 failure containment and V17-01 release enforcement.
