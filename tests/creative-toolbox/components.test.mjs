// Runs the phase 4 templates and component kits in Chromium and checks what a person would see and do.
// Needs Playwright, found the same way as browser.test.mjs. These pages use no WebGL.
import test, {before, after, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let chromium;
try { chromium = createRequire(path.join(process.env.PLAYWRIGHT_DIR || ROOT, 'x.js'))('playwright').chromium; }
catch (error) { if (process.env.PRAXIS_REQUIRE_BROWSER) throw error; }
const skip = chromium ? false : 'Playwright is not installed';
const PAGES = ['components-tactile-controls', 'components-working-parts', 'template-quay-operations', 'template-tidehouse-restaurant', 'template-loudfield-festival', 'template-margin-longread'];
const [TACTILE, PARTS, QUAY, TIDEHOUSE, LOUDFIELD, MARGIN] = PAGES;
let browser, opened = [];
before(async () => { if (!skip) browser = await chromium.launch(); });
after(() => browser?.close());
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close())); });

// Opened as plain files, because the pages promise to work without a server.
async function open(name, {clock, init, shot, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 1280, height: 860}, ...options}), page = await context.newPage(), faults = [];
  opened.push(context); context.setDefaultTimeout(15000);
  page.on('pageerror', e => faults.push('error: ' + e.message)); page.on('console', m => m.type() === 'error' && faults.push('console: ' + m.text()));
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); }); page.on('requestfailed', r => faults.push('failed: ' + r.url()));
  if (clock) await page.clock.install({time: clock}); if (init) await page.addInitScript(init);
  await page.goto(pathToFileURL(path.join(ROOT, 'catalog/examples', name, 'index.html')).href);
  if (options.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready); // without scripts, Playwright's Firefox never settles a promise
  // One picture per page and size, taken in the load checks. The behaviour checks reopen pages many times and need none.
  if (shot && process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); const picture = {path: path.join(process.env.PRAXIS_SHOTS, `${name}-${options.viewport?.width || 1280}.png`), fullPage: true};
    // GitHub's Chromium now and then refuses its first capture. The picture is a record, not a check, so ask once more.
    await page.screenshot(picture).catch(async () => { await page.waitForTimeout(500); await page.screenshot(picture); }); }
  return {page, faults, text: s => page.locator(s).innerText(), attr: (s, a) => page.locator(s).getAttribute(a)};
}
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true};
const active = page => page.evaluate(() => document.activeElement.id || document.activeElement.className || document.activeElement.tagName);

