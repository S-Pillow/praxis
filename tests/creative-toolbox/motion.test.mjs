// The shared motion code as plain numbers. The four samples are exercised in motion-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base = new URL('../../catalog/examples/', import.meta.url), here = new URL('shared-motion/', base);
const {Spring} = await import(new URL('spring.mjs', here));
const {rubber, bounded, throwTo, nearest, dismisses} = await import(new URL('gesture.mjs', here));
const {between} = await import(new URL('layout.mjs', here));
const {Timeline} = await import(new URL('timeline.mjs', here));
const {analyse} = await import(new URL('measure.mjs', here));
const {score, wave} = await import(new URL('overture-timeline-scene/score.mjs', base));
const near = (a, b, by = 1e-6, why) => assert.ok(Math.abs(a - b) <= by, `${why || ''} ${a} is not ${b}`);

test('spring: a new target changes neither position nor speed at that instant', () => {
  for (const bounce of [0, .2, .5]) {
    const s = new Spring(0, {bounce}).to(100, {now: 0}), before = s.read(130); s.to(-40, {now: 130}); const after = s.read(130);
    near(after.value, before.value); near(after.velocity, before.velocity); assert.ok(before.velocity > 50);
    near(s.read(5000).value, -40, .01);
  }
});
test('spring: reported speed is the real slope, a release speed is honoured, and refresh rate does not matter', () => {
  for (const bounce of [0, .3]) {
    const s = new Spring(0, {bounce}).to(100, {now: 0, velocity: 900}); near(s.read(0).velocity, 900);
    for (const t of [20, 90, 250]) near((s.read(t + .01).value - s.read(t - .01).value) / .00002, s.read(t).velocity, .5);
    const a = new Spring(0, {bounce}).to(100, {now: 0}), b = new Spring(0, {bounce}).to(100, {now: 0});
    for (let t = 0; t <= 200; t += 8) a.tick(t); for (let t = 0; t <= 200; t += 40) b.tick(t); near(a.read(200).value, b.read(200).value);
  }
  const calm = new Spring(0).to(100, {now: 0}); let top = 0; for (let t = 0; t < 3000; t += 5) top = Math.max(top, calm.read(t).value); assert.ok(top <= 100, 'no bounce means no overshoot');
  calm.tick(3000); assert.ok(calm.resting);
});
test('gesture: release decisions', () => {
  const go = (offset, velocity, cancelled) => dismisses({offset, velocity, cancelled});
  assert.ok(go(130, 0)); assert.ok(!go(60, 0)); assert.ok(go(40, 600), 'a short flick counts'); assert.ok(go(-40, -600));
  assert.ok(!go(200, -600), 'flicking back wins over distance'); assert.ok(!go(300, 900, true), 'a cancelled gesture always returns');
  let last = 0; for (let d = 10; d < 3000; d += 50) { const r = rubber(d, 100); assert.ok(r > last && r < 100 && r < d); last = r; }
  assert.equal(bounded(50, 0, 100), 50); assert.ok(bounded(-80, 0, 100) > -80 && bounded(-80, 0, 100) < 0);
  assert.equal(nearest(throwTo(100, 1000), [0, 300, 600]), 300);
});
test('between: exact at both ends, never stretched', () => {
  const from = {left: 10, top: 20, width: 100, height: 100}, to = {left: 300, top: 50, width: 400, height: 500};
  const box = p => { const m = between(from, to, p), [y, x] = m.clipPath.match(/-?\d[\d.e-]*/g).map(Number), cx = to.left + to.width / 2 + m.x, cy = to.top + to.height / 2 + m.y, w = (to.width - 2 * x) * m.scale, h = (to.height - 2 * y) * m.scale; return {left: cx - w / 2, top: cy - h / 2, width: w, height: h}; };
  for (const [p, want] of [[0, from], [1, to]]) for (const k in want) near(box(p)[k], want[k], 1e-6, `${k} at ${p}`);
  assert.equal(between(from, to, .5).transform.match(/scale/g).length, 1);
});
test('timeline: holds at the ends, joins its keys, reads the same in any order, and refuses a broken score', () => {
  const t = new Timeline({duration: 10, tracks: {a: [[2, 0], [4, 10, 'linear'], [8, [10][0]]], b: [[0, [0, 0]], [10, [10, 20], 'linear']]}, cues: [{at: 5, id: 'two'}, {at: 0, id: 'one'}]});
  assert.equal(t.value('a', -1), 0); assert.equal(t.value('a', 3), 5); assert.equal(t.value('a', 99), 10); assert.deepEqual(t.value('b', 5), [5, 10]);
  assert.equal(t.cue(4.9).id, 'one'); assert.equal(t.cue(5).id, 'two');
  assert.throws(() => new Timeline({duration: 1, tracks: {a: [[1, 0], [1, 1]]}}), /forward in time/); assert.throws(() => new Timeline({duration: 1, tracks: {a: [[0, 0], [1, 1, 'boing']]}}), /unknown ease/);
  const forward = [], back = []; for (let i = 0; i <= 100; i++) forward.push(JSON.stringify(score.at(i))); for (let i = 100; i >= 0; i--) back.unshift(JSON.stringify(score.at(i))); assert.deepEqual(forward, back);
  for (let i = 0; i < 1000; i++) { const [a, b] = [score.value('camera', i / 10), score.value('camera', i / 10 + .1)]; assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) < 1, 'the camera never cuts'); }
  for (const cue of score.cues) assert.equal(score.cue(cue.rest).id, cue.id, 'each still belongs to its own chapter');
  assert.deepEqual([wave(0, 0, 9), wave(1, 8, 9)], [0, 1]); assert.ok(wave(.5, 0, 9) > wave(.5, 8, 9));
});
test('measure: tells a jump from fast but continuous motion', () => {
  const at = f => Array.from({length: 60}, (_, i) => ({t: i * 16, value: f(i * 16)})), out = t => 100 * (1 - Math.max(0, 1 - t / 600) ** 4);
  assert.equal(analyse({samples: at(out)}).jumps.length, 0); assert.equal(analyse({samples: at(t => t < 200 ? 0 : out(t - 200))}).jumps.length, 0, 'a quick start is not a jump');
  const restart = analyse({samples: at(t => t < 160 ? out(t) : 100 - out(t - 160)), marks: [{t: 159}]}); assert.equal(restart.jumps.length, 1);
  const s = new Spring(0).to(100, {now: 0}); let turned = false; const smooth = analyse({samples: at(t => { if (t >= 160 && !turned) { turned = true; s.to(0, {now: 160}); } return s.read(t).value; }), marks: [{t: 159}]});
  assert.equal(smooth.jumps.length, 0); assert.ok(smooth.abruptness < .5);
  const flip = analyse({samples: at(t => t < 160 ? t / 4 : 40 - (t - 160) / 4), marks: [{t: 159}]}); assert.equal(flip.jumps.length, 0); assert.ok(flip.abruptness > .9);
});
test('samples: notice kept, nothing fetched, nothing but local modules', () => {
  assert.match(fs.readFileSync(new URL('LICENSE-EMIL.txt', here), 'utf8'), /MIT License[\s\S]*2026 Emil Kowalski/);
  for (const dir of ['shared-motion', 'tether-gesture-sheet', 'relay-shared-continuity', 'overture-timeline-scene', 'reversal-interruption-bench']) for (const name of fs.readdirSync(new URL(dir + '/', base))) {
    if (/\.(txt|md)$/.test(name)) continue; assert.match(name, /\.(mjs|html)$/, `${dir}/${name}`);
    const text = fs.readFileSync(new URL(`${dir}/${name}`, base), 'utf8'); assert.doesNotMatch(text, /https?:\/\/|\bfetch\(|XMLHttpRequest/, `${dir}/${name}`);
    for (const [, from] of text.matchAll(/^import .* from '([^']+)'/gm)) assert.ok(from === 'three' || from.startsWith('.'), from);
  }
});
