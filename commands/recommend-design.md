---
name: recommend-design
description: Explicitly request the read-only Praxis design catalog lookup for a material UI/UX decision.
---

# Recommend design references

Resolve the installed plugin root using `packaging/cursor/skills/praxis/SKILL.md`. Load the canonical Praxis entry and applicable UI/UX guidance; use the canonical bounded retrieval procedure in `catalog/SEARCH.md`.

Confirm that lookup can change the material decision. From the verified root, use `scripts/recommend_design.py` with the actual request as a single argument. Select `--mode` from build, critique or audit based on the task. Supply `--platform` only when the actual target is established (web, mobile or desktop); otherwise omit it. Use the host's argument-safe invocation rather than interpolating user text into shell code. Retain the canonical result budget.

Treat results as unapproved source-linked suggestions, not design acceptance or asset-reuse permission. Preserve governing requirements and brand rules. If Python or the catalog is unavailable, disclose that and use approved project context only where sufficient. This command does not authorize product implementation, external asset acquisition or additional dependency installation.
