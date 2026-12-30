# NAVE: light you can see in the air

A dim stone hall with sun falling through tall colored windows. The shafts take the color of each pane, piers cut gaps in them, and the pattern on the floor matches the color in the air. Change the glass, the dust and the time of day, or let the day pass.

**Run:** `python catalog/examples/start.py nave` from the repository root. Keep the sibling `shared-three-r182` and `shared-volume-pass` folders.

**Reuse:** `shafts.mjs` has no page code. `createShafts(renderer, scene, spot, options)` works with your own scene and one shadow-casting `SpotLight`; put it far away with a narrow angle and `decay` 0 to stand in for the sun. Mark any mesh `userData.glass = true` and it tints the light instead of blocking it. Call `updateLight` when the light, glass or a shadow caster moves, then `render(camera, true)`. `hall.mjs` builds the hall and its window patterns.

**How true is it?** At every step along each view line the light is tested for what blocked it and which pane it crossed, so nothing is painted on. Light crosses the air once. The soft glow in the shadows is a fixed fill color per glass, not calculated. Only one light makes shafts.

**Motion:** nothing moves until someone presses Let the day pass. It stops at evening and for a new reduced-motion setting. Up and down arrows walk; left, right and dragging look around. Needs WebGL2 with half-float render targets; a drawing is shown without WebGL2.

**Sources:** original Praxis code using Three.js r182 (MIT). Stone and glass patterns are drawn in code; no image or model files. The hall is invented, not a copy of a real building.
