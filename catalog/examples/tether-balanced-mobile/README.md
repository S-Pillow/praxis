# TETHER: a mobile that balances

A hanging mobile of rods, cords and flat shapes. Change a weight and the rods above lean; move the hooks and it levels; cut a cord and the rest swings to a new balance.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/tether-balanced-mobile/index.html`. Keep the sibling `shared-rapier-0-21` and `shared-three-r182` folders.

**Reuse:** `mobile.mjs` has no page code. Describe a mobile as a tree in `DESIGN`, and `buildMobile` hangs it. Useful ideas:
- `hookOf` finds each rod's balance point from the weights below it. `tipOf` predicts the lean after a change, and the simulation agrees.
- Rods are bowed. A straight rod has no reason to return to level.
- Cords are rope joints: they stop stretching at their length but can go slack, and removing one cuts it.
- `breeze` pushes each shape by how squarely it faces the wind.

**Motion:** drifts on open with a Pause button. With reduced motion it starts still and each change jumps to where it settles. It draws continuously while playing, because air keeps it moving.

**Keys:** arrows push the chosen shape. The Shape menu chooses without a pointer.

**Limits:** cords do not collide with anything. Needs WebGL2 and WebAssembly.
