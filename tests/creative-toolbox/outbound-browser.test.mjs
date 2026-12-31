// Runs OUTBOUND in a real browser. Setup and limits are the same as browser.test.mjs:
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
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css'};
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

async function open({init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 900, height: 600}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(60000);
  // Counts drawn frames, and lets a test wait until drawing has stopped.
  await page.addInitScript(() => {
    const real = requestAnimationFrame, get = HTMLCanvasElement.prototype.getContext, seen = new Set(), pixel = new Uint8Array(4); window.frames_ = 0; window.waiting_ = 0;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { const found = get.call(this, kind, ...rest); if (found && /webgl/.test(kind)) seen.add(found); return found; };
    // Reading a pixel waits until the frame is drawn. Otherwise slow software drawing piles up, and the next picture waits behind it.
    window.requestAnimationFrame = f => { waiting_++; return real(t => { waiting_--; frames_++; f(t); for (const gl of seen) if (!gl.isContextLost()) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); }); };
  }); if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/outbound-star-flight/index.html`); if (options.javaScriptEnabled !== false) await page.addStyleTag({content: 'html { scroll-behavior: auto !important }'});
  return {page, faults};
}
// Waits inside the page: waitForFunction takes an async check's unfinished promise for a yes, and so waits for nothing.
// The limit is in frames: a move takes under 200, however slow the machine, while a page that never stops passes any limit.
const rest = page => page.evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), start = frames_;
  for (let n = -1; waiting_ || n !== frames_; await wait(400)) { if (frames_ - start > 600) throw new Error('still drawing after 600 frames'); n = waiting_ ? -1 : frames_; }
});
// Ends once the page has heard about the scroll. A busy browser tells it late, and until then nothing is waiting to be drawn.
const go = (page, id) => page.evaluate(async id => { const y = scrollY, heard = new Promise(done => addEventListener('scroll', done, {once: true})); document.getElementById(id).scrollIntoView({block: 'center'}); if (scrollY !== y) await heard; }, id);
const shot = async (page, name) => { const png = await page.screenshot({timeout: 60000}); if (process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), png); } return png.toString('base64'); };
// How much of the picture differs between two views, leaving out the words on the left and the button and distance.
const changed = (a, b) => judge.evaluate(async ([a, b]) => {
  const read = async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(i.width * .5, i.height * .1, i.width * .45, i.height * .7).data; };
  const p = await read(a), q = await read(b); let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 24) n++; return n / (p.length / 4);
}, [a, b]);

const near = (page, low, high) => page.waitForFunction(([low, high]) => { const n = +document.querySelector('#dial b').textContent.replace(/\D/g, ''); return n >= low && n <= high; }, [low, high]);

test('OUTBOUND: each section shows its own view, the distance agrees, and drawing stops', {skip}, async () => {
  const {page, faults} = await open(); await page.waitForSelector('.live'); let last = null;
  for (const [id, low, high] of [['sky', 0, 0], ['pattern', 0, 0], ['side', 1500, 3000], ['galaxy', 1e5, 3e5], ['home', 0, 0]]) {
    await go(page, id); await near(page, low, high); await rest(page); const now = await shot(page, 'outbound-' + id); if (last) assert.ok(await changed(last, now) > .004, id + ' looks different from the stop before'); last = now;
    const shown = await page.$$eval('#names span', all => all.filter(e => +e.style.opacity > .5).map(e => e.firstChild.textContent)); assert.deepEqual(shown, {sky: [], home: [], galaxy: ['Home'], pattern: ['Betelgeuse', 'Bellatrix', 'Rigel', 'Saiph'], side: ['Betelgeuse', 'Bellatrix', 'Alnilam', 'Rigel', 'Saiph', 'Home']}[id]);
  }
  assert.deepEqual(faults, []);
});
test('OUTBOUND: the button flies, stops and gives way to your own scrolling', {skip}, async () => {
  const {page, faults} = await open(); await page.waitForSelector('.live'); await rest(page); const fly = page.locator('#fly');
  await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement.id), 'fly'); await page.keyboard.press('Enter'); await page.waitForFunction(() => scrollY > 60); assert.equal(await fly.textContent(), 'Stop here');
  await fly.click(); assert.equal(await fly.textContent(), 'Fly for me'); const y = await page.evaluate(() => scrollY); await rest(page); assert.equal(await page.evaluate(() => scrollY), y);
  await fly.click(); await page.waitForFunction(y => scrollY > y + 20, y); await page.mouse.move(450, 200); await page.mouse.wheel(0, 40); await page.waitForFunction(() => document.getElementById('fly').textContent === 'Fly for me'); assert.deepEqual(faults, []);
});
test('OUTBOUND: reduced motion changes view without traveling', {skip}, async () => {
  const {page, faults} = await open({reducedMotion: 'reduce'}); await page.waitForSelector('.live'); await rest(page); assert.ok(await page.locator('#fly').isHidden()); const n = await page.evaluate(() => frames_);
  await go(page, 'galaxy'); await near(page, 1e5, 3e5); await rest(page); assert.ok(await page.evaluate(() => frames_) - n <= 3, 'one picture, not a journey'); const m = await page.evaluate(() => frames_); await page.mouse.move(20, 20); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => frames_), m); assert.deepEqual(faults, []);
});
test('OUTBOUND: teardown and restart, lost and returned graphics', {skip}, async () => {
  const {page, faults} = await open(); await page.waitForSelector('.live'); await rest(page);
  await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); m.unmount(); }); assert.equal(await page.locator('#view').evaluate(e => getComputedStyle(e).visibility), 'hidden'); assert.equal(await page.locator('#names span').count(), 0);
  await page.evaluate(async () => (await import('./scene.mjs')).mount()); await page.waitForSelector('.live'); await rest(page); assert.equal(await page.locator('#names span').count(), 6);
  await page.evaluate(() => { window.ext_ = document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context'); ext_.loseContext(); }); await page.waitForFunction(() => !document.documentElement.classList.contains('live')); assert.ok(await page.locator('#bar').isHidden());
  await page.evaluate(() => ext_.restoreContext()); await page.waitForSelector('.live'); await go(page, 'galaxy'); await near(page, 1e5, 3e5); await rest(page); assert.deepEqual(faults, []);
});
test('OUTBOUND: no WebGL, no script, and a phone', {skip}, async () => {
  const bare = await open({init: () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; }});
  assert.equal(await bare.page.locator('#view').evaluate(e => getComputedStyle(e).visibility), 'hidden'); assert.ok(await bare.page.locator('#bar').isHidden()); assert.ok(await bare.page.getByRole('heading', {name: 'There is no Orion'}).isVisible()); assert.ok(!bare.faults.some(f => f.startsWith('error:'))); await shot(bare.page, 'outbound-no-webgl');
  const plain = await open({javaScriptEnabled: false}); assert.ok(await plain.page.getByText('You know better now').isVisible()); assert.ok(await plain.page.locator('#bar').isHidden()); assert.deepEqual(plain.faults, []);
  const hand = await open(phone); await hand.page.waitForSelector('.live');
  for (const id of ['side', 'galaxy']) { await go(hand.page, id); await rest(hand.page); assert.ok(await hand.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(hand.page, 'outbound-phone-' + id); }
  assert.ok(await hand.page.evaluate(() => [...document.querySelectorAll('#names span')].filter(e => +e.style.opacity > .5).every(e => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }))); assert.deepEqual(hand.faults, []);
});
