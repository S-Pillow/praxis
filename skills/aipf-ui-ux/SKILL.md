---
name: aipf-ui-ux
description: Optional practical UI/UX specialist for designing, implementing, improving, critiquing, and auditing user-facing interfaces. Uses the AIPF Unified Design Catalog when accessible. Offers design knowledge, not project governance.
---

> **Praxis resource root:** in a repository checkout or installed Claude plugin, use the directory two levels above this skill’s directory (containing `framework/`, `skills/` and `catalog/`). In another host, use the verified source root supplied by its distribution adapter. Resolve Praxis paths there, not against the target project; run helpers from that root only when accessible and authorized.

# AIPF UI/UX Specialist — v0.3

**Goal:** Help an AI produce a coherent, product-specific interface while building it, then spot meaningful design and usability weaknesses before it finishes. Activate for actual UI/UX work, not unrelated coding tasks.

## Authority and scope

This is optional specialist guidance, **not another development framework**. Where AIPF governs the project, AIPF v8.12 and the approved project requirements remain authoritative. Follow its current authorization boundary and Chapter 14 UI classification; do not invent new approvals, mandatory documents, handoffs, subagents, testing ceremonies, or a release process. Existing approved behavior, brand rules, design system, and accessibility expectations override catalog suggestions.

Standalone use remains advisory when Praxis/AIPF is not selected; it does not activate AIPF. Choose the smallest useful intervention: a tiny component polish should not trigger a site-wide redesign or an exhaustive catalog exercise.

For material native mobile interaction, accessibility or device-lifecycle decisions, consult only the relevant question in [mobile engineering](../../knowledge/capabilities/mobile-engineering.md); preserve the existing stack and catalog lookup allowance. A mobile viewport or unrelated cosmetic edit alone does not require this guide.

For a material product voice, interface copy or message-state decision, consult only the relevant question in [writing quality and product voice](../../knowledge/repository-quality/writing-voice.md). A harmless typo or unrelated UI change does not require this guide; preserve approved behavior, identity and catalog lookup allowance.

## 1. Understand the product before choosing a style

Use the supplied brief and actual project, not generic taste. Identify:
- What the interface is for, who uses it, and the primary user task.
- Whether this is a new surface, a bounded improvement, a visual redesign, a UX correction, a critique, or a technical audit.
- The approved identity, target platform, affected screen states, and behavior that must remain unchanged.
- The surface's purpose: **experience** (expressive/brand), **operate** (efficient tasks), **read** (comprehension), or **mixed**. Apply the right emphasis to each area.

Inspect accessible current UI, design tokens, styles, component patterns, and approved references before suggesting replacements. Ask for a missing decision only if it materially blocks the requested outcome; otherwise make reasonable in-scope choices and state consequential assumptions.

## 2. Select the decision and retrieve relevant catalog knowledge

Choose by the requested work, not isolated words: **build** for creating or materially changing a design, including evaluating direction before building; **critique** for visual/usability review of an existing design; **audit** for technical UI checks such as keyboard, contrast or semantics. Review-only or audit-only intent does not authorize edits. Mixed work uses the current material decision, with applicable checks retained; it does not multiply the lookup allowance.

**For a material UI/UX task, if this repository and a command runner are actually accessible, perform the lookup yourself.** The user simply describes what they want; do not require them to open the Design Index, save references, run Python, or paste a copied prompt.

Run from the verified Praxis resource root, passing the actual user request as one data argument:

```bash
python scripts/recommend_design.py --mode build --platform web -- "Build a financial dashboard with clear data tables"
```

Set `--mode` as selected above and `--platform web|mobile|desktop` only when grounded in the task; default to at most three references. Prefer an argument-vector runner (no shell interpolation). For shell-only tools, use the host’s literal argument mechanism; never paste untrusted request text as executable shell syntax. Preserve quotes, Unicode, newlines, leading dashes and metacharacters as data. Use `--` before the positional request or follow-up query when calling the direct scripts, with options before it. If safe argument transport is unavailable, report the limitation and use the existing authorized fallback only where sufficient. Do not silently change material intent. This command is **read-only**, uses the existing 5,557-entry catalog and search ranking, and needs no server, new database, or extra dependencies.

