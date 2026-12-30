# Shared object kit

Two small modules for making 3D objects from numbers, used by `filament-procedural-lamp` and `trace-reference-object`. They need only `three`; there is no page, renderer or image file.

**`shapes.mjs`** returns plain closed solids: `turned` (spin an outline: bowls, bases, shades), `swept` (a round section along a path: rods, wires, springs with `coil`), `plate` (cut a flat shape with holes and a bevel). `rounded` softens corners and `curved` runs a smooth line through a few points while keeping real corners. `finish` makes the Three.js geometry with crisp or soft edges, `measure` gives volume and balance point, and `isClosed` checks that no edge is left open. `random(seed)` repeats the same numbers for the same seed.

**`glb.mjs`** saves an object as one `.glb` file with its named part tree. It leaves out lights, textures, clear coat, instancing, skinning and animation.

**Limits:** no texture coordinates. `isClosed` checks edges only; it does not detect surfaces that cross each other, so do not treat output as ready to manufacture.

Original Praxis code. Keep the sibling `shared-three-r182` folder.
