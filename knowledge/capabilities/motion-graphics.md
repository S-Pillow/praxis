# Motion and graphics capabilities

Original discovery guidance; compare no new motion, static media, native/platform primitives and the existing stack for the same intended design. Do not silently downgrade approved expression. Use [QUALIFICATION.md](QUALIFICATION.md) for exact versions, rights, targets, cost and access at point of use. No package chosen, installed or bundled. Source IDs G01–24 and P01–11 are scoped to MOT-01, not CAP-G identifiers; see [MOT-01 source register](SOURCES.md#mot-01-source-register).

## CAP-G01
**Name:** Native and platform motion
- **Tags:** native, CSS, WAAPI, view transition
- **Candidate use:** CSS transitions/keyframes for bounded UI effects; WAAPI for programmable playback; View Transition API for supported view continuity; platform-native UI transitions for actual mobile/desktop app.
- **Constraints to check:** Few new dependencies, direct DOM state. Native APIs may support sophisticated work. Verify feature differences (same-document vs cross-document, embedded webview, actual browser, animation cancellation), reduced-motion and focus. Native is not automatically efficient or available. Use correct platform-specific equivalents; no implication web CSS runs in native React Native.
- **Official documentation pointer(s):** MDN Web Animations and View Transitions, native HIG, G10/G12/G17.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Platform standards/reference documentation; no code imported. Rolling docs, exact supported host/version unqualified. No extra package assumed. Actual UI acceptance requires observation.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G02
**Name:** GSAP
- **Tags:** timeline, scroll, SVG
- **Candidate use:** Coupled timelines, scroll choreography, SVG/text/property animation, precise sequence and playback across stacks, including scene property motion.
- **Constraints to check:** Timeline and plugin ecosystem, context/media-query revert mechanisms. Use proper lifecycle; ScrollTrigger pin geometry/resize/back/reduced-motion; semantic text if split; no gratuitous smooth-scroll layer. Check exact selected core/plugins and integration, build size and actual performance. Avoid competing animation property ownership.
- **Official documentation pointer(s):** https://gsap.com/docs/v3/GSAP/Timeline/ ; https://gsap.com/docs/v3/Plugins/ScrollTrigger/ ; https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/ ; https://gsap.com/standard-license/ . G02/G13.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Pinned package 3.15.1, standard custom no-charge; official terms permit ordinary commercial UI usage and AI-generated GSAP code, restrict competing no-code animation-building uses without consent. Not MIT/OSI OSS. Recheck terms, exact distribution use and notices. No package/code imported or performance observed.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G03
**Name:** Motion
- **Tags:** React, layout, spring
- **Candidate use:** Declarative React UI, layout/presence transitions, gestures and springs; other supported APIs according to actual stack.
- **Constraints to check:** Convenient application-state integration; avoid adding if existing primitives suffice. Stable keys, route/focus/state ownership, cleanup, actual reduced-motion policy; a library's transform/layout reduction does not disable all motion or guarantee complete alternate experience. Verify peer compatibility, hydration/rendered behavior and bundle cost; distinguish core MIT from any separately licensed product/content.
- **Official documentation pointer(s):** https://motion.dev/docs/react ; https://motion.dev/docs/react-layout-animations ; https://motion.dev/docs/react-accessibility . G05/G14.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Pinned head MIT root read, consumer package version/peers not selected. No external dependency or license claim for paid tools/examples/assets. Runtime untested.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G04
**Name:** Vector and 2D canvas media
- **Tags:** SVG, Canvas, vector
- **Candidate use:** SVG when finite inspectable vector objects/paths, DOM-linked semantics and scalable diagrams fit; canvas for dense drawing, procedural/particle/simulation work and suitable custom rendering.
- **Constraints to check:** Medium differs from animation engine. Preserve semantic controls/labels, coordinate transforms, picking, high DPI and responsive behavior. Canvas fallback is a real equivalent where required; SVG is not automatically accessible or fast. Compare actual mark count, rendering work and target capabilities. Existing charting/graphics stack preferred where suitable.
- **Official documentation pointer(s):** https://developer.mozilla.org/en-US/docs/Web/SVG ; https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API . G16.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Native APIs; verify selected renderer and any third-party data/asset code rights. No code copied; no browser/device test.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G05
**Name:** three.js and React Three Fiber
- **Tags:** 3D, GPU, React
- **Candidate use:** Real 3D or GPU-backed spatial/interactive graphics, product inspection, materials/lighting, procedural scenes. Direct three.js for framework-independent rendering ownership; R3F when React declarative integration materially helps.
- **Constraints to check:** Choose renderer (WebGL/WebGPU) based on actual supported target, shader/material compatibility and needed fallback. Keep semantic DOM/native layer where needed. Own camera/coordinate spaces, scene resources, render loop, device DPR/quality and disposal; render-on-demand when resting. R3F peers and exact renderer packages must match, and not every WebGL effect ports to WebGPU unchanged. Model/texture/HDRI/font/sample licenses independent.
- **Official documentation pointer(s):** https://threejs.org/manual/pages/cleanup.html ; https://r3f.docs.pmnd.rs/advanced/scaling-performance ; MDN WebGL best practices. G01/G06/G16/G18.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** three.js package source 0.187.0 MIT, R3F root MIT pinned head; no exact installed React/three compatibility or GPU qualification. Example assets have separate license files. No asset imported.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G06
**Name:** Theatre.js
- **Tags:** keyframe, authoring, camera
- **Candidate use:** Visual keyframe choreography of scene objects, camera, SVG/HTML or creative animation that merits artist-facing editing and a reusable runtime sequence.
- **Constraints to check:** Separate studio authoring from shipped core, store approved project state reproducibly, define state/clock ownership, actual version/peer/renderer fit. Public roadmap pin 2024-04-11 with README indicating private development; current support and maintenance viability require recheck, not presumed abandoned. Verify editor exclusion in real bundle if intended, state export and repeat playback.
- **Official documentation pointer(s):** https://www.theatrejs.com/docs/latest ; pinned `packages/core/LICENSE`, `packages/studio/LICENSE`. G03/G19.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Core 0.7.0 Apache-2.0, studio 0.7.0 AGPL-3.0-only, inspected separately. Other packages/assets and actual use/distribution terms require qualification. No tool installed.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G07
**Name:** Rive
- **Tags:** state machine, authored vector
- **Candidate use:** Designed interactive graphic/character/illustration with authored states and user/application-driven transitions; may be richer than fixed video/loop playback.
- **Constraints to check:** Exact platform/runtime and renderer feature support, exported .riv compatibility, asset state/event semantics, fallback and access, editor/CLI export/publish plan/branding and asset rights. Do not put trusted product/authorization logic into animation files. Check actual runtime lifecycle and network/asset loading. Source pages show changing plan descriptions; no hard zero-spend or unrestricted export assumption.
- **Official documentation pointer(s):** https://rive.app/docs/runtimes/getting-started ; https://rive.app/pricing ; pinned rive-app/rive-wasm LICENSE. G07/G20.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Web runtime MIT root at observed source head; not license for every Rive editor/service/marketplace asset. Exact consumer runtime, file and costs unqualified.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G08
**Name:** Lottie
- **Tags:** playback, vector, authored
- **Candidate use:** Playback of an existing approved authored vector animation (including noninteractive illustrative states or explicitly designed control), without requiring full scene authoring or 3D.
- **Constraints to check:** Select runtime/renderer by actual exported artwork features (SVG/canvas/HTML differ); verify target features, size, loading, loop/pause, reduced motion still frame, disposal and accessible alternative. Do not infer Lottie JSON or marketplace file rights from runtime license or assume all exports safe/compatible.
- **Official documentation pointer(s):** https://github.com/airbnb/lottie-web/wiki/Usage ; https://github.com/airbnb/lottie-web/wiki/Features ; pinned repo README/license. G08/G21.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** lottie-web MIT root read, exact published runtime version and authored media rights unqualified. No imported media.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G09
**Name:** Motion Canvas
- **Tags:** education, animation, player
- **Candidate use:** Code-authored explanatory/vector animations and educational narratives; optional browser custom element player when that is the intended delivery.
- **Constraints to check:** Different from normal DOM microinteractions. TS generator-driven timeline/scene and editor; verify exact editor/render/player pipeline, asset/output format, timing, controls, caption/transcript as applicable and render cost. A fixed narrative cannot replace actual user-controlled data view if interactivity required. Separate authoring and runtime.
- **Official documentation pointer(s):** https://github.com/motion-canvas/motion-canvas/tree/7b91435c301d530351dcf5ebb91dd139c002e405 (README and packages/player/package.json). G04. Attempted docs/player URL inaccessible; use pinned source rather than guessed claim.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Core and player source version 3.17.2, MIT root and package fields observed; exact published version/output/third-party assets not qualified. No video/render performed.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.

## CAP-G10
**Name:** Remotion
- **Tags:** video, render, compositions
- **Candidate use:** Parameterized React-based video compositions, rendering pipelines or intentionally embedded video Player (not default animation for product UI).
- **Constraints to check:** Determine actual organization eligibility and use case (manual creators/automation/embedded player), selected release/license, compute/render volume/storage/network costs, export formats, playback controls and media rights. Source head notes forthcoming version 5 license change; current pricing page is dated observation, not permanent terms. Do not select if hard budget cannot be enforced or rights unclear.
- **Official documentation pointer(s):** https://www.remotion.dev/docs/player ; https://www.remotion.dev/docs/license/pricing ; pinned license. G09/G23.
- **Pricing / terms / licensing pointer(s):** See scoped MOT-01 records referenced above and the rights observation below; verify exact applicable terms and use at selection.
- **Observation / verification state:** Custom terms; provider page observed free eligibility individuals/companies up to three people, with separate paid company terms; verify details and exact version/use at point of adoption. No fee/plan accepted, rendering service or video produced. Other packages/content not covered by broad claim.
- **Origin and redistribution:** Original Praxis selection guidance from MOT-01; source pointers only. No upstream code, artwork, editor export, font, model or other asset bundled; verify actual rights independently before adoption or redistribution.
