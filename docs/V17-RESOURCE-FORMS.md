# V17 explicit resource-form discovery

28 December 2026. Parent `fb8917adb2d057826d001469afc829e1e97f9f8e`. Implements the P1 "explicit resource-form discovery" item left open by [knowledge utility](V17-KNOWLEDGE-UTILITY.md). See [completion status](V17-COMPLETION-STATUS.md) for current verification.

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
- Every focused result, with or without `--form`, exposes `resource_form.evidence`, `matched_terms` and top-level `request_terms` so the agent can judge relevance itself.
- Under a technology exclusion, `technology_unreviewed_for` identifies requested exclusions for which absence has not been established. Positive reviewed evidence is bound to the exact source and exposed separately in `technology_evidence.observed_present`; only a separately verified scoped path establishes its explicit `verified_path_exclusions`. A partial presence-only review is not absence certification. Unknown status is informational, not an exclusion. Eighteen guides whose own method renders with WebGL have reviewed evidence; Three.js alone is still not treated as proof.
- Nonvisual abstention is unchanged. A focused accessibility repair never returns a template or art direction, and returns only criteria when the request protects existing identity.
- "not a finished website", "not a template" and similar contrastive phrases no longer become prohibitions. "Do not use a template", "not a landing page" and "not a dark page" still do.

No automatic form inference, additional lookup, quota, catalog edit, dependency or change to direct search. The option is documented in the UI/UX specialist and `catalog/SEARCH.md`.

## Practical roles

`catalog/relations/practical-roles.json` records what 47 inspected references are and what they do not do. It holds the 23 earlier research profiles and 24 examples chosen because Praxis returned them most often. Examples: the mobile onboarding example is three static screens with no navigation; the studio portfolio example is a slide deck; the "WebGL-style" liquid hero contains no canvas. Roles are bound to the exact source, shown on focused results, and never affect selection. Records without a review say nothing.

## Measured

Probes were committed (`cd902fb`) before any form code. Their author also wrote the implementation, and the portfolio case had already been diagnosed.

| Check | First version | Current |
| --- | --- | --- |
| Frozen form cases | 19/21 | 20/21 |
| Known-item targets with a form | 11/13 | 12/13 |
| Declined-deliverable parser cases | 7/8 | 8/8 |

The first version changed no shortlist in 102 requests made without a form. Later changes come from [word forms](V17-WORD-FORMS-AND-CONSTRAINTS.md). The portfolio guide now also appears without a form, in second place. The remaining miss, `scroll-method`, returns three relevant scroll guides but not the one named in advance.

The first version also allowed guides and examples during an identity-preserving accessibility repair. Reading 130 crossed results showed style-heavy documents matched on the protected words themselves, so that was tightened.

## Twenty unfamiliar requests

Twenty everyday requests that were not used for tuning (a dog groomer's booking flow, a funeral home, an audio player, and so on) were run once and read by eye. About thirteen returned something clearly useful near the top. The weak ones shared a pattern: one incidental word, such as a smart-home palette for a funeral home. A minimum-match cutoff would also have removed good single-word results, such as the settings page guides. Matched words are therefore shown to the agent instead. This is one reader's informal judgment.


Focused form-only preservation routing uses the same repair intent as decision-and-form routing. When a protected repair overrides a requested form, `resource_form.applied` is false and the existing guideline route is retained, not represented as the requested form. See [independent review](V17-INDEPENDENT-REVIEW.md).
