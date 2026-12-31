// Runs CUMULUS, NAVE, MELD and SEACHANGE in a real Chromium. Setup and limits are the same as browser.test.mjs:
// software rendering, skipped without Playwright unless PRAXIS_REQUIRE_BROWSER=1, PRAXIS_SHOTS keeps pictures.
import test, {before, after, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let chromium;
try { chromium = createRequire(path.join(process.env.PLAYWRIGHT_DIR || ROOT, 'x.js'))('playwright').chromium; }
catch (error) { if (process.env.PRAXIS_REQUIRE_BROWSER) throw error; }
const skip = chromium ? false : 'Playwright is not installed';
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript'};
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 1};
let server, origin, browser, judge, opened = [];

before(async () => {
  if (skip) return;
  server = http.createServer((q, s) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (file.endsWith('favicon.ico')) return s.writeHead(204).end();
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return s.writeHead(404).end();
    s.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  judge = await browser.newPage();
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });

// Frames wait until the test asks for one, so a slow machine sees exactly the same pictures as a fast one.
const HELD = () => { let queue = [], id = 0; window.requestAnimationFrame = f => { queue.push(f); return ++id; }; window.cancelAnimationFrame = () => {}; window.framesWaiting = () => queue.length; window.stepFrame = now => { const run = queue; queue = []; for (const f of run) f(now); }; };
let clock = 1000;
const waiting = page => page.evaluate(() => window.framesWaiting());
// Reading one pixel back waits until the frame is really drawn. Without it, frames pile up faster than a machine
// without a graphics card can draw them, and the next picture can take minutes.
const step = async (page, frames = 1) => { for (let i = 0; i < frames; i++) await page.evaluate(now => { window.stepFrame(now); const g = document.getElementById('view').getContext('webgl2'); g?.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }, clock += 100); };
// Draw until the page asks for nothing more. Proves it comes to rest.
async function rest(page) { await page.waitForTimeout(60); for (let i = 0; i < 60; i++) { if (!await waiting(page)) return; await step(page); } throw new Error('page never came to rest'); }
async function open(sample, {init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 620, height: 460}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(60000); await page.addInitScript(HELD); if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/${sample}/index.html`); await page.waitForTimeout(800); await rest(page);
  return {page, faults, close: () => context.close()};
}
const shot = async (page, name) => {
  const png = await page.locator('#view').screenshot();
  if (name && process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), png); }
  return png.toString('base64');
};
const changed = (a, b) => judge.evaluate(async ([a, b]) => {
  const read = async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(6, 6, i.width - 12, i.height - 12); };
  const [p, q] = [await read(a), await read(b)]; if (p.width !== q.width || p.height !== q.height) return 1;
  let n = 0; for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 24) n++;
  return n / (p.data.length / 4);
}, [a, b]);
// Average color of the whole picture.
const average = a => judge.evaluate(async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data, sum = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) sum[j] += d[k + j] / (d.length / 4); return sum; }, a);
// One action, then the picture must change and the page must rest.
const watcher = page => {
  const state = {last: null};
  const answers = async (name, act, least = .01) => { await act(); assert.ok(await waiting(page), name + ' asks for a frame'); await rest(page); const now = await shot(page), share = await changed(state.last, now); assert.ok(share > least, `${name} changed ${share}`); state.last = now; };
  return {state, answers, begin: async name => state.last = await shot(page, name), slide: (id, v, least) => answers(id + ' ' + v, () => page.locator('#' + id).fill(String(v)), least), choose: (v, least) => answers(v, () => page.locator(`input[value="${v}"]`).check({force: true}), least)};
};
const calmDown = async (page, id, idle) => { await page.emulateMedia({reducedMotion: 'reduce'}); await page.waitForFunction(([id, idle]) => document.getElementById(id).textContent === idle, [id, idle], {timeout: 15000, polling: 100}); };
// Teardown, remount, browser shortcuts, a lost graphics context, no WebGL and a phone-sized screen.
async function lifecycle(sample, name, page, faults) {
  const fresh = [], mounted = on => page.evaluate(async on => { const m = await import('./scene.mjs'); if (on) m.mount(); else { m.unmount(); m.unmount(); } }, on);
  for (let i = 0; i < 2; i++) { await mounted(false); assert.ok(await page.locator('#still').isVisible()); assert.ok(await page.evaluate(() => document.getElementById('controls').disabled)); await mounted(true); await rest(page); fresh.push(await shot(page)); }
  assert.ok(await changed(...fresh) < .002, 'every fresh start looks the same');
  assert.equal(await page.evaluate(() => { const e = new KeyboardEvent('keydown', {key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true}); document.getElementById('view').dispatchEvent(e); return e.defaultPrevented; }), false, 'browser shortcuts still work');
  assert.deepEqual(faults, []);
  await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForTimeout(300);
  assert.match(await page.textContent('#status'), /context was lost/); assert.ok(await page.evaluate(() => document.getElementById('controls').disabled)); await page.context().close();
  const none = await open(sample, {init: () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : real.call(this, kind, ...more); }; }});
  assert.ok(await none.page.locator('#still').isVisible()); assert.match(await none.page.textContent('#status'), /drawing is shown/); await none.close();
  const small = await open(sample, phone); assert.ok(await small.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'fits a phone'); await shot(small.page, name + '-phone'); assert.deepEqual(small.faults, []); await small.close();
}

test('CUMULUS: clouds hide and are hidden by mountains, every control works, and flight is optional', {skip}, async () => {
  const sample = 'cumulus-volumetric-clouds', {page, faults} = await open(sample), w = watcher(page); await w.begin('cumulus');
  await w.slide('height', 80); await shot(page, 'cumulus-below'); assert.match(await page.textContent('#where'), /below/); await w.slide('height', 300); await w.slide('cover', 30); await w.slide('sun', 45); await shot(page, 'cumulus-day');
  await page.focus('#view'); await w.answers('ArrowLeft', () => page.keyboard.press('ArrowLeft'));
  await w.answers('drag', async () => { await page.mouse.move(150, 200); await page.mouse.down(); await page.mouse.move(260, 220, {steps: 3}); await page.mouse.up(); });
  await page.click('#motion'); await step(page, 12); assert.equal(await waiting(page), 1, 'flying'); await page.click('#motion'); await rest(page); assert.ok(await changed(w.state.last, await shot(page)) > .02, 'flew');
  await page.click('#motion'); await step(page, 2); await calmDown(page, 'motion', 'Fly'); await rest(page);
  // Compare the clouds with a direct count of what is solid. A wall two metres from the eye must hide all cloud; far away it must hide only part.
  const seen = await page.evaluate(async () => {
    const T = await import('three'), {createClouds, daylight} = await import('./clouds.mjs'), r = new T.WebGLRenderer({preserveDrawingBuffer: true}); r.setSize(96, 64, false);
    const clouds = createClouds(r, {steps: 40}), scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1.5, .001, 90), wall = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshBasicMaterial({color: 0xff00ff})); camera.position.y = 1.9; scene.add(wall);
    const read = (z, cover) => { wall.position.set(0, 1.9, z); clouds.setSize(96, 64); clouds.set({cover, haze: 0, sun: new T.Vector3(0, 1, 0), ...daylight(60)}); clouds.render(scene, camera, true); const g = r.getContext(), d = new Uint8Array(96 * 64 * 4); g.readPixels(0, 0, 96, 64, g.RGBA, g.UNSIGNED_BYTE, d); let bare = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] < 40 && d[i] > 60) bare++; return bare / 6144; };
    const result = {near: read(-.002, 1), far: read(-30, 1), clear: read(-30, 0)}; clouds.dispose(); wall.geometry.dispose(); wall.material.dispose(); r.dispose(); return result;
  });
  assert.ok(seen.clear > .99, 'no cover, no cloud: ' + JSON.stringify(seen)); assert.ok(seen.near > .9 && seen.far < .1, 'depth decides: ' + JSON.stringify(seen));
  await lifecycle(sample, 'cumulus', page, faults);
});
test('NAVE: light takes the color of the glass, stops at stone, and shows only in dusty air', {skip}, async () => {
  const sample = 'nave-light-shafts', {page, faults} = await open(sample), w = watcher(page); await w.begin('nave');
  const blue = await average(w.state.last); await w.choose('fire'); await shot(page, 'nave-fire'); const red = await average(w.state.last); assert.ok(blue[2] > blue[0] && red[0] > red[2] * 1.5, `${blue} / ${red}`);
  await w.choose('clear'); const dusty = await average(w.state.last); await w.slide('dust', 100); await w.slide('dust', 0); const clean = await average(await shot(page, 'nave-clean')); assert.ok(dusty[0] > clean[0] * 1.05, `${dusty} / ${clean}`);
  await w.slide('dust', 45); await w.slide('walk', 60); await w.slide('sun', 80); await page.focus('#view'); for (const key of ['ArrowUp', 'ArrowLeft']) await w.answers(key, () => page.keyboard.press(key));
  await w.answers('drag', async () => { await page.mouse.move(150, 150); await page.mouse.down(); await page.mouse.move(260, 160, {steps: 3}); await page.mouse.up(); });
  const before = await page.inputValue('#sun'); await page.locator('#sun').fill('50'); await rest(page); await page.click('#motion'); await step(page, 10); assert.ok(Number(await page.inputValue('#sun')) > 50 && before === '80', 'the sun moves'); await page.click('#motion'); await rest(page);
  await page.click('#motion'); await step(page, 2); await calmDown(page, 'motion', 'Let the day pass'); await rest(page);
  await page.locator('#sun').fill('99.5'); await rest(page); await page.click('#motion'); await rest(page); assert.equal(await page.inputValue('#sun'), '100', 'the day ends by itself');
  // A light, a slab that covers half of it, and dusty air. Only the open half may glow.
  const halves = await page.evaluate(async () => {
    const T = await import('three'), {createShafts} = await import('./shafts.mjs'), r = new T.WebGLRenderer({preserveDrawingBuffer: true}); r.setSize(96, 64, false); r.shadowMap.enabled = true;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1.5, .1, 60), spot = new T.SpotLight(0xffffff, 6, 0, .3, 0, 0), slab = new T.Mesh(new T.BoxGeometry(20, .2, 20), new T.MeshBasicMaterial({color: 0})); camera.position.z = 8; spot.position.set(0, 30, 0); spot.castShadow = true; spot.shadow.camera.near = 5; spot.shadow.camera.far = 50; slab.position.set(-10, 6, 0); slab.castShadow = true; scene.add(spot, spot.target, slab);
    const air = createShafts(r, scene, spot, {size: 512, samples: 0}); air.setSize(96, 64); air.set({dust: .1, swirl: 0, haze: 0x000000}); air.updateLight(); air.render(camera, true); const g = r.getContext(), d = new Uint8Array(96 * 64 * 4); g.readPixels(0, 0, 96, 64, g.RGBA, g.UNSIGNED_BYTE, d); const mean = (a, b) => { let s = 0, n = 0; for (let y = 12; y < 52; y++) for (let x = a; x < b; x++) { s += d[(y * 96 + x) * 4]; n++; } return s / n; };
    const result = {shaded: mean(8, 40), open: mean(56, 88)}; air.dispose(); slab.geometry.dispose(); slab.material.dispose(); r.dispose(); return result;
  });
  assert.ok(halves.open > 60 && halves.shaded < halves.open * .05, JSON.stringify(halves));
  await lifecycle(sample, 'nave', page, faults);
});
test('MELD: pieces can be picked, dragged, carved and nudged, and picking agrees with the picture', {skip}, async () => {
  const sample = 'meld-distance-sculpture', {page, faults} = await open(sample), w = watcher(page), first = await w.begin('meld');
  await w.slide('soft', 0); await w.slide('soft', 120); await w.choose('wax'); await shot(page, 'meld-wax'); await w.choose('bronze'); await shot(page, 'meld-bronze'); await w.slide('turn', -120); await w.slide('size', 60);
  await w.answers('carve', () => page.check('#carve')); await w.answers('start over', () => page.click('#reset')); assert.ok(await changed(first, w.state.last) < .001, 'start over restores the figure');
  // Pressing on the ring picks it, and dragging moves it.
  const box = await page.locator('#view').boundingBox(), dot = async () => page.evaluate(() => { const d = document.getElementById('dot').getBoundingClientRect(); return [d.x + 7, d.y + 7]; });
  await page.locator('input[name=piece][value="1"]').check({force: true}); await rest(page); const ring = await dot(); await page.locator('input[name=piece][value="0"]').check({force: true}); await rest(page);
  let hit = null; for (let dy = 20; dy < 90 && !hit; dy += 6) { await page.mouse.move(ring[0], ring[1] - dy); await page.mouse.down(); await page.mouse.up(); if (await page.locator('input[name=piece][value="1"]').isChecked()) hit = dy; } assert.ok(hit, 'ring picked'); await rest(page); w.state.last = await shot(page);
  await w.answers('drag a piece', async () => { await page.mouse.move(ring[0], ring[1] - hit); await page.mouse.down(); await page.mouse.move(ring[0] + 50, ring[1] - hit, {steps: 3}); await page.mouse.up(); }); assert.ok((await dot())[0] - ring[0] > 40, 'follows the pointer');
  await page.focus('#view'); await w.answers('ArrowLeft', () => page.keyboard.press('ArrowLeft')); await w.answers('Shift+ArrowLeft', () => page.keyboard.press('Shift+ArrowLeft'));
  await w.answers('drag the wall', async () => { await page.mouse.move(box.x + 12, box.y + 12); await page.mouse.down(); await page.mouse.move(box.x + 90, box.y + 12, {steps: 3}); await page.mouse.up(); });
  await page.click('#motion'); await step(page, 10); assert.equal(await waiting(page), 1); await calmDown(page, 'motion', 'Let it drift'); await rest(page); assert.ok(await changed(w.state.last, await shot(page)) > .01, 'drifted');
  const match = await page.evaluate(async () => {
    const T = await import('three'), {createSculpture, piece} = await import('./sculpt.mjs'), W = 90, H = 80, r = new T.WebGLRenderer({alpha: true, preserveDrawingBuffer: true}); r.setSize(W, H, false);
    const s = createSculpture(), scene = new T.Scene(), camera = new T.PerspectiveCamera(34, W / H, .1, 60), ray = new T.Raycaster(); s.floor.visible = false; s.look('porcelain'); scene.add(s.object); camera.position.set(3, 3, 8); camera.lookAt(0, 1.7, 0); camera.updateMatrixWorld();
    s.set([piece('ball', [0, 1, 0], 1), piece('ring', [-.1, 2.6, 0], .66, [10, 24, 5]), piece('block', [-1, .5, .2], .6, [0, 28, 12]), piece('rod', [.9, 1.7, 0], .9, [0, 0, -14]), piece('ball', [.2, 1.1, .9], .56, [0, 0, 0], true)], .4); r.render(scene, camera);
    const g = r.getContext(), d = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d); let solid = 0, wrong = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = d[(y * W + x) * 4 + 3]; if (a > 0 && a < 255) continue; ray.setFromCamera(new T.Vector2((x + .5) / W * 2 - 1, (y + .5) / H * 2 - 1), camera); if (a) solid++; if (!!s.pick(ray.ray) !== a > 0) wrong++; }
    s.dispose(); r.dispose(); return {solid, wrong};
  });
  assert.ok(match.solid > 800 && match.wrong <= 5, JSON.stringify(match));
  await lifecycle(sample, 'meld', page, faults);
});
test('SEACHANGE: every surface belongs to one place or the other, and changes can be reversed or redirected', {skip}, async () => {
  const sample = 'seachange-environment-transition', {page, faults} = await open(sample), w = watcher(page), meadow = await w.begin('seachange-meadow'), chosen = () => page.locator('input[name=place]:checked').inputValue(), amount = async () => Number(await page.inputValue('#change'));
  const pick = v => page.locator(`input[value="${v}"]`).check({force: true});
  await w.slide('change', 100); const sea = w.state.last; assert.equal(await chosen(), 'sea'); await shot(page, 'seachange-sea');
  for (const way of ['spread', 'rise', 'sweep', 'scatter']) { await page.locator('#change').fill('0'); await pick(way); await rest(page); assert.equal(await changed(meadow, await shot(page)), 0, way + ' starts as only the old place'); await page.locator('#change').fill('50'); await rest(page); const half = await shot(page, 'seachange-' + way); assert.ok(await changed(meadow, half) > .1 && await changed(sea, half) > .1, way + ' is part way'); await page.locator('#change').fill('100'); await rest(page); assert.equal(await changed(sea, await shot(page)), 0, way + ' ends as only the new place'); }
  // Set off, change your mind, and come back to exactly where you were.
  await page.locator('#change').fill('0'); await rest(page); await pick('sea'); await step(page, 15); const mid = await amount(); assert.ok(mid > 20 && mid < 40, 'under way: ' + mid); await pick('meadow'); await step(page, 2); assert.ok(Math.abs(await amount() - mid) < 6, 'turns back without a jump'); await rest(page).catch(() => rest(page)); assert.equal(await changed(meadow, await shot(page)), 0, 'back again');
  // A third place asked for midway waits its turn, then arrives.
  await pick('sea'); await step(page, 35); await pick('ember'); for (let i = 0; i < 4 && await waiting(page); i++) await rest(page).catch(() => {}); assert.equal(await waiting(page), 0); assert.equal(await chosen(), 'ember'); w.state.last = await shot(page, 'seachange-ember'); assert.ok((await average(w.state.last))[0] > (await average(w.state.last))[2], 'lava field');
  await page.focus('#view'); await w.answers('ArrowRight', () => page.keyboard.press('ArrowRight')); await w.answers('drag', async () => { await page.mouse.move(200, 150); await page.mouse.down(); await page.mouse.move(300, 150, {steps: 3}); await page.mouse.up(); }); assert.equal(await chosen(), 'ember', 'a drag is not a tap');
  // With reduced motion the new place is simply there.
  await page.emulateMedia({reducedMotion: 'reduce'}); await pick('spread'); await rest(page); await page.mouse.click(300, 200); await step(page, 1); assert.equal(await chosen(), 'meadow', 'a tap moves on to the next place'); await rest(page); assert.equal(await amount(), 100, 'no travel');
  // With the glow off, every pixel midway must match one place or the other.
  const mix = await page.evaluate(async () => {
    const T = await import('three'), {createPassage} = await import('./passage.mjs'), {buildPlace, disposePlace} = await import('./places.mjs'), W = 240, H = 160, r = new T.WebGLRenderer({preserveDrawingBuffer: true}); r.setSize(W, H, false);
    const p = createPassage({glow: 0}), a = p.adopt(buildPlace('meadow')), b = p.adopt(buildPlace('ember')), camera = new T.PerspectiveCamera(52, W / H, .1, 220); camera.position.set(7, 4, 12); camera.lookAt(0, 1.9, 0); const g = r.getContext(), out = [];
    const read = (way, t) => { p.set({way}); p.render(r, a, b, camera, t); const d = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d); return d; }, A = read('spread', 0), B = read('spread', 1), near = (p, q, i) => Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) < 6;
    for (const way of ['spread', 'rise', 'sweep', 'scatter']) { const M = read(way, .5); let old = 0, fresh = 0, other = 0; for (let i = 0; i < M.length; i += 4) near(M, A, i) ? old++ : near(M, B, i) ? fresh++ : other++; const n = M.length / 4; out.push({way, old: old / n, fresh: fresh / n, other: other / n}); }
    disposePlace(a); disposePlace(b); r.dispose(); return out;
  });
  for (const m of mix) assert.ok(m.old > .04 && m.fresh > .04 && m.other < .12, JSON.stringify(m));
  await lifecycle(sample, 'seachange', page, faults);
});
