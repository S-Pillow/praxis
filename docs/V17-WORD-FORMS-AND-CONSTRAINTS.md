# V17-05 word forms, mixed constraints and unknown stacks

28 December 2026. Closes the remaining behavior recorded for [#40](https://github.com/S-Pillow/praxis/issues/40). The issue itself is left for the owner to close.

## Word forms

The ranker compared exact words, so "scrolls" did not match "scroll". The comparison and its adoption rule were committed before any variant ran ([protocol](V17-WORD-FORM-PROTOCOL.json)). All 98 existing known-target queries were also replayed with the number of every ranking word flipped mechanically.

| Measure | Exact words | Adopted |
| --- | --- | --- |
| Known targets, original wording | 96/98 | 97/98, none lost |
| Known targets, flipped wording | 14/98 | 91/98 |
| Mixed-intent groups | 23/28 | 25/28, none lost |
| Shortlists changed, original wording | - | 6/98 |

Both predeclared variants (folding plurals; also folding -ing and -ed) failed the rule: each lost one known target because folding weakened an exact match. The adopted third variant was designed after seeing that. An exact word scores exactly as before. Another form counts only where the exact word is absent, at half weight. With full weight one mixed-intent group was lost; at 0.4, 0.5, 0.6 and 0.75 none was, so the result does not depend on a tuned value. Only plural and third-person endings are folded. "Spring", "setting" and "heading" are untouched.

This applies to focused lookups (`--decision` or `--form`). Ordinary recommendation and direct search keep their frozen exact-word behavior.

## Mixed constraints

Cases were committed before the change ([probes](V17-CONSTRAINT-REMAINDER-PROBES.json)). A prohibition now ends at a stated want ("and I need a calm layout"), at an instruction after a comma ("no parallax, use simple fades"), and at an accessibility requirement after a comma ("no assets, keyboard accessible, reduced motion"). A later "or" keeps the list prohibited, so "no tiny text, keyboard traps or low contrast" still prohibits all three. One probe wrongly expected the generic word "screen" to rank; the test corrects for that and the frozen file is unchanged.

One ordinary-mode expectation changed on purpose. The Lumenfold test had recorded the defect: "responsive keyboard accessible reduced motion" was read as forbidden, and a mobile claymorphism style was returned for a web page. Its shortlist now includes the reduced-motion guideline. The frozen release benchmark reproduces unchanged.

## Unknown stack

React and Next.js guidance is returned only when the request names that framework, in every mode.

## Limits

Known targets are selected references, not complete relevance judgments. Negation is still handled by rules, not understanding; unusual phrasing can be misread, which is why the parsed prohibitions are returned with every result.
