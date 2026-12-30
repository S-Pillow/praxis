# Creative Toolbox source register — initial inventory and acquisition targets

2026-12-29. Companion to [implementation plan](../../docs/V17-CREATIVE-TOOLBOX-PLAN.md). This is a planning register, not completed rights clearance or full tree inventory. Eleven commit identities resolved from GitHub latest-commit query in prior session; nine Three.js HTML bodies inspected at pin. Dates/tree identities for those upstream pins not returned in the prior query. All other candidate file paths and techniques below are targets to inspect, not verified resource contents. Recheck all promising repos including nested examples, demos, tests, registries, presets, assets, docs and companion repos. Record pinned tree/blob identities, path-level evidence, rights, overlap and actual run behavior before adoption. No import yet.

## A. Initial pinned repositories

| Source / commit | Priority | Gather and inspect | Rights and overlap boundary |
|---|---|---|---|
| [Three.js](https://github.com/mrdoob/three.js/tree/6b5476eac1df93b549aa3667671dbf81b0da71e1) | P1 | examples HTML/JS, addons, terrain, sky, text, shadows, clipping, camera, water, optical shaders, particles, postprocessing, newer WebGPU samples and complete scene combinations; see nine exact files below | Existing MOT-01 G01 older pin 36f6394a4a427df8157fce8b8c5c40c8460fcda5; MIT historical, recheck root/addon/example/font/HDR/texture rights; do not copy assets on root license assumption |
| [Drei](https://github.com/pmndrs/drei/tree/cde4f6aedb2a8a2cc22ea6b6b5209ce4dca3d823) | P1 | Storybook/demo source, environment, transmission, caustics, text, portals, camera, reflection, controls, loading, scene composition | React-specific; verify exact license/deps, avoid duplicating R3F/vanilla helpers |
| [Drei Vanilla](https://github.com/pmndrs/drei-vanilla/tree/28978f680f9071e4f4794611781c19f46de48e35) | P1 | framework-independent sample demos, caustics, specialized materials, text and effect helpers; verify actual exported APIs | Prefer where justified, not forced stack; check separate assets and peer versions |
| [Lygia](https://github.com/patriciogonzalezvivo/lygia/tree/d89ae0acc1dd989b8d6f5ca95d31ceee0e35fd5c) | P1 | shader functions, noise, SDF, distortion, color, lighting, generative/optical techniques, example repos, includes and compatible versions | Inspect license terms including any dual/commercial conditions; no blanket permissive assumption; preserve notices and per-function dependencies |
| [Dream Loop](https://github.com/achimala/dream-loop/tree/9bddb901f7d071cfefdd21e264267c757177a9df) | P1 | example Blender scripts/scenes, generated references, iteration artifacts, critic protocol, render comparison, camera, composition, lighting/materials, procedural modeling | Prior README-level lead; verify actual files and generated asset rights; optional bounded method, no unrestricted loops/paid calls or Blender requirement |
| [Jatraa](https://github.com/Phantom-Con-Artist/jatraa/tree/36e2d3a1fdc8f0aa36140e8a51567fce51e18912) | P1 | movement preset implementations, keyframes, project/scene examples, craft guide linked implementations, frame inspection, assertions, motion measurement, procedural illustration and experimental graphics | Prior README-level claims (57 presets/33 guides; Linux primary); verify actual maturity, license, portability; film production features excluded unless materially reusable; optional tooling investigation distinct from source acquisition |
| [Immersive Section Skill](https://github.com/DanteboIz420/immersive-section-skill/tree/ff352f733b12d7769806bb68f2d31861d750ace7) | P1 | section implementations, source-linked live experiences Stride/Halation/Vortex/Corridor/Volumes/Liquid (verify names/links), camera, material, spatial scroll, signature interaction, responsive/reduced-motion | Prior custom-license observation; reference-only until exact terms/individual source rights reviewed; do not copy skill or live site source without permission |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills/tree/3ee2f065beba5b627beba0217d79d17b9c2a8423) | P1 | actual examples linked in choreograph, animation-vocabulary, gestures, improve-animations, emil-design-eng, apple-design, prototype, ui-research, learn-taste, fix-layout-shift, break-ui; inspect exact current names; gesture physics, interruption, shared motion, adversarial states | Prior MIT observation not individual clearance; compare UX-M01–16; reuse examples rather than import rules; related AI for UI site |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca) | P2 | actual layout starters, gradients, palette extraction, composition selection, website/dashboard directions, visual samples, generators and outputs | Verify source and generated asset rights; prior related madebymustafa/design-taste is different repo; no blanket aesthetic restrictions |
| [Uiverse Galaxy](https://github.com/uiverse-io/galaxy/tree/adbd2adde0a299a3956ea288fb444ec01891ca41) | P2 | selective community HTML/CSS/Tailwind controls, animated buttons, switches, loaders, cards, hover/focus, expressive components, attribution metadata | Prior MIT README observation; verify item ownership/third-party content, accessibility and adaptation; no wholesale thousands-record import |
| [Theatre.js](https://github.com/theatre-js/theatre/tree/6ea82b938ea49609489f6377ded693ccc6ee8f5b) | P1 | examples/playgrounds/timeline configs, camera/object/light/type coordination, scrubbing/state serialization and interruption | Exact existing MOT-01 G03 pin, prior core Apache-2.0 / Studio AGPL-3.0-only; verify package scope, no bundled studio by default, enrich existing capability rather than duplicate |

## B. Three.js source-inspected samples (pin above)

These HTML file bodies were fetched at exact revision. Blob SHA and observations preserved from tool outputs. No rendered observation, complete dependency audit or license clearance. HTMLs use Three/addon imports, not standalone file:// samples.

| Path under examples/ | Blob SHA | Observed implementation and acquisition caveat |
|---|---|---|
| webgl_geometry_terrain.html | bd1657a731112e07d1793667e01013dcd687a528 | ImprovedNoise height generation, PlaneGeometry, generated texture, first-person controls, fog; terrain not planet |
| webgl_geometry_text.html | 0cd3dc99521934b485f0d9d10f8d6b18d37ab809 | TextGeometry, FontLoader, directional/point lights, distinct front/side materials; inspect typeface license |
| webgl_shaders_sky.html | 89c98fcdafa445f10d3d2a5922132ca8f7f51191 | Sky addon, Rayleigh/Mie/cloud/absorption uniforms, orbit; atmosphere not full planet |
| webgl_shadowmap_vsm.html | bb67ad7e3ba8d61fb583109b0d9b8a276d763328 | adjustable light shadow radius, blur samples, shadow camera/map, VSM; author credit Paul Brunt |
| webgl_clipping_intersection.html | 3328e90bbe1dbf4dbc956b3dfe86f5339537fa34 | nested spheres, clipping planes, orbit and GUI; not complete spacecraft cutaway |
| webgl_materials_physical_transmission.html | 83e7fe7636fd286a34e3f7a26a4bd39d6e9fd12c | MeshPhysicalMaterial transmission, UltraHDRLoader royal_esplanade_2k.hdr.jpg; asset clearance needed |
| webgl_shadow_contact.html | a594c1e30c45ade5457b49ae48790dc06646c5c1 | primitive geometry, ground plane, horizontal/vertical blur shaders and contact shadow controls |
| webgl_points_waves.html | 9b02ccdb1eb30358d5b4a9c21bb285917262124d | BufferGeometry/ShaderMaterial animated points, perspective camera |
| webgl_shaders_ocean.html | a83091b3db27ef5083e3a34e0c68750a25c97085 | Water/Sky, coordinated sun, time, water normals texture, bloom; asset rights needed |

Attempted examples/webgl_camera_cinematic.html returned 404. Find actual camera animation examples by tree inspection; don't present nonexistent path as a sample.

## C. Additional and previously researched leads

New leads not pinned in this increment: https://aiforui.dev/open-source (related Emil ecosystem; follow public source only, distinguish paid demos); https://github.com/BabylonJS/Babylon.js (materials/particles/environments and official playground source, verify separate sample repos); https://github.com/pmndrs/react-three-fiber (declarative scene and interaction examples, existing MOT-01 G06 historical pin d74622ea8ed717f7212d7e19d65ff3e325508389); https://tympanus.net/codrops/ (follow individual original demo repos and licenses, no global rights assumption); https://threejs.org/examples/ (live previews only until matched to pinned source).

Prior V17 source-and-gap register pins (reconcile before refreshing):
- UI Layouts https://github.com/ui-layouts/uilayouts/tree/2da20b7a260daf700c2db4c1ea34b9e64a22825d — section/block templates and interaction source; historical MIT root.
- Hyperiux https://github.com/Hyperiux-Immersion-Labs/hyperiux-components/tree/17e1763281562506776549a5bc55d2226eb3ed36 — shader/scroll/spatial effects; historical MPL-2.0 registry effects, MIT CLI/MCP, proprietary Pro excluded; no account/install.
- Design Taste https://github.com/madebymustafa/design-taste/tree/c4a6bff0871eb4b15371b0e7d2751628b0ed4608 — genre/composition, concrete examples; historical MIT.
- Motion Primitives https://github.com/ibelick/motion-primitives/tree/120f64f6ca60348e251f929e9c81f11ccbe45eda — stateful motion, transitions, text; historical README MIT, verify exact license.
- Cursify https://github.com/ui-layouts/cursify/tree/2e0048aad5061596c16819db866a38021408320d — pointer trails/interactive cursor vocabulary; historical no verified license, reference-only.
- Trickle https://github.com/akaieuan/trickle-UI-kit/tree/51d33487383659c395688d01e38bf92b594857df — CSS text and motion examples; historical MIT and scoped CC0 demos, not all assets.
Existing Open Design, MengTo, Hallmark, Impeccable, UI UX Pro Max, original Praxis examples and MOT-01/02 capability sources are comparison corpus; don't reimport. PV05 VESPER workspace is a prospective internal reference; not yet supplied/cleared. Earlier VESPER living atmosphere is separate.

## D. Per-item inventory record (proposed)

Stable item ID; repo/url/commit/tree/path/blob, inspected range/date; concrete sample form and run route; technique assertions with source evidence; preferred concepts/aliases/plain-language intent/subregion; existing overlap IDs/cards and disposition (duplicate/enrich/link/new/reference-only/exclude); rights evidence by code/asset/font/shader/dependency, notices; technology requirements and alternatives; preview/behavior checks; adaptations; reviewer/limitations; exact commit and tests. Retain negative findings and missing paths. Status initially candidate/source-inspected only. No blanket eligibility or quality claim.

First batch: actual catalog baseline and loader location, full relevant tree inventory for Three/Drei Vanilla/Dream Loop/Immersive Section, motion inventory Jatraa/Emil, exact item rights and frozen probes, then first sample + vocabulary slice. Continue promising repos in priority order, revisit for missed example paths. Update this register with actual evidence, not merely repeated intentions.


## E. Second-pass checkpoint

See [CT-01/02 evidence](CT-01-02-CHECKPOINT.md) and [frozen probe inputs](CT-PROBES.json). Original pins and earlier observations remain unchanged.


## F. Owner-approved expanded queue

See [expanded acquisition queue](EXPANDED-ACQUISITION-QUEUE.md) for all fifteen reviewed sources and companion repositories, sixteen new/refreshed commit/tree pins, priorities and concurrent vocabulary targets. Earlier register observations are historical; current actual acquisitions include SECTION, MengTo landscape and underwater module/host. No blanket rights or behavior qualification.
