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

Speed on slower graphics cards, Safari, phones, screen readers, or accuracy against measured skies. In software rendering the default start takes about a minute.

## Results since

All four GitHub jobs passed on the first attempt at 173b5e93 (run 52703004351). On 30 December 2026 the owner ran it in Firefox on a Windows PC with an AMD RX 9070 XT: about 3 seconds to work out the light at full quality, and a smooth climb. That is one person's report on one PC, not a measured frame rate.

## Next

Drei Vanilla is [done](DREI-DOORWAY-GLASSWORK.md); Emil motion work is already being worked on separately, as the owner confirmed on 30 December 2026; do not start it again here. The upstream volumetric clouds package needs its own rights and data review.
