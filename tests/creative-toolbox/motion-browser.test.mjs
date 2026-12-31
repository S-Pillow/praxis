// Handles the four motion samples in a real Chromium the way a person would, including changing
// their mind. Needs Playwright, found the same way as in browser.test.mjs. Proves behaviour, not
// frame rate, and nothing about other browsers, physical phones or screen readers.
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
let server, origin, browser, opened = [];
before(async () => {
  if (skip) return;
  server = http.createServer((q, s) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (file.endsWith('favicon.ico')) return s.writeHead(204).end();
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return s.writeHead(404).end();
    s.writeHead(200, {'content-type': {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript'}[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done)); origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });
async function open(sample, {init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 1100, height: 760}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(60000); if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message)); page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/${sample}/index.html`); await page.waitForTimeout(500);
  return {page, faults};
}
const shot = async (page, name) => { if (process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); await page.screenshot({path: path.join(process.env.PRAXIS_SHOTS, name + '.png')}); } };
const settled = async (page, read) => { let last; for (let i = 0; i < 60; i++) { const now = JSON.stringify(await read()); if (now === last) return JSON.parse(now); last = now; await page.waitForTimeout(150); } assert.fail('never came to rest'); };
const still = {reducedMotion: 'reduce'}, phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true};
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
/** Drag with real pointer events. `rest` holds still before letting go, so the release has no speed. */
async function drag(page, from, by, {steps = 6, rest = 0, up = true} = {}) {
  await page.mouse.move(from.x, from.y); await page.mouse.down();
  for (let i = 1; i <= steps; i++) { await page.mouse.move(from.x + by.x * i / steps, from.y + by.y * i / steps); await page.waitForTimeout(12); }
  if (rest) await page.waitForTimeout(rest); if (up) await page.mouse.up();
}
const middle = async locator => { const b = await locator.boundingBox(); return {x: b.x + b.width / 2, y: b.y + b.height / 2}; };

test('HAWSER sheet: follows the hand, settles, and can be caught while moving', {skip}, async () => {
  const {page, faults} = await open('hawser-gesture-sheet'), top = () => page.evaluate(() => document.getElementById('sheet').getBoundingClientRect().top);
  await shot(page, 'hawser'); const half = await top(), title = await middle(page.locator('#title')); title.x -= 60;
  await drag(page, title, {x: 0, y: -100}, {up: false, rest: 90, steps: 10}); assert.ok(Math.abs(half - await top() - 90) < 1.5, 'moves exactly with the pointer, less the 10 px that decided it was a drag');
  await page.mouse.up(); assert.equal(await settled(page, top), half, 'a rested hand with a short drag goes back');
  // The sheet moves on between reading where it is and pressing, so a press can land below the handle. Such a press
  // never touched the sheet and proves nothing: go back and throw again. So does a throw that a stalled machine turned
  // into a rested hand (over 50 ms). A press that lands on a thrown sheet must stop it, first time. Aim at the handle's
  // left edge: the grip in its middle is a button, where letting go is a click.
  await page.evaluate(() => { let moved = 0; const on = (type, f) => addEventListener(type, f, true);
    on('pointermove', e => { moved = e.timeStamp; }); on('pointerup', e => { window.thrown = e.timeStamp - moved <= 50; }); on('pointerdown', e => { window.onHandle = !!e.target.closest('#handle'); }); });
  for (let tries = 0, hit = false; !hit; tries++) {
    assert.ok(tries < 12, 'the moving sheet was never hit');
    if (tries) { await page.mouse.up(); await settled(page, top); await page.focus('#grip'); await page.keyboard.press('ArrowDown'); assert.equal(await settled(page, top), half); }
    await drag(page, title, {x: 0, y: -160}, {steps: 3}); await page.waitForTimeout(30);
    const b = await page.locator('#handle').boundingBox(); await page.mouse.move(b.x + 8, b.y + 8); await page.mouse.down(); hit = await page.evaluate(() => window.onHandle && window.thrown);
  }
  const caught = await top(); await page.waitForTimeout(200); assert.ok(Math.abs(await top() - caught) < 1, 'stops under the finger'); await page.mouse.up();
  const full = await settled(page, top); assert.ok(full < half - 100, 'then finishes the journey'); assert.ok(+await page.locator('#shade').evaluate(e => e.style.opacity) > .3, 'the chart answers');
  await page.focus('#grip'); await page.keyboard.press('ArrowDown'); assert.equal(await settled(page, top), half);
  await page.keyboard.press('Escape'); assert.ok(await settled(page, top) > half + 100); assert.equal(await page.getAttribute('#grip', 'aria-expanded'), 'false'); assert.ok(await page.locator('#body').evaluate(e => e.inert), 'hidden list cannot be reached');
  await page.keyboard.press('Enter'); assert.equal(await settled(page, top), half); assert.deepEqual(faults, []);
});
test('HAWSER boats, tide and hold', {skip}, async () => {
  const {page, faults} = await open('hawser-gesture-sheet'), boats = () => page.locator('#count').textContent(), row = async i => { const b = await page.locator('#boats li').nth(i).boundingBox(); return {x: b.x + 50, y: b.y + 24}; };
  await page.focus('#grip'); await page.keyboard.press('End'); await page.waitForTimeout(700);
  await drag(page, await row(1), {x: 60, y: 0}, {rest: 90}); await page.waitForTimeout(500); assert.match(await boats(), /^6/, 'a short slow drag is not a swipe');
  for (let i = 0; i < 4 && /^6/.test(await boats()); i++) { await page.waitForTimeout(500); await drag(page, await row(1), {x: 70, y: 0}, {steps: 3}); } // a stalled machine can turn a flick into a slow drag
  assert.match(await boats(), /^5/, 'a flick is');
  await page.click('#undo'); assert.match(await boats(), /^6/, 'undo works while it is still leaving'); await page.waitForTimeout(600);
  assert.equal(await page.locator('#boats li').count(), 6); assert.deepEqual(await page.locator('#boats li').evaluateAll(l => l.map(x => x.style.position + x.style.transform)), ['', '', '', '', '', '']);
  await page.getByRole('button', {name: 'Clear Merrin'}).press('Enter'); assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Clear Halcyon Row', 'focus moves to the next boat');
  await page.waitForTimeout(500);
  const hold = await middle(page.locator('#hold')); await page.mouse.move(hold.x, hold.y); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up(); await page.waitForTimeout(900); assert.match(await boats(), /^5/, 'letting go early does nothing');
  await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.move(hold.x, hold.y - 200); await page.waitForTimeout(1200); await page.mouse.up(); assert.match(await boats(), /^5/, 'neither does sliding off');
  await page.evaluate(() => document.getElementById('hold').click()); assert.match(await boats(), /^5/); assert.match(await page.textContent('#say'), /again/); await page.evaluate(() => document.getElementById('hold').click()); assert.equal(await boats(), 'Nothing expected', 'assistive clicks confirm twice');
  await page.click('#undo'); await page.waitForTimeout(300); await page.mouse.move(hold.x, hold.y); await page.locator('#hold').hover(); await page.mouse.down(); await page.waitForTimeout(1400); await page.mouse.up(); assert.equal(await boats(), 'Nothing expected', 'a full hold clears');
  const hour = () => page.getAttribute('#strip', 'aria-valuenow').then(Number), start = await hour(); let thrown = start; for (let i = 0; i < 4 && thrown < start + 2; i++) { await page.focus('#strip'); while (await hour() > start) { await page.keyboard.press('ArrowLeft'); await settled(page, hour); } await drag(page, await middle(page.locator('#strip')), {x: -120, y: 0}, {steps: 3}); thrown = await settled(page, hour); }
  assert.ok(thrown >= start + 2, `carried on past the 1.5 hours it was dragged: ${thrown - start}`); assert.equal(thrown % 1, 0, 'stops on the hour'); await page.focus('#strip'); await page.keyboard.press('Home'); assert.equal(await settled(page, hour), 0);
  assert.deepEqual(faults, []);
});
test('RELAY: turns round half way without a jump, and never blocks the page', {skip}, async () => {
  const {page, faults} = await open('relay-shared-continuity'); await shot(page, 'relay');
  const {take, free} = await page.evaluate(async () => {
    const {record} = await import('../shared-motion/measure.mjs'); let last = 0, free;
    const width = () => { const v = document.querySelector('.view .big'); if (v) { const s = /scale\(([\d.]+)/.exec(v.style.transform), c = v.style.clipPath.match(/[\d.]+/g).map(Number); last = (v.offsetWidth - 2 * c[1]) * (s ? +s[1] : 1); } return last; };
    document.querySelectorAll('.open')[3].click(); const seen = record(width);
    await new Promise(r => setTimeout(r, 130)); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); seen.mark('close');
    free = !document.getElementById('page').inert && document.activeElement.className === 'open'; return {take: await seen.done, free};
  });
  assert.ok(free, 'the page answers at once, with focus back on the tile'); assert.ok(take.samples.length > 8);
  const {analyse} = await import('../../catalog/examples/shared-motion/measure.mjs'); assert.deepEqual(analyse(take, {least: 12}).jumps.filter(j => j.dt <= 40), [], JSON.stringify(take));
  await page.waitForFunction(() => !document.querySelector('.view'), null, {timeout: 5000}); // nothing left behind
  await page.evaluate(async () => { for (const i of [0, 1, 2]) { document.querySelectorAll('.open')[i].click(); await new Promise(r => setTimeout(r, 60)); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); } document.querySelectorAll('.open')[4].click(); });
  await page.waitForTimeout(1400); assert.equal(await page.locator('.view').count(), 1); assert.match(await page.textContent('.view h2'), /Brazier/);
  for (let i = 0; i < 3; i++) await page.click('[data-go="1"]'); await page.waitForTimeout(900); assert.equal(await page.locator('.view h2').count(), 1); assert.match(await page.textContent('.view h2'), /Violet Regent/, 'fast clicks end where the last one pointed');
  const ids = await page.evaluate(() => { const all = [...document.querySelectorAll('[id]')].map(e => e.id); return all.length - new Set(all).size; }); assert.equal(ids, 0);
  await drag(page, await middle(page.locator('.big')), {x: 340, y: 0}, {steps: 8}); await page.waitForTimeout(900); assert.match(await page.textContent('.view h2'), /Quarry Tiger/, 'swiping goes back');
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.view'), null, {timeout: 5000}); assert.match(await page.evaluate(() => document.activeElement.textContent), /Quarry Tiger/, 'returns to the moth it ended on'); assert.equal(await page.locator('.art[style*=hidden]').count(), 0);
  assert.deepEqual(faults, []);
});
// A busy machine can go half a second without a frame, and a fade needs frames. So wait for the drawer to finish, not for a time.
const drawerRests = page => page.waitForFunction(() => [...document.querySelectorAll('#drawer li')].every(l => (l.hidden || !l.classList.contains('out')) && !l.style.translate && !l.getAnimations().length), null, {timeout: 15000});
test('RELAY drawer: a tile sent away before it was ever seen still goes', {skip}, async () => {
  const {page, faults} = await open('relay-shared-continuity');
  // Everything, one family, everything, another family: with no frame in between, nothing has begun to fade.
  await page.evaluate(async () => { const b = [...document.querySelectorAll('#tabs button')]; b[1].click(); await new Promise(r => setTimeout(r, 600)); b[0].click(); b[3].click(); });
  await drawerRests(page); assert.deepEqual(await page.locator('#drawer li:not([hidden]) .label').evaluateAll(l => l.map(x => x.firstChild.data)), ['Sexton', 'Brazier', 'Quarry Tiger']);
  // Opening a tile that is on its way out does nothing.
  await page.evaluate(() => { const b = document.querySelectorAll('#tabs button'); b[0].click(); b[1].click(); document.querySelector('#drawer li.out .open').click(); });
  await page.waitForTimeout(300); assert.equal(await page.locator('.view').count(), 0); assert.deepEqual(faults, []);
  // Every button once, quickly, whatever it does.
  await page.evaluate(async () => { for (const b of document.querySelectorAll('button')) if (b.checkVisibility()) { b.click(); await new Promise(r => setTimeout(r, 60)); } });
  await page.waitForTimeout(500); assert.deepEqual(faults, []);
});
test('RELAY drawer: filter, sort and rearrange', {skip}, async () => {
  const {page, faults} = await open('relay-shared-continuity'), names = () => page.locator('#drawer li:not([hidden]) .label').evaluateAll(l => l.map(x => x.firstChild.data)), first = await names();
  await page.evaluate(async () => { const b = [...document.querySelectorAll('#tabs button')]; for (const i of [2, 0, 3, 1, 3]) { b[i].click(); await new Promise(r => setTimeout(r, 50)); } }); await drawerRests(page);
  assert.deepEqual(await names(), ['Sexton', 'Brazier', 'Quarry Tiger']); assert.equal(await page.locator('#tabs [aria-pressed=true]').textContent(), 'Tigers');
  const places = await page.locator('#drawer li:not([hidden])').evaluateAll(l => l.map(x => x.offsetLeft + ',' + x.offsetTop)); assert.equal(new Set(places).size, 3);
  await page.locator('#tabs button').first().click(); await drawerRests(page); assert.deepEqual(await names(), first, 'order survives');
  const grip = page.locator('.grip').first(), from = await middle(grip), to = await middle(page.locator('.grip').nth(2)); await drag(page, from, {x: to.x - from.x, y: 6}, {steps: 14, rest: 60}); await drawerRests(page);
  assert.deepEqual((await names()).slice(0, 3), [first[1], first[2], first[0]]); assert.equal(await page.locator('.view').count(), 0, 'dragging does not open'); assert.deepEqual([...new Set(await page.locator('#drawer li').evaluateAll(l => l.map(x => x.style.translate)))], ['']);
  await page.locator('.grip').nth(2).focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); assert.deepEqual((await names()).slice(0, 3), first.slice(0, 3)); assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /Lantern Emperor/, 'focus stays in hand'); assert.match(await page.textContent('#say'), /number 1 of 9/);
  await page.click('[data-sort=span]'); assert.equal((await names())[0], 'Paper Comet'); await page.click('[data-sort=own]'); assert.deepEqual(await names(), first); assert.deepEqual(faults, []);
});
test('OVERTURE: every control agrees, the same path both ways, and a touch takes over', {skip}, async () => {
  const {page, faults} = await open('overture-timeline-scene', {viewport: {width: 760, height: 520}}), time = () => page.inputValue('#scrub').then(Number);
  const at = async t => { await page.locator('#scrub').fill(String(t)); await page.waitForTimeout(500); return (await page.locator('#canvas').screenshot()).toString('base64'); };
  const a = await at(40), b = await at(70); assert.notEqual(a, b); await shot(page, 'overture'); assert.equal(await at(40), a, 'coming back gives the same picture');
  assert.equal(await page.locator('li[aria-current] button').textContent(), 'Roof'); assert.ok(Math.abs(await page.evaluate(() => scrollY / (document.getElementById('track').offsetHeight - innerHeight)) - .4) < .01, 'the scroll position goes along');
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400); assert.equal(await time(), 0);
  await page.click('#play'); await page.waitForTimeout(1500); assert.ok(await time() > 1); assert.equal(await page.textContent('#play'), 'Pause');
  await page.mouse.move(500, 200); await page.mouse.wheel(0, 200); await page.waitForTimeout(500); assert.equal(await page.textContent('#play'), 'Play', 'scrolling takes over'); const held = await time(); await page.waitForTimeout(400); assert.equal(await time(), held);
  assert.deepEqual(faults, []);
});
test('OVERTURE: Play starts from the beginning even when the first frame is older than the click', {skip}, async () => {
  // Firefox does this on every click; here each frame is made 40 ms older so that any browser shows it.
  const {page} = await open('overture-timeline-scene', {viewport: {width: 760, height: 520}, init: () => { const real = requestAnimationFrame; window.requestAnimationFrame = f => real(t => f(t - 40)); }});
  await page.click('#play'); await page.waitForFunction(() => +document.getElementById('scrub').value > 1, null, {timeout: 15000}); assert.equal(await page.textContent('#play'), 'Pause');
});
test('OVERTURE: stills with reduced motion, a plan without WebGL', {skip}, async () => {
  const calm = await open('overture-timeline-scene', {...still, viewport: {width: 760, height: 520}}), picture = async t => { await calm.page.locator('#scrub').fill(String(t)); await calm.page.waitForTimeout(400); return (await calm.page.locator('#canvas').screenshot()).toString('base64'); };
  assert.equal(await picture(35), await picture(50), 'one still for the whole chapter'); assert.notEqual(await picture(50), await picture(60)); assert.equal(await calm.page.textContent('#play'), 'Next'); await calm.page.click('#play'); await calm.page.waitForTimeout(300); assert.equal(await calm.page.locator('li[aria-current] button').textContent(), 'Dusk'); assert.deepEqual(calm.faults, []);
  const bare = await open('overture-timeline-scene', {init: () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; }});
  assert.ok(await bare.page.isVisible('#still')); await bare.page.locator('#scrub').fill('90'); await bare.page.waitForTimeout(200); assert.equal(await bare.page.locator('li[aria-current] button').textContent(), 'Dusk'); assert.deepEqual(bare.faults.filter(f => !/WebGL/.test(f)), []);
});
test('measure: pairs each picture with its own frame, however uneven the frames', {skip}, async () => {
  const {page} = await open('reversal-interruption-bench');
  const off = await page.evaluate(async () => {
    const [{record}, {animate}] = await Promise.all([import('../shared-motion/measure.mjs'), import('../shared-motion/loop.mjs')]); let value = 0, frames = 0;
    const seen = record(() => value, {quiet: 100}); await new Promise(r => setTimeout(r, 60)); // the recorder is there first
    const wait = ms => { const end = performance.now() + ms; while (performance.now() < end); }, start = performance.now();
    animate(now => { value = Math.max(0, now - start) / 2; wait(frames++ % 3 ? 0 : 40); return frames < 30; }); wait(35); // and the first frame comes late
    const {samples} = await seen.done, end = samples.findIndex(s => s.value === samples.at(-1).value), gap = samples[end].value - samples[end].t / 2;
    return samples.slice(0, end).map(s => Math.abs(s.value - Math.max(0, s.t / 2 + gap)));
  });
  assert.ok(off.length > 15); assert.ok(Math.max(...off) < .5, 'worst mismatch ' + Math.max(...off));
});
test('REVERSAL: finds the known fault in each way of building it', {skip}, async () => {
  const {page, faults} = await open('reversal-interruption-bench'), seen = {};
  // A busy machine can miss the frames that matter; the bench then declines to judge, so ask that one again.
  for (let i = 0; i < 10; i++) { await page.evaluate(() => bench.run([0, 120])); for (const [kind, verdict] of await page.evaluate(() => bench.lanes.map(l => [l.kind, l.verdict]))) if (!seen[kind] || /No verdict/.test(seen[kind])) seen[kind] = verdict; if (!Object.values(seen).some(v => /No verdict/.test(v))) break; }
  await shot(page, 'reversal'); assert.match(seen.keyframes, /Jumped/); assert.match(seen.locked, /Ignored a click/); assert.match(seen.transition, /^No jump/); assert.match(seen.spring, /^No jump/, await page.evaluate(() => JSON.stringify(bench.lanes.find(l => l.kind === 'spring').take))); assert.deepEqual(faults, []);
});
test('all four on a phone and with reduced motion', {skip}, async () => {
  for (const name of ['hawser-gesture-sheet', 'relay-shared-continuity', 'overture-timeline-scene', 'reversal-interruption-bench']) { const {page, faults} = await open(name, phone); assert.ok(await noOverflow(page), name); await shot(page, name + '-phone'); assert.deepEqual(faults, []); await page.context().close(); }
  const {page: t} = await open('hawser-gesture-sheet', still); const top = () => t.evaluate(() => document.getElementById('sheet').getBoundingClientRect().top); await t.focus('#grip'); await t.keyboard.press('ArrowUp'); await t.waitForTimeout(40); const now = await top(); await t.waitForTimeout(400); assert.equal(await top(), now, 'the sheet is simply there');
  await t.getByRole('button', {name: 'Clear Merrin'}).click(); assert.equal(await t.locator('#boats li').count(), 5);
  const {page: r} = await open('relay-shared-continuity', still); await r.locator('.open').first().click(); assert.equal(await r.locator('.big').evaluate(e => e.style.transform), ''); await r.keyboard.press('Escape'); assert.equal(await r.locator('.view').count(), 0);
});
