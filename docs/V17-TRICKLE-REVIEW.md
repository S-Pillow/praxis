# V17-07 — Trickle text animation candidate register

25 December 2026. Research checkpoint, not adoption. [Pinned source](https://github.com/akaieuan/trickle-UI-kit/tree/51d33487383659c395688d01e38bf92b594857df), tree fa04a8d3decdd151b4b2c2625b9278e35dd1787f. Praxis baseline 05eb22290582fb258a59ef80816dcfbb5cf7d657. Registry manifest blob b4c598aa8798dec54445b86b733a8d65839bcca0. All 49 registry entries and paths inspected at manifest level; 18 TSX source files inspected in detail (17 visual items and one helper). Remaining 31 implementations not individually reviewed. Source signals are not rendered observations. No install, execution, code copy or production record change.

## Inventory

49 registry items = 48 visual entries and one text-root helper. Site catalog lists 47 visual items; digital-rain is also in registry but not in site catalog. Distinguish actual pinned inventory from README count. CSS registry reduced-motion blocks exist in 46 items; absence does not establish failure and presence does not establish correct behavior. All paths below relative to pinned repo; full source path is registry/default/<slug>/<slug>.tsx.

| Slug | Family | Source blob | Evidence | Reduced-motion CSS |
| --- | --- | --- | --- | --- |
| text-root | other | 5711ed19bdb82faa74adffc17bc20c290d019f70 | TSX + manifest inspected: trigger and preference orchestration; not a visual technique | Not in manifest |
| highlighter-sweep | emphasis | 84d51b23443fa376051dfe8929310939a7841011 | TSX + manifest inspected: sequential highlighted spans | Present |
| typo-correct | reveal | e290de0444820a21393eedfe145af3d982a4e91e | TSX + manifest inspected: letter fly-in and staged correction | Present |
| text-reveal | reveal | e857dfd45e4c994204544cd7aa03291c0c256b3d | TSX + manifest inspected: fade/blur/slide/scale reveal; optional split | Present |
| typewriter | reveal | f54c387765eb7ba3a57fd93c054d8857c4ac8b26 | TSX + manifest inspected: typing and deletion sequence | Present |
| word-cascade | reveal | 2d7ee5b8d97208acc522beb7bf31441cf9b86aa9 | Manifest inspected only; declared technique | Present |
| char-stagger | reveal | 930e496622cae23db7c37d2fdc385437a4154b3e | TSX + manifest inspected: character stagger; fade or slide | Present |
| gradient-shift | color | 8f8d0a3a229fac1a11641f9359d43032dbda0049 | TSX + manifest inspected: gradient text; rotating angle | Present |
| shiny-shimmer | color | 6944af2ad3faca2690b277dc075a0f0ba7885a4e | TSX + manifest inspected: specular text sweep; optional hover | Present |
| underline-draw | emphasis | 2dfa67d845937385d2f24ae44192c69e90564f05 | Manifest inspected only; declared technique | Present |
| aurora-text | color | 8b916421ab2a99e002097b06f48871631b5ac676 | TSX + manifest inspected: gradient text; moving multicolor fill | Present |
| word-rotate | sequence | f0c32ac37d1368335596154f2288c42addb58185 | TSX + manifest inspected: timer-driven word replacement with vertical transition | Not in manifest |
| echo | sequence | d12db4f0b9724d75a533d464759aa43090cca338 | Manifest inspected only; declared technique | Present |
| ink-bleed | reveal | c1fad84defd81fca51f8c3811860533f23860476 | Manifest inspected only; declared technique | Present |
| shatter | glitch | 7a2cd5ec94736361115a0147fde9b020d4710d4e | TSX + manifest inspected: four clipped letter fragments assemble | Present |
| decrypt-scramble | reveal | cf7df2bbead462ef263a6459df8a18300966dddd | TSX + manifest inspected: glyph scramble / decoding reveal | Not in manifest |
| morph-swap | glitch | aee263bd518694dcaa6c7b6e85bcad8fcecc0508 | TSX + manifest inspected: staggered word replacement; not geometric glyph morph | Present |
| neon-flicker | color | 6d3710b92c4f874df5d7a2e1d62d8e7a2e4e7e0b | TSX + manifest inspected: luminous text flicker | Present |
| glitch-split | glitch | 9115de4210fcdf5475b9b4086358e8fd49ca5821 | TSX + manifest inspected: clipped displaced duplicate text; color split not established | Present |
| marquee-ribbon | sequence | 7a10b5b9d6b41534481625e116f20e333ce14808 | TSX + manifest inspected: continuous text ribbon; edge mask | Present |
| scale-slam | motion | 5272c9fc9234731f09c26b2c9b6e65ff1676634d | Manifest inspected only; declared technique | Present |
| stamp | emphasis | ff8250b6a384cedd8a0e34b5517f4a0d49ae6a5d | Manifest inspected only; declared technique | Present |
| spotlight | emphasis | d3148e6b42a50c26f143b0b559b2dd87df675c06 | Manifest inspected only; declared technique | Present |
| magnetize | motion | dcebb4b631c528c00db8752d6834774b2691f466 | TSX + manifest inspected: scattered-letter assembly; not pointer attraction | Present |
| float | motion | bfa64428586a353dec566850112de2b3a15a20a8 | Manifest inspected only; declared technique | Present |
| pulse-text | motion | 120a9c11bbd2027c763826e3c43cda26cdb65923 | Manifest inspected only; declared technique | Present |
| rainbow-roll | color | 47531af5a5cce80219e0236ebf1785c94fbe7d07 | Manifest inspected only; declared technique | Present |
| flutter | motion | a68119bdd88fb79cfe46a8256d2b8b4c5d340733 | Manifest inspected only; declared technique | Present |
| bounce | motion | 9b08ab630bd2f392ba9d46ac8540d7406afd6a57 | Manifest inspected only; declared technique | Present |
| spin-in | motion | b35814f486908d75455f6f5402c86c14f9ce750d | Manifest inspected only; declared technique | Present |
| shutter | sequence | 60a6f4fe2f6a958c1caed190a9add44647c114f5 | Manifest inspected only; declared technique | Present |
| plasma | color | 52330f18925741f04577bcda20d853a433fa22ea | Manifest inspected only; declared technique | Present |
| compress | motion | e82af0df27ed41470a83adbbe9f3ad0651031afc | Manifest inspected only; declared technique | Present |
| carousel-flip | sequence | f733afaa8445d10302b7f4d02ab0dca48bcdc5df | Manifest inspected only; declared technique | Present |
| static-text | sequence | 3c71e7e734a3aefd22086834402499cde7392474 | Manifest inspected only; declared technique | Present |
| tear | glitch | 85567238672d792f403bd4154cef4b138bf9607d | Manifest inspected only; declared technique | Present |
| reflect | sequence | cf5e65a8a267569288248f64a1c22be765646abc | Manifest inspected only; declared technique | Present |
| phase | sequence | 2c484213c8e483c71514a4e4eb5ddb128a5df103 | Manifest inspected only; declared technique | Present |
| mosaic | texture | 59427a07e7cf036a1dc35d8392865537506ee3b9 | Manifest inspected only; declared technique | Present |
| pixelate | texture | c7afbd8b452c9e9b94d02d7f0fab63227171a149 | Manifest inspected only; declared technique | Present |
| scanline | texture | f019413e3ece84340eefd085fb8160712e0c00a5 | Manifest inspected only; declared technique | Present |
| grain | texture | bce6a398a4cf7c738b78670e1440a9603618e185 | Manifest inspected only; declared technique | Present |
| wireframe | texture | e23e94400d385a549e474287687338dd8abdf82e | Manifest inspected only; declared technique | Present |
| halftone | texture | d1a844ddd50f3114487d9d0baf20e10607f2d0df | Manifest inspected only; declared technique | Present |
| wave | motion | 9c463caa3c30c21aeeff132bcb51e9b83bc70cf5 | Manifest inspected only; declared technique | Present |
| stretch | motion | 2a6ea20d49ea806ba06e376d9d078c9f8c5f34f8 | Manifest inspected only; declared technique | Present |
| wobble-3d | motion | a5eab98582b01629de397dcee9d6dbd71945eb21 | Manifest inspected only; declared technique | Present |
| confetti-text | emphasis | 459eaf613b8f1a507c962353579c07f99a3d79c3 | Manifest inspected only; declared technique | Present |
| digital-rain | other | faf4028f5ff2408c8ac693e0f9e857871880afd5 | TSX + manifest inspected: outline-to-fill letter assembly; not Matrix rain | Present |

## Rights correction and demo availability

MIT root license blob 3d24ed94f841264525277a9fd4dbb8975abfffca and CC0 dedication blob fe4427048b02bf4440d2fc26be2413d3a0999247 were inspected earlier. CC0 scope is explicitly registry/examples/. The pinned recursive tree contains **zero files under that directory**. Actual demonstration sources are components/site/controlled-strips.tsx and components/site/demo-strip.tsx, outside that scope; treat as MIT candidates, not CC0. Inspect them, individual dependencies and embedded assets before reuse. Do not fetch mutable registry dependencies or import scripts automatically. No reusable CC0 example established by this pin.

## Overlap and preliminary dispositions

All 5509 baseline catalog rows were previously lexically screened; this turn examined relevant existing source records and CAP-G01 header/content, not full candidate-by-candidate semantic comparison. Existing UX-M01–M16 remain authoritative advisory references; compare full relevant sections before final adoption.

| Candidate family | Existing evidence | Proposed disposition |
| --- | --- | --- |
| Reveal/stagger | uupm:motion:9; mengto:knowledge:web-design:masked-reveal, staggered-word-reveal, scroll-scrubbed-word-reveal; UX-M05/B03 | Enrich existing concepts with CSS-native alternatives, split granularity, masking and evidence; no duplicate generic reveal record |
| Gradient/aurora/shimmer | uupm:styles:kinetic-typography (already mentions background-clip:text), gradient-mesh-aurora-evolved | Link gradient-text concept, distinguish moving gradient angle, position and specular sweep; do not equate background aurora with text clipping |
| Typewriter and substitution | uupm:styles:kinetic-typography already mentions typing and morphing | Add concrete implementation leads for typing/deleting, glyph scramble, word substitution and staged correction if differentiated; no true vector glyph morph claim |
| Marquee | mengto:knowledge:web-design:marquee-loop; uupm:styles:kinetic-brutalism-mobile | Enrich existing concept with CSS ribbon and static accessible alternative; no duplicate generic marquee |
| Texture and clipping | hallmark:theme:halftone; mengto:knowledge:web-design:css-alpha-masking | Distinguish texture as style from animated mask/dissolve; investigate remaining grain, mosaic, shutter, scanline, pixelate, ink-bleed implementations |
| Kinetic assembly | uupm:styles:kinetic-typography; UX-M05/B03 | Candidate distinct subtechniques: shard assembly, scattered-letter convergence, outline-to-fill and per-letter transform variants |
| Highlight and underline | Existing motion/typography guidance; full comparison pending | Prioritize localized meaning-led emphasis, multi-line behavior and no-animation final state |
| Flash/glitch | Existing motion safety guidance UX-M13–M16 | Reference with restrictions and actual testing; not default effects; no unsafe example adoption |
| Runtime selection | CAP-G01 native CSS/WAAPI/View Transition; UX-M07, UX-M14 | Enrich concrete choice and limitations; CSS-first when suitable, not blanket zero-runtime or performance claim |

## Source-level findings requiring correction before reusable implementation

- Typewriter initializes displayed to empty and renders visible text from it; with JS disabled only screen-reader-only final text is present, not a visible static fallback. TypoCorrect renders opacity-0 until ready; same visual availability risk. DecryptScramble initially renders unresolved glyphs until effects run. Verify actual no-JS/load-failure and hydration outcomes.
- TextReveal, CharStagger, Shatter, Magnetize and other split implementations use split('') (UTF-16 code units); require grapheme-aware handling, preserved semantic text, whitespace/wrapping and assistive-tech verification. Do not infer accessibility from aria-label on a generic span.
- WordRotate uses setInterval and inline transition without a motion-preference gate in inspected implementation. Registry declares text-root dependency but source does not import it. Reduced-motion branch absent from registry item. Must repair or independently implement before reuse.
- TextRoot schedules delayed view-trigger timer without retaining its handle for cleanup; MorphSwap clears interval but not inner scheduled timeout. Review cancellation, unmount, preference changes, stale callbacks and rapid changes. These are static findings, not reproduced runtime failures.
- ShinyShimmer has a hover-only Tailwind class but registry reduced-motion selector targets unprefixed class; verify actual generated CSS specificity and preference behavior. This is shimmer on hover, not content hover-reveal.
- MarqueeRibbon duplicates children under aria-hidden, which does not prevent focus of interactive descendants, and pauses on hover only; static mode retains overflow clipping. Require noninteractive duplicate, keyboard/touch pause or alternative where applicable, full information availability and no-motion fallback.
- GlitchSplit sets two color variables but inspected CSS uses color:inherit and no references to these variables in its pseudo-element rules; chromatic separation not established. Treat as displaced clipped duplicate text until actual color behavior is verified.
- NeonFlicker has rapid large opacity/brightness changes; evaluate applicable flash safety, prefer safe static alternative, do not certify from reduced-motion alone.
- GradientShift uses typed custom property angle and text clipping, AuroraText uses background position, ShinyShimmer uses a moving background band. Test browser support, contrast through entire animation, forced colors, ordinary text fallback when CSS/features fail and actual paint cost. CSS animation does not imply compositor-only or zero JS for an entire React page.

## Candidate integration direction

Prefer original stack-neutral technique explanations and evidence-linked references; selectively adopt only after actual rights, semantic gap, quality and behavior checks. Existing catalog concepts and related IDs first. Metadata should distinguish concept, resource, mechanism, trigger, semantic purpose and confirmed technique evidence; use aliases such as gradient text / animated gradient lettering, staggered text / sequential letters, scramble text / decoding reveal. Do not conflate similar names (magnetize text vs magnetic pointer, text shimmer vs hover reveal, word replacement vs glyph morph). Test plain-language intent, precise technique retrieval, unrelated template titles, prohibited effects, stack unknown, reduced-motion/keyboard constraints and no-match. Do not promote manifest-only claims into positive matching fields. No production integration yet.

Next: inspect remaining 31 TSX implementations and site demo sources as useful, compare full motion cards/capabilities and relevant catalog records; evaluate candidate rights and render shortlisted patterns in controlled fixtures. Then Motion Primitives (interaction/state/layout), UI Layouts (expressive components/templates), Hyperiux (graphics/immersive), Cursify (reference-only). Metadata prototype with synthetic fixtures may proceed independently, preserving V17-05 constraints and protected-tree checks.