// Contrast of visible text against its nearest painted flat background. Pictures and gradients are skipped.
const lowContrast = page => page.evaluate(() => {
  const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  const rgba = c => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); const d = canvas.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const light = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const bad = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg,[aria-hidden=true],:disabled') || ![...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || !el.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
    const box = el.getBoundingClientRect(), style = getComputedStyle(el); if (box.width < 3 || style.clipPath !== 'none') continue;
    let at = el, back = null; while (at && !back) { const s = getComputedStyle(at); if (s.backgroundImage !== 'none') break; const c = rgba(s.backgroundColor); if (c[3] > .98) back = c; at = at.parentElement; }
    if (!back) continue;
    const a = light(rgba(style.color).slice(0, 3)), b = light(back.slice(0, 3)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), px = parseFloat(style.fontSize);
    if (ratio < (px >= 24 || (px >= 18.66 && style.fontWeight >= 700) ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} "${el.textContent.trim().slice(0, 30)}"`);
  }
  return bad;
});

for (const name of PAGES) test(`${name}: clean load, readable text, phone layout, names, and content without scripts`, {skip}, async () => {
  const wide = await open(name, {shot: true}); assert.deepEqual(await lowContrast(wide.page), []);
  const unnamed = await wide.page.evaluate(() => [...document.querySelectorAll('button,input,select,a')].filter(e => e.checkVisibility() && !(e.ariaLabel || e.textContent.trim() || e.labels?.[0]?.textContent.trim())).map(e => e.outerHTML)); assert.deepEqual(unnamed, []);
  assert.equal(await wide.page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map(e => e.id); return ids.length - new Set(ids).size; }), 0, 'ids are unique');
  const dead = () => [...document.querySelectorAll('a[href^="#"]')].filter(a => a.checkVisibility() && a.hash && a.hash !== '#top' && !document.querySelector(a.hash)?.getClientRects().length).map(a => a.hash);
  assert.deepEqual(await wide.page.evaluate(dead), [], 'in-page links have somewhere to land');
  assert.deepEqual(wide.faults, []);
  const small = await open(name, {...phone, shot: true}); assert.deepEqual(await small.page.evaluate(dead), []);
  assert.ok(await small.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll'); assert.deepEqual(await lowContrast(small.page), []); assert.deepEqual(small.faults, []);
  const plain = await open(name, {javaScriptEnabled: false}); assert.ok((await plain.text('body')).length > 200);
});

test('Tactile: every control works by keyboard, tip closes, stillness is honoured', {skip}, async () => {
  const {page, text, attr, faults} = await open(TACTILE);
  await page.focus('#lever'); await page.keyboard.press('Space'); assert.equal(await text('#lever-out'), 'Pump on');
  await page.focus('#knob input'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); assert.equal(await text('#knob-out'), 'Heat 3');
  await page.waitForTimeout(500); assert.equal(await page.evaluate(() => Math.round(new DOMMatrix(getComputedStyle(document.querySelector('.dial')).transform).b * 100)), 0, 'dial points up at 3');
  await page.focus('#stop'); await page.keyboard.press('Enter'); assert.equal(await attr('#stop', 'aria-pressed'), 'true');
  await page.click('.tc-key >> nth=2'); assert.equal(await text('#key-out'), 'Enter pressed');
  await page.getByLabel('Zine title').fill('Moth'); assert.equal(await text('#title-out'), 'Moth');
  await page.focus('#save'); await page.keyboard.press('Space'); assert.equal(await text('#save-out'), 'In your list');
  const tip = page.locator('#tip'); assert.ok(!await tip.isVisible()); await page.focus('.tc-tip button'); await tip.waitFor({timeout: 5000}); await page.keyboard.press('Escape'); await tip.waitFor({state: 'hidden', timeout: 5000});
  await page.focus('#still'); await page.hover('.tc-tip'); await tip.waitFor({timeout: 5000});
  await page.keyboard.press('Space'); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.dial')).transitionDuration), '0s');
  assert.deepEqual(faults, []);
  const calm = await open(TACTILE, {reducedMotion: 'reduce'}); assert.ok(await calm.page.isChecked('#still'));
});

test('Working parts: compare, prices and reorder', {skip}, async () => {
  const {page, text, faults} = await open(PARTS);
  const range = page.locator('#compare input'); await range.focus(); await page.keyboard.press('Home'); assert.equal(await range.getAttribute('aria-valuetext'), '0% daylight');
  await page.locator('[value=year]').check({force: true}); await page.waitForTimeout(150); await page.locator('[value=month]').check({force: true}); const turning = +await text('[data-price] >> nth=1');
  assert.ok(turning > 38 && turning < 320, 'turns around from the number on screen, not from an end'); await page.waitForTimeout(600); assert.equal(await text('[data-price] >> nth=1'), '38');
  const order = () => page.$$eval('#stops li', all => all.map(l => l.dataset.id).join());
  const first = await order(); await page.focus('[data-id=mill] .grip'); for (const k of ['Space', 'ArrowDown', 'ArrowDown']) await page.keyboard.press(k); assert.equal(await order(), 'weir,orchard,mill,chapel');
  await page.keyboard.press('Escape'); assert.equal(await order(), first, 'Escape puts it back'); assert.equal(await active(page), 'grip');
  for (const k of ['Space', 'ArrowDown', 'Space']) await page.keyboard.press(k); assert.equal(await order(), 'weir,mill,orchard,chapel'); assert.match(await text('.wp-notices'), /Route order saved/);
  // Rows slide to their new places, so measure only once they have stopped.
  const settled = () => page.waitForFunction(() => !document.querySelector('#stops').getAnimations({subtree: true}).length); await settled();
  const from = await page.locator('[data-id=chapel] .grip').boundingBox(), row = await page.locator('[data-id=chapel]').boundingBox(), to = await page.locator('[data-id=weir]').boundingBox();
  await page.mouse.move(from.x + 20, from.y + 20); await page.mouse.down(); await page.mouse.move(from.x + 20, to.y + 60, {steps: 8}); await page.mouse.move(from.x + 20, to.y - 10, {steps: 4});
  const lifted = await page.locator('[data-id=chapel]').boundingBox(); assert.ok(Math.abs(lifted.y - (to.y - 10 - (from.y + 20 - row.y))) < 2, 'the row stays under the pointer');
  await page.mouse.up(); assert.equal(await order(), 'chapel,weir,mill,orchard');
  // A quick drag reports only a few positions, and the pointer leaves the handle between them.
  await settled(); const grip = await page.locator('[data-id=orchard] .grip').boundingBox(), start = await page.locator('[data-id=chapel]').boundingBox();
  await page.mouse.move(grip.x + 20, grip.y + 20); await page.mouse.down(); await page.mouse.move(grip.x + 20, start.y - 10, {steps: 2}); await page.mouse.up(); assert.equal(await order(), 'orchard,chapel,weir,mill', 'a quick drag lands where it is dropped'); assert.deepEqual(faults, []);
});

test('Working parts: hold, undo and command search', {skip}, async () => {
  const {page, text, faults} = await open(PARTS), hold = page.locator('#hold > button'), stops = page.locator('#stops li'), box = await hold.boundingBox(), press = async ms => { await page.mouse.move(box.x + 40, box.y + 20); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
  await press(600); assert.match(await text('#hold [role=status]'), /Nothing was changed/); assert.equal(await stops.count(), 4);
  await press(60); assert.ok(await page.locator('#hold .ask').isVisible()); assert.equal(await active(page), 'no'); await page.keyboard.press('Escape'); assert.equal(await stops.count(), 4); assert.ok(await hold.isVisible());
  await press(1500); assert.equal(await stops.count(), 0); await page.click('.wp-notices .undo'); assert.equal(await stops.count(), 4, 'undo restores');
  await hold.focus(); await page.keyboard.down('Enter'); await page.waitForTimeout(1500); await page.keyboard.up('Enter'); assert.equal(await stops.count(), 0, 'keyboard hold'); await page.click('.wp-notices .undo');
  await page.focus('#open-command'); await page.keyboard.press('Control+k'); await page.keyboard.type('ann pri'); assert.equal(await page.locator('#command li').count(), 1); await page.keyboard.press('Enter');
  assert.ok(await page.locator('[value=year]').isChecked()); assert.equal(await active(page), 'open-command', 'focus returns');
  await page.click('#open-command'); await page.keyboard.type('zzz'); assert.ok(await page.locator('.none').isVisible()); await page.keyboard.press('Escape'); assert.ok(!await page.locator('#command').isVisible()); assert.deepEqual(faults, []);
});

test('Quay: filter, sort, select and theme', {skip}, async () => {
  const {page, text, faults} = await open(QUAY, {colorScheme: 'light'}), names = () => page.$$eval('tbody tr:not([hidden]) th', all => all.map(e => e.textContent));
  assert.equal(await page.locator('.call').count(), 9);
  await page.fill('#find', 'halden'); await page.selectOption('#status', 'late'); assert.deepEqual(await names(), ['Saltholm']); assert.equal(await page.locator('.call:not(.off)').count(), 1);
  await page.fill('#find', 'nothing'); assert.match(await text('#count'), /No calls match/); await page.fill('#find', ''); await page.selectOption('#status', '');
  await page.getByRole('button', {name: 'Moves'}).click(); assert.equal((await names())[0], 'Mirador'); await page.getByRole('button', {name: 'Moves'}).click(); assert.equal((await names())[0], 'Vannes'); assert.equal(await page.locator('[aria-sort=descending]').count(), 1);
  const block = page.locator('.call', {hasText: 'Saltholm'}); await block.click(); assert.equal(await text('#detail h2'), 'Saltholm'); assert.equal(await page.locator('tr.on').count(), 1);
  await page.keyboard.press('Escape'); assert.ok(!await page.locator('#detail').isVisible()); assert.ok(await block.evaluate(e => e === document.activeElement), 'focus returns to the timeline');
  await page.click('#theme'); await page.waitForTimeout(250); assert.deepEqual(await lowContrast(page), [], 'dark theme'); assert.deepEqual(faults, []);
});

test('Tidehouse: hours, menu filter and booking', {skip}, async () => {
  for (const [when, want] of [['2026-12-30T19:00:00', /Open now until 22:00/], ['2026-12-30T10:00:00', /Opens today at 17:30/], ['2027-01-04T12:00:00', /Opens Wednesday/], ['2026-12-30T23:00:00', /Opens Thursday/]]) assert.match(await (await open(TIDEHOUSE, {clock: new Date(when)})).text('#open-now'), want);
  const {page, text, faults} = await open(TIDEHOUSE, {clock: new Date('2026-12-30T12:00:00')});
  await page.getByLabel('Vegetarian').check(); assert.match(await text('#menu-count'), /8 of 13/); await page.getByLabel('Vegetarian').uncheck(); assert.equal(await page.locator('li.no').count(), 0);
  await page.getByRole('button', {name: 'Request this table'}).click(); assert.equal((await text('#problems')).split('\n').length, 4); assert.equal(await active(page), 'who');
  await page.fill('#who', 'Rae'); await page.fill('#email', 'rae@example.com'); await page.fill('#day', '2027-01-04'); await page.locator('[value="19:00"]').check({force: true});
  await page.keyboard.press('Enter'); await page.getByRole('button', {name: 'Request this table'}).click(); assert.match(await text('#problems'), /closed on Monday/);
  await page.fill('#day', '2027-01-08'); await page.getByRole('button', {name: 'Request this table'}).click(); assert.match(await text('#done'), /2 people, Friday, January 8 at 19:00/); assert.deepEqual(faults, []);
});

test('Loudfield: day tabs, plan, clashes, saving, and blocked storage', {skip}, async () => {
  const {page, text, attr, faults} = await open(LOUDFIELD), act = name => page.locator('.act', {hasText: name});
  await act('Night Ferry').click(); await act('Lowlight Choir').click(); assert.match(await text('#plan-status'), /overlap by 60 minutes/); assert.equal(await page.locator('#picks em').count(), 2);
  await page.focus('#tab-fri'); await page.keyboard.press('ArrowLeft'); assert.equal(await attr('body', 'data-day'), 'sun'); await page.waitForTimeout(450); assert.deepEqual(await lowContrast(page), []);
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(450); assert.deepEqual(await lowContrast(page), []); await act('Bellwether').click();
  await page.getByRole('button', {name: 'Remove Night Ferry'}).click(); assert.match(await text('#plan-status'), /2 acts picked. No clashes/); assert.match(await active(page), /BUTTON/, 'focus stays in the list');
  await page.reload(); assert.equal(await page.locator('#picks li').count(), 2, 'plan is kept'); await page.click('#clear'); assert.match(await text('#plan-status'), /Nothing picked/); assert.deepEqual(faults, []);
  const blocked = await open(LOUDFIELD, {init: () => Object.defineProperty(window, 'localStorage', {get() { throw new Error('blocked'); }})}); await blocked.page.locator('.act').first().click(); assert.match(await blocked.text('#plan-status'), /1 act picked/); assert.deepEqual(blocked.faults, []);
  const small = await open(LOUDFIELD, phone); for (const day of ['fri', 'sat', 'sun']) { await small.page.click('#tab-' + day); assert.deepEqual(await small.page.$$eval('.day:not([hidden]) .act', all => all.filter(a => a.scrollWidth > a.clientWidth || a.scrollHeight > a.clientHeight + 1).map(a => a.textContent)), [], 'every act fits its box'); }
});

test('Margin: figure matches its table, notes, text size and contents', {skip}, async () => {
  const {page, text, attr, faults} = await open(MARGIN, {reducedMotion: 'reduce'}), year = async v => { await page.locator('#year').fill(String(v)); return text('#fig-text'); };
  assert.match(await year(1930), /61 metres/); assert.match(await year(1935), /42 metres left.*then stood 180/); assert.match(await year(2005), /28 metres left.*230/); assert.match(await year(2025), /118 metres/);
  assert.equal(await page.locator('#ghosts path').count(), 3); assert.ok(await page.locator('#n1 b').isVisible()); assert.equal(await page.locator('.ref').first().getAttribute('tabindex'), '-1');
  await page.locator('#ledger').evaluate(e => e.scrollIntoView({behavior: 'instant'})); await page.waitForFunction(() => document.querySelector('.contents [aria-current]').textContent === 'The keeper’s ledger', null, {timeout: 5000});
  const top = () => page.locator('#ledger').evaluate(e => e.getBoundingClientRect().top), old = await top(); await page.evaluate(() => document.querySelector('[value=l]').click()); assert.ok(Math.abs(await top() - old) < 3, 'reading place is kept'); assert.equal(await attr('html', 'data-size'), 'l'); assert.deepEqual(faults, []);
  const tall = await open(MARGIN, {viewport: {width: 1280, height: 1200}, reducedMotion: 'reduce'});
  for (const link of await tall.page.locator('.contents a').all()) { await link.click(); await tall.page.waitForFunction(want => document.querySelector('.contents [aria-current]').textContent === want, await link.textContent(), {timeout: 5000}); }
  const small = await open(MARGIN, phone), note = small.page.locator('#n1'); assert.ok(!await note.isVisible()); await small.page.locator('.ref').first().tap(); assert.ok(await note.isVisible());
  const dark = await open(MARGIN, {colorScheme: 'dark'}); assert.deepEqual(await lowContrast(dark.page), []);
});
