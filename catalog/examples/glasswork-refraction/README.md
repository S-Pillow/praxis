# GLASSWORK: glass that bends light

A ball, a cut gem or a ribbed bottle on a lined cloth. It bends the scene behind it, casts a shadow, and gathers the light that passed through into bright spots and lines. Bending, frosting, color splitting, tint and light direction all change both.

**Run:** `python catalog/examples/start.py glasswork` from the repository root. Keep the sibling `shared-three-r182` folder.

**Reuse:** `glass.mjs` has no page code. `createGlass(renderer, {surface, light})` gives you `object`, `set`, `update` and `dispose`. Add your own closed shape to `FORMS`, with normals pointing outward. The table is the plane y = 0. Call `update` only when the glass or light changes. Draw into a linear picture and convert once at the end, as `scene.mjs` does, or the added light will look flat.

**How true is it?** Light on the table is traced through both surfaces and brightened by how tightly it lands, so none is invented. The view through the glass is Three.js's faster approximation: it bends once, does not flip the image as a real ball does, and does not show other glass. Reflections between inner surfaces, hollow vessels and light landing on other objects are not included.

**Motion:** nothing moves by itself. Drag or arrow keys move around it. Needs WebGL2 with float render targets; a still diagram is shown without WebGL2.

**Sources:** original Praxis code using Three.js r182 (MIT). No image or model files. Drei Vanilla's caustics were tried first and set aside: they brighten the outline of the glass but do not move light to where it lands.
