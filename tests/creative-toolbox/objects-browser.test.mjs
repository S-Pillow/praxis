// Runs FILAMENT and TRACE in a real Chromium. Setup and limits are the same as browser.test.mjs:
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
const LAMP = 'filament-procedural-lamp/index.html', TRACE = 'trace-reference-object/index.html', phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 1};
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

async function open(sample, {init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 1000, height: 700}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(60000);
  // Count frames the page asks for, so "nothing moves by itself" can be checked directly.
  await page.addInitScript(() => { const real = window.requestAnimationFrame.bind(window); window.asked = 0; window.requestAnimationFrame = f => { window.asked++; return real(f); }; });
  if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/${sample}`); await rest(page);
  return {page, faults, close: () => context.close()};
}
// Wait until the page has stopped asking for frames.
async function rest(page) { let last = -1; for (let i = 0; i < 100; i++) { await page.waitForTimeout(150); const now = await page.evaluate(() => window.asked); if (now === last) return; last = now; } throw new Error('page never came to rest'); }
const shot = async (page, selector, name) => {
  const png = await page.locator(selector).screenshot();
  if (name && process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), png); }
  return png.toString('base64');
};
const changed = (a, b) => judge.evaluate(async ([a, b]) => {
  const read = async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(2, 2, i.width - 4, i.height - 4); };
  const [p, q] = [await read(a), await read(b)]; if (p.width !== q.width || p.height !== q.height) return 1;
  let n = 0; for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 24) n++;
  return n / (p.data.length / 4);
}, [a, b]);
const set = async (page, id, value) => { await page.locator('#' + id).fill(String(value)); await rest(page); };
const pick = async (page, value) => { await page.locator(`input[value="${value}"]`).check({force: true}); await rest(page); };
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const NO_WEBGL = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : real.call(this, kind, ...more); }; };
const saved = async (page, button) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]); return {name: d.suggestedFilename(), bytes: fs.readFileSync(await d.path())}; };
const glb = bytes => { assert.equal(bytes.toString('latin1', 0, 4), 'glTF'); assert.equal(bytes.readUInt32LE(8), bytes.length); return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))); };
const lose = page => page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
const shortcut = (page, selector) => page.evaluate(s => { const e = new KeyboardEvent('keydown', {key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true}); document.querySelector(s).dispatchEvent(e); return e.defaultPrevented; }, selector);

test('FILAMENT: every control changes the lamp, and nothing moves by itself', {skip}, async () => {
  const {page, faults, close} = await open(LAMP), picture = name => shot(page, '#view', name), first = await picture('filament');
  assert.equal(await page.textContent('#verdict'), 'It would stand');
  let last = first; const answers = async (name, act, least = .003) => { await act(); await rest(page); const now = await picture(); assert.ok(await changed(last, now) > least, name); last = now; };
  for (const [id, v] of [['baseWidth', .25], ['armLength', .36], ['reach', .16], ['rod', .008], ['shadeWidth', .25], ['shadeDepth', .1], ['flare', 0], ['knobTeeth', 6], ['turn', 60], ['lean', -20], ['bend', 30], ['tilt', -20], ['day', 90]]) await answers(id, () => set(page, id, v), ['knobTeeth', 'rod'].includes(id) ? .0002 : .003);
  await answers('color', () => pick(page, '#2f6b54'));
  await answers('take apart', () => set(page, 'apart', 100), .02); await picture('filament-apart');
  await page.click('#reset'); await rest(page); assert.ok(await changed(first, last = await picture()) < .001, 'start over');
  await answers('another', () => page.click('#another'), .01); await picture('filament-another');
  await page.focus('#view'); for (const key of ['ArrowLeft', 'ArrowUp']) await answers(key, () => page.keyboard.press(key), .01);
  await answers('drag', async () => { await page.mouse.move(200, 200); await page.mouse.down(); await page.mouse.move(320, 220, {steps: 4}); await page.mouse.up(); }, .01);
  assert.equal(await shortcut(page, '#view'), false, 'browser shortcuts still work'); assert.deepEqual(faults, []); await close();
});
test('FILAMENT: tips when it should, names parts, and saves the assembled lamp', {skip}, async () => {
  const {page, faults, close} = await open(LAMP);
  for (const [id, v] of [['baseWidth', .12], ['armLength', .38], ['reach', .36], ['shadeWidth', .26], ['shadeDepth', .22], ['lean', -30], ['bend', 90]]) await set(page, id, v);
  assert.equal(await page.textContent('#verdict'), 'It would tip over'); await page.click('#reset'); await rest(page);
  const box = await page.locator('#view').boundingBox(), names = new Set();
  for (let y = .15; y < .9; y += .06) for (let x = .1; x < .95; x += .08) { await page.mouse.move(box.x + box.width * x, box.y + box.height * y); names.add(await page.textContent('#name')); }
  assert.ok(names.has('shade') && names.has('base') && names.has(''), [...names].join()); await rest(page);
  const plain = await saved(page, '#save'); await set(page, 'apart', 100); const pulled = await saved(page, '#save');
  assert.equal(plain.name, 'filament-lamp.glb'); assert.ok(glb(plain.bytes).nodes.some(n => n.name === 'elbow')); assert.ok(glb(plain.bytes).nodes.some(n => n.name === 'spring-left')); assert.deepEqual(glb(pulled.bytes).nodes, glb(plain.bytes).nodes, 'saved assembled even while apart');
  assert.deepEqual(faults, []); await close();
});
test('TRACE: each picture becomes a matching object, chosen the right way', {skip}, async () => {
  const {page, faults, close} = await open(TRACE), kind = () => page.evaluate(() => document.querySelector('input[name=kind]:checked').value), score = async () => parseFloat(await page.textContent('#score'));
  let last = null;
  for (const [name, way] of [['vase', 'turned'], ['pawn', 'turned'], ['key', 'flat']]) { await pick(page, name); assert.equal(await kind(), way, name); assert.ok(await score() > 97, `${name}: ${await score()}`); const now = await shot(page, '#view', 'trace-' + name); if (last) assert.ok(await changed(last, now) > .02, name); last = now; assert.ok(await page.locator('#assumed li').count() >= 3); }
  await shot(page, 'body', 'trace'); const thin = await shot(page, '#view'); await set(page, 'thick', 50); assert.ok(await changed(thin, await shot(page, '#view')) > .02, 'thickness');
  await pick(page, 'turned'); assert.ok(await score() < 90, 'a spun key is reported as a poor match'); assert.match(await page.textContent('#status'), /poor fit/); assert.equal(await page.locator('#thickBox').isVisible(), false);
  await pick(page, 'vase'); await set(page, 'detail', 0); const few = await page.locator('.dot').count(); await set(page, 'detail', 100); assert.ok(await page.locator('.dot').count() > few, 'detail');
  assert.deepEqual(faults, []); await close();
});
test('TRACE: points move by keyboard and by dragging, undo restores, and files are correct', {skip}, async () => {
  const {page, faults, close} = await open(TRACE), score = async () => parseFloat(await page.textContent('#score')), first = await shot(page, '#view'), start = await score(), dot = page.locator('.dot').nth(9);
  await dot.focus(); for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight'); await rest(page);
  assert.ok(await score() < start - 1, 'moving a point off the picture lowers the match'); assert.ok(await changed(first, await shot(page, '#view', 'trace-edited')) > .005);
  assert.equal(await shortcut(page, '.dot'), false); await page.click('#reset'); await rest(page); assert.ok(await changed(first, await shot(page, '#view')) < .001, 'undo');
  const at = await dot.boundingBox(); await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2); await page.mouse.down(); await page.mouse.move(at.x + at.width / 2 + 40, at.y + at.height / 2, {steps: 5}); await page.mouse.up(); await rest(page);
  const moved = await dot.boundingBox(); assert.ok(Math.abs(moved.x - at.x - 40) < 2, 'the point stays under the pointer'); assert.ok(await score() < start - .5);
  await set(page, 'tall', 50); const json = await saved(page, '#json'), spec = JSON.parse(json.bytes); assert.equal(spec.kind, 'turned'); assert.equal(spec.height, .5); assert.ok(spec.assumed.length);
  const model = glb((await saved(page, '#glb')).bytes); assert.deepEqual(model.nodes[0].scale, [.5, .5, .5]); assert.ok(model.meshes[0].primitives[0].attributes.COLOR_0 !== undefined);
  const before = await shot(page, '#view'); await page.focus('#view'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await rest(page); assert.ok(await changed(before, await shot(page, '#view')) > .01, 'turn by keyboard');
  assert.deepEqual(faults, []); await close();
});
test('TRACE: my own picture, an unreadable file and an empty picture', {skip}, async () => {
  const {page, faults, close} = await open(TRACE);
  const png = async draw => Buffer.from(await judge.evaluate(async body => { const c = new OffscreenCanvas(900, 600), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 600); new Function('g', body)(g); return [...new Uint8Array(await (await c.convertToBlob()).arrayBuffer())]; }, draw));
  await page.setInputFiles('#file', {name: 'a.png', mimeType: 'image/png', buffer: await png("g.fillStyle='#235';g.fillRect(350,100,200,400);g.fillRect(300,450,300,50)")}); await rest(page);
  assert.ok(parseFloat(await page.textContent('#score')) > 97); assert.equal(await page.locator('input[name=sample]:checked').count(), 0);
  await page.setInputFiles('#file', {name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('not a picture')}); await rest(page); assert.match(await page.textContent('#status'), /could not be opened/);
  await page.setInputFiles('#file', {name: 'c.png', mimeType: 'image/png', buffer: await png('')}); await rest(page); assert.match(await page.textContent('#status'), /No object found/); assert.ok(await page.locator('#glb').isDisabled());
  await pick(page, 'pawn'); assert.ok(await page.locator('#glb').isEnabled(), 'recovers'); assert.equal(await page.textContent('#status'), ''); assert.deepEqual(faults, []); await close();
});
test('both: teardown and restart, lost graphics, no WebGL, and phones', {skip}, async () => {
  for (const [sample, key, id] of [[LAMP, 'filament', 'day'], [TRACE, 'trace', 'tall']]) {
    const {page, faults, close} = await open(sample), first = await shot(page, '#view');
    for (let i = 0; i < 2; i++) { await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); m.unmount(); }); assert.ok(await page.locator('#' + id).isDisabled()); await page.evaluate(async () => { (await import('./scene.mjs')).mount(); }); await rest(page); assert.ok(await page.locator('#' + id).isEnabled()); assert.ok(await changed(first, await shot(page, '#view')) < .001, key + ' starts again the same'); }
    assert.deepEqual(faults, []); await lose(page); await page.waitForTimeout(300); assert.match(await page.textContent('#status'), /context was lost/); assert.ok(await page.locator('#' + id).isDisabled()); await close();
    const small = await open(sample, phone); assert.ok(await noOverflow(small.page), key); await shot(small.page, 'body', key + '-phone'); assert.deepEqual(small.faults, []); await small.close();
  }
  const lamp = await open(LAMP, {init: NO_WEBGL}); assert.ok(await lamp.page.locator('#still').isVisible()); assert.match(await lamp.page.textContent('#status'), /drawing is shown/); await lamp.close();
  const trace = await open(TRACE, {init: NO_WEBGL}); assert.match(await trace.page.textContent('#status'), /Tracing and saving still work/); assert.ok(parseFloat(await trace.page.textContent('#score')) > 97); assert.ok(glb((await saved(trace.page, '#glb')).bytes).meshes.length); await trace.close();
});
