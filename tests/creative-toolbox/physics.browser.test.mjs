// Runs the physics samples in a real Chromium. Same setup and limits as browser.test.mjs:
// needs Playwright (or PLAYWRIGHT_DIR), software rendering, no claim about speed or real
// graphics cards. A separate file so the physics branch merges without touching that one.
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
let server, origin, browser, opened = [];
before(async () => {
  if (skip) return;
  server = http.createServer((q, s) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (file.endsWith('favicon.ico')) return s.writeHead(204).end();
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return s.writeHead(404).end();
    s.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done)); origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });

// Frames run only when a test asks, so results do not depend on how fast the machine draws.
// Of several frames asked for at once only the last is drawn (the page's own last one, if it
// stops asking early), and the step ends when that
// picture is finished. Otherwise frames are issued far faster than software can draw them,
// and the pile left by one page holds up the next page, which shares the same drawing process.
const BY_FRAME = () => {
  let skip = false; for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'clear', 'generateMipmap']) { const real = WebGL2RenderingContext.prototype[name]; WebGL2RenderingContext.prototype[name] = function (...a) { if (!skip) real.apply(this, a); }; }
  const finish = () => { const g = document.getElementById('view').getContext('webgl2'); if (g && !g.isContextLost()) g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); };
  let queue = [], id = 0; window.requestAnimationFrame = f => { queue.push([++id, f]); return id; }; window.cancelAnimationFrame = i => { queue = queue.filter(q => q[0] !== i); }; window.framesWaiting = () => queue.length; window.stepFrames = (n, start) => { for (let i = 0; i < n && queue.length; i++) { const run = queue; queue = []; skip = i < n - 1; for (const [, f] of run) f(start + i * 50); if (skip && !queue.length) { skip = false; for (const [, f] of run) f(start + i * 50); break; } } skip = false; finish(); };
};
const NO_WEBGL = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; };
const NO_WASM = () => { WebAssembly.instantiate = () => Promise.reject(new Error('blocked')); };
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}, still = {reducedMotion: 'reduce'};
let clock = 1000;
async function open(sample, {init = BY_FRAME, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 640, height: 640}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(60000); await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/${sample}/index.html`);
  await page.waitForFunction(() => !document.getElementById('status').textContent.startsWith('Loading'), null, {polling: 50}); // timed, because frames are held
  const t = {page, faults};
  t.step = (n = 1) => { const start = clock; clock += n * 50; return page.evaluate(([n, s]) => window.stepFrames(n, s), [n, start]); };
  t.seconds = s => t.step(Math.ceil(s * 20));
  t.waiting = () => page.evaluate(() => window.framesWaiting());
  t.peek = () => page.evaluate(async () => (await import('./scene.mjs')).peek());
  t.status = () => page.textContent('#status');
  t.set = (id, v) => page.locator('#' + id).fill(String(v));
  t.pick = v => page.locator(`input[value=${v}]`).check({force: true});
  t.shot = async name => { const png = await page.screenshot(); if (name && process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), png); } return png; };
  // How many clearly different colors the picture has. A blank or broken canvas has a few.
  t.colors = async () => page.evaluate(async png => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), g = new OffscreenCanvas(64, 64).getContext('2d'); g.drawImage(i, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return s.size; }, (await page.locator('#view').screenshot()).toString('base64'));
  return t;
}
const moved = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const untouched = page => page.evaluate(() => [{key: 'ArrowLeft', altKey: true}, {key: 'ArrowLeft', metaKey: true}, {key: 'Tab'}].map(k => { const e = new KeyboardEvent('keydown', {...k, bubbles: true, cancelable: true}); document.getElementById('view').dispatchEvent(e); return e.defaultPrevented; }));

// What every one of them must survive.
for (const sample of ['heft-rigid-bodies', 'tether-balanced-mobile', 'atrium-walkable-gallery']) test(sample + ': fails kindly, restarts cleanly and fits a phone', {skip}, async () => {
  const t = await open(sample, still), {page} = t; await t.step(2);
  assert.deepEqual(await untouched(page), [false, false, false], 'browser shortcuts still work');
  await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); m.unmount(); });
  assert.ok(await page.locator('#still').isVisible()); assert.ok(await page.locator('#motion').isDisabled()); assert.equal(await t.waiting(), 0, 'no frames after teardown');
  // Two starts at once must leave one running study, not two.
  await page.evaluate(async () => { const m = await import('./scene.mjs'); await Promise.all([m.mount(), m.mount()]); }); await t.step(2); assert.ok(await t.peek()); assert.ok(await page.locator('#view').isVisible());
  await page.click('#motion'); await t.step(4); assert.equal(await page.evaluate(() => window.framesWaiting()) <= 1, true, 'one loop'); assert.deepEqual(t.faults, []);
  await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForFunction(() => /context was lost/.test(document.getElementById('status').textContent), null, {polling: 50}); assert.ok(await page.locator('#motion').isDisabled());
  for (const init of [NO_WEBGL, NO_WASM]) { const none = await open(sample, {init}); assert.ok(await none.page.locator('#still').isVisible(), 'drawing shown'); assert.match(await none.status(), /could not start/); assert.ok(await none.page.locator('#motion').isDisabled()); }
  const small = await open(sample, phone); await small.seconds(.5); assert.ok(await small.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
  assert.ok(await small.page.evaluate(() => [...document.querySelectorAll('footer button, footer select')].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 40; })), 'controls reachable'); await small.shot(sample + '-phone'); assert.deepEqual(small.faults, []);
});

test('HEFT: drag, push, tilt, kick and gravity, and it rests when nothing moves', {skip}, async () => {
  const t = await open('heft-rigid-bodies'), {page} = t; await t.seconds(12); assert.equal((await t.peek()).resting, true); await t.step(2); assert.equal(await t.waiting(), 0, 'no frames at rest'); assert.ok(await t.colors() > 25, 'a real picture'); await t.shot('heft');
  let was = await t.peek(); const box = await page.locator('#view').boundingBox();
  // Find the wooden E on screen by trying points along the row of letters.
  let held = ''; for (let x = .28; x < .5 && !/wood E/.test(held); x += .02) { await page.mouse.move(box.x + box.width * x, box.y + box.height * .5); await page.mouse.down(); held = await t.status(); if (!/wood E/.test(held)) { await page.mouse.up(); await t.step(1); } }
  assert.match(held, /wood E/); await page.mouse.move(box.x + box.width * .45, box.y + box.height * .25, {steps: 4}); await t.seconds(1.5); assert.ok((await t.peek()).at[1].y > 1.8, 'lifted'); await t.shot('heft-lift'); await page.mouse.up(); await t.seconds(4); assert.ok((await t.peek()).at[1].y < 1.6, 'dropped');
  await page.click('#reset'); await t.seconds(8); was = await t.peek();
  await page.click('#next'); assert.match(await t.status(), /Chosen: steel H/); await page.focus('#view'); await page.keyboard.press('n'); assert.match(await t.status(), /Chosen: wood E/); await page.keyboard.press('ArrowDown'); await t.seconds(3); assert.ok(moved(was.at[1], (await t.peek()).at[1]) > .1, 'keys push');
  await page.click('#reset'); await t.seconds(8); await t.set('tilt', 18); await t.seconds(5); const tipped = await t.peek(); assert.ok(tipped.at[6].x > 3, 'ice slides'); assert.ok(Math.abs(tipped.at[0].x + 3.75) < .3, 'steel holds'); assert.equal(await page.getAttribute('#tilt', 'aria-valuetext'), '18 degrees right');
  await page.click('#kick'); await t.seconds(.4); assert.ok((await t.peek()).at[0].y > 1.5, 'kick lifts everything');
  await page.click('#drop'); await t.seconds(.1); assert.ok((await t.peek()).at[8].y > 8, 'dropped from above');
  await t.pick('none'); await t.seconds(4); assert.ok((await t.peek()).at.some(p => p.y > 3), 'floating');
  await page.click('#motion'); await t.step(2); const held2 = await t.peek(); await t.step(3); assert.deepEqual((await t.peek()).at, held2.at, 'paused'); assert.equal(await t.waiting(), 0); assert.deepEqual(t.faults, []);
  const calm = await open('heft-rigid-bodies', still); await calm.step(2); assert.equal(await calm.page.textContent('#motion'), 'Play'); assert.match(await calm.status(), /reduced motion/); assert.equal(await calm.waiting(), 0);
  const before = await calm.peek(); await calm.set('tilt', 18); await calm.step(1); assert.ok((await calm.peek()).at[6].x > before.at[6].x + 2, 'a change jumps to its result'); assert.equal(await calm.waiting(), 0);
  // A live change to reduced motion stops play.
  const live = await open('heft-rigid-bodies'); await live.step(3); await live.page.emulateMedia({reducedMotion: 'reduce'}); await live.page.waitForFunction(() => document.getElementById('motion').textContent === 'Play', null, {polling: 100});
});

test('TETHER: weigh, rebalance, cut, push and drag', {skip}, async () => {
  const t = await open('tether-balanced-mobile'), {page} = t; await t.set('wind', 0); await t.seconds(4); assert.ok(await t.colors() > 12, 'a real picture'); await t.shot('tether'); assert.ok(Math.abs((await t.peek()).tilt['top rod']) < .03, 'level');
  await t.set('weight', 130); await t.seconds(14); assert.equal(await page.textContent('#grams'), '1950 g'); const lean = (await t.peek()).tilt['top rod']; assert.ok(lean < -.3, 'leans: ' + lean); await t.shot('tether-lean');
  await page.click('#balance'); await t.seconds(3); assert.ok(Math.abs((await t.peek()).tilt['top rod']) < .03, 'level again'); assert.equal(await page.textContent('#grams'), '1950 g', 'keeps the weight');
  await page.selectOption('#shape', 'Yellow disc'); await page.click('#cut'); await t.seconds(3); const cut = await t.peek(); assert.ok(!cut.held.includes('Yellow disc')); assert.ok(cut.at['Yellow disc'].y < 1); assert.ok(await page.locator('#cut').isDisabled()); assert.match(await t.status(), /cut loose/);
  await page.click('#reset'); await t.seconds(1); assert.equal((await t.peek()).held.length, 9); assert.equal(await page.inputValue('#wind'), '25');
  await t.set('wind', 0); await page.selectOption('#shape', 'Blue disc'); await t.seconds(1); let was = await t.peek(); await page.focus('#view'); await page.keyboard.press('ArrowRight'); await t.seconds(.5); assert.ok(moved(was.at['Blue disc'], (await t.peek()).at['Blue disc']) > .1, 'keys push');
  await page.click('#reset'); await t.set('wind', 0); await t.seconds(.2); const box = await page.locator('#view').boundingBox(); let name = '';
  for (let y = .2; y < .6 && !/Red leaf/.test(name); y += .04) for (let x = .2; x < .4 && !/Red leaf/.test(name); x += .02) { await page.mouse.move(box.x + box.width * x, box.y + box.height * y); await page.mouse.down(); if (await page.locator('#view.holding').count()) name = await t.status(); if (!/Red leaf/.test(name)) await page.mouse.up(); }
  assert.match(name, /Red leaf/); was = await t.peek(); await page.mouse.move(box.x + box.width * .4, box.y + box.height * .6, {steps: 4}); await t.seconds(1); assert.ok(moved(was.at['Red leaf'], (await t.peek()).at['Red leaf']) > .4, 'drag'); await page.mouse.up(); assert.deepEqual(t.faults, []);
  const calm = await open('tether-balanced-mobile', still); await calm.step(2); assert.equal(await calm.waiting(), 0); await calm.set('weight', 130); await calm.step(1); const jumped = (await calm.peek()).tilt['top rod']; assert.ok(Math.abs(jumped + .549) < .01, `jumps to the angle the sums give: ${jumped}`); assert.equal(await calm.waiting(), 0); assert.equal(await calm.page.inputValue('#wind'), '25');
});

test('ATRIUM: be led, tap, walk by key, look round and close doors', {skip}, async () => {
  const t = await open('atrium-walkable-gallery'), {page} = t; await t.seconds(1); assert.ok(await t.colors() > 25, 'a real picture'); await t.shot('atrium');
  // The bounced light: even under an open white sky, dark under a lid, tinted beside a red wall.
  const lit = await page.evaluate(async () => {
    const T = await import('three'), {bakeRoom} = await import('./light.mjs'), sun = {toward: new T.Vector3(0, 1, .01), color: [0, 0, 0]}, size = {min: [-1, 0, -1], max: [1, 2, 1]}, big = {x: 0, z: 0, w: 60, d: 60};
    const read = boxes => { const r = bakeRoom({boxes, sun, sky: () => [1, 1, 1], size, bounce: [1, 1, 1]}), {data, width: w, height: h} = r.uniforms.roomLight.value.image, ny = h / 6, at = f => [0, 1, 2].map(c => T.DataUtils.fromHalfFloat(data[(Math.floor(w / 2) + w * (Math.floor(ny / 2) + f * ny + h * 2)) * 4 + c])); r.dispose(); return [0, 1, 2, 3, 4, 5].map(at); };
    return {open: read([]), lid: read([{...big, from: 3, to: 4, albedo: [0, 0, 0]}]), red: read([{x: 2, z: 0, w: 1, d: 60, from: -30, to: 30, albedo: [.8, .05, .05]}])};
  });
  for (const side of lit.open) for (const v of side) assert.ok(Math.abs(v - Math.PI) < .12, 'open sky: ' + v);
  assert.ok(lit.lid[2][0] < .5 && lit.lid[3][0] > 3, 'a lid shades what faces up only'); assert.ok(lit.red[0][0] > lit.red[0][1] * 3 && Math.abs(lit.red[1][0] - lit.red[1][1]) < .3, 'a red wall tints what faces it');
  const arrive = async (limit = 40) => { for (let i = 0; i < limit; i++) { await t.seconds(1); if (!(await t.peek()).walking) return; } assert.fail('never arrived'); };
  const go = name => page.click(`#works button:text-is("${name}")`);
  await go('Almost a door'); assert.match(await t.status(), /Walking to/); await t.step(1); assert.ok((await t.peek()).trail > 5, 'route shown'); await arrive(); await t.seconds(2); let now = await t.peek(); assert.ok(Math.abs(now.you.y - .6) < .05, 'up on the terrace'); assert.equal(await page.textContent('#title'), 'Almost a door'); await t.shot('atrium-arrived');
  await page.focus('#view'); const hold = async (key, s) => { await page.keyboard.down(key); await t.seconds(s); await page.keyboard.up(key); }; await hold('ArrowRight', 1); assert.ok(Math.abs((await t.peek()).yaw - now.yaw) > 1, 'turns'); now = await t.peek(); await hold('ArrowUp', 1); assert.ok(moved(now.you, (await t.peek()).you) > .5, 'walks');
  const box = await page.locator('#view').boundingBox(); now = await t.peek(); await page.mouse.move(box.x + 300, box.y + 150); await page.mouse.down(); await page.mouse.move(box.x + 420, box.y + 160, {steps: 3}); await page.mouse.up(); assert.ok(Math.abs((await t.peek()).yaw - now.yaw) > .05, 'drag looks round'); assert.equal((await t.peek()).walking, false, 'a drag is not a tap');
  await t.pick('above'); await t.step(1); await page.click('#floor'); await t.step(1); await t.shot('atrium-above'); assert.equal(await page.getAttribute('#floor', 'aria-pressed'), 'true');
  await page.mouse.click(box.x + box.width * .55, box.y + box.height * .62); assert.ok((await t.peek()).walking, 'tap the floor to walk'); await arrive();
  now = await t.peek(); await page.focus('#view'); await hold('ArrowLeft', .5); assert.ok((await t.peek()).you.x < now.you.x - .3, 'from above, left is left');
  // Doors: closing one mid-walk sends you round; closing both stops you.
  await go('Tide table'); await t.seconds(.5); await page.click('#north'); assert.match(await t.status(), /Walking to/); assert.ok((await t.peek()).walking); await arrive(); assert.ok((await t.peek()).you.x < -2);
  await page.click('#south'); assert.match(await t.status(), /Both doors are closed/); const sides = (await t.peek()).people.map(p => p.x > -2); await t.seconds(8); assert.deepEqual((await t.peek()).people.map(p => p.x > -2), sides, 'nobody crosses');
  await go('Patience'); assert.match(await t.status(), /No way through to Patience/); assert.equal((await t.peek()).walking, false); await page.click('#north'); await go('Patience'); assert.ok((await t.peek()).walking); await page.click('#motion'); await t.step(2); assert.equal(await t.waiting(), 0, 'paused'); assert.deepEqual(t.faults, []);
  const calm = await open('atrium-walkable-gallery', still); await calm.step(2); assert.equal(await calm.waiting(), 0, 'still'); const people = (await calm.peek()).people;
  await calm.page.click('#works button:text-is("Noon, twice")'); await calm.step(1); now = await calm.peek(); assert.ok(Math.hypot(now.you.x - 5.2, now.you.z - .3) < .9, 'taken straight there'); assert.equal(await calm.page.textContent('#title'), 'Noon, twice'); assert.equal(await calm.waiting(), 0);
  await calm.page.focus('#view'); await calm.page.keyboard.down('ArrowDown'); await calm.seconds(.5); await calm.page.keyboard.up('ArrowDown'); await calm.step(2); assert.ok(moved(now.you, (await calm.peek()).you) > .2, 'keys still walk'); assert.deepEqual((await calm.peek()).people, people, 'visitors stay still'); assert.equal(await calm.waiting(), 0);
});
