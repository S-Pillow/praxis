// BEACON ISLAND: the renderer without a browser. The page is checked in beacon-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const home = new URL('../../catalog/examples/beacon-island-diorama/', import.meta.url);
await import(new URL('diorama.js', home)); await import(new URL('island.js', home));
const {Diorama, beaconIsland} = globalThis;
const day = {angle: -.92, elevation: .94, bright: [1, .975, .915], shade: [.87, .98, 1.11], glow: [255, 180, 42]};
// Just enough of a canvas to catch the finished pixels.
function paper(size = 300) {
  const canvas = {clientWidth: size, clientHeight: size, pixels: null, getContext: () => ({createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}), putImageData: f => { canvas.pixels = f.data; }})};
  return canvas;
}
const colors = canvas => { const seen = new Map(), p = canvas.pixels; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const key = p[i] + ',' + p[i + 1] + ',' + p[i + 2]; seen.set(key, (seen.get(key) || 0) + 1); } return seen; };

test('nothing is downloaded and nothing needs WebGL', () => {
  for (const f of ['diorama.js', 'island.js', 'page.js', 'index.html']) assert.doesNotMatch(fs.readFileSync(new URL(f, home), 'utf8'), /\bfetch\(|getContext\('webgl|https?:|\bimport\b/i, f);
});
test('the island is the same every time', () => {
  const a = beaconIsland(), b = beaconIsland(); assert.equal(a.length, 19540); assert.deepEqual(a[9000], b[9000]); assert.deepEqual(a.at(-1), b.at(-1));
});
test('a flat wall in the sun has no shadow stripes, however low the sun stands', () => {
  for (const elevation of [.2, .42, .94, 1.4]) for (const angle of [-.92, .3, 1.35, 1.52]) {
    const shape = Diorama.model(), canvas = paper(); shape.box(0, -2, 0, 5, 6, 5, 0xffffff);
    const stage = Diorama.stage(canvas, shape.triangles); stage.illuminate({...day, angle, elevation});
    stage.draw({angle: .57, elevation: .445, center: 1, fit: [12, 12], draft: true}); // a draft leaves out the darkened corners
    const seen = [...colors(canvas).values()].sort((a, b) => b - a), all = seen.reduce((a, b) => a + b), faces = seen.slice(0, 3).reduce((a, b) => a + b);
    assert.ok(faces / all > .985, `sun ${angle}, ${elevation}: ${(faces / all).toFixed(3)} of the box is evenly lit`); // three visible faces, three colors
  }
});
test('things still cast shadows', () => {
  const lit = stick => { const shape = Diorama.model(), canvas = paper(); shape.box(0, 0, 0, 8, .2, 8, 0xffffff); if (stick) shape.box(0, .2, 0, .5, 3, .5, 0xff0000); const stage = Diorama.stage(canvas, shape.triangles); stage.illuminate(day); stage.draw({angle: .57, elevation: .445, center: 1, fit: [14, 14], draft: true}); return colors(canvas); };
  const plain = lit(false), top = [...plain].sort((a, b) => b[1] - a[1])[0][0].split(',')[1];
  const dark = [...lit(true)].filter(([c]) => { const [r, g, b] = c.split(',').map(Number); return g > 100 && b > 100 && g < top - 40; }).reduce((n, [, k]) => n + k, 0);
  assert.ok(dark > 400, dark + ' shaded pixels');
});
test('a hidden canvas or a missing 2D context is not an error', () => {
  assert.equal(Diorama.stage({getContext: () => null}, []), null);
  const canvas = paper(0), stage = Diorama.stage(canvas, beaconIsland().slice(0, 50)); stage.illuminate(day); assert.equal(stage.draw({angle: 0, elevation: .4, center: 1, fit: [10, 10]}), null);
});
