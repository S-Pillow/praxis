# Atmospheric rendering: rights and result

2026-12-30. Source: takram-design-engineering/three-geospatial, queue pin b012ad06d858fc035d88aacfd73f092f93c994e4. Catalog 5,525. Sample source commit 659eea1638920617e2837c367abf05cd7de5e1dd.

## Rights

| Part | Origin | Decision |
|---|---|---|
| Library code | Takram, MIT | Included as a subset; notice kept |
| Scattering shaders | Eric Bruneton 2017 and INRIA 2008, BSD-3-Clause | Included; both notices kept |
| tiny-invariant | MIT | Included; notice kept |
| Precomputed tables (about 33 MB) | Upstream data files | Not included; computed on the device instead |
| Star data | Upstream file from the Yale Bright Star Catalog | Not included; data terms not reviewed. Stars are invented |
| Default download addresses | GitHub | Removed from the bundle |
| Clouds package, celestial positions, 3D tiles | Not reviewed | Not used |

`lib/build.mjs` rebuilds the subset from the pinned source and gave identical bytes twice here. It makes two source changes, both explained there.

## Found while testing

Upstream waits for the browser idle signal between steps. On a page that draws nothing, Chromium did not send it, so changing the air hung. The build uses a timer instead.

## Not established

Start-up time and compatibility on a real graphics card, Firefox, Safari, phones, screen readers, or accuracy against measured skies. In software rendering the default start takes about a minute. GitHub CI had not run when this was written.

## Next

Drei Vanilla and Emil motion work, as already queued. The upstream volumetric clouds package needs its own rights and data review.
