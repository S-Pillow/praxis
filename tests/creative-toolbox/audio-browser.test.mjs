// Runs the three audio samples in a real Chromium. Sound is measured from rendered samples and
// from the page's own state; nobody has listened to it here, and nothing is proved about real
// speakers, headphones, phones or other browsers. Setup is as described in browser.test.mjs.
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
let server, origin, browser, opened = [];
before(async () => {
  if (skip) return;
  server = http.createServer((q, s) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (file.endsWith('favicon.ico')) return s.writeHead(204).end();
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return s.writeHead(404).end();
    s.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done)); origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']});
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { const all = opened; opened = []; await Promise.all(all.map(c => c.close().catch(() => {}))); });

const COUNT_AUDIO = () => { window.made = 0; for (const k of ['AudioContext', 'webkitAudioContext']) if (window[k]) window[k] = class extends window[k] { constructor(...a) { super(...a); window.made++; } }; };
const NO_AUDIO = () => { for (const k of ['AudioContext', 'webkitAudioContext', 'OfflineAudioContext', 'webkitOfflineAudioContext']) delete window[k]; };
const NO_WEBGL = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; };
const phone = {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true};
async function open(sample, {init, ...options} = {}) {
  const context = await browser.newContext({viewport: {width: 900, height: 620}, ...options}), page = await context.newPage(), faults = [], asked = [];
  opened.push(context); context.setDefaultTimeout(60000); if (init) await page.addInitScript(init);
  page.on('pageerror', e => faults.push('error: ' + e.message)); page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
  page.on('request', r => { asked.push(r.url()); if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) faults.push('outside request: ' + r.url()); });
  await page.goto(`${origin}/catalog/examples/${sample}/index.html`); await page.waitForFunction(() => !document.querySelector('fieldset:disabled')); await page.waitForTimeout(300);
  return {page, faults, asked, context, text: id => page.textContent('#' + id), close: () => context.close()};
}
const until = async (check, note, limit = 20000) => { const end = Date.now() + limit; for (;;) { const v = await check(); if (v) return v; if (Date.now() > end) assert.fail('waited too long: ' + note); await new Promise(r => setTimeout(r, 100)); } };
const picture = async (page, name, selector = 'body') => { const png = await page.locator(selector).screenshot(); if (name && process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); fs.writeFileSync(path.join(process.env.PRAXIS_SHOTS, name + '.png'), png); } return png; };
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const hide = (page, hidden) => page.evaluate(h => { if (h) Object.defineProperty(document, 'hidden', {value: true, configurable: true}); else delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }, hidden);

