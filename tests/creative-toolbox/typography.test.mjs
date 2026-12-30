// Runs the typography samples in a real Chromium. Same setup as browser.test.mjs: set PLAYWRIGHT_DIR to a folder
// with Playwright in node_modules, PRAXIS_REQUIRE_BROWSER=1 to fail rather than skip, PRAXIS_SHOTS to keep pictures.
import test, {after, afterEach, before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let chromium;
try { chromium = createRequire(path.join(process.env.PLAYWRIGHT_DIR || ROOT, 'x.js'))('playwright').chromium; } catch (error) { if (process.env.PRAXIS_REQUIRE_BROWSER) throw error; }
const skip = chromium ? false : 'Playwright is not installed';
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json'};
let server, origin, browser, opened = [];
before(async () => {
  if (skip) return;
  server = http.createServer((q, s) => { const file = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (file.endsWith('favicon.ico')) return s.writeHead(204).end(); if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return s.writeHead(404).end(); s.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file)); });
  await new Promise(done => server.listen(0, '127.0.0.1', done)); origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--font-render-hinting=full']});
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });
async function open(sample, {init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 1100, height: 760}, ...options}), page = await context.newPage(), faults = []; opened.push(context);
  if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message)); page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); }); page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/${sample}/index.html`);
  if (options.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready); // without scripts, Playwright's Firefox never settles a promise
  return {page, faults};
}
const keep = async (page, name, fullPage = false) => { if (process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); await page.screenshot({path: path.join(process.env.PRAXIS_SHOTS, name + '.png'), fullPage}); } };
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}, calm = {reducedMotion: 'reduce'};
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const pick = (page, value) => page.locator(`input[value="${value}"]`).check({force: true});
const NO_WEBGL = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; };

test('CADENCE: every entrance can be sought, reversed midway and finished', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open('cadence-text-motion'), place = () => page.evaluate(() => Number(document.getElementById('scrub').value)), said = 'Every letter knows when to come in.';
  await page.waitForFunction(() => document.getElementById('scrub').value === '1000' && document.getElementById('play').textContent === 'Play', null, {timeout: 20000});
  assert.equal(await page.locator('#line > span').first().textContent(), said); assert.equal(await page.locator('#line > [aria-hidden=true]').count(), 1);
  const look = () => page.evaluate(() => [...document.querySelectorAll('#line > [aria-hidden] span span span')].map(s => { const c = getComputedStyle(s); return [c.transform, c.opacity, c.filter].join(); }).join('|'));
  for (const effect of ['rise', 'focus', 'fold', 'spread', 'type']) for (const by of ['letter', 'word', 'line']) {
    await pick(page, effect); await pick(page, by);
    await page.locator('#scrub').fill('1000'); const done = await look(); await page.locator('#scrub').fill('400'); const part = await look(); await page.locator('#scrub').fill('0'); const none = await look();
    assert.ok(new Set([done, part, none]).size === 3, `${effect} by ${by} has a start, a middle and an end`);
    await page.locator('#scrub').fill('400'); assert.equal(await look(), part, 'the same position always looks the same');
  }
  await pick(page, 'rise'); await pick(page, 'letter'); await page.locator('#scrub').fill('450'); await keep(page, 'cadence');
  await page.click('#play'); await page.waitForTimeout(200); await page.click('#play'); const high = await place(); assert.ok(high > 450 && high < 1000, 'plays on from where it was: ' + high);
  await page.click('#back'); await page.waitForTimeout(150); const back = await place(); assert.ok(back < high && back > 0, `turns around without a jump: ${high} to ${back}`);
  await page.waitForFunction(() => document.getElementById('scrub').value === '0');
  await page.click('#play'); await page.waitForTimeout(100); await page.emulateMedia(calm); await page.waitForFunction(() => document.getElementById('scrub').value === '1000', null, {timeout: 700}); assert.match(await page.textContent('#status'), /less motion/);
  assert.deepEqual(faults, []);
});
test('CADENCE: line grouping follows the layout, and destroy gives the text back', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open('cadence-text-motion', calm);
  const result = await page.evaluate(async () => {
    const m = await import('./cadence.mjs'), el = document.createElement('p'), out = {}; el.style.cssText = 'width:600px;font:30px/1.2 Fraunces'; el.textContent = 'One two three four five six seven eight nine ten eleven twelve'; document.body.append(el); const before = el.textContent;
    const r = m.reveal(el, {by: 'line', stagger: 100, duration: 300}); out.wide = r.length; r.seek(.5); el.style.width = '220px'; await new Promise(f => setTimeout(f, 200)); out.narrow = r.length; out.kept = r.progress; r.destroy(); out.same = el.textContent === before && !el.firstElementChild;
    el.textContent = 'مرحبا بالعالم'; out.arabic = m.split(el, {letters: true}).pieces.length; el.textContent = '👩‍👩‍👧é'; out.graphemes = m.split(el, {letters: true}).pieces.length; el.textContent = '今日は天気'; out.cjk = m.split(el).words.length > 1;
    el.innerHTML = 'a <b>b</b>'; try { m.split(el); out.markup = 'accepted'; } catch { out.markup = 'refused'; } el.remove(); return out;
  });
  assert.ok(result.narrow > result.wide, 'more lines when narrower'); assert.ok(Math.abs(result.kept - .5) < .01, 'keeps its place');
  assert.deepEqual([result.same, result.arabic, result.graphemes, result.cjk, result.markup], [true, 2, 2, true, 'refused']); assert.deepEqual(faults, []);
});
test('CADENCE: scroll reading reverses, quick word swaps settle, figures and curve respond', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open('cadence-text-motion');
  const lit = () => page.evaluate(() => [...document.querySelectorAll('#read > [aria-hidden] span span span')].filter(s => s.style.color !== 'rgb(192, 122, 151)').length);
  const to = async y => { await page.evaluate(y => scrollTo({top: document.getElementById('read').getBoundingClientRect().top + scrollY - innerHeight * y, behavior: 'instant'}), y); await page.waitForTimeout(150); };
  await to(.9); const few = await lit(); await to(.2); const many = await lit(); await to(.9); assert.ok(many > few + 10); assert.equal(await lit(), few, 'scrolling back lets go');
  const words = page.locator('#words button'); await words.nth(1).click(); await page.waitForTimeout(120); await words.nth(2).click(); await page.waitForTimeout(60); await words.nth(3).click(); await page.waitForTimeout(1500);
  assert.deepEqual(await page.evaluate(() => [...document.getElementById('word').children].map(c => c.textContent)), ['without blinking', 'without blinking'], 'one real word and one visible copy remain');
  await page.locator('#sums button').nth(2).click(); await page.waitForTimeout(1500);
  // Only Chromium lets a test read what a screen reader is given.
  if (browser.browserType().name() === 'chromium') { const tree = await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree'); assert.ok(tree.nodes.some(n => /image|img/.test(n.role?.value) && n.name?.value === '€18,750'), 'announced as one figure'); }
  const offset = () => page.getAttribute('#walker', 'startOffset'); const early = await offset(); await page.evaluate(() => scrollTo(0, 1e6)); await page.waitForTimeout(150); assert.notEqual(await offset(), early); await page.emulateMedia(calm); await page.waitForTimeout(200); assert.equal(await offset(), '1590');
  await page.evaluate(async () => { const m = await import('./page.mjs'); m.unmount(); m.unmount(); }); assert.equal(await page.evaluate(() => document.getElementById('line').children.length + document.getElementById('read').children.length + document.getElementById('word').children.length), 0, 'unmount leaves plain text');
  await page.evaluate(async () => (await import('./page.mjs')).mount()); assert.ok(await page.locator('#controls').isEnabled()); assert.deepEqual(faults, []);
  const small = await open('cadence-text-motion', phone); assert.ok(await fits(small.page));
});
test('ELASTIC: lines always fill the width while the weight moves', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open('elastic-variable-type'); await page.waitForTimeout(500);
  const lines = () => page.evaluate(() => [...document.querySelectorAll('#poster > span')].map(e => { const w = [...e.lastElementChild.children].map(c => c.getBoundingClientRect().width); return {off: Math.abs(w.reduce((a, b) => a + b, 0) - e.clientWidth), spread: Math.max(...[...e.lastElementChild.children].map(c => Number(c.style.fontWeight))) - Math.min(...[...e.lastElementChild.children].map(c => Number(c.style.fontWeight)))}; }));
  const full = async (name, least) => { for (const l of await lines()) assert.ok(l.off < 1, `${name}: ${l.off}px off`); if (least) assert.ok(Math.max(...(await lines()).map(l => l.spread)) > least, name + ' spreads the weight'); };
  await full('at rest'); const box = await page.locator('#poster').boundingBox();
  for (const [x, y] of [[.1, .2], [.5, .5], [.95, .8]]) { await page.mouse.move(box.x + box.width * x, box.y + box.height * y); await page.waitForTimeout(80); await full('moving'); await page.waitForTimeout(900); await full('settled', 300); }
  await keep(page, 'elastic'); await page.locator('#place').fill('20'); await page.waitForTimeout(900); await full('slider', 300); await page.click('#release'); await page.waitForTimeout(900); assert.ok(Math.max(...(await lines()).map(l => l.spread)) < 2, 'lets go');
  await page.setViewportSize({width: 700, height: 700}); await page.waitForTimeout(300); await full('after a resize');
  const lefts = () => page.evaluate(() => [...document.querySelectorAll('nav a')].map(a => a.getBoundingClientRect().left)); await page.mouse.move(5, 690); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); const still = await lefts(); await page.hover('nav a:nth-child(2)'); await page.waitForTimeout(400);
  assert.ok(Number(await page.locator('nav a:nth-child(2)').evaluate(a => getComputedStyle(a).fontWeight)) > 800); (await lefts()).forEach((x, i) => assert.ok(Math.abs(x - still[i]) < 1, 'menu holds still'));
  for (const text of ['Hm', 'Twenty-eight characters long', '', 'Back again']) { await page.fill('#text', text); await page.waitForTimeout(100); assert.ok(await page.evaluate(() => { const e = document.getElementById('own'); return !e.lastElementChild || Math.abs([...e.lastElementChild.children].reduce((a, c) => a + c.getBoundingClientRect().width, 0) - e.clientWidth) < 1; }), text); }
  await page.evaluate(async () => { const m = await import('./page.mjs'); m.unmount(); m.unmount(); }); assert.equal(await page.textContent('#poster'), 'Give one letter room and all the rest make do'); assert.equal(await page.locator('#poster > span > *').count(), 0); assert.deepEqual(faults, []);
  const quiet = await open('elastic-variable-type', calm); await quiet.page.waitForTimeout(400); const state = () => quiet.page.evaluate(() => document.querySelector('#poster > span').lastElementChild.outerHTML), rest = await state(); await quiet.page.mouse.move(300, 200); await quiet.page.mouse.move(320, 210); await quiet.page.waitForTimeout(300); assert.equal(await state(), rest, 'no following under reduced motion'); await quiet.page.locator('#place').fill('80'); await quiet.page.waitForTimeout(100); assert.notEqual(await state(), rest);
  const small = await open('elastic-variable-type', phone); assert.ok(await fits(small.page));
});
test('SLIPSTREAM: no line touches the shape, no word is chopped and none is lost', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open('slipstream-text-flow'); await page.waitForTimeout(600);
  const words = await page.evaluate(() => [...document.querySelectorAll('#story > div:first-child p')].map(p => p.textContent.trim()).join(' ').split(/\s+/));
  // Compares every painted line with the shape's own pixels.
  const check = async name => { const r = await page.evaluate(() => {
    const field = document.getElementById('field').getBoundingClientRect(), c = document.querySelector('#shape canvas'), s = c.getBoundingClientRect(), k = c.width / s.width, g = c.getContext('2d'), lines = [...document.querySelectorAll('#story > div:last-child > span')].filter(l => !l.hidden), hits = [];
    for (const l of lines) { const b = l.getBoundingClientRect(), x = Math.max(b.left, s.left), y = Math.max(b.top, s.top), w = Math.min(b.right, s.right) - x, h = Math.min(b.bottom, s.bottom) - y; if (w > 1 && h > 1 && g.getImageData((x - s.left) * k, (y - s.top) * k, w * k, h * k).data.some((v, i) => i % 4 === 3 && v > 60)) hits.push(l.textContent); }
    return {hits, past: Math.max(...lines.map(l => l.getBoundingClientRect().right - field.right)), text: lines.map(l => l.textContent).join(' ')}; });
    assert.deepEqual(r.hits, [], name); assert.ok(r.past < 1.5, `${name}: ${r.past}px past the column`); assert.deepEqual(r.text.replace(/(\w)- (?=\w)/g, '$1-').split(/\s+/), words, name + ' keeps every word in order'); };
  await check('opening'); await keep(page, 'slipstream', true);
  const box = await page.locator('#shape').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  for (const [dx, dy] of [[-60, 40], [-160, 120], [-260, 200], [90, 160], [300, 60], [900, 900]]) { await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy); await page.waitForTimeout(80); await check(`dragged ${dx}, ${dy}`); }
  // Let go inside the page: Playwright's Firefox loses a release outside it, which a real Firefox does not.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.up(); await page.waitForTimeout(80);
  for (const kind of ['S', 'disc', '&']) for (const sides of ['one', 'both']) { await pick(page, kind); await pick(page, sides); await page.waitForTimeout(80); await check(kind + ' ' + sides); }
  await page.focus('input[value="&"]'); await page.keyboard.press('ArrowRight'); assert.ok(await page.isChecked('input[value="S"]'), 'arrow keys choose the shape'); await page.waitForTimeout(80); await check('S by keyboard'); await pick(page, '&'); await page.waitForTimeout(80);
  await page.focus('#shape'); const at = () => page.locator('#shape').evaluate(e => e.style.transform); const before = await at(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Shift+ArrowUp'); await page.waitForTimeout(80); assert.notEqual(await at(), before); await check('keyboard');
  // The shape may be parked over the controls, as it is here. They must still take the click.
  await page.click('#drift'); await page.waitForTimeout(500); const a = await at(); await page.waitForTimeout(300); assert.notEqual(await at(), a, 'drifts'); await page.emulateMedia(calm); await page.waitForFunction(() => document.getElementById('drift').getAttribute('aria-pressed') === 'false'); await page.waitForTimeout(100); const held = await at(); await page.waitForTimeout(200); assert.equal(await at(), held, 'reduced motion holds it');
  await page.setViewportSize({width: 620, height: 800}); await page.waitForTimeout(300); await check('one column');
  await page.evaluate(async () => { const m = await import('./page.mjs'); m.unmount(); m.unmount(); }); assert.equal(await page.locator('#story > p').count(), 5); await page.evaluate(async () => (await import('./page.mjs')).mount()); await page.waitForTimeout(200); await check('after remount'); assert.deepEqual(faults, []);
  const small = await open('slipstream-text-flow', phone); await small.page.waitForTimeout(400); assert.ok(await fits(small.page)); await keep(small.page, 'slipstream-phone', true);
  const plain = await open('slipstream-text-flow', {javaScriptEnabled: false}); assert.ok(await plain.page.locator('#story > p').first().isVisible());
});
test('MONOLITH: letters rise and turn back, the sun moves the shadows, and it degrades', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open('monolith-lettering', {...calm, viewport: {width: 640, height: 560}}), picture = async () => (await page.locator('#view').screenshot()).toString('base64'); await page.waitForFunction(() => !document.getElementById('controls').disabled); await page.waitForTimeout(1500); await keep(page, 'monolith');
  let last = await picture(); const answers = async (name, act) => { await act(); await page.waitForTimeout(900); const now = await picture(); assert.notEqual(now, last, name); last = now; };
  await page.waitForTimeout(500); assert.equal(await picture(), last, 'still when nothing changes');
  for (const [id, v] of [['sun', 40], ['turn', -60], ['far', 60]]) await answers(id, () => page.locator('#' + id).fill(String(v)));
  await answers('text', () => page.fill('#text', 'B&8')); await answers('sink', () => page.click('#motion')); assert.equal(await page.textContent('#motion'), 'Rise'); await answers('rise', () => page.click('#motion'));
  await page.focus('#view'); await answers('keys', () => page.keyboard.press('ArrowRight')); await page.fill('#text', 'Aж'); assert.match(await page.textContent('#status'), /no Ж/);
  // Holes stay holes: the outline of B has one solid with two openings.
  const holes = await page.evaluate(async () => { const m = await import('./lettering.mjs'), f = await m.loadFont('./lib/anybody-black.typeface.json'); return Object.fromEntries([...'BDOIA8'].map(c => [c, f.generateShapes(c, 10).map(s => s.holes.length)])); });
  assert.deepEqual(holes, {B: [2], D: [1], O: [1], I: [0], A: [1], 8: [2]});
  await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); m.unmount(); }); assert.ok(await page.locator('#still').isVisible()); await page.evaluate(async () => (await import('./scene.mjs')).mount()); await page.waitForTimeout(1500); assert.ok(await page.locator('#view').isVisible());
  assert.deepEqual(faults, []); await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForTimeout(300); assert.match(await page.textContent('#status'), /context was lost/); assert.ok(await page.locator('#still').isVisible());
  const part = await open('monolith-lettering', calm); const turned = await part.page.evaluate(async () => { const m = await import('./lettering.mjs'), l = m.createLettering(await m.loadFont('./lib/anybody-black.typeface.json')); l.setText('ABC'); const y = () => l.group.children.map(c => Math.round(c.position.y * 100)); l.rise(.4); const up = y(); l.rise(.8); l.rise(.4); const again = y(); l.rise(1); const top = y(); l.dispose(); return {up, again, top}; });
  assert.deepEqual(turned.up, turned.again); assert.ok(turned.up[0] > turned.up[2], 'one after another'); assert.ok(turned.top.every(y => Math.abs(y) < 1));
  const none = await open('monolith-lettering', {init: NO_WEBGL}); await none.page.waitForTimeout(300); assert.ok(await none.page.locator('#still').isVisible()); assert.match(await none.page.textContent('#status'), /flat version/);
  const small = await open('monolith-lettering', {...phone, ...calm, deviceScaleFactor: 1}); await small.page.waitForTimeout(1500); assert.ok(await fits(small.page)); await keep(small.page, 'monolith-phone');
});
test('FOLIO: text keeps to the grid, the measure is comfortable and notes move on a phone', {skip, timeout: 120000}, async () => {
  const {page, faults} = await open('folio-editorial', {javaScriptEnabled: true}); assert.equal(await page.locator('script').count(), 0); await keep(page, 'folio', true);
  const r = await page.evaluate(() => { const top = document.querySelector('.page').getBoundingClientRect().top, paragraphs = [...document.querySelectorAll('.page > p:not(.note):not(.lead)')], note = document.querySelector('.note').getBoundingClientRect(); return {steps: paragraphs.map(p => (p.getBoundingClientRect().top - top) % 28), width: paragraphs[0].clientWidth, beside: note.left > paragraphs[1].getBoundingClientRect().right, fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family)}; });
  for (const s of r.steps) assert.ok(Math.min(s, 28 - s) < .6, 'paragraph starts on the grid: ' + r.steps); assert.ok(r.beside);
  // Another browser may break these lines elsewhere. The grid must survive any line count.
  for (const width of [24, 27, 29, 33]) { const steps = await page.evaluate(w => { document.documentElement.style.setProperty('--measure', w + 'rem'); const top = document.querySelector('.page').getBoundingClientRect().top; return ['.opening', '.opening + p', 'blockquote + p'].map(q => (document.querySelector(q).getBoundingClientRect().top - top) % 28); }, width); for (const s of steps) assert.ok(Math.min(s, 28 - s) < .6, `on the grid at ${width}rem: ${steps}`); }
  await page.evaluate(() => document.documentElement.style.removeProperty('--measure')); assert.ok(r.fonts.includes('Literata'));
  const plain = await page.evaluate(() => getComputedStyle(document.querySelector('.page')).backgroundImage); await page.check('#lines'); assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('.page')).backgroundImage), plain); assert.deepEqual(faults, []);
  const small = await open('folio-editorial', phone); assert.ok(await fits(small.page)); assert.ok(await small.page.evaluate(() => document.querySelector('.note').getBoundingClientRect().top >= document.querySelector('.opening + p').getBoundingClientRect().bottom - 1)); await keep(small.page, 'folio-phone', true);
});
