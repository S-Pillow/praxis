# AIPF v8.12, as included in Praxis

AIPF is the AI Prompt-First Development Framework: the rules for scope, authorization, evidence and stopping that Praxis works under. Praxis includes the complete text, unchanged.

| File | What it is |
| --- | --- |
| [`references/operational-entry.md`](references/operational-entry.md) | Where an assistant starts |
| [`references/canonical.md`](references/canonical.md) | The full text. This decides any question |
| Other files in `references/` | The same text in 22 contiguous parts, easier to load |
| `references/manifest.json` | An index of exact rule locations |
| `projection-manifest.json` | Fingerprints that show the text has not changed |

**Don't edit these files.** They are generated from the pinned source document. The word "candidate" in the index describes its source status and is not an acceptance claim.

`scripts/framework_delivery.py` reads out exact rules in checked pages and falls back to the full text. `scripts/praxis_context.py` checks integrity before routing. Neither shows that an assistant applied a rule. See [framework delivery](../docs/FRAMEWORK-DELIVERY.md).

Published Praxis 1.6.0 includes AIPF v8.11. This is the 1.7 development candidate.
