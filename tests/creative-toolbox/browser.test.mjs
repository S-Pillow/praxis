// Runs the Creative Toolbox samples in a real Chromium and checks what a person would see.
// Needs Playwright: `npm i --no-save playwright@1.63.0 && npx playwright install chromium`,
// or set PLAYWRIGHT_DIR to a folder that has it in node_modules. Skipped when it is absent,
// unless PRAXIS_REQUIRE_BROWSER=1. Uses software rendering, so it proves nothing about
// speed or a particular graphics card. Set PRAXIS_SHOTS to a folder to keep the pictures.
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
let server, origin, browser, judge;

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

// Hosted CI has no graphics card, so a page that redraws non-stop can use the whole machine.
// FRAME_BY_FRAME holds animation frames until the test asks for one with `step`.
const FRAME_BY_FRAME = () => { let queue = [], id = 0; window.requestAnimationFrame = f => { queue.push(f); return ++id; }; window.cancelAnimationFrame = () => {}; window.framesWaiting = () => queue.length; window.stepFrame = now => { const run = queue; queue = []; for (const f of run) f(now); }; };
let clock = 1000;
const step = async (page, frames = 1) => { for (let i = 0; i < frames; i++) await page.evaluate(now => window.stepFrame(now), clock += 50); };
let opened = [];
// A failed test must not leave its page running and starve the next one.
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });

