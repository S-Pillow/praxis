// Runs ADIT in a real browser. Setup and limits are the same as browser.test.mjs:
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

// Half the pixels each way: software drawing takes seconds per frame on GitHub.
async function open({init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 900, height: 600}, deviceScaleFactor: .5, ...options}), page = await context.newPage(), faults = [];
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
  await page.goto(`${origin}/catalog/examples/template-adit-descent/index.html`); if (options.javaScriptEnabled !== false) await page.addStyleTag({content: 'html { scroll-behavior: auto !important }'});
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
// A software-rendered browser sometimes stalls while taking a picture. One more try; what the picture must show stays the same.
const shot = async (page, name) => { const png = await page.screenshot({timeout: 30000}).catch(() => page.screenshot({timeout: 60000})); if (process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), png); } return png.toString('base64'); };
// How much of the picture differs between two views, leaving out the words on the left and the gauge.
const changed = (a, b) => judge.evaluate(async ([a, b]) => {
  const read = async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(i.width * .6, i.height * .15, i.width * .18, i.height * .8).data; };
  const p = await read(a), q = await read(b); let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 24) n++; return n / (p.length / 4);
}, [a, b]);

test('ADIT: each section shows its own place, the gauge agrees, and drawing stops', {skip}, async () => {
  const {page, faults} = await open(); await page.waitForSelector('.live'); let last = null;
  for (const [id, depth, link] of [['top', '0', 'The hill'], ['seam', '12', 'The seam'], ['hall', '33', 'The hall'], ['lake', '52', 'The lake']]) {
    await go(page, id); await page.waitForFunction(d => document.getElementById('depth').textContent === d, depth); await rest(page); assert.equal(await page.textContent('#gauge [aria-current]'), link);
    const now = await shot(page, 'adit-' + id); if (last) assert.ok(await changed(last, now) > .3, id + ' looks different from the stop before'); last = now;
  }
  await page.evaluate(() => document.getElementById('visit').scrollIntoView()); await page.waitForSelector('.arrived'); await rest(page); const n = await page.evaluate(() => frames_);
  await page.mouse.move(300, 300); await page.mouse.wheel(0, 60); await page.waitForTimeout(500); assert.equal(await page.evaluate(() => frames_), n, 'nothing is drawn behind the visitor information');
  assert.equal(await page.locator('#gauge').evaluate(e => getComputedStyle(e).visibility), 'hidden'); await shot(page, 'adit-visit'); assert.deepEqual(faults, []);
});
test('ADIT: the pointer looks around, links move, and the keyboard reaches everything', {skip}, async () => {
  const {page, faults} = await open(); await page.waitForSelector('.live'); 
  await page.keyboard.press('Tab'); await page.waitForFunction(() => document.activeElement.className === 'skip'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => Math.abs(document.getElementById('visit').getBoundingClientRect().top) < 5); // the skip link goes to times and prices
  await go(page, 'hall'); await page.waitForFunction(() => document.getElementById('depth').textContent === '33'); await rest(page); const a = await shot(page);
  await page.mouse.move(20, 20); await rest(page); assert.ok(await changed(a, await shot(page)) > .02, 'the view turns a little');
  await go(page, 'top'); await page.waitForFunction(() => document.getElementById('depth').textContent === '0'); await page.getByRole('link', {name: 'The lake'}).click(); await page.waitForFunction(() => document.querySelector('#gauge [aria-current]').textContent === 'The lake'); assert.deepEqual(faults, []);
});
test('ADIT: reduced motion changes place without traveling', {skip}, async () => {
  const {page, faults} = await open({reducedMotion: 'reduce'}); await page.waitForSelector('.live'); await rest(page); const n = await page.evaluate(() => frames_);
  await go(page, 'hall'); await page.waitForFunction(() => document.getElementById('depth').textContent === '33'); await rest(page); assert.ok(await page.evaluate(() => frames_) - n <= 3, 'one picture, not a journey'); await page.mouse.move(20, 20); const m = await page.evaluate(() => frames_); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => frames_), m); assert.deepEqual(faults, []);
});
test('ADIT: teardown and restart, lost graphics, no WebGL, no script, and a phone', {skip}, async () => {
  const {page, faults} = await open(); await page.waitForSelector('.live'); await rest(page);
  await page.evaluate(async () => { const m = await import('./page.mjs'); m.unmount(); m.unmount(); }); assert.equal(await page.locator('#view').evaluate(e => getComputedStyle(e).visibility), 'hidden');
  await page.evaluate(async () => (await import('./page.mjs')).mount()); await rest(page); assert.ok(await page.locator('html').evaluate(e => e.classList.contains('live')));
  await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForFunction(() => !document.documentElement.classList.contains('live')); await go(page, 'hall'); await page.waitForFunction(() => document.querySelector('#gauge [aria-current]').textContent === 'The hall'); assert.deepEqual(faults, []);
  const bare = await open({init: () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; }});
  assert.equal(await bare.page.locator('#view').evaluate(e => getComputedStyle(e).visibility), 'hidden'); assert.ok(await bare.page.getByRole('heading', {name: 'The lake'}).isVisible()); assert.ok(!bare.faults.some(f => f.startsWith('error:'))); await shot(bare.page, 'adit-no-webgl');
  const plain = await open({javaScriptEnabled: false}); assert.ok(await plain.page.getByText('Walk to the lake').isVisible()); assert.ok(await plain.page.locator('#gauge p').isHidden()); assert.deepEqual(plain.faults, []);
  const hand = await open(phone); await hand.page.waitForSelector('.live'); await go(hand.page, 'lake'); await rest(hand.page); assert.ok(await hand.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(hand.page, 'adit-phone'); assert.deepEqual(hand.faults, []);
});
