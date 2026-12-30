# Shared Rapier 0.21

One copy of the Rapier 3D physics engine for the physics samples, plus a small helper file.

- `rapier.mjs`: unmodified `dist/rapier.mjs` from the npm package `@dimforge/rapier3d-compat@0.21.0` (Apache-2.0, `LICENSE-RAPIER.txt`), built from dimforge/rapier commit b716d375efc0201003f0cd9ef7168eee0b62c177. The WebAssembly is inside the file, so it is 4.3 MB and needs no second download. Its source map is not included.
- `LICENSE-RUST-CRATES.txt`: notices for the Rust libraries compiled into it.
- `stage.mjs`: original Praxis code. `Simulation` steps physics evenly on any screen, `Hand` drags a body with limited strength, `Playback` draws only when something moves and handles hidden tabs and reduced motion.

A page with a strict content security policy must allow `wasm-unsafe-eval`.
