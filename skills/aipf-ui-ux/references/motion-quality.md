# Motion quality and runtime evidence

Original conditional Praxis advisory guidance. Use only when the current UI/UX decision warrants it; where AIPF governs, Chapter 14 and approved requirements remain authoritative. Standalone use is advisory, not AIPF activation. Preserve actual scope, build/critique/audit meanings, existing identity and the existing lookup allowance. No new permission, library, runtime, asset or ceremony. Numerical examples are tuning hypotheses, not approved values or measurements. Source IDs are scoped to MOT-01; see [motion provenance](../../../knowledge/capabilities/SOURCES.md#mot-01-source-register).

## UX-M13 — Preserve a complete reduced-motion and accessible experience
**Use when:** Movement, custom gestures, automatically changing content, flashing, camera transitions or graphics affect access, comfort, comprehension or action.

**Decision:** Treat reduced motion as an alternative experience, not indiscriminate animation removal. Respect actual platform preference and approved explicit controls; where user choice exists, define precedence and persistence consistent with the product. For nonessential translation, zoom, parallax, shake, sweeping camera and peripheral motion, consider stable frames, shorter local cue, gentle opacity where appropriate, or no animation. Avoid automatic large-field motion for sensitive users. Preserve all content, controls, state, reading order, meaningful progress, contrast and focus. If movement is essential to the content, offer meaningful accessible alternatives or disclose a material unmet requirement. Avoid autoplay or gesture-only access that blocks task completion. Verify actual interactive alternate routes, not just media query presence.

**Criterion scope:** WCAG 2.2.2 (A) covers qualifying automatically initiated moving/blinking/scrolling content lasting more than five seconds alongside other content, unless essential; it requires a pause/stop/hide mechanism. Auto-updating information is addressed separately without that five-second duration condition. WCAG 2.3.1 (A) addresses flash rate and general/red flash thresholds. WCAG 2.3.3 (AAA) addresses disabling nonessential interaction-triggered motion. Do not label the latter AA or infer whole-product compliance from one check. Use actual project policy and applicable law/standards; this is not legal advice or certification. Reduced motion is a positive experience design consideration even apart from a particular conformance level. Avoid hazardous flashing rather than depending on user reaction. No live testing deliberately exposing a person to suspected hazardous flashes; use qualified analysis and safe fixture/observation methods.

**Observe:** Reduced preference on first render and during a running sequence; actual pause/stop/hide, keyboard and equivalent touch/control, focus recovery, reading order, text/status/information parity and applicable flash safety. Use an appropriate observer for any required threshold claim. Source: G10, G12, G17, P02–03, P08.

## UX-M14 — Frame pacing, latency, payload and device budgets
**Use when:** A motion/graphics decision materially affects responsiveness, initial loading, rendering, power, memory or supported device behavior.

**Decision:** Set the actual budget from the user job, target device class, interaction requirements, existing performance baseline and approved quality. At 60 Hz a nominal frame interval is ~16.67 ms, at 120 Hz ~8.33 ms; these are display cadence calculations, not universal project gates or available JS time. Use a target-specific acceptance threshold with evidence, not a universal 60 fps or blanket bundle limit. A cinematic landing scene and frequently used operating interface have different constraints. Prefer efficient rendering paths where they preserve effect; transforms/opacity often avoid layout work but aren't a guarantee of compositor-only work. Inspect layout/paint/JS cost and layering; avoid premature layer promotion or high-resolution textures. Measure input-to-response, frame time distribution/tails, missed frames, long tasks, asset transfer/decode and scene startup; include memory, GPU allocations, power/battery where material and observable. INP is a web responsiveness metric, not proof of animation smoothness; lab traces do not establish field percentile performance. Avoid constant rendering when a scene is at rest; pause hidden or offscreen decorative work if valid. Profile actual representative low-end targets; simulated throttle is diagnostic, not actual hardware validation.

**Craft-preserving optimization:** First eliminate invisible/redundant work and correct lifecycle; then tune resolution, effect density, scene quality, geometry/texture load and progressive activation. Maintain subject, hierarchy, narrative, meaningful interaction and approved identity. If material constraints conflict, present the exact measured tradeoff; do not silently downgrade a high-expression direction to generic cards.

**Observe:** Freeze exact candidate/device/browser/renderer/viewport/DPR/refresh and scenario, comparable cold/warm cache and quality setting; collect before/during/after timings, input, memory and representative visual evidence. Rerun targeted measurements after change, record all failures/limits and actual budget comparison. Source: G15, G16, G18, G24, P02, P08; no benchmark performed here.

## UX-M15 — Ownership, cleanup and failure recovery
**Use when:** Motion, animation loop, observers, scroll pinning, media, shader/GPU resources or scene state survive component or route changes or can fail.

**Decision:** Give each effect one lifecycle owner, one time source as appropriate, and an explicit start/stop/update path. Avoid competing systems changing the same property. Dispose only resources the current owner is responsible for; preserve shared caches/resources still used elsewhere. Cancel obsolete timers/frame requests/tweens/async callbacks, detach listeners/observers, restore pin/scroll/layout state, release GPU resources and asset handles when ownership ends. Use actual framework cleanup mechanisms, e.g., GSAP context/matchMedia revert and three.js explicit disposal; verify selected versions. R3F may provide integration lifecycle handling, but external/shared resources need deliberate ownership. Avoid animation that leaves content invisible when JS fails, hydration mismatches or a media asset is missing. Establish a usable initial and final resting composition. Restore scroll and focus on navigation; reject stale callbacks changing removed state. No hidden automatic network calls or new runtime permissions.

**Observe:** Repeated mount/unmount, route transitions, resize, change preference mid-run, tab background/foreground, fast re-entry, asset failure and supported renderer loss/recovery. Track active loops/listeners/resources and actual behavior rather than only memory snapshots or claimed disposal. A one-time peak does not itself prove a leak; compare repeated same operations after settling. Fallback is designed, not a broken placeholder. If actual target can't support the required approved experience, report blocked criterion or qualified alternative for owner disposition. Source: G13, G16, G18, G14, P02, P08, prior mobile proposal.

## UX-M16 — Judge temporal craft and make the result observable

**Experiential evidence:** Separate three questions: (1) does the implementation function, (2) is the intended change perceptible in its actual viewing context, and (3) does it serve the desired experience? A changing transform, passing assertion, or differing screenshot hash answers only part of these questions. For a material effect, inspect a representative sequence with its actual trigger, normal playback, viewport and preferences; consider whether its visual salience, timing and composition communicate the intended result. If a user reports an effect appears static or ineffective, retain that observation even when technical tests pass. Investigate the delivery environment and fallback behavior without assuming the cause; tune the experience where warranted. Preserve intentionally quiet motion and reduced-motion alternatives. Record what was actually observed, by whom and in which context; do not invent user acceptance or require a new review for unrelated work. The OFFSET reference correction (26 December 2026) illustrates this distinction: initial scroll-variable checks passed, the owner saw no movement, then reported "Much better" after visible ring rotation and playback controls were added. That feedback is specific to this reference, not universal accessibility or visual acceptance.

**Use when:** Motion, immersive design, distinctive graphic expression or dynamic interaction is part of acceptance or review. No additional rendered ceremony for unrelated corrections.

**Decision:** Use Chapter 14 design-quality floor, including actual purpose, hierarchy, coherence, specificity when required, pacing, composition, interaction, responsive integrity, accessibility and truthfulness. For motion assess the transition itself: input response, acceleration/deceleration, readable pauses, spatial continuity, competing movement, settling, interruptions and relation to the actual product. Evaluate whether quiet and expressive regions belong to one system. Distinguish a generic effect executed smoothly from meaningful original choreography. In critique mode locate exact region, frame/beat, trigger and observed consequence; identify one high-impact correction and preserve approved direction. Audit mode checks observable constraints; it does not substitute numerical smoothness for creative critique. Never claim aesthetics, legibility, motion quality or accessible interaction from source or screenshots alone when a temporal/interaction observation is needed.

**Evidence plan:** For material distinctive design, where capable independent observation is warranted and available, first show the actual rendered experience without the author's rationale: ask what it communicates, what draws attention, whether motion and interaction are coherent and product-specific. Then disclose the approved design thesis, constraints and references and assess fidelity. Record observer identity, actual context and limits; do not treat independent taste as authority to downgrade approved expression. Self-review remains self-review; missing required independent or temporal evidence stays pending. Reuse smallest useful Chapter 14 evidence; before/active/after states and intermediate screenshots can identify alignment/occlusion, while short recording/live observer shows timing and pacing; instrumentation checks input and frame timing, state effects, cleanup; actual target observes supported device. For 3D include selected views, picking/reset and fallback. For scroll include movement both ways, jump and deep link. For reduced motion show complete experience. Use independent review where required; no self-review relabeling. Record baseline/current artifact identity, target, expected/observed, method, observer, limits and material correction. Recheck only affected current evidence after changes, preserve unaffected evidence with justification. If observer unavailable, leave required evidence pending, not a fabricated visual pass. Source: P02–03, P08, G15–18; ORC-D14 (original synthesis from the supplementary review; upstream [SuperEGM comprehension method](https://github.com/gsVAM/SuperEGM/blob/fd5f1133e1f962c60483c53dd1470dfc71bd19ca/agents/comprehension.md), not evidence of visual efficacy); use existing B1/B2, QA-D13–15 and conditional QA-01 continuity only if adopted.

### When movement feels wrong

Watch the actual moment first. One symptom has several possible causes, so test the likeliest, change one thing, and look again. Removing motion is a valid correction. Do not add layers by reflex.

| It feels | Possible causes to tell apart | A first change to try |
| --- | --- | --- |
| Robotic | Everything starts and stops together; one speed for every distance; no relation between parts | Give the focal part its own timing before touching curves |
| Sluggish | Feedback waits for animation; too long for a frequent action; a slow start rather than a slow finish | Respond immediately, then shorten |
| Abrupt | Too much distance for the time; no settling; content appears before its container | Reduce distance before adding time |
| Flat | No focal event; every section uses the same entrance; motion unrelated to the product | Remove the repeated entrance and give one event meaning |
| Distracting | Movement near something being read; ambient motion competing with the task; it never rests | Stop or remove the least useful motion |
| Inconsistent | The same action moves differently; opposite origins; mixed settling | Apply the shared vocabulary from UX-M02 |
| Janky | Layout work, oversized graphics, too much at once, or a slow device; not a curve problem | Measure on the target under UX-M14 before restyling |

Judge an operating surface on the fiftieth use, not the first. Accessibility and truthful state come before any of these. Lead: [MOT-02 L01](../../../knowledge/capabilities/SOURCES.md#mot-02-supplementary-source).

## Motion contract worksheet — optional existing field expansion

Use only material fields from existing Chapter 14 and T1/direct controls. This is not a new mandatory template.

| Field | Practical example: B02 illustrative, not approved |
|---|---|
| User job, region, thesis | Visitor understands routing/failover through one causal path; experience/read. |
| Signature anchor / intent | Flow follows actual conceptual topology; avoid generic rotating globe. |
| True state and authority | Illustrative data clearly labelled; no live network request or new control implied. |
| Trigger and progress owner | Scroll within one scene; reversible semantic stages; layout/scroll control remains native. |
| Start/end and beats | Resting overview → focus route → disruption → alternative route → stable explanation/CTA. |
| Timing/curve/overlap | Progress-led, not artificial timer; readable stage holds and one focal change at each beat; tune on target. |
| Interaction/interrupt | Jump/back/resize maps to current correct stage; keyboard/touch reach same content. |
| Reduced motion / failure | Ordinary static annotated stages in reading order; no information lost; CTA remains reachable. |
| Medium choice | Compare SVG for meaningful nodes/edges vs canvas/GPU for justified density/scene; no automatic dependency. |
| Constraints/evidence | Actual approved desktop/mobile targets and performance bounds, source/asset/rights, before/active/after frames + real scroll recording, input/geometry/cleanup trace, no fabricated telemetry. |

## Temporal critique questions

- Is the focal event obvious and relevant to the task, even before reading its label? Do supporting elements compete or help?
- Do spatial relationships and direction communicate what changed? Does the next scene feel connected rather than a separate animation demo?
- Is the movement appropriately paced for the user, with readable settling and no unnecessary waiting? Does repeated operation stay efficient?
- Would changing only the product name/color leave the result basically unchanged when distinctive identity was required? If so, improve concept, not simply effect intensity.
- Do quieter regions feel intentional and continuous with the same design language? Does the high-expression anchor remain compelling at actual supported device sizes?
- Are type, labels, contrast, focus, action/state and true data preserved throughout movement and in the no-motion alternative?
- What exact observation is missing? Static source or still image cannot establish actual motion quality or interaction. Seek only the evidence that can change the decision, plus all required gates.

## Example evidence record — empty measurement placeholders are not results

Candidate/commit/artifact: [actual identity]; route/role and authorization: [actual]; region/claim: [actual]; observer and environment: [actual target, browser/OS/renderer, viewport/DPR, refresh rate, input, cache/quality, preference]; trigger and expected state: [actual]; before/active/after or recording reference: [actual]; real state effect: [actual]; timing/frame/latency/resource evidence if material: [actual method/results]; reduced-motion and failure behavior: [actual]; craft judgment & reason: [observer]; limitations/revisit/next permitted action: [actual]. Use canonical B1/B2 and current project record, not a second status scheme.