const BELL = 'tidebell-generative-soundscape', bell = page => page.evaluate(async () => (await import('./scene.mjs')).inspect());
test('TIDEBELL: silent until asked, then notes, picture and controls stay in step', {skip}, async () => {
  const {page, faults, asked, text} = await open(BELL, {init: COUNT_AUDIO, viewport: {width: 640, height: 560}});
  assert.equal(await page.evaluate(() => window.made), 0, 'no audio before a click'); assert.ok(!asked.some(u => u.endsWith('Tone.js')), 'library not loaded yet');
  const still = await picture(page, 'tidebell', '#view'); await page.waitForTimeout(400); assert.ok(still.equals(await picture(page, '', '#view')), 'still until asked'); assert.equal((await bell(page)).drawing, false);
  await page.click('#play'); await until(async () => (await bell(page)).notes >= 2, 'notes'); let s = await bell(page);
  assert.ok(s.playing && s.audio === 'running' && s.level > 0, JSON.stringify(s)); assert.ok(!still.equals(await picture(page, 'tidebell-playing', '#view')));
  await page.click('#sound'); assert.equal(await text('sound'), 'Sound is off'); const n = (await bell(page)).notes; await until(async () => (await bell(page)).notes > n, 'picture goes on with sound off'); assert.ok((await bell(page)).level > 0);
  await page.click('#sound'); await page.click('#play'); await until(async () => (await bell(page)).audio === 'suspended', 'pause rests the audio'); const held = (await bell(page)).notes; await page.waitForTimeout(1200); assert.equal((await bell(page)).notes, held, 'paused');
  await page.locator('#stones button').nth(3).click(); await until(async () => (await bell(page)).notes === held + 1, 'a stone button rings while paused');
  await page.focus('#view'); await page.keyboard.press('ArrowRight'); assert.ok((await bell(page)).yaw > -.1); assert.ok(await page.evaluate(() => { const e = new KeyboardEvent('keydown', {key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true}); document.getElementById('view').dispatchEvent(e); return !e.defaultPrevented; }), 'browser shortcuts still work');
  await page.mouse.move(300, 150); await page.mouse.down(); await page.mouse.move(200, 150, {steps: 4}); await page.mouse.up(); assert.ok((await bell(page)).yaw > .1, 'drag turns'); assert.equal((await bell(page)).notes, held + 1, 'a drag does not ring');
  await page.check('input[value=night]', {force: true}); assert.match(await page.locator('#stones').textContent(), /E♭4/); await page.click('#play'); await until(async () => (await bell(page)).playing, 'plays again');
  await hide(page, true); assert.equal((await bell(page)).playing, false); await hide(page, false); await until(async () => (await bell(page)).playing, 'resumes when shown');
  await page.evaluate(async () => { const m = await import('./scene.mjs'); m.unmount(); m.unmount(); }); assert.ok(await page.locator('#controls').evaluate(e => e.disabled)); await until(() => page.evaluate(() => window.Tone.getContext().rawContext.state === 'suspended'), 'teardown silences');
  await page.evaluate(async () => { (await import('./scene.mjs')).mount(); }); await page.click('#play'); await until(async () => (await bell(page)).notes >= 1, 'works after remount');
  assert.deepEqual(faults, []);
});
test('TIDEBELL: rendered sound has direction, headroom and a real mute', {skip}, async () => {
  const {page, faults} = await open(BELL);
  // The reverb is made from random noise, so its left and right differ on every run. Direction is
  // therefore measured on the direct sound, which repeats, and on the attack of the full mix.
  // The turn comes first and the note 0.3 s later, as when a person turns and then rings a stone.
  const measure = options => page.evaluate(async ({stone, yaw = 0, muted, all, dry}) => {
    if (!window.Tone) await import('./lib/Tone.js'); const {createRig} = await import('./score.mjs'), real = window.Tone;
    class Silent extends real.Gain { constructor() { super(0); this.ready = Promise.resolve(); } }
    const kit = dry ? Object.create(real, {Reverb: {value: Silent}}) : real;
    const b = await real.Offline(async () => {
      const rig = await createRig(kit, {volume: 1}); rig.setMuted(!!muted); rig.face(yaw);
      if (all) { rig.play(); for (let i = 0; i < 7; i++) rig.strike(i, .8); } else real.getContext().setTimeout(() => rig.strike(stone, .8), .3);
    }, 1.9, 2, 44100);
    const data = [0, 1].map(c => b.getChannelData(c)), from = Math.max(0, data[0].findIndex(v => Math.abs(v) > 1e-3)), rms = (d, to) => { let sum = 0; for (let i = from; i < to; i++) sum += d[i] * d[i]; return Math.sqrt(sum / (to - from)); };
    let peak = 0; for (const d of data) for (const v of d) peak = Math.max(peak, Math.abs(v));
    return {ratio: rms(data[1], b.length) / rms(data[0], b.length), attack: rms(data[1], from + 4410) / rms(data[0], from + 4410), peak}; // above 1 is louder on the right
  }, options);
  const angles = await page.evaluate(async () => (await import('./score.mjs')).STONES.map(s => s.angle * Math.PI / 180)), dry = true;
  const left = await measure({stone: 0, dry}), right = await measure({stone: 6, dry});
  assert.ok(left.ratio < 1 / 1.3 && left.attack < 1 / 1.3, JSON.stringify(left)); assert.ok(right.ratio > 1.3 && right.attack > 1.3, JSON.stringify(right));
  for (const stone of [0, 6]) { const facing = await measure({stone, dry, yaw: angles[stone]}); for (const k of ['ratio', 'attack']) assert.ok(Math.abs(facing[k] - 1) < .06, `facing stone ${stone} centres it, from its first moment: ${JSON.stringify(facing)}`); }
  const past = await measure({stone: 6, dry, yaw: angles[6] + .6}); assert.ok(past.ratio < .85 && past.attack < .85, 'turning past a stone moves it to the other side: ' + JSON.stringify(past));
  assert.ok(Math.abs((await measure({stone: 6, dry})).ratio - right.ratio) < 1e-6, 'the direct sound repeats');
  const mixed = await measure({stone: 6}), all = await measure({all: true}), mute = await measure({all: true, muted: true});
  assert.ok(mixed.attack > 1.3, 'direction survives the reverb: ' + JSON.stringify(mixed));
  assert.ok(all.peak > .1 && all.peak < 1, 'all at once does not clip: ' + all.peak); assert.ok(mute.peak < 1e-4, 'mute: ' + mute.peak); assert.deepEqual(faults, []);
});
test('TIDEBELL: reduced motion, missing WebGL, missing audio and a phone', {skip}, async () => {
  const calm = await open(BELL, {reducedMotion: 'reduce', viewport: {width: 640, height: 560}}); await calm.page.click('#sound'); // sound off: only our own strike changes the picture
  const rest = await picture(calm.page, '', '#view'); await calm.page.locator('#stones button').nth(2).click(); await calm.page.waitForTimeout(200); assert.ok(!rest.equals(await picture(calm.page, 'tidebell-reduced', '#view')), 'a struck stone lights up'); await calm.close();
  const flat = await open(BELL, {init: NO_WEBGL}); assert.match(await flat.text('status'), /WebGL2/); await flat.page.click('#play'); await until(async () => (await bell(flat.page)).notes >= 1, 'music without a picture'); assert.match(await flat.text('status'), /WebGL2/, 'the reason stays'); await flat.close();
  const mute = await open(BELL, {init: NO_AUDIO}); await mute.page.locator('#stones button').nth(1).click(); await until(async () => (await bell(mute.page)).notes === 1, 'stones answer without audio'); assert.match(await mute.text('status'), /could not start audio/); await mute.close();
  const small = await open(BELL, phone); assert.ok(await fits(small.page)); await picture(small.page, 'tidebell-phone'); assert.deepEqual(small.faults, []);
});

