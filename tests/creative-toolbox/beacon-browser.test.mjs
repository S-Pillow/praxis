// Runs BEACON ISLAND in a real browser. Setup and limits are the same as browser.test.mjs:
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
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });

async function open(options = {}) {
  const context = await browser.newContext({viewport: {width: 1100, height: 720}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(30000);
  // Notes the size of every finished picture, and refuses WebGL so that nothing can quietly depend on it.
  await page.addInitScript(() => {
    window.drawn = []; const put = CanvasRenderingContext2D.prototype.putImageData, get = HTMLCanvasElement.prototype.getContext;
    CanvasRenderingContext2D.prototype.putImageData = function (f, ...rest) { put.call(this, f, ...rest); drawn.push(f.width); };
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); };
  });
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('request', r => { if (!r.url().startsWith(origin)) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/beacon-island-diorama/index.html`);
  return {page, faults};
}
// The picture once no new one has been drawn for a while.
const settled = async page => page.evaluate(async () => {
  for (let n = -1; n !== drawn.length || !n;) { n = drawn.length; await new Promise(r => setTimeout(r, 350)); }
  return document.querySelector('canvas').toDataURL();
});
const shot = async (page, name) => { if (process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); await page.screenshot({path: path.join(process.env.PRAXIS_SHOTS, name + '.png')}); } };
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('BEACON ISLAND: three times of day, each with its own picture, then stillness', {skip}, async () => {
  const {page, faults} = await open(), seen = new Set();
  for (const name of ['Day', 'Sunset', 'Night']) {
    const button = page.getByRole('button', {name, exact: true}); await button.click(); seen.add(await settled(page));
    assert.equal(await button.getAttribute('aria-pressed'), 'true'); assert.equal(await page.locator('[aria-pressed=true]').count(), 1); await shot(page, 'beacon-' + name.toLowerCase());
  }
  assert.equal(seen.size, 3); const n = await page.evaluate(() => drawn.length); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => drawn.length), n, 'nothing is drawn while nothing changes'); assert.deepEqual(faults, []);
});
test('BEACON ISLAND: a drag turns it with quick drafts and ends sharp', {skip}, async () => {
  const {page, faults} = await open(), before = await settled(page), sharp = await page.evaluate(() => drawn.at(-1)), box = await page.locator('canvas').boundingBox();
  const x = box.x + box.width * .5, y = box.y + box.height * .5; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 90, y, {steps: 6});
  await page.waitForFunction(s => drawn.at(-1) < s, sharp); await page.mouse.up(); assert.notEqual(await settled(page), before); assert.equal(await page.evaluate(() => drawn.at(-1)), sharp); assert.deepEqual(faults, []);
});
test('BEACON ISLAND: keyboard, full view and the way back', {skip}, async () => {
  const {page, faults} = await open(), start = await settled(page), canvas = page.locator('canvas');
  await canvas.focus(); await page.keyboard.press('Control+ArrowLeft'); assert.equal(await settled(page), start, 'browser shortcuts are left alone'); await page.keyboard.press('ArrowLeft'); const turned = await settled(page); assert.notEqual(turned, start); await page.keyboard.press('ArrowRight'); assert.equal(await settled(page), start);
  await page.getByRole('button', {name: 'Explore in 3D'}).click(); assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Exit 3D view'); const wide = await settled(page); await shot(page, 'beacon-full');
  await page.keyboard.press('+'); const near = await settled(page); assert.notEqual(near, wide); await page.keyboard.press('ArrowUp'); assert.notEqual(await settled(page), near);
  await page.getByRole('button', {name: 'Reset view'}).click(); assert.equal(await settled(page), wide);
  await page.keyboard.press('Escape'); assert.equal(await settled(page), start); assert.match(await page.evaluate(() => document.activeElement.textContent), /Explore in 3D/);
  await page.getByRole('button', {name: 'About'}).click(); assert.ok(await page.getByRole('dialog').isVisible()); await page.keyboard.press('Escape'); assert.ok(await page.getByRole('dialog').isHidden()); assert.deepEqual(faults, []);
});
test('BEACON ISLAND: phones, a small window and no script', {skip}, async () => {
  const {page, faults} = await open(phone), before = await settled(page); assert.ok(await fits(page)); await shot(page, 'beacon-phone');
  // A finger sliding sideways turns the island; the page itself keeps vertical swipes.
  assert.equal(await page.locator('canvas').evaluate(e => getComputedStyle(e).touchAction), 'pan-y');
  await page.locator('canvas').evaluate(e => { const b = e.getBoundingClientRect(), send = (type, x) => e.dispatchEvent(new PointerEvent(type, {pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: b.x + x, clientY: b.y + 150})); e.setPointerCapture = () => {}; send('pointerdown', 120); send('pointermove', 190); send('lostpointercapture', 190); });
  assert.notEqual(await settled(page), before); await page.getByRole('button', {name: 'Explore in 3D'}).click(); await settled(page); assert.ok(await fits(page)); await shot(page, 'beacon-phone-full'); assert.deepEqual(faults, []);
  for (const viewport of [{width: 320, height: 640}, {width: 844, height: 390}]) { const small = await open({viewport}); await settled(small.page); assert.ok(await fits(small.page), viewport.width + ' wide'); await shot(small.page, 'beacon-' + viewport.width); }
  const plain = await open({javaScriptEnabled: false}); assert.ok(await plain.page.getByText('a lighthouse that never sleeps').isVisible()); assert.ok(await plain.page.getByRole('button', {name: 'Explore in 3D'}).isHidden()); assert.deepEqual(plain.faults, []);
});
