# Landscape adaptation

Separate adaptation of the exact MengTo MIT original `index.html`, pinned 3cc93458c4949c39a04e938ea7892a1d6d3d40bf, blob 0596646ee26bf7bba7393023f1bd748d732c3023. Original and Three.js r149 dependency are unmodified. Preserve LICENSE-MENGTO.txt and LICENSE-THREE.txt. New accessible.html retains original procedural terrain, 150,000 blades, lighting themes and camera; adds opt-in wind, on-demand still rendering, keyboard orbit/zoom, reduced-motion response, visibility suspension, context-loss message and focus indicators. Serve over HTTP. Not a WCAG certification.

## Integration, 2026-12-30

Registered as `praxis:examples:landscape-motion-optional`, separate from `mengto:examples:threejs-landscape`. Catalog 5,524. The package check pins the adaptation; the original entry's check still pins the upstream page, library and both notices.

Browser review of source commit 24f28f21 found two faults, fixed in 4ac4f342 before registration:

- With the landscape focused, Ctrl plus, Alt left and similar shortcuts were taken as camera keys, which blocked page zoom and Back.
- On a 390-pixel phone, Grass and Grid sat off-screen with no sign that the bar scrolled. The bar now wraps.

Seen working in Chromium with software rendering: no frames requested while still; keyboard, drag, wheel and every button; wind play and pause; live reduced-motion change; hidden tab; lost context; no-WebGL message; phone layout. All four GitHub jobs passed on the first attempt at 6009eeee (run 52696039917).

Not tested: real graphics cards and speed, Firefox, Safari, physical phones, screen readers, text contrast over the scene. Each drawn frame is still about 1.5 million triangles.
