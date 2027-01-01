// Runs ORION in a real browser. Setup and limits are the same as browser.test.mjs:
// skipped without Playwright unless PRAXIS_REQUIRE_BROWSER=1, PRAXIS_SHOTS keeps pictures.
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
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css'};
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 1};
let server, origin, browser, opened = [];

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
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });

async function open(options = {}, before) {
  const context = await browser.newContext({viewport: {width: 1100, height: 720}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(30000);
  if (before) await page.addInitScript(before);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('request', r => { if (!r.url().startsWith(origin)) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/orion-living-face/index.html`);
  return {page, faults};
}
const shot = async (page, name) => { if (process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); await page.screenshot({path: path.join(process.env.PRAXIS_SHOTS, name + '.png')}); } };
const press = (page, name) => page.getByRole('button', {name, exact: true}).click();
const label = (page, text) => page.waitForFunction(t => document.querySelector('#status').textContent === t, text);
// Draws one picture and reads it back before the browser clears it.
const pixels = page => page.evaluate(() => {
  const canvas = document.querySelector('#face'), gl = canvas.getContext('webgl'); orion.face.draw();
  const w = canvas.width, h = canvas.height, all = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, all);
  const at = (x, y) => [...all.slice((Math.round(h * (1 - y)) * w + Math.round(w * x)) * 4).slice(0, 4)];
  let solid = 0, sum = 0; for (let i = 0; i < all.length; i += 4) { if (all[i + 3] > 200) solid++; sum = (sum * 31 + all[i + 1]) % 1e9; }
  let glow = 0; for (let x = .36; x < .48; x += .01) for (let y = .40; y < .52; y += .01) glow = Math.max(glow, at(x, y)[2]);
  return {corner: at(.03, .03)[3], solid: solid / (w * h), glow, sum};
});

test('the face is drawn, and every state can be chosen', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open(); await page.emulateMedia({reducedMotion: 'reduce'});
  const awake = await pixels(page);
  assert.equal(awake.corner, 0); assert.ok(awake.solid > .15 && awake.solid < .6, `covers ${awake.solid}`); assert.ok(awake.glow > 200, `eyes ${awake.glow}`);
  const seen = new Set();
  for (const [name, text] of [['Listening', 'Listening'], ['Thinking', 'Thinking'], ['Working', 'Reading a note'], ['Waiting for you', 'Waiting for you'], ['Asleep', 'Resting'], ['At rest', 'Ready']]) {
    await press(page, name); await label(page, text); seen.add((await pixels(page)).sum);
    if (name === 'Asleep') assert.ok((await pixels(page)).glow < awake.glow - 40, 'the eyes are shut');
  }
  assert.equal(seen.size, 6, 'each state is its own picture');
  const glass = (await pixels(page)).sum; await press(page, 'Starlight'); assert.notEqual((await pixels(page)).sum, glass);
  await shot(page, 'orion-desktop'); assert.deepEqual(faults, []);
});
test('he looks at the pointer, then a typed message is thought about and answered', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open();
  await page.mouse.move(1000, 400); await page.mouse.move(1060, 300);
  await page.waitForFunction(() => orion.face.pose.head[0] > .2);
  await page.locator('#msg').fill('Is <b>this</b> on?'); await label(page, 'Listening'); await page.keyboard.press('Enter');
  await label(page, 'Thinking'); await label(page, 'Talking');
  assert.equal(await page.locator('#chat .ask').innerText(), 'Is <b>this</b> on?');
  await label(page, 'Ready');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#chat i')].filter(i => i.style.opacity !== '1').length), 0);
  assert.deepEqual(faults, []);
});
test('permission is asked, and no means no', {skip, timeout: 60000}, async () => {
  const {page, faults} = await open(); await press(page, 'Waiting for you'); await press(page, 'Don’t allow');
  await label(page, 'Ready'); assert.match(await page.locator('#chat').innerText(), /changed nothing/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'msg'); assert.deepEqual(faults, []);
});
test('Hold still and reduced motion both stop him, even in the middle of a sentence', {skip, timeout: 60000}, async () => {
  const {page} = await open(); await press(page, 'Talking'); await press(page, 'Hold still');
  const time = () => page.evaluate(() => orion.face.time), held = await time(); await page.waitForTimeout(400); assert.equal(await time(), held);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('#chat i')].every(i => i.style.opacity === '1')), true);
  await label(page, 'Ready'); await press(page, 'Hold still'); await page.waitForFunction(t => orion.face.time > t, held);
  const {page: calm} = await open({reducedMotion: 'reduce'}); await calm.waitForTimeout(400);
  assert.equal(await calm.evaluate(() => orion.face.time), 0); assert.equal(await calm.locator('#hold').isVisible(), false);
});
test('the drawing comes back after the browser takes the graphics away', {skip, timeout: 60000}, async () => {
  const {page, faults} = await open({reducedMotion: 'reduce'});
  await page.evaluate(async () => {
    const canvas = document.querySelector('#face'), lost = canvas.getContext('webgl').getExtension('WEBGL_lose_context');
    await new Promise(r => { canvas.addEventListener('webglcontextlost', () => setTimeout(r, 50), {once: true}); lost.loseContext(); });
    await new Promise(r => { canvas.addEventListener('webglcontextrestored', () => setTimeout(r, 50), {once: true}); lost.restoreContext(); });
  });
  assert.ok((await pixels(page)).solid > .15); assert.deepEqual(faults, []);
});
test('nothing spills sideways, and on a phone the face is on the first screen', {skip, timeout: 120000}, async () => {
  for (const width of [320, 390, 844, 1100]) {
    const {page, faults} = await open(width < 600 ? {...phone, viewport: {width, height: 844}} : {viewport: {width, height: 720}});
    for (const name of ['Working', 'Waiting for you', 'At rest']) { await press(page, name); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} ${name}`); }
    if (width === 390) { const box = await page.locator('#stage').boundingBox(); assert.ok(box.y + box.height < 800, `ends at ${box.y + box.height}`); await shot(page, 'orion-phone'); }
    assert.deepEqual(faults, []);
  }
});
test('without WebGL the states and chat work; without JavaScript the words remain', {skip, timeout: 60000}, async () => {
  const {page, faults} = await open({}, () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; });
  assert.match(await page.locator('.sorry').innerText(), /can’t draw/); await press(page, 'Working'); await label(page, 'Reading a note'); assert.deepEqual(faults, []);
  const {page: bare} = await open({javaScriptEnabled: false});
  assert.match(await bare.locator('#chat').innerText(), /raised beds/); assert.equal(await bare.locator('.try').isVisible(), false); assert.equal(await bare.locator('#say').isVisible(), false);
});
