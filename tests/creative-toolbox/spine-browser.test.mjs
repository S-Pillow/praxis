// Runs SPINE in a real browser. Setup and limits are the same as browser.test.mjs:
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
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2'};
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

async function open(options = {}, hash = '') {
  const context = await browser.newContext({viewport: {width: 1280, height: 760}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(30000);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('request', r => { if (!r.url().startsWith(origin)) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/spine-folding-sidebar/index.html${hash}`);
  return {page, faults};
}
const shot = async (page, name) => { if (process.env.PRAXIS_SHOTS) { await page.waitForTimeout(700); fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); await page.screenshot({path: path.join(process.env.PRAXIS_SHOTS, name + '.png')}); } };
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const row = (page, name) => page.locator(`#sidebar [href="#${name}"]:not(.sb-brand)`);
const width = (page, w) => page.waitForFunction(w => Math.abs(document.getElementById('sidebar').offsetWidth - w) < 1, w);

test('SPINE: no icon or bead moves while it folds and unfolds', {skip}, async () => {
  const {page, faults} = await open(); await shot(page, 'spine-open');
  const drift = await page.evaluate(async () => {
    const marks = [...document.querySelectorAll('#sidebar .sb-icon, #sidebar .sb-bead')], at = () => marks.map(m => { const b = m.getBoundingClientRect(); return [b.x, b.y]; }), start = at(), aside = document.getElementById('sidebar'); let worst = 0, widths = new Set();
    for (let turn = 0; turn < 2; turn++) { document.querySelector('.sb-fold').click(); const end = performance.now() + 700; while (performance.now() < end) { await new Promise(requestAnimationFrame); widths.add(Math.round(aside.offsetWidth)); at().forEach((p, i) => { worst = Math.max(worst, Math.abs(p[0] - start[i][0]), Math.abs(p[1] - start[i][1])); }); } }
    return {worst, widths: widths.size, marks: marks.length, end: aside.offsetWidth};
  });
  assert.equal(drift.marks, 13); assert.ok(drift.widths > 3, 'the width is animated'); assert.ok(drift.worst < .5, 'moved ' + drift.worst); assert.equal(drift.end, 264); assert.deepEqual(faults, []);
});
test('SPINE: pages, counts, names on the rail and a pill that follows', {skip}, async () => {
  const {page, faults} = await open(); await page.locator('.sb-fold').click(); await width(page, 64);
  await row(page, 'desert').hover(); const tip = page.locator('.sb-tip'); await page.waitForFunction(() => document.querySelector('.sb-tip').classList.contains('is-on')); assert.equal(await tip.textContent(), 'Desert room, 2 to water'); await shot(page, 'spine-rail');
  await row(page, 'desert').click(); assert.ok(await page.getByRole('heading', {name: 'Desert room'}).isVisible()); assert.equal(await page.locator('main section:visible').count(), 1); assert.equal(await page.locator('#sidebar [aria-current=page]').count(), 1);
  assert.equal(await page.locator('.sb-pill').evaluate(e => e.parentNode.getAttribute('aria-controls')), 'houses'); assert.equal(await page.locator('.sb-tick').evaluate(e => e.parentNode.getAttribute('href')), '#desert');
  await page.getByRole('button', {name: 'Water them both'}).click(); assert.ok(!await row(page, 'desert').evaluate(e => e.classList.contains('has-count')));
  await row(page, 'notes').click(); assert.ok(await row(page, 'notes').locator('.sb-count').isHidden()); assert.equal(await page.locator('.sb-tick').count(), 0);
  await page.goBack(); assert.ok(await page.getByRole('heading', {name: 'Desert room'}).isVisible()); assert.equal(await row(page, 'desert').getAttribute('aria-current'), 'page');
  await page.locator('#light').click(); await page.locator('.sb-fold').click(); await width(page, 264); await page.mouse.move(700, 300); assert.ok(await tip.isHidden()); await shot(page, 'spine-evening'); assert.deepEqual(faults, []);
});
test('SPINE: keyboard', {skip}, async () => {
  const {page, faults} = await open(), at = () => page.evaluate(() => document.activeElement.querySelector('.sb-label')?.textContent);
  await row(page, 'today').focus(); for (const name of ['Notes', 'Houses', 'Palm house']) { await page.keyboard.press('ArrowDown'); assert.equal(await at(), name); }
  await page.keyboard.press('ArrowLeft'); assert.equal(await at(), 'Houses'); await page.keyboard.press('ArrowLeft'); await page.waitForFunction(() => getComputedStyle(document.getElementById('houses')).visibility === 'hidden');
  await page.keyboard.press('ArrowDown'); assert.equal(await at(), 'Climate', 'a closed group is skipped'); await page.keyboard.press('End'); assert.equal(await at(), 'Fold'); await page.keyboard.press('Enter'); await width(page, 64);
  await page.keyboard.press('ArrowUp'); await page.waitForFunction(() => document.querySelector('.sb-tip').classList.contains('is-on')); assert.equal(await page.locator('.sb-tip').textContent(), 'Evening'); await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.sb-tip').classList.contains('is-on')); assert.deepEqual(faults, []);
});
test('SPINE: a bar and a sheet on phones', {skip}, async () => {
  const {page, faults} = await open(phone, '#ferns'), bar = page.locator('#sidebar'), group = page.locator('[aria-controls=houses]'), sheet = page.locator('.sb-sheet'); await shot(page, 'spine-phone');
  const box = await bar.boundingBox(); assert.ok(Math.abs(box.y + box.height - 844) < 1 && box.width === 390); assert.ok(await bar.evaluate(e => e.scrollWidth > e.clientWidth), 'the bar swipes'); assert.ok(await fits(page));
  await group.tap(); assert.equal(await group.getAttribute('aria-expanded'), 'true'); await shot(page, 'spine-phone-sheet'); await sheet.getByRole('link', {name: 'Desert room'}).tap();
  assert.ok(await sheet.isHidden()); assert.ok(await page.getByRole('heading', {name: 'Desert room'}).isVisible()); assert.equal(await page.locator('#houses .sb-child').count(), 3, 'the list is back in its place');
  await group.tap(); await page.touchscreen.tap(200, 300); assert.ok(await sheet.isHidden()); await row(page, 'visitors').tap(); await page.waitForFunction(() => document.getElementById('sidebar').scrollLeft > 50);
  // Turning the phone brings the sidebar back whole.
  await group.tap(); await page.setViewportSize({width: 844, height: 390}); await width(page, 64); await page.waitForFunction(() => { const g = document.getElementById('houses'); return g.querySelectorAll('.sb-child').length === 3 && g.offsetHeight === 102; }); assert.ok(await fits(page)); await page.locator('.sb-fold').click(); await width(page, 264); await shot(page, 'spine-phone-wide'); assert.deepEqual(faults, []);
  const small = await open({...phone, viewport: {width: 320, height: 568}}); assert.ok(await fits(small.page)); await shot(small.page, 'spine-320'); assert.deepEqual(small.faults, []);
});
test('SPINE: reduced motion and no script', {skip}, async () => {
  const {page, faults} = await open({reducedMotion: 'reduce'}); await page.locator('.sb-fold').click(); assert.equal(await page.locator('#sidebar').evaluate(e => e.offsetWidth), 64); await row(page, 'seeds').click(); assert.equal(await page.evaluate(() => document.getAnimations().length), 0); assert.deepEqual(faults, []);
  const plain = await open({javaScriptEnabled: false}); assert.equal(await plain.page.locator('main section:visible').count(), 9); await row(plain.page, 'seeds').click(); assert.match(plain.page.url(), /#seeds$/); assert.ok(await plain.page.locator('.sb-fold').isHidden()); assert.deepEqual(plain.faults, []);
});