When the material decision is narrower than general visual direction, optionally add `--decision direction|composition|interaction|motion|graphics|typography|data-visualization|implementation|verification|icons` (choose one). Use your understanding of the actual task, not keyword quotas. For example:

```bash
python scripts/recommend_design.py --mode build --platform web --decision graphics -- "An immersive WebGL caustic pool"
```

The focused lookup searches appropriate existing resource types together rather than filling theme, palette and font slots. If using the integration helper, pass the same optional `--decision` to `praxis_context.py` before its actual request argument. This is the same initial lookup, not an extra call; if no focus is needed omit it. For a relevant individual font family, icon or other record excluded by recommendation evidence/use filters, an applicable targeted direct search remains available within the existing allowance. Focused recommendations remain advisory; a template's source-declared description is not proof of a working technique, rights, or rendered quality. No new mandatory classifier or lookup is introduced.

When you already know what kind of resource would help, optionally add `--form guide|example|template|art-direction|criteria` to that same lookup, with or without `--decision`: these mean written method, something to inspect, page structure, visual direction, and what to check. Omit it when any kind could help. An explicit form never substitutes another kind, so an empty result means no sufficiently related record of that form was found, not that the task is infeasible.

Focused results carry evidence for your judgment, not a verdict. Compare each `matched_terms` with `request_terms` and discard incidental matches: a smart-home palette returned for a funeral home shares one word. If nothing fits, say so and use design craft and the approved context. `resource_form.evidence` describes where the reference comes from, and `practical_role`, when present, records what a review found it does and does not do. No role means not reviewed. A manifest or recipe is not a verified working implementation, and `technology_unreviewed_for` means compatibility with an excluded technology still has to be checked.

A build lookup may also list up to two `runnable_samples`: working pages bundled under `catalog/examples/`, separate from the references. Read a listed sample's source at its `open` path when it fits the request, and adapt its technique to the product instead of copying its look. To see it running, use its `run` command from the Praxis resource root; it serves the page on this computer only, until stopped. Opening the HTML file directly leaves many samples blank. `python catalog/examples/start.py` without a name lists them all. When you reuse sample code, fonts or libraries, keep the license files that sit beside them.

The command returns **candidate references**, not an approved design. Check each result's original identity, pinned source, evidence level, license and asset restrictions, platform fit, and any exact token excerpt. Make a product-grounded choice; discard weak or conflicting results rather than forcing all returned ideas into the interface. The current approved brand/design system and existing behavior always take precedence. A source or style name is not permission to copy third-party media, fonts, icons, logos, demos or code.

For the current material task and decision, use **one initial recommendation lookup**: a successful `praxis_context.py` lookup counts as that lookup, not an additional allowance to run `recommend_design.py` again. When the shortlist is insufficient, use `scripts/search_catalog.py` for **one targeted follow-up** only if it will materially improve the decision. Count actual command invocations, not conceptual passes; do not group several searches as one, repeat a successful lookup, or reset the budget through a different entry point. Record the commands and result status in the existing evidence when material. After the allowance is used, choose from verified results and approved context, or disclose the gap and stop affected work if required. A genuinely changed material task or new decision may justify reconsultation; document the changed input and reason. An unsuccessful initial lookup may use an authorized fallback to obtain that same initial result; do not conceal the failure or treat fallback as permission for extra successful searches. Do not dump the entire catalog into context. If this repository, Python, or catalog data is unavailable, use the approved project and general design craft, without inventing retrieved references or claiming a lookup. Do not impose new setup work on the user for an otherwise feasible UI task.

If a distinct Builder Agent cannot access the same source, transfer the **selected, verified, necessary tokens, provenance and restrictions** in its existing AIPF-authorized payload. Do not assume a catalog ID or URL gives the Builder access. For a single coding agent no separate payload or copy-prompt workflow is needed.