const kit = page => page.evaluate(async () => (await import('./timer.mjs')).sounds.state);
test('DETENT: the timer works by keyboard, mouse and touch size, and sound follows the rules', {skip}, async () => {
  const {page, faults, text} = await open('detent-interface-sounds', {init: COUNT_AUDIO, viewport: {width: 1200, height: 800}});
  assert.equal(await page.evaluate(() => window.made), 0, 'no audio before an action');
  await page.click('#go'); assert.match(await text('message'), /at zero/); await until(async () => (await kit(page)).audio === 'running', 'audio starts in the click');
  await page.focus('#dial'); await page.keyboard.press('PageUp'); await page.keyboard.press('ArrowRight'); assert.equal(await text('time'), '5:30'); assert.equal(await page.getAttribute('#dial', 'aria-valuetext'), '5 minutes 30 seconds'); await page.keyboard.press('End'); assert.equal(await text('time'), '30:00'); await page.keyboard.press('ArrowUp'); assert.equal(await text('time'), '30:00'); await page.keyboard.press('Home');
  const b = await page.locator('#dial').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * .4; await page.mouse.move(cx, cy - r); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(cx + Math.sin(i / 12 * Math.PI / 2) * r, cy - Math.cos(i / 12 * Math.PI / 2) * r); await page.mouse.up(); assert.equal(await text('time'), '7:30', 'a quarter turn'); await picture(page, 'detent');
  await page.keyboard.press('Home'); await page.focus('#dial'); await page.keyboard.press('Home'); await page.keyboard.press('ArrowUp'); await page.click('#fast'); await page.click('#go'); assert.equal(await text('go'), 'Pause'); await until(async () => /Time is up/.test(await text('message')), 'finishes'); assert.equal(await text('time'), '0:00'); assert.equal(await text('go'), 'Start');
  await until(async () => (await kit(page)).ringing === 0, 'sounds end'); await page.click('#sound'); await page.click('#go'); assert.equal((await kit(page)).ringing, 0, 'off means off'); assert.match(await text('message'), /at zero/, 'the message does not need sound');
  await until(async () => (await kit(page)).audio === 'suspended', 'rests when idle'); await page.click('#sound'); await until(async () => (await kit(page)).ringing > 0, 'wakes again', 4000);
  await page.evaluate(async () => { const m = await import('./timer.mjs'); m.unmount(); m.unmount(); m.mount(); }); await page.click('#go'); assert.match(await text('message'), /at zero/); assert.deepEqual(faults, []);
  const none = await open('detent-interface-sounds', {init: NO_AUDIO}); await none.page.focus('#dial'); await none.page.keyboard.press('ArrowUp'); await none.page.click('#go'); assert.equal(await none.text('message'), 'Running.'); assert.deepEqual(none.faults, []);
  const small = await open('detent-interface-sounds', phone); assert.ok(await fits(small.page)); await picture(small.page, 'detent-phone');
});
test('DETENT: every sound is audible, unclipped, click-free and different', {skip}, async () => {
  const {page} = await open('detent-interface-sounds');
  const rows = await page.evaluate(async () => { const {VOICES, render} = await import('./ui-sound.mjs'), rows = []; for (const [voice, set] of Object.entries(VOICES)) for (const [name, parts] of Object.entries(set)) { const w = await render(parts); let peak = 0, sum = 0; for (const v of w) { peak = Math.max(peak, Math.abs(v)); sum += v * v; } rows.push({id: voice + ' ' + name, peak, start: Math.abs(w[0]), end: Math.abs(w.at(-1)), sum: sum.toFixed(4), same: (await render(parts)).every((v, i) => Math.abs(v - w[i]) < .001)}); } return rows; });
  assert.equal(rows.length, 18); for (const r of rows) { assert.ok(r.peak > .1 && r.peak < .95, JSON.stringify(r)); assert.ok(r.start < .01 && r.end < .001, JSON.stringify(r)); assert.ok(r.same, r.id + ' repeats exactly'); } assert.equal(new Set(rows.map(r => r.sum)).size, 18);
  await page.click('#go'); // a real click, so the page may use audio
  const said = await page.evaluate(async () => { const {createSounds} = await import('./ui-sound.mjs'), k = createSounds({busiest: 2}), out = [await k.play('done'), await k.play('done')]; out.push(await k.play('refuse'), await k.play('press')); k.close(); out.push(await k.play('tick')); return out; });
  assert.deepEqual(said, [true, false, true, false, false], 'played, too soon, played, too many, closed');
});
test('DETENT: when audio wakes slowly, late touches are dropped and only the latest news plays', {skip}, async () => {
  // Firefox was measured taking 0.5 to 2 s to wake its audio. This fakes that delay, so it is the same in every browser.
  const {page} = await open('detent-interface-sounds', {init: () => { window.AudioContext = class extends AudioContext { #awake = false; get state() { return this.#awake ? super.state : 'suspended'; } async resume() { await super.resume(); await new Promise(r => setTimeout(r, 900)); this.#awake = true; } }; }});
  await page.click('#go');
  const said = await page.evaluate(async () => { const {createSounds} = await import('./ui-sound.mjs'), k = createSounds(), wait = () => new Promise(r => setTimeout(r, 60)), all = [k.play('on')]; await wait(); all.push(k.play('off')); await wait(); all.push(k.play('on')); await wait(); all.push(k.play('tick'), k.play('press')); const out = await Promise.all(all); out.push(await k.play('tick')); k.close(); return out; });
  assert.deepEqual(said, [false, false, true, false, false, true], 'on, off and on again leaves the last; tick and press were late; awake again, a tick plays');
});

const press = page => page.evaluate(async () => (await import('./press.mjs')).inspect());
// A one-second beeping WAV made in the test, so no recording is stored.
const wav = () => { const n = 32000, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(i % 8000 < 1600 ? Math.sin(i * .17) * 20000 : 0, 44 + i * 2); return b; };
test('PRESSING: groove, file and save work, and a bad file explains itself', {skip}, async () => {
  const {page, faults, text} = await open('pressing-audio-print', {init: COUNT_AUDIO, viewport: {width: 1200, height: 800}});
  assert.equal(await page.evaluate(() => window.made), 0, 'no audio before a click'); assert.ok(await page.locator('#save').isDisabled()); const blank = await picture(page, '', '#view');
  await page.click('#groove'); await until(async () => (await press(page)).strokes > 60, 'groove prints', 40000); const s = await press(page); assert.ok(s.live && s.heard.level > .05, JSON.stringify(s)); assert.ok(!blank.equals(await picture(page, 'pressing', '#view')));
  await page.click('#play'); await until(async () => (await press(page)).live === false, 'paused'); await page.waitForTimeout(200); const held = (await press(page)).strokes; await page.waitForTimeout(400); assert.equal((await press(page)).strokes, held, 'paused'); await page.click('#play'); await until(async () => (await press(page)).strokes > held, 'goes on');
  const saved = page.waitForEvent('download'); await page.click('#save'); assert.equal((await saved).suggestedFilename(), 'pressing.png');
  await page.setInputFiles('#file', {name: 'beeps.wav', mimeType: 'audio/wav', buffer: wav()}); await until(async () => /Finished/.test(await text('status')), 'a file prints to its end'); const end = await press(page); assert.ok(end.kind === 'file' && end.way === 'stream' && end.strokes > 20, JSON.stringify(end)); await page.click('#play'); await until(async () => (await press(page)).live, 'plays again'); await page.click('#stop'); await until(async () => (await press(page)).audio === 'suspended', 'stop rests the audio');
  assert.deepEqual(faults, []);
  await page.setInputFiles('#file', {name: 'notes.wav', mimeType: 'audio/wav', buffer: Buffer.from('not sound')}); await until(async () => /could not read that file/.test(await text('status')), 'bad file'); assert.equal((await press(page)).kind, ''); await page.click('#groove'); await until(async () => (await press(page)).strokes > 5, 'recovers', 40000);
  await page.evaluate(async () => { const m = await import('./press.mjs'); m.unmount(); m.unmount(); m.mount(); }); assert.equal((await press(page)).strokes, 0);
});
test('PRESSING: songs still play where media from memory is blocked', {skip}, async () => {
  const {page, text} = await open('pressing-audio-print', {init: () => { const m = document.createElement('meta'); m.httpEquiv = 'Content-Security-Policy'; m.content = "media-src 'none'"; new MutationObserver((_, o) => { if (document.head) { document.head.append(m); o.disconnect(); } }).observe(document, {childList: true, subtree: true}); }});
  await page.setInputFiles('#file', {name: 'beeps.wav', mimeType: 'audio/wav', buffer: wav()}); await until(async () => (await press(page)).strokes > 10, 'prints'); assert.equal((await press(page)).way, 'decode');
  await page.click('#play'); await until(async () => !(await press(page)).live, 'paused'); assert.equal(await text('status'), 'Paused.'); const at = (await press(page)).at; await page.waitForTimeout(300); assert.equal((await press(page)).at, at, 'holds its place'); await page.click('#play'); await until(async () => /Finished/.test(await text('status')), 'ends');
  await page.click('#play'); await until(async () => (await press(page)).live && (await press(page)).at < 1.5, 'plays again from the start'); await page.click('#stop');
  await page.setInputFiles('#file', {name: 'notes.wav', mimeType: 'audio/wav', buffer: Buffer.from('not sound')}); await until(async () => /could not read that file/.test(await text('status')), 'bad file');
});
test('PRESSING: the microphone is asked for, released and optional; phone and no-audio pages hold up', {skip}, async () => {
  const mic = await open('pressing-audio-print', {permissions: ['microphone']}); await mic.page.evaluate(() => { const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async c => (window.stream = await real(c)); });
  await mic.page.click('#mic'); await until(async () => (await press(mic.page)).strokes > 20, 'prints the microphone'); assert.equal(await mic.page.evaluate(() => window.stream.getTracks()[0].readyState), 'live');
  await mic.page.click('#stop'); assert.equal(await mic.page.evaluate(() => window.stream.getTracks()[0].readyState), 'ended', 'the microphone is let go'); assert.equal((await press(mic.page)).microphone, false);
  await mic.page.click('#mic'); await until(async () => (await press(mic.page)).microphone, 'again'); await mic.page.click('#groove'); await until(() => mic.page.evaluate(() => window.stream.getTracks()[0].readyState === 'ended'), 'another source lets it go'); assert.deepEqual(mic.faults, []); await mic.close();
  const no = await open('pressing-audio-print', {init: () => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError')); }}); await no.page.click('#mic'); await until(async () => /was not allowed/.test(await no.text('status')), 'refusal'); assert.equal((await press(no.page)).kind, ''); await no.close();
  const none = await open('pressing-audio-print', {init: NO_AUDIO}); await none.page.click('#groove'); await until(async () => /could not be played/.test(await none.text('status')) && (await none.text('status')) !== 'Preparing the groove.', 'explains'); assert.doesNotMatch(await none.text('status'), /file/, 'the groove is not blamed on a file'); assert.deepEqual(none.faults, []); await none.close();
  const small = await open('pressing-audio-print', {...phone, reducedMotion: 'reduce'}); assert.ok(await fits(small.page)); await picture(small.page, 'pressing-phone');
});
