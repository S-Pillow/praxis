# Physics and interactive environments: sources, results and merge notes

2026-12-30. Roadmap phase 7, queue batch E. Branch `claude/project-thread-1zmg5w`. Samples at commit 6366ca6696ed86d61cbdfd06cf78525f13e8c122.

## Added

| Sample | What it shows | Reusable part |
|---|---|---|
| HEFT | Falling, bouncing, sliding, throwing; four materials; three gravities | `bodies.mjs` |
| TETHER | Joints: a hanging mobile that balances, leans and can be cut | `mobile.mjs` |
| ATRIUM | Walking through a building; visitors who route around doors and each other | `walk.mjs`, `gallery.mjs`, `light.mjs`, `looks.mjs` |

All three share `shared-rapier-0-21`: one engine copy and helpers for steady stepping, dragging and playback.

## Sources and rights

| Source | Decision |
|---|---|
| Rapier, queue pin 475caa3f | The npm release 0.21.0 is bundled unmodified. Its package names commit b716d375, not the queue pin. Apache-2.0 |
| Rust libraries compiled into Rapier | 58 crates resolved for the same features. All allow MIT, Zlib or Apache-2.0. Upstream publishes no lock file, so the list is a close reconstruction, not the exact build record |
| recast-navigation-js, queue pin 8a2ece9f | npm 0.44.0 files bundled unmodified. MIT. The compiled code also holds Recast and Detour (Zlib), FastLZ (MIT) and Emscripten and musl (MIT); all noticed. The FastLZ and Recast texts were taken from a crates.io copy of the same project |
| ecctrl, queue pin e2cab804 | Reference only. MIT, but it needs React 19.2, React Three Fiber, Drei and Three.js 0.184 or later, which this toolbox does not carry. ATRIUM covers walking without them |

No upstream examples, models, textures or sounds are included.

## Checked

- `physics.test.mjs`, 12 tests, no browser: rebound height, sliding angles, lifting limits, equal results at 30, 60 and 144 frames a second, balance and lean angles, cord stretch, reachable works, closed doors, solid walls, visitor spacing.
- `physics.browser.test.mjs`, 6 tests in software-rendered Chromium: every control, dragging, keys, pause, reduced motion, restart, lost context, missing WebGL or WebAssembly, phone width.
- [Frozen requests](PHYSICS-PROBES.json): before, none of 11 found a physics resource in the top five. After, catalog search puts the intended one first for 10 and second for one, behind the existing virtual tour guide. Five unrelated requests stay free of physics. The unfocused recommender still prefers style records, as it does for earlier samples; graphics and interaction focus return these.

## Found while testing

- An F with a thin stem falls over: its weight sits outside its foot. The stem is wider now.
- The engine put the slow mobile to sleep in mid-swing, at the wrong angle. Sleep is off there.
- With reduced motion, going straight to a work could place you inside a visitor, unable to move. You now arrive in the nearest free spot.

## Not established

Speed or appearance on a real graphics card, Firefox, Safari, physical phones, screen readers. The engine adds 4.3 MB to every package.

## For whoever merges

The last commit holds all shared registration and can be dropped and redone. The `shared-three-r182` README still lists only the older users, because its bytes are pinned. The browser tests are in their own file, so CI needs both files listed.

## Not taken up

Soft bodies and cloth (new in this Rapier release), vehicles, and doors that update only part of the map.

## ATRIUM visual pass, 30 December 2026

After trying the samples, the owner asked for better lighting and materials in ATRIUM and liked how it plays, so `walk.mjs`, `gallery.mjs` and the page controls are unchanged. New and original: a skylit roof, light traced once through the floor plan so walls tint the floor and each other, a soft floor reflection, drawn plaster, terrazzo, timber and stone, lamps on the artworks, a view outside, and visitors with clothes and walking legs.

Cost: starting takes about 0.6 seconds more on the test machine's processor (0.4 for the light, 0.2 for the textures), plus shader preparation. In software rendering at 1200 by 760 a frame went from about 56 ms to about 480 ms at full quality, and about 280 ms after the page lowers its own resolution. That says the picture asks for much more from a graphics card; it is not a measurement of one.

Checked: the existing ATRIUM tests in Chromium, unchanged except for a new check of the traced light, and a guided walk, a closed door and both views in desktop Firefox 162 with software rendering. Still unchecked: real graphics cards, Safari, physical phones.
