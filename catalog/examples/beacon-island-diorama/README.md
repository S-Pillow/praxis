# BEACON ISLAND: a toy lighthouse you can turn, without WebGL

A complete landing-page hero. A lighthouse, cottage and tugboat stand on a cut-away block of sea that you turn with a finger, a mouse or the arrow keys. Day, sunset and night recolor the whole page, and "Explore in 3D" gives the island the whole window.

The 3D picture is drawn by the processor on an ordinary 2D canvas. There is no WebGL, no library, no image file and no download.

**Run:** open `index.html` directly, or run `python catalog/examples/start.py beacon` from the repository root. It needs no other folder.

**Reuse:** `diorama.js` is the renderer and has no page code. `island.js` is the model. Load them as ordinary scripts.

```js
const toy = Diorama.model(1);                    // the number fixes toy.random()
toy.box(0, 0, 0, 4, .3, 4, 0x91ac49);            // x, y, z of the bottom center, then width, height, depth
toy.cone(0, .3, 0, 1, .7, 3, 0xfff9e9);          // x, y, z, bottom radius, top radius, height

const stage = Diorama.stage(canvas, toy.triangles);
stage.illuminate({angle: -.92, elevation: .94, bright: [1, .975, .915], shade: [.87, .98, 1.11], glow: [255, 180, 42]});
stage.draw({angle: .57, elevation: .445, center: 1.5, fit: [8, 8]});   // `fit`: model units across and down
```

Angles are in radians. `model` also has `rod`, `ring`, `connect`, `cap` and `face`. Call `illuminate` when the light changes and `draw` for each picture. Pass `draft: true` while something moves: the picture is smaller and quicker. `draw` returns the 2D context and the view, whose `project([x, y, z])` places a glow or a label on a point of the model.

A color is a number, or an object with `color` and one of these: `glows: true` for lamps, `sea: {deep, sunlit}` for water, `fade: y => brightness` for a wall that darkens with depth.

**When to choose it:** a small still-life of flat-colored shapes that must work everywhere. For textures, reflections, constant motion or a large scene, use one of the Three.js samples.

**Limits:** the island has 19,540 triangles and nothing moves by itself. A sharp picture took about 65 ms at phone size and 130 ms at desktop size in our test browser, and a draft about 10 ms. When drafts are slow the page makes them smaller. The camera has no perspective. Shadows cover 20 model units around the center unless you pass `reach`. The canvas edges are not smoothed. Not tried on a real phone or in Safari.

**Access:** the arrow keys turn the island, and in the full view + and − zoom and Esc returns. Nothing moves unless you move it, so reduced motion needs no special case. Without JavaScript the words remain and the controls are hidden.

**Source:** designed and built by OpenAI's Codex with Praxis 1.7 for S-Pillow, who chose it as a sample. For this folder the one-file page was split into parts, the striped self-shadows were fixed, and dragging was made faster. Original Praxis code, Apache-2.0. The place is fictional.