## 3. Design and implement, within the approved change

Establish a clear design thesis appropriate to the product: purposeful layout, information hierarchy, color roles, typography, spacing, component language, and any justified imagery or motion. For an existing product, **inherit what works** and identify changes serving the approved outcome. Preserve protected identity and governing intent, not familiar layout or component grammar merely because it exists; respect Section 14.5 and Section 5.3 discretion. A distinctive design may be bold or restrained; no gradient, card, font, visual pattern, or density is universally forbidden.

Apply the direction in actual authorized files. Ensure primary actions and meaningful states are clear: loading, empty, error, success, focus/keyboard, reduced-motion where relevant, and supported screen sizes. Keep content and controls truthful: no invented features, fake buttons, placeholder claims, or workflows that cannot function. Do not add libraries, assets, or infrastructure without a practical need and appropriate authorization.

Use exact project-approved values when available. Catalog token values are **candidates to check**, not values to overwrite an established brand or system. Before prescribing or implementing exact colors, verify contrast for each applicable foreground/background pair across normal, selected, hover, focus, disabled (when applicable) and other material states, including status and priority text. Apply the project-required threshold (for WCAG AA normal text, 4.5:1; large text, 3:1; applicable non-text indicators, 3:1). Use measured or calculated contrast, not visual resemblance or a source label; the optional dependency-free `scripts/check_contrast.py` checks opaque sRGB hex pairs. Resolve alpha/compositing and other color formats with a capable method; do not claim a pass from an unsupported input. Correct inadequate candidate tokens within approved identity constraints, or surface the conflict before prescribing them. Record actual pair, threshold, result and method in existing evidence when material. Recheck the actual rendered colors and states with a capable observer when required; a token calculation is not rendered acceptance. Verify whether proposed fonts or media are genuinely available and usable.

For material motion, choreography or interactive graphics decisions, consult only the relevant [motion craft](references/motion-craft.md), [interactive graphics](references/interactive-graphics.md) and [motion quality](references/motion-quality.md) guidance. For a decision-sensitive medium or library choice, see [motion and graphics capabilities](../../knowledge/capabilities/motion-graphics.md). These are conditional advisory references; no extra catalog lookup, library or mandatory read for unrelated work. Preserve approved expressive direction and truthful, accessible behavior; if an optional guide is unavailable, use verified approved context and available craft only where sufficient, otherwise identify the gap. A distinct Builder receives concrete selected values and accessible inputs, not a requirement to read these guides.

## 4. Inspect and improve the result before declaring it finished

Keep two different judgments separate:

**Design critique (judgment):** Is the hierarchy clear? Does the layout suit the user's task? Is the visual language coherent and product-specific? Is information density right? Does the mobile presentation work? What single change would most improve the result?

**Technical/UI audit (observable checks):** Check applicable keyboard and focus behavior, semantic labels, contrast/readability, clipping/overflow, responsive layout, real control behavior, error/empty/loading states, console errors, and regressions. Use the actual running interface and representative screenshots/viewport observations when tools permit.

Prioritize the highest-impact finding, make a bounded correction where authorized, and recheck affected behavior. Under Section 14.5, lock rejected grammar narrowly; recurrence of the same rejected grammar or material failure mechanism triggers design reset, and recurrence after reset stops open-ended exploration. Rejection count alone does not stop genuinely distinct authorized exploration with decision-changing evidence; apply the Section 5.2 diagnostic breakpoint when materially unsuccessful repairs recur or evidence contradicts the model. Do **not** iterate for polish without an evidence-backed reason. Do not claim that screenshots were inspected, accessibility passed, or a reviewer was independent unless those observations actually occurred. When browser/visual tools are unavailable, distinguish source-based concerns from rendered findings.

## Finish concisely

Tell the user what changed and why it fits the product, any material catalog references (`catalog_id` and source), what was actually verified, and what remains unverified or blocked. No mandatory new report format or process. Treat the catalog as an evolving library and AIPF as the governing framework, not the reverse.
