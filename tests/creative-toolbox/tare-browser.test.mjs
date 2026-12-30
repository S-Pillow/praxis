// Runs TARE in a real Chromium. Setup and limits are the same as browser.test.mjs:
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

async function open({init, wait = true, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 900, height: 760}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(60000);
  await page.addInitScript(() => { const real = window.requestAnimationFrame.bind(window); window.asked = 0; window.requestAnimationFrame = f => { window.asked++; return real(f); }; });
  if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/tare-model-weight/index.html`); if (wait) await ready(page);
  return {page, faults};
}
// The save button is off while a lighter version is being worked out.
async function ready(page) { await page.waitForFunction(() => !document.getElementById('save').disabled && !document.getElementById('status').textContent); await page.waitForTimeout(150); }
const act = async (page, f) => { await f(); await ready(page); };
const shot = async (page, name) => { const png = await page.locator('#stage').screenshot(); if (name && process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), await page.screenshot({fullPage: true})); } return png.toString('base64'); };
const changed = (a, b) => judge.evaluate(async ([a, b]) => {
  const read = async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
  const [p, q] = [await read(a), await read(b)]; if (p.length !== q.length) return 1;
  let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 48) n++;
  return n / (p.length / 4);
}, [a, b]);
const numbers = async page => { const t = await page.textContent('#facts'), [a, b] = t.match(/Triangles: ([\d,]+) to ([\d,]+)/).slice(1).map(v => Number(v.replaceAll(',', ''))); const kb = async id => { const [, v, u] = (await page.textContent(id + ' strong')).match(/([\d.]+) (KB|MB)/); return v * (u === 'MB' ? 1000 : 1); }; return {a, b, before: await kb('#barBefore'), after: await kb('#barAfter')}; };
const save = async page => { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#save')]); return {name: d.suggestedFilename(), bytes: fs.readFileSync(await d.path())}; };

test('TARE: the jar gets far lighter and still looks the same', {skip}, async () => {
  const {page, faults} = await open(), n = await numbers(page); await shot(page, 'tare');
  assert.ok(n.before > 5000 && n.after < n.before / 10, JSON.stringify(n)); assert.ok(n.b < n.a / 3);
  const hide = () => page.evaluate(() => { for (const id of ['split', 'leftName', 'rightName']) document.getElementById(id).style.visibility = 'hidden'; });
  await hide(); await page.locator('#split').evaluate(e => e.style.visibility = 'visible'); await page.focus('#split');
  await page.keyboard.press('Home'); await page.waitForTimeout(400); await hide(); const lighter = await shot(page);
  await page.locator('#split').evaluate(e => e.style.visibility = 'visible'); await page.focus('#split'); await page.keyboard.press('End'); await page.waitForTimeout(400); await hide(); const original = await shot(page);
  assert.ok(await changed(original, lighter) < .01, 'original and lighter version look alike');
  const asked = await page.evaluate(() => window.asked); await page.waitForTimeout(500); assert.equal(await page.evaluate(() => window.asked), asked, 'nothing moves by itself');
  assert.deepEqual(faults, []);
});
test('TARE: controls, saving and opening your own file', {skip}, async () => {
  const {page, faults} = await open(), first = await numbers(page), start = await shot(page);
  await act(page, () => page.locator('#pixels').fill('20')); const small = await numbers(page); assert.ok(small.b < first.b && small.after < first.after);
  await page.check('#real'); await page.waitForTimeout(300); const tiny = await shot(page); assert.ok(await changed(start, tiny) > .03, 'shown at its real size'); await page.uncheck('#real');
  await page.check('#lines'); await page.waitForTimeout(300); assert.ok(await changed(start, await shot(page, 'tare-triangles')) > .02, 'triangles are drawn'); await page.uncheck('#lines');
  await act(page, () => page.selectOption('#texture', '2048')); assert.ok((await numbers(page)).after > small.after, 'a larger picture weighs more');
  await act(page, () => page.uncheck('#pack')); const loose = await numbers(page); assert.ok(loose.after > small.after);
  await act(page, () => page.selectOption('#object', 'lamp')); const lamp = await numbers(page); assert.equal(lamp.a, 31360); assert.ok(lamp.after < lamp.before);
  const file = await save(page); assert.equal(file.name, 'lamp-lighter.glb'); assert.equal(file.bytes.toString('latin1', 0, 4), 'glTF'); assert.equal(file.bytes.readUInt32LE(8), file.bytes.length);
  await act(page, () => page.setInputFiles('#file', {name: 'my lamp.glb', mimeType: 'model/gltf-binary', buffer: file.bytes})); assert.equal((await numbers(page)).a, lamp.b); assert.equal(await page.$eval('#object', e => e.selectedOptions[0].textContent), 'my lamp.glb');
  assert.equal(await page.evaluate(() => 'x' in window), false);
  await page.setInputFiles('#file', {name: '<img src=x onerror=x=1>.glb', mimeType: '', buffer: Buffer.from('not a model, just some text')}); await page.waitForFunction(() => /./.test(document.getElementById('status').textContent) && !/Opening/.test(document.getElementById('status').textContent)); assert.ok(await page.isDisabled('#save'), 'a bad file cannot be saved');
  await act(page, () => page.click('#reset')); assert.deepEqual(await numbers(page), first); assert.ok(await changed(start, await shot(page)) < .001, 'start over returns to the first view');
  assert.deepEqual(faults, []);
});
test('TARE: a dragged slider only shows its last answer', {skip}, async () => {
  const {page, faults} = await open(); await page.evaluate(async () => { const s = document.getElementById('pixels'); for (const v of [90, 70, 50, 30, 10]) { s.value = v; s.dispatchEvent(new Event('input', {bubbles: true})); await new Promise(f => setTimeout(f, 190)); } }); await ready(page);
  const quick = await numbers(page); await act(page, () => page.click('#reset')); await act(page, () => page.locator('#pixels').fill('10')); assert.deepEqual(await numbers(page), quick); assert.deepEqual(faults, []);
});
test('TARE: keyboard, pointer, phone, unmount and missing graphics', {skip}, async () => {
  const {page, faults} = await open(), start = await shot(page);
  await page.focus('#view'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(300); const turned = await shot(page); assert.ok(await changed(start, turned) > .01);
  const alt = await page.evaluate(() => ['#view', '#split'].map(s => { const e = new KeyboardEvent('keydown', {key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true}); document.querySelector(s).dispatchEvent(e); return e.defaultPrevented; })); assert.deepEqual(alt, [false, false], 'browser shortcuts still work');
  const box = await page.locator('#split').boundingBox(); await page.mouse.move(box.x + 22, box.y + 50); await page.mouse.down(); await page.mouse.move(200, box.y + 50); await page.mouse.up(); assert.ok(Number(await page.getAttribute('#split', 'aria-valuenow')) < 30);
  const life = await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); const off = document.getElementById('view').hidden; m.mount(); m.unmount(); m.mount(); return off; }); assert.equal(life, true); await ready(page);
  await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForFunction(() => /context was lost/.test(document.getElementById('status').textContent)); assert.ok(await page.isDisabled('#save'));
  assert.deepEqual(faults, []);
  const phone = await open({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 1}); assert.ok(await phone.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await shot(phone.page, 'tare-phone'); assert.deepEqual(phone.faults, []);
  const flat = await open({wait: false, init: () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : real.call(this, kind, ...more); }; }}); await flat.page.waitForFunction(() => /drawing is shown/.test(document.getElementById('status').textContent)); assert.ok(await flat.page.isVisible('#still'));
});
