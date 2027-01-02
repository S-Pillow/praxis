// Paints the inside of a glasshouse on a canvas: ribs, glass, and plants grown from a seed number. No pictures are loaded.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, W = 1800, H = 1200, VX = 900, VY = 690;
  const day = {sky: ['#a9cfd3', '#dcebe0', '#f4ecd2'], rib: '#f6faf5', bar: '#ffffff', far: [150, 190, 172], near: [13, 58, 44], floor: ['#c8cdb4', '#8c9a80'], haze: '#eef3e0', bloom: ['#f4b92f', '#e8613c', '#f5d9df']};
  const evening = {sky: ['#142f3d', '#3d5a5c', '#d98a4e'], rib: '#0c201d', bar: '#1d3a38', far: [70, 104, 92], near: [5, 20, 17], floor: ['#4a5a4c', '#16241f'], haze: '#e39a5c', bloom: ['#f4b92f', '#ef7a4a', '#f0c3b0']};
  const scenes = {
    today: {seed: 7, grow: 'palm fern leaf'}, notes: {seed: 12, grow: 'leaf fern leaf'}, palms: {seed: 3, grow: 'palm palm leaf'}, ferns: {seed: 21, grow: 'fern fern fern'}, desert: {seed: 5, grow: 'cactus cactus agave', dry: true},
    climate: {seed: 31, grow: 'palm cactus fern'}, watering: {seed: 44, grow: 'leaf palm fern'}, seeds: {seed: 52, grow: 'agave leaf fern'}, visitors: {seed: 64, grow: 'palm leaf agave'}
  };
  function paint(canvas, name, dusk) {
    const s = scenes[name] || scenes.today, c = dusk ? evening : day, g = canvas.getContext('2d'); if (!g) return;
    canvas.width = W; canvas.height = H;
    let n = s.seed * 7919; const rnd = (a = 1, b) => { n = (n * 1103515245 + 12345) % 2147483648; const r = n / 2147483648; return b === undefined ? r * a : a + r * (b - a); };
    const tone = (t, lift = 0) => { const k = Math.max(0, Math.min(1, t)), dry = s.dry ? [26, 6, -14] : [0, 0, 0]; return `rgb(${c.far.map((v, i) => Math.round(v + (c.near[i] - v) * k + lift * (1 - k * .4) + dry[i] * (1 - k))).join()})`; };
    const sky = g.createLinearGradient(0, 0, 0, VY + 120); c.sky.forEach((x, i) => sky.addColorStop(i / 2, x)); g.fillStyle = sky; g.fillRect(0, 0, W, H);

    // The vault: one arch repeated toward a vanishing point, joined by long glazing bars.
    const arch = z => { const k = 1 / z; return {k, x: 1180 * k, top: VY - 1050 * k, spring: VY - 330 * k, base: VY + 430 * k}; };
    const point = (a, t) => [VX - Math.cos(t * Math.PI) * a.x, a.spring - Math.sin(t * Math.PI) * (a.spring - a.top)];
    const ribs = [7.5, 5.6, 4.3, 3.35, 2.65, 2.1, 1.66, 1.3, 1.02].map(arch), first = ribs[0], last = arch(.8);
    g.lineCap = 'round'; g.strokeStyle = c.bar; g.globalAlpha = dusk ? .8 : .6;
    for (let i = 0; i <= 18; i++) { const a = point(first, i / 18), b = point(last, i / 18); g.lineWidth = i % 3 ? 2 : 4; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    for (const f of [.33, .66]) for (const side of [-1, 1]) { g.lineWidth = 2; g.beginPath(); g.moveTo(VX + side * first.x, first.spring + (first.base - first.spring) * f); g.lineTo(VX + side * last.x, last.spring + (last.base - last.spring) * f); g.stroke(); }
    g.globalAlpha = 1;
    const ground = g.createLinearGradient(0, VY + 40, 0, H); ground.addColorStop(0, c.floor[0]); ground.addColorStop(1, c.floor[1]); g.fillStyle = ground; g.beginPath(); g.moveTo(VX - first.x, first.base); g.lineTo(VX + first.x, first.base); g.lineTo(W + 900, H); g.lineTo(-900, H); g.fill();
    // End wall with its door.
    g.strokeStyle = c.rib; g.lineWidth = 2; for (let i = 1; i < 8; i++) { const x = VX - first.x + first.x * 2 * i / 8, h = Math.sqrt(1 - ((x - VX) / first.x) ** 2); g.beginPath(); g.moveTo(x, first.base); g.lineTo(x, first.spring - h * (first.spring - first.top)); g.stroke(); }
    const light = g.createRadialGradient(VX, VY - 20, 10, VX, VY - 20, 620); light.addColorStop(0, c.haze); light.addColorStop(1, c.haze + '00'); g.globalAlpha = dusk ? .75 : .8; g.fillStyle = light; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    // A path of slabs to the door.
    g.strokeStyle = dusk ? '#0c201d' : '#6f7f68'; g.globalAlpha = .45; for (const z of [7, 5, 3.8, 2.9, 2.2, 1.7, 1.3, 1]) { const a = arch(z); g.lineWidth = 2.5 * a.k + 1; g.beginPath(); g.moveTo(VX - 240 * a.k, a.base); g.lineTo(VX + 240 * a.k, a.base); g.stroke(); } for (const e of [-240, 0, 240]) { g.beginPath(); g.moveTo(VX + e * first.k, first.base); g.lineTo(VX + e * 1.25, VY + 430 * 1.25); g.stroke(); } g.globalAlpha = 1;

    // One leaf spine from a point, bending under its weight, with leaflets down both sides.
    function frond(x, y, angle, len, leaf, droop, pairs, color, width) {
      g.strokeStyle = color; g.beginPath(); let px = x, py = y, a = angle; const steps = pairs, d = len / steps;
      const down = Math.cos(angle) >= 0 ? 1 : -1, pts = [];
      for (let i = 0; i < steps; i++) { a += down * droop / steps * (.4 + 1.2 * i / steps); px += Math.cos(a) * d; py += Math.sin(a) * d; pts.push([px, py, a, i / steps]); }
      g.moveTo(x, y); pts.forEach(p => g.lineTo(p[0], p[1])); g.lineWidth = width * 1.5; g.stroke();
      g.beginPath(); for (const [qx, qy, qa, t] of pts) { const l = leaf * Math.sin(Math.PI * Math.min(1, t * .86 + .13)) ; for (const side of [-1, 1]) { const b = qa + side * (1.05 - t * .45); g.moveTo(qx, qy); g.quadraticCurveTo(qx + Math.cos(b) * l * .6, qy + Math.sin(b) * l * .6, qx + Math.cos(b + side * -.18) * l, qy + Math.sin(b) * l + l * .14); } }
      g.lineWidth = width; g.stroke();
    }
    const plants = {
      palm(x, y, k, t) { const h = rnd(380, 640) * k, lean = rnd(-90, 90) * k, tx = x + lean, ty = y - h; g.strokeStyle = tone(t + .12, -12); for (let i = 0; i < 16; i++) { const a = i / 16, b = (i + 1.15) / 16; g.lineWidth = (30 - 14 * a) * k; g.beginPath(); g.moveTo(x + lean * a * a, y - h * a); g.lineTo(x + lean * b * b, y - h * b); g.stroke(); g.strokeStyle = tone(t + (i % 2 ? .12 : .2), -12); }
        const m = 15; for (let i = 0; i < m; i++) { const a = -Math.PI * (i + .5) / m + rnd(-.1, .1); frond(tx, ty, a, rnd(250, 340) * k, 105 * k, rnd(1.3, 2), 26, tone(t + rnd(-.1, .1), rnd(-8, 26)), 5.5 * k); } },
      fern(x, y, k, t) { const m = 15; for (let i = 0; i < m; i++) { const a = -Math.PI * (.06 + .88 * (i + .5) / m) + rnd(-.08, .08); frond(x, y, a, rnd(230, 360) * k, 62 * k, rnd(.9, 1.7), 30, tone(t + rnd(-.12, .08), rnd(0, 34)), 6 * k); } },
      leaf(x, y, k, t) { for (let i = 0; i < 13; i++) { const a = -Math.PI * (.1 + .8 * rnd()), l = rnd(120, 380) * k, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, r = rnd(62, 104) * k, turn = a + rnd(-.5, .9); g.strokeStyle = tone(t + .1, -6); g.lineWidth = 6 * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (ex - x) * .2, ey, ex, ey); g.stroke(); g.save(); g.translate(ex, ey); g.rotate(turn); g.fillStyle = tone(t + rnd(-.12, .1), rnd(-4, 30)); g.beginPath(); g.moveTo(-r * .3, 0); g.bezierCurveTo(-r * .5, -r, r * .7, -r * .9, r * 1.5, 0); g.bezierCurveTo(r * .7, r * .9, -r * .5, r, -r * .3, 0); g.fill(); g.strokeStyle = tone(t + .22, -10); g.lineWidth = 2.5 * k; g.beginPath(); g.moveTo(-r * .3, 0); g.lineTo(r * 1.4, 0); for (const q of [.15, .5, .85]) for (const side of [-1, 1]) { g.moveTo(r * (q - .1), 0); g.lineTo(r * (q + .25), side * r * (.62 - q * .3)); } g.stroke(); g.restore(); } },
      cactus(x, y, k, t) { const stem = (cx, by, h, w) => { const color = tone(t, rnd(0, 18)); g.fillStyle = color; g.beginPath(); g.roundRect(cx - w / 2, by - h, w, h + 4, w / 2); g.fill(); g.strokeStyle = tone(t + .24, -8); g.lineWidth = Math.max(1, w * .05); for (const r of [-.3, -.1, .1, .3]) { g.beginPath(); g.moveTo(cx + r * w, by); g.lineTo(cx + r * w * .9, by - h + w * (.16 + r * r * 1.6)); g.stroke(); } if (rnd() < .6) { g.fillStyle = c.bloom[Math.floor(rnd(3))]; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(cx + Math.cos(i / 6 * TAU) * w * .15, by - h + Math.sin(i / 6 * TAU) * w * .09, w * .15, w * .1, i / 6 * TAU, 0, TAU); g.fill(); } } };
        const h = rnd(260, 560) * k, w = rnd(70, 110) * k; for (const side of rnd() < .5 ? [-1, 1] : [1]) { const ay = y - h * rnd(.28, .5), ax = x + side * w * 1.15, aw = w * .62; g.strokeStyle = tone(t, 6); g.lineWidth = aw; g.beginPath(); g.moveTo(x, ay); g.quadraticCurveTo(ax, ay, ax, ay - aw * .9); g.stroke(); stem(ax, ay - aw * .6, h * rnd(.24, .4), aw); } stem(x, y, h, w); },
      agave(x, y, k, t) { for (let i = 0; i < 17; i++) { const a = -Math.PI * (i + .5) / 17, l = rnd(150, 230) * k * (.8 + .35 * Math.sin(-a)), w = 24 * k; g.fillStyle = tone(t + (i % 2 ? .08 : -.06), i % 2 ? 4 : 30); g.beginPath(); g.moveTo(x + Math.sin(a) * w, y - Math.cos(a) * w); g.quadraticCurveTo(x + Math.cos(a) * l * .6 + Math.sin(a) * w, y + Math.sin(a) * l * .6 - Math.cos(a) * w, x + Math.cos(a) * l, y + Math.sin(a) * l); g.quadraticCurveTo(x + Math.cos(a) * l * .6 - Math.sin(a) * w, y + Math.sin(a) * l * .6 + Math.cos(a) * w, x - Math.sin(a) * w, y + Math.cos(a) * w); g.fill(); } }
    };
    const kinds = s.grow.split(' ');
    // Far to near, so closer plants and ribs cover farther ones.
    ribs.forEach((a, i) => {
      g.strokeStyle = c.rib; g.lineWidth = 3 + 15 * a.k; g.beginPath(); g.moveTo(VX - a.x, a.base); for (let j = 0; j <= 40; j++) g.lineTo(...point(a, j / 40)); g.lineTo(VX + a.x, a.base); g.stroke();
      const t = i / (ribs.length - 1); for (const side of [-1, 1]) for (const out of i > 6 ? [.78] : [.86, .52]) { const kind = kinds[Math.floor(rnd(3))], small = out < .6; plants[small && kind === 'palm' ? 'fern' : kind](VX + side * a.x * (out + rnd(-.05, .05)), a.base + 14 * a.k, a.k * (small ? .5 : .92), t * .95); }
    });
  }
  root.Glasshouse = {paint, scenes};
})(window);