async function open(sample, {init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 900, height: 620}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(120000);
  if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/${sample}`);
  await page.waitForTimeout(1500);
  return {page, faults, close: () => context.close()};
}
const shot = async (page, selector, name) => {
  const png = await page.locator(selector).screenshot();
  if (name && process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), png); }
  return png.toString('base64');
};
// Share of pixels (ignoring a 2 px border) that differ clearly between two pictures.
const changed = (a, b) => judge.evaluate(async ([a, b]) => {
  const read = async s => {
    const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob());
    const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0);
    return g.getImageData(2, 2, i.width - 4, i.height - 4);
  };
  const [p, q] = [await read(a), await read(b)];
  if (p.width !== q.width || p.height !== q.height) return 1;
  let n = 0;
  for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 24) n++;
  return n / (p.data.length / 4);
}, [a, b]);
const slide = async (page, id, value) => { await page.locator('#' + id).fill(String(value)); await page.waitForTimeout(500); };
const pick = async (page, value) => { await page.locator(`input[value=${value}]`).check({force: true}); await page.waitForTimeout(500); };
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const NO_WEBGL = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; };
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true};
const still = {reducedMotion: 'reduce'};

test('SECTION: every control changes the cut, by mouse or keyboard', {skip}, async () => {
  const {page, faults, close} = await open('section-geometric-cutaway.html');
  // It draws a rough picture at once and then sharpens it, so compare finished pictures only.
  const finished = () => page.waitForFunction(() => { const v = id => document.getElementById(id); return v('view').dataset.done === ['depth', 'orbit', 'tilt'].map(id => v(id).value).join() + v('section').checked; }, null, {polling: 100});
  await finished(); const first = await shot(page, '#view', 'section');
  for (const [id, value] of [['depth', -.6], ['orbit', -40], ['tilt', -20]]) {
    const old = await shot(page, '#view'); await slide(page, id, value); await finished();
    assert.ok(await changed(old, await shot(page, '#view')) > .01, id);
  }
  await page.click('#reset'); assert.ok(await changed(first, await shot(page, '#view')) < .001, 'reset');
  await page.focus('#depth'); await page.keyboard.press('Home'); await page.waitForTimeout(200); await finished();
  assert.ok(await changed(first, await shot(page, '#view')) > .01, 'keyboard');
  assert.deepEqual(faults, []); await close();
  const small = await open('section-geometric-cutaway.html', phone); assert.ok(await noOverflow(small.page)); await small.close();
});
test('Landscape: renders, and its three buttons and drag work', {skip}, async () => {
  const {page, faults, close} = await open('mengto-landscape/index.html', {init: FRAME_BY_FRAME, viewport: {width: 640, height: 440}});
  await step(page, 2);
  for (const id of ['timeBtn', 'grassBtn', 'wireBtn']) {
    const old = await shot(page, '#stage', id === 'timeBtn' && 'landscape'); await page.click('#' + id); await step(page, id === 'timeBtn' ? 12 : 2);
    assert.ok(await changed(old, await shot(page, '#stage')) > .02, id);
  }
  const old = await shot(page, '#stage'); await page.mouse.move(250, 250); await page.mouse.down(); await page.mouse.move(450, 240, {steps: 5}); await page.mouse.up(); await step(page, 6);
  assert.ok(await changed(old, await shot(page, '#stage')) > .05, 'drag');
  assert.deepEqual(faults, []); await close();
});
test('Landscape adaptation: still until asked, drawn on demand, keyboard driven', {skip}, async () => {
  const page_ = 'mengto-landscape/accessible.html', {page, faults, close} = await open(page_, {init: FRAME_BY_FRAME, viewport: {width: 640, height: 440}});
  const waiting = () => page.evaluate(() => window.framesWaiting()), picture = () => shot(page, '#stage'), pressed = id => page.getAttribute('#' + id, 'aria-pressed');
  await step(page, 3);
  assert.equal(await waiting(), 0, 'asks for no frames while still'); assert.equal(await pressed('motionBtn'), 'false');
  let last = await shot(page, '#stage', 'landscape-adaptation');
  const answers = async (name, act, least = .02) => { await act(); assert.ok(await waiting() > 0, name + ' asks for a frame'); await step(page, 2); assert.equal(await waiting(), 0, name + ' then rests'); const now = await picture(); assert.ok(await changed(last, now) > least, name); last = now; };
  await page.focus('#stage');
  for (const key of ['ArrowRight', 'ArrowLeft', '+', '-']) await answers(key, () => page.keyboard.press(key));
  await answers('ArrowUp', async () => { for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowUp'); }, .005);
  await answers('drag', async () => { await page.mouse.move(250, 250); await page.mouse.down(); await page.mouse.move(420, 245, {steps: 4}); await page.mouse.up(); });
  await answers('wheel', () => page.mouse.wheel(0, -300));
  for (const id of ['timeBtn', 'grassBtn', 'wireBtn']) await answers(id, () => page.click('#' + id));
  assert.deepEqual([await pressed('grassBtn'), await pressed('wireBtn')], ['false', 'true']);
  await answers('grass back', () => page.click('#grassBtn'));
  const blocked = await page.evaluate(() => [{key: '+', ctrlKey: true}, {key: 'ArrowLeft', altKey: true}, {key: 'ArrowLeft', metaKey: true}, {key: 'Tab'}].map(k => { const e = new KeyboardEvent('keydown', {...k, bubbles: true, cancelable: true}); document.getElementById('stage').dispatchEvent(e); return e.defaultPrevented; }));
  assert.deepEqual(blocked, [false, false, false, false], 'browser shortcuts still work'); assert.equal(await waiting(), 0);
  // Wind: moves while playing, holds when paused, and stops for a live reduced-motion change or a hidden tab.
  await page.click('#motionBtn'); await step(page, 12); assert.equal(await pressed('motionBtn'), 'true'); assert.equal(await waiting(), 1);
  assert.ok(await changed(last, last = await picture()) > .005, 'wind moves the grass');
  await page.click('#motionBtn'); await step(page, 2); assert.equal(await waiting(), 0); last = await picture(); await page.waitForTimeout(300); assert.equal(await changed(last, await picture()), 0, 'paused');
  await page.click('#motionBtn'); await step(page, 2); await page.emulateMedia({reducedMotion: 'reduce'});
  await page.waitForFunction(() => document.getElementById('motionBtn').getAttribute('aria-pressed') === 'false', null, {timeout: 15000, polling: 100}).catch(() => {}); // the browser reports the change on its own next frame
  await step(page, 2);
  assert.equal(await pressed('motionBtn'), 'false', 'reduced motion stops the wind'); assert.equal(await waiting(), 0);
  await page.click('#motionBtn'); await step(page, 2); assert.equal(await waiting(), 1, 'an explicit Play is still honored');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); }); await step(page, 2); assert.equal(await waiting(), 0, 'rests while hidden');
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); assert.equal(await waiting(), 1, 'resumes when shown');
  assert.deepEqual(faults, []);
  await page.evaluate(() => { const c = document.getElementById('stage'); (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext(); }); await page.waitForTimeout(300);
  assert.match(await page.textContent('#fallback'), /context lost/); assert.ok(await page.locator('#motionBtn').isDisabled()); await close();
  const none = await open(page_, {init: NO_WEBGL}); assert.ok(await none.page.locator('#fallback').isVisible()); assert.ok(await none.page.locator('#motionBtn').isDisabled()); await none.close();
  const small = await open(page_, {init: FRAME_BY_FRAME, ...phone}); await step(small.page, 2); assert.ok(await noOverflow(small.page));
  assert.ok(await small.page.evaluate(() => [...document.querySelectorAll('header button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && b.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)); })), 'every control is visible and tappable on a phone');
  await shot(small.page, 'body', 'landscape-adaptation-phone'); await small.close();
});
test('Underwater: shaders compile, light responds, motion is opt-in and pauses', {skip}, async () => {
  const {page, faults, close} = await open('mengto-underwater/index.html');
  assert.match(await page.textContent('#status'), /Renderer initialized/);
  const first = await shot(page, '#view', 'underwater');
  assert.ok(await changed(first, await shot(page, '#view')) === 0, 'starts still');
  for (const [id, value] of [['pitch', 55], ['sun', 70], ['gain', 0]]) {
    const old = await shot(page, '#view'); await slide(page, id, value);
    assert.ok(await changed(old, await shot(page, '#view')) > .02, id);
  }
  await page.selectOption('#quality', '.75'); await page.click('#reset'); await page.waitForTimeout(600);
  assert.ok(await changed(first, await shot(page, '#view')) < .001, 'reset');
  await page.click('#motion'); await page.waitForTimeout(2000); await page.click('#motion'); await page.waitForTimeout(500);
  const moved = await shot(page, '#view'); assert.ok(await changed(first, moved) > .01, 'moved');
  await page.waitForTimeout(500); assert.equal(await changed(moved, await shot(page, '#view')), 0, 'paused');
  assert.deepEqual(faults, []); await close();
  const none = await open('mengto-underwater/index.html', {init: NO_WEBGL}); assert.match(await none.page.textContent('#status'), /Renderer unavailable/); assert.match(await (await none.page.request.get(none.page.url())).text(), /role="status">[^<]*WebGL2/, 'says what it needs before trying'); await none.close();
  const small = await open('mengto-underwater/index.html', phone); assert.ok(await noOverflow(small.page)); await small.close();
});
test('CARVE: tools, keep, depth, turn and pull apart all work, and the numbers add up', {skip}, async () => {
  const {page, faults, close} = await open('carve-boolean-solid/index.html');
  const first = await shot(page, '#view', 'carve'), volume = async () => parseFloat(await page.textContent('#volume'));
  const left = await volume(); await pick(page, 'keep'); const taken = await volume();
  assert.ok(left > 1 && taken > 1 && Math.abs(left + taken - 100) < .11, `${left} + ${taken}`);
  assert.ok(await changed(first, await shot(page, '#view')) > .05, 'keep');
  await slide(page, 'apart', 80); await shot(page, '#view', 'carve-apart');
  await page.click('#reset'); await page.waitForTimeout(500);
  assert.ok(await changed(first, await shot(page, '#view')) < .001, 'reset');
  for (const tool of ['sphere', 'drill']) { const old = await shot(page, '#view'); await pick(page, tool); assert.ok(await changed(old, await shot(page, '#view', 'carve-' + tool)) > .02, tool); }
  let last = 100.1;
  await pick(page, 'block');
  for (const depth of [0, 40, 80, 100]) { await slide(page, 'depth', depth); const now = await volume(); assert.ok(now < last, `deeper removes more at ${depth}`); last = now; }
  const old = await shot(page, '#view'); await page.focus('#view'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(400);
  assert.ok(await changed(old, await shot(page, '#view')) > .02, 'keyboard turn');
  assert.deepEqual(faults, []);
  await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForTimeout(300);
  assert.match(await page.textContent('#status'), /context was lost/); assert.ok(await page.locator('#depth').isDisabled()); await close();
  const none = await open('carve-boolean-solid/index.html', {init: NO_WEBGL}); assert.ok(await none.page.locator('#still').isVisible()); assert.match(await none.page.textContent('#status'), /diagram is shown/); await none.close();
  const small = await open('carve-boolean-solid/index.html', phone); assert.ok(await noOverflow(small.page)); await shot(small.page, 'body', 'carve-phone'); await small.close();
});
test('WAKE: each trail runs, pauses, steers by keyboard and pointer, and respects reduced motion', {skip}, async () => {
  const {page, faults, close} = await open('wake-particle-trails/index.html');
  for (const trail of ['sparks', 'mist', 'ribbons']) {
    await pick(page, trail); await page.waitForTimeout(3500);
    const a = await shot(page, '#view', 'wake-' + trail); await page.waitForTimeout(500);
    assert.ok(await changed(a, await shot(page, '#view')) > .001, trail + ' moves');
  }
  await page.click('#motion'); await page.waitForTimeout(400); const held = await shot(page, '#view'); await page.waitForTimeout(500);
  assert.equal(await changed(held, await shot(page, '#view')), 0, 'paused');
  await page.click('#motion'); await page.mouse.move(200, 250); await page.waitForTimeout(600);
  assert.equal(await page.getAttribute('#auto', 'aria-pressed'), 'false', 'pointer takes over');
  assert.deepEqual(faults, []); await close();
  const calm = await open('wake-particle-trails/index.html', still);
  assert.equal(await calm.page.textContent('#motion'), 'Play'); assert.match(await calm.page.textContent('#status'), /reduced motion/);
  const a = await shot(calm.page, '#view', 'wake-reduced'); await calm.page.waitForTimeout(700); assert.equal(await changed(a, await shot(calm.page, '#view')), 0, 'stays still');
  await calm.page.mouse.move(200,250); await calm.page.waitForTimeout(400);
  const pointerStill = await shot(calm.page, '#view'); assert.ok(await changed(a,pointerStill) > .001, 'pointer steers while paused');
  await calm.page.focus('#view'); await calm.page.keyboard.press('ArrowRight'); await calm.page.waitForTimeout(400);
  assert.ok(await changed(pointerStill, await shot(calm.page, '#view')) > .001, 'keyboard steers while paused'); await calm.close();
  const none = await open('wake-particle-trails/index.html', {init: NO_WEBGL}); assert.match(await none.page.textContent('#status'), /could not start WebGL2/); await none.close();
  const small = await open('wake-particle-trails/index.html', phone); assert.ok(await noOverflow(small.page)); await shot(small.page, 'body', 'wake-phone'); await small.close();
});


test('CARVE and WAKE: explicit teardown and remount', {skip}, async () => {
 for (const sample of ['carve-boolean-solid','wake-particle-trails']) {
  const {page,faults,close}=await open(sample+'/index.html',still);
  await page.evaluate(async()=>{const mod=await import('./scene.mjs'); mod.unmount(); mod.unmount();});
  assert.ok(await page.locator('#controls').evaluate(el=>el.disabled));
  for(let i=0;i<2;i++) {
   await page.evaluate(async()=>{const mod=await import('./scene.mjs');mod.mount();});
   await page.waitForTimeout(500);
   assert.ok(await page.locator('#controls').evaluate(el=>!el.disabled));
   const first=await shot(page,'#view');
   await page.focus('#view');await page.keyboard.press('ArrowRight');await page.waitForTimeout(500);
   assert.ok(await changed(first,await shot(page,'#view'))>.001,sample+' responds after remount');
   await page.evaluate(async()=>{const mod=await import('./scene.mjs');mod.unmount();});
   assert.ok(await page.locator('#controls').evaluate(el=>el.disabled));
  }
  assert.deepEqual(faults,[]);await close();
 }
});

// Playwright's touch screen only taps, so a real finger drag goes through Chromium's own protocol.
const swipe = async (page, [x, y], [dx, dy]) => {
  const cdp = await page.context().newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
  await touch('touchStart', [{x, y}]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [{x: x + dx * i, y: y + dy * i}]);
  await touch('touchEnd', []); await page.waitForTimeout(250);
};
const TURNED_BY_TOUCH = ['ascent-atmosphere', 'carve-boolean-solid', 'cumulus-volumetric-clouds', 'doorway-portal', 'filament-procedural-lamp', 'glasswork-refraction', 'meld-distance-sculpture', 'nave-light-shafts', 'seachange-environment-transition', 'tare-model-weight', 'trace-reference-object', 'wake-particle-trails'];
test('phones: a finger on the picture drives it in every direction, and there is always room beside it to scroll', {skip}, async () => {
  const chromiumOnly = browser.browserType().name() === 'chromium';
  for (const size of [phone.viewport, {width: 844, height: 390}]) for (const sample of TURNED_BY_TOUCH) {
    // How a touch is shared out depends on the page, not the scene, so the scene is left out to keep this quick.
    const context = await browser.newContext({...phone, viewport: size, deviceScaleFactor: 1}), page = await context.newPage(); opened.push(context);
    await page.route(/\.mjs$/, route => route.abort()); await page.goto(`${origin}/catalog/examples/${sample}/index.html`);
    const found = await page.evaluate(() => {
      const view = document.getElementById('view'), still = document.getElementById('still'), end = document.documentElement.scrollHeight - innerHeight;
      view.hidden = false; if (still) still.style.display = 'none';
      window.seen = {}; for (const type of ['pointermove', 'pointercancel', 'pointerup']) view.addEventListener(type, e => { (seen[type] ||= []).push(Math.round(e.clientY)); });
      const scrolls = e => { for (; e; e = e.parentElement) if (!/auto|pan-y|manipulation/.test(getComputedStyle(e).touchAction)) return false; return true; };
      let room = 1;
      for (let top = 0; top <= end; top += 40) {
        scrollTo(0, top); let free = 0, all = 0;
        for (let y = 5; y < innerHeight; y += 10) for (let x = 10; x < innerWidth; x += 20) { all++; if (scrolls(document.elementFromPoint(x, y))) free++; }
        room = Math.min(room, free / all);
      }
      view.scrollIntoView({block: 'center'}); window.top0 = scrollY; const box = view.getBoundingClientRect();
      const on = (x, y) => document.elementFromPoint(x, y) === view; let at = null;
      for (let y = innerHeight - 10; y > 70 && !at; y -= 10) for (const x of [.15, .5, .85].map(part => Math.round(box.left + box.width * part))) if (on(x, y) && on(x, y - 30) && on(x, y - 60)) { at = [x, y]; break; }
      return {touch: getComputedStyle(view).touchAction, end, room, at};
    });
    const name = `${sample} at ${size.width}x${size.height}`;
    assert.equal(found.touch, 'pinch-zoom', name); assert.ok(found.end === 0 || found.room > .2, `${name}: ${found.room} left to scroll with`); assert.ok(found.at, name);
    if (chromiumOnly) {
      await swipe(page, found.at, [0, -6]);
      // Every place the finger went must reach the picture. The browser may report one more in between, so the places count, not the number of reports.
      const {pointermove = [], pointerup = [], pointercancel = [], scrolled} = await page.evaluate(() => ({...seen, scrolled: scrollY - top0})), path = Array.from({length: 10}, (_, i) => found.at[1] - 6 * (i + 1));
      assert.deepEqual({missed: path.filter(y => !pointermove.includes(y)), last: pointermove.at(-1), lifted: pointerup.length, cancelled: pointercancel.length, scrolled}, {missed: [], last: path[9], lifted: 1, cancelled: 0, scrolled: 0}, `${name}: ${pointermove}`);
    }
    await context.close();
  }
});
test('CARVE and WAKE: an upward finger drag changes the picture, and CARVE still scrolls from its controls', {skip}, async t => {
  if (browser.browserType().name() !== 'chromium') return t.skip('needs the Chromium protocol to drag a finger');
  for (const sample of ['carve-boolean-solid', 'wake-particle-trails']) {
    const {page, faults, close} = await open(sample + '/index.html', {...phone, ...still, deviceScaleFactor: 1}), old = await shot(page, '#view');
    await swipe(page, [195, 420], [0, -12]); await page.waitForTimeout(400);
    assert.ok(await changed(old, await shot(page, '#view')) > .005, sample); assert.equal(await page.evaluate(() => scrollY), 0, sample);
    if (sample.startsWith('carve')) { await swipe(page, [195, 700], [0, -20]); assert.ok(await page.evaluate(() => scrollY) > 50, 'the page scrolls from outside the picture'); }
    assert.deepEqual(faults, []); await close();
  }
});
test('TRACE on a phone: a finger moves a point, and swiping the picture around it scrolls', {skip}, async t => {
  if (browser.browserType().name() !== 'chromium') return t.skip('needs the Chromium protocol to drag a finger');
  const {page, faults, close} = await open('trace-reference-object/index.html', {...phone, deviceScaleFactor: 1});
  const dot = page.locator('#sheet .dot').nth(4), place = () => dot.evaluate(e => +e.getAttribute('cy')); await dot.scrollIntoViewIfNeeded();
  const box = await dot.boundingBox(), old = await place(), top = await page.evaluate(() => scrollY);
  await swipe(page, [box.x + box.width / 2, box.y + box.height / 2], [0, 3]);
  assert.notEqual(await place(), old, 'the point moved'); assert.equal(await page.evaluate(() => scrollY), top, 'the page did not');
  await page.evaluate(() => scrollTo(0, 0)); const sheet = await page.locator('#sheet').boundingBox();
  await swipe(page, [sheet.x + 8, sheet.y + sheet.height - 12], [0, -15]); assert.ok(await page.evaluate(() => scrollY) > 50, 'the page scrolls from the picture');
  assert.deepEqual(faults, []); await close();
});
test('dragging does not rely on movementX, which Firefox leaves at zero for a finger', () => {
  for (const sample of TURNED_BY_TOUCH) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'catalog/examples', sample, 'scene.mjs'), 'utf8'), /\.movement[XY]/, sample);
});
test('CARVE and WAKE: browser shortcuts are left alone, and a refused restart says so', {skip}, async () => {
  for (const sample of ['carve-boolean-solid', 'wake-particle-trails']) {
    const {page, faults, close} = await open(sample + '/index.html', still);
    const taken = await page.evaluate(() => [{}, {altKey: true}, {ctrlKey: true}, {metaKey: true}].map(k => { const e = new KeyboardEvent('keydown', {key: 'ArrowLeft', ...k, bubbles: true, cancelable: true}); document.getElementById('view').dispatchEvent(e); return e.defaultPrevented; }));
    assert.deepEqual(taken, [true, false, false, false], sample);
    await page.evaluate(async () => { (await import('./scene.mjs')).unmount(); }); await page.evaluate(NO_WEBGL);
    await page.evaluate(async () => { (await import('./scene.mjs')).mount(); });
    assert.match(await page.textContent('#status'), /could not start WebGL2/, sample); assert.ok(await page.locator('#controls').evaluate(e => e.disabled)); assert.ok(await page.locator('#view').isHidden());
    assert.ok(!faults.some(f => f.startsWith('error:')), sample + ': ' + faults); await close();
  }
});

test('ASCENT: sky colors follow the physics from ground to space, and every control works', {skip}, async () => {
  const wide = {init: FRAME_BY_FRAME, viewport: {width: 640, height: 480}}, sample = 'ascent-atmosphere/index.html';
  const settled = page => page.waitForFunction(() => document.getElementById('status').textContent === '' && !document.getElementById('controls').disabled, null, {timeout: 600000, polling: 200});
  // Noted by the page at the moment it says it is working, so a fast machine cannot finish before anyone looks.
  const watch = () => new MutationObserver(() => {
    const status = document.getElementById('status'), still = document.getElementById('still'), view = document.getElementById('view');
    if (!window.whileLoading && status?.textContent.startsWith('Working out')) window.whileLoading = {diagram: still.checkVisibility(), sky: view.checkVisibility()};
  }).observe(document, {subtree: true, childList: true, characterData: true});
  const {page, faults, close} = await open(sample + '?bounces=1', {...wide, init: {content: `(${FRAME_BY_FRAME})(); (${watch})();`}}), waiting = () => page.evaluate(() => window.framesWaiting());
  await page.waitForFunction(() => window.whileLoading, null, {timeout: 60000, polling: 100});
  assert.deepEqual(await page.evaluate(() => window.whileLoading), {diagram: true, sky: false}, 'diagram while loading');
  await settled(page); await step(page, 2); assert.equal(await waiting(), 0, 'no frames while still');
  const set = async (climb, sun, cloud = 0) => { for (const [id, v] of [['climb', climb], ['sun', sun], ['cloud', cloud]]) await page.locator('#' + id).fill(String(v)); await step(page, 2); };
  const picture = name => shot(page, '#view', name);
  // Average color of a patch, given as fractions of the picture, on the side away from the sun.
  const patch = async y => judge.evaluate(async ([s, y]) => {
    const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const d = g.getImageData(i.width * .08, i.height * y, i.width * .2, 8).data, sum = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) sum[j] += d[k + j] / (d.length / 4); return sum;
  }, [await picture(), y]);
  await set(100, 50); const [dayR, , dayB] = await patch(.04); assert.ok(dayB > dayR * 1.25, `day sky is blue: ${dayR}, ${dayB}`);
  await set(100, -2); const [duskR, , duskB] = await patch(.36); assert.ok(duskR > duskB * 1.25, `low sky after sunset is red: ${duskR}, ${duskB}`);
  await set(620, 50); const space = await patch(.04); assert.ok(Math.max(...space) < 12, `sky is black in orbit: ${space}`);
  await set(300, 12, 45); let last = await picture('ascent-low');
  const answers = async (name, act, least = .02) => { await act(); assert.ok(await waiting() > 0, name + ' asks for a frame'); await step(page, 2); assert.equal(await waiting(), 0, name + ' then rests'); const now = await picture(); assert.ok(await changed(last, now) > least, name); last = now; };
  for (const [id, v] of [['climb', 450], ['sun', 40], ['cloud', 95]]) await answers(id, () => page.locator('#' + id).fill(String(v)));
  await page.focus('#view'); for (const key of ['ArrowLeft', 'ArrowDown']) await answers(key, () => page.keyboard.press(key), .01);
  await answers('drag', async () => { await page.mouse.move(300, 200); await page.mouse.down(); await page.mouse.move(420, 180, {steps: 4}); await page.mouse.up(); }, .01);
  assert.equal(await page.evaluate(() => { const e = new KeyboardEvent('keydown', {key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true}); document.getElementById('view').dispatchEvent(e); return e.defaultPrevented; }), false, 'browser shortcuts still work');
  // The climb: opt-in, pausable, interrupted by a reduced-motion change, and it finishes at the top.
  const height = () => page.textContent('#height');
  await set(0, 20); const low = await height(); await page.click('#motion'); await step(page, 10); assert.notEqual(await height(), low); assert.equal(await waiting(), 1);
  await page.click('#motion'); await step(page, 2); const held = await height(); await step(page, 3); assert.equal(await height(), held); assert.equal(await waiting(), 0, 'paused');
  await page.click('#motion'); await step(page, 2); await page.emulateMedia({reducedMotion: 'reduce'}); await page.waitForFunction(() => document.getElementById('motion').textContent !== 'Pause', null, {timeout: 15000, polling: 100}); await step(page, 2); assert.equal(await waiting(), 0, 'reduced motion stops the climb');
  await page.locator('#climb').fill('990'); await step(page, 1); await page.click('#motion'); await step(page, 12); assert.equal(await height(), '20,000 km'); assert.equal(await waiting(), 0, 'stops at the top');
  await set(200, 12, 45); last = await picture(); await page.locator('input[value=dusty]').check({force: true}); await page.waitForTimeout(300); await settled(page); await step(page, 2); assert.ok(await changed(last, last = await picture('ascent-dust')) > .3, 'different air, different sky');
  // Teardown twice, then start again.
  await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); m.unmount(); }); assert.ok(await page.locator('#climb').isDisabled()); assert.ok(await page.locator('#still').isVisible());
  const fresh = [];
  for (let i = 0; i < 2; i++) { await page.evaluate(async () => { (await import('./scene.mjs')).mount(); }); await settled(page); await step(page, 2); fresh.push(await picture()); }
  assert.ok(await changed(...fresh) < .001, 'every fresh start looks the same');
  await page.focus('#view'); last = fresh[1]; await answers('keys after remount', () => page.keyboard.press('ArrowLeft'), .01);
  assert.deepEqual(faults, []);
  await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForTimeout(300);
  assert.match(await page.textContent('#status'), /context was lost/); assert.ok(await page.locator('#climb').isDisabled()); await close();
  const none = await open(sample, {init: NO_WEBGL}); assert.ok(await none.page.locator('#still').isVisible()); assert.match(await none.page.textContent('#status'), /diagram is shown/); await none.close();
  // Default quality, on a phone-sized screen.
  const small = await open(sample, {init: FRAME_BY_FRAME, ...phone, deviceScaleFactor: 1}); await settled(small.page); await step(small.page, 2); assert.ok(await noOverflow(small.page)); await shot(small.page, 'body', 'ascent-phone'); assert.deepEqual(small.faults, []); await small.close();
});

// Shared by the two samples below: each control must ask for a frame, change the picture, then rest.
const watcher = page => {
  const waiting = () => page.evaluate(() => window.framesWaiting()), state = {last: null};
  const answers = async (name, act, least = .02) => { await act(); assert.ok(await waiting() > 0, name + ' asks for a frame'); await step(page, 2); assert.equal(await waiting(), 0, name + ' then rests'); const now = await shot(page, '#view'); assert.ok(await changed(state.last, now) > least, name); state.last = now; };
  const begin = async name => { await step(page, 2); assert.equal(await waiting(), 0, 'no frames while still'); return state.last = await shot(page, '#view', name); };
  const slide = (id, v) => answers(id + ' ' + v, () => page.locator('#' + id).fill(String(v)));
  const choose = v => answers(v, () => page.locator(`input[value=${v}]`).check({force: true}));
  return {waiting, answers, begin, slide, choose, state};
};
const teardown = async (page, w, faults) => {
  const fresh = [];
  for (let i = 0; i < 2; i++) {
    await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); m.unmount(); }); assert.ok(await page.locator('#still').isVisible()); assert.ok(await page.evaluate(() => document.getElementById('controls').disabled));
    await page.evaluate(async () => { (await import('./scene.mjs')).mount(); }); await step(page, 2); fresh.push(await shot(page, '#view'));
  }
  assert.ok(await changed(...fresh) < .001, 'every fresh start looks the same');
  assert.equal(await page.evaluate(() => { const e = new KeyboardEvent('keydown', {key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true}); document.getElementById('view').dispatchEvent(e); return e.defaultPrevented; }), false, 'browser shortcuts still work');
  assert.deepEqual(faults, []);
  await page.evaluate(() => document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await page.waitForTimeout(300);
  assert.match(await page.textContent('#status'), /context was lost/); assert.ok(await page.evaluate(() => document.getElementById('controls').disabled));
};
const edges = async (sample, name) => {
  const none = await open(sample, {init: NO_WEBGL}); assert.ok(await none.page.locator('#still').isVisible()); assert.match(await none.page.textContent('#status'), /diagram is shown/); await none.close();
  const small = await open(sample, {init: FRAME_BY_FRAME, ...phone, deviceScaleFactor: 1}); await step(small.page, 2); assert.ok(await noOverflow(small.page)); await shot(small.page, 'body', name); assert.deepEqual(small.faults, []); await small.close();
};

// How far two pictures differ once each 16-pixel block is averaged. Blades of grass cancel out; a shifted or recolored view does not.
const drift = (a, b) => judge.evaluate(async pair => {
  const [p, q] = await Promise.all(pair.map(async s => {
    const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0);
    const {data} = g.getImageData(0, 0, i.width, i.height), w = i.width >> 4, h = i.height >> 4, sum = new Float64Array(w * h * 3); for (let y = 0; y < h * 16; y++) for (let x = 0; x < w * 16; x++) for (let k = 0; k < 3; k++) sum[((y >> 4) * w + (x >> 4)) * 3 + k] += data[(y * i.width + x) * 4 + k] / 256; return sum;
  }));
  return p.reduce((all, v, i) => all + Math.abs(v - q[i]), 0) / p.length;
}, [a, b]);
test('DOORWAY: another world shows only through the door, and you can walk through and look back', {skip}, async () => {
  const sample = 'doorway-portal/index.html', {page, faults, close} = await open(sample, {init: FRAME_BY_FRAME, viewport: {width: 640, height: 520}});
  const w = watcher(page), first = await w.begin('doorway'), where = () => page.textContent('#whereOut');
  // Changing the world beyond must not touch anything outside the doorway.
  const beyond = await judge.evaluate(async ([a, b]) => {
    const read = async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
    const [p, q] = [await read(a), await read(b)]; let inside = 0, outside = 0;
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const i = (y * p.width + x) * 4, d = Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]); if (d > 24) Math.abs(x / p.width - .5) < .16 ? inside++ : outside++; }
    return {inside, outside};
  }, [first, (await w.choose('desert'), w.state.last)]);
  assert.ok(beyond.inside > 2000 && beyond.outside === 0, JSON.stringify(beyond));
  await w.choose('night'); await w.slide('soft', 80); await w.slide('soft', 0); await w.choose('meadow');
  await w.slide('walk', 300); assert.equal(await where(), 'in the snow');
  // Crossing: the picture just before the door and just after it must nearly match.
  await page.evaluate(() => { const gl = document.getElementById('view').getContext('webgl2'), link = gl.linkProgram; window.compiled = 0; gl.linkProgram = function (p) { window.compiled++; return link.call(this, p); }; });
  await page.locator('#walk').fill('493'); await step(page, 2); const before = await shot(page, '#view'); await page.locator('#walk').fill('500'); await step(page, 2); const inside = await shot(page, '#view'); await page.locator('#walk').fill('507'); await step(page, 2); const after = w.state.last = await shot(page, '#view', 'doorway-meadow');
  assert.equal(await page.evaluate(() => window.compiled), 0, 'no material compiles again at the door, which would show as a stutter');
  // Compare with another step of the same length, clear of the door. Checked by hand: a sideways shift, a leap ahead and a change of brightness at the door each fail.
  await page.locator('#walk').fill('514'); await step(page, 2); const past = await shot(page, '#view'), usual = await drift(w.state.last, past); w.state.last = past;
  for (const d of [await drift(before, inside), await drift(inside, after)]) assert.ok(d < usual * 1.35, `no jump at the door: ${d} against ${usual}`); assert.equal(await where(), 'in the meadow');
  await w.slide('walk', 640); await w.answers('turn', () => page.click('#turn')); await shot(page, '#view', 'doorway-looking-back');
  await page.focus('#view'); for (const key of ['ArrowLeft', 'ArrowUp']) await w.answers(key, () => page.keyboard.press(key), .01);
  await w.answers('drag', async () => { await page.mouse.move(300, 200); await page.mouse.down(); await page.mouse.move(380, 190, {steps: 4}); await page.mouse.up(); });
  // The walk: opt-in, pausable, stopped by reduced motion, ends by itself.
  await page.locator('#walk').fill('0'); await step(page, 2); await page.click('#motion'); await step(page, 6); assert.equal(await w.waiting(), 1); assert.notEqual(await page.inputValue('#walk'), '0');
  await page.click('#motion'); await step(page, 2); const held = await page.inputValue('#walk'); await step(page, 3); assert.equal(await page.inputValue('#walk'), held); assert.equal(await w.waiting(), 0, 'paused');
  await page.click('#motion'); await step(page, 2); await page.emulateMedia({reducedMotion: 'reduce'}); await page.waitForFunction(() => document.getElementById('motion').textContent !== 'Pause', null, {timeout: 15000, polling: 100}); await step(page, 2); assert.equal(await w.waiting(), 0, 'reduced motion stops the walk');
  await page.locator('#walk').fill('985'); await step(page, 1); await page.click('#motion'); await step(page, 8); assert.equal(await page.inputValue('#walk'), '1000'); assert.equal(await w.waiting(), 0, 'stops at the end');
  await teardown(page, w, faults); await close(); await edges(sample, 'doorway-phone');
});
test('GLASSWORK: light is moved, not invented, and every control works', {skip}, async () => {
  const sample = 'glasswork-refraction/index.html', {page, faults, close} = await open(sample, {init: FRAME_BY_FRAME, viewport: {width: 900, height: 560}});
  const w = watcher(page), first = await w.begin('glasswork');
  // Measure the light that lands on the table, in units where 1 is unblocked light over 1 square unit.
  const light = await page.evaluate(async () => {
    const T = await import('three'), {createGlass} = await import('./glass.mjs'), renderer = new T.WebGLRenderer(), key = new T.DirectionalLight(); key.position.set(2, 5, -2);
    const glass = createGlass(renderer, {light: key}), out = {};
    for (const [name, bend, rainbow, color] of [['air', 1, 0, '#fff'], ['glass', 1.5, 0, '#fff'], ['rainbow', 1.5, 1, '#fff'], ['amber', 1.5, 0, '#e08a1e']]) {
      glass.set({bend, rainbow, color}); glass.update();
      const size = 1024, raw = new Uint16Array(size * size * 4); renderer.readRenderTargetPixels(glass.pool, 0, 0, size, size, raw);
      const total = [0, 0, 0]; let peak = 0, bright = 0; for (let i = 0; i < raw.length; i += 4) { for (let c = 0; c < 3; c++) total[c] += T.DataUtils.fromHalfFloat(raw[i + c]); const v = T.DataUtils.fromHalfFloat(raw[i + 1]); peak = Math.max(peak, v); bright += v > 1.05; }
      out[name] = {total: total.map(t => t * 81 / (size * size)), peak, bright};
    }
    glass.dispose(); glass.dispose(); renderer.dispose(); return out;
  });
  const expected = Math.PI * .92; // a ball of radius 1 stops a disc of area pi; .92 gets through
  assert.ok(Math.abs(light.air.total[1] / expected - 1) < .03, `straight through: ${light.air.total[1]} vs ${expected}`);
  assert.ok(light.air.bright < 10 && light.glass.bright > 500, `only bending gathers light: ${light.air.bright}, ${light.glass.bright}`);
  assert.ok(light.glass.total[1] < expected * 1.02 && light.glass.total[1] > expected * .7, `bending adds no light: ${light.glass.total[1]}`);
  assert.ok(light.glass.peak > 8, `a glass ball focuses: ${light.glass.peak}`);
  for (const t of light.rainbow.total) assert.ok(t > expected * .7 && t < expected * 1.02, `each color is kept: ${light.rainbow.total}`);
  assert.ok(light.amber.total[0] > light.amber.total[2] * 2, 'amber glass passes red and holds back blue');
  for (const form of ['gem', 'bottle']) { await w.choose(form); await shot(page, '#view', 'glasswork-' + form); }
  for (const color of ['amber', 'sea', 'clear']) await w.choose(color);
  await w.choose('sphere'); // a ball shows color splitting over the largest area
  for (const [id, v] of [['rainbow', 100], ['bend', 210], ['frost', 80], ['frost', 0], ['sun', -120]]) await w.slide(id, v);
  await w.answers('reset', () => page.click('#reset')); assert.ok(await changed(first, w.state.last) < .001, 'reset');
  await page.focus('#view'); for (const key of ['ArrowLeft', 'ArrowUp']) await w.answers(key, () => page.keyboard.press(key));
  await w.answers('drag', async () => { await page.mouse.move(300, 200); await page.mouse.down(); await page.mouse.move(380, 190, {steps: 4}); await page.mouse.up(); });
  await teardown(page, w, faults); await close(); await edges(sample, 'glasswork-phone');
});


test('CARVE and WAKE preserve browser keyboard shortcuts', {skip}, async () => {
 for (const sample of ['carve-boolean-solid','wake-particle-trails']) {
  const {page,faults,close}=await open(sample+'/index.html',still);
  const results=await page.evaluate(()=>['ctrlKey','metaKey','altKey'].map(key=>{
    const event=new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true,[key]:true});
    document.getElementById('view').dispatchEvent(event);return event.defaultPrevented;
  }));
  assert.deepEqual(results,[false,false,false],sample+' must leave browser shortcuts alone');
  assert.deepEqual(faults,[]);await close();
 }
});
