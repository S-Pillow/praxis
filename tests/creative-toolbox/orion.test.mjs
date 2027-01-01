// ORION's face without a browser: a canvas that has no WebGL still gets all of the behavior.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const folder = new URL('../../catalog/examples/orion-living-face/', import.meta.url), read = name => fs.readFileSync(new URL(name, folder), 'utf8');
const world = vm.createContext({console}); vm.runInContext(read('face.js'), world);
const {create, MOODS} = world.LivingFace;
function make(mood) { let seed = 11; return create({getContext: () => null}, {mood, random: () => (seed = seed * 16807 % 2147483647) / 2147483647}); }
const run = (face, seconds, each = () => {}) => { for (let i = 0; i < seconds * 30; i++) { face.advance(1 / 30); each(face.pose); } };

test('the eyes reach a new place before the head does, and the head stops short', () => {
  const face = make('hear'); run(face, 1); face.lookAt(.9, .4, 5); run(face, .2);
  assert.equal(face.pose.gaze[0], .9); assert.ok(face.pose.head[0] < .3, 'the head is still turning');
  run(face, 3); assert.ok(Math.abs(face.pose.head[0] - .9 * .62) < .02);
});
test('every mood stays within reach for a minute', () => {
  for (const name of Object.keys(MOODS)) run(make(name), 60, p => {
    for (const v of [...p.gaze, ...p.head, p.open, p.brow, p.smile, p.glow]) assert.ok(Number.isFinite(v) && Math.abs(v) < 2, name);
  });
});
test('he blinks awake and keeps his eyes shut asleep', () => {
  let shut = 0, was = 1; run(make('rest'), 30, p => { if (p.open < .2 && was >= .2) shut++; was = p.open; });
  assert.ok(shut >= 4 && shut <= 25, `${shut} blinks in 30 seconds`);
  const asleep = make('sleep'); run(asleep, 6); run(asleep, 20, p => assert.ok(p.open < .01));
});
test('the mouth follows the voice and closes without one', () => {
  const face = make('talk'); run(face, 2); assert.ok(face.pose.mouth < .01);
  face.voice = .8; run(face, 1); assert.ok(Math.abs(face.pose.mouth - .8) < .01);
  let most = 0; face.voice = true; run(face, 3, p => most = Math.max(most, p.mouth)); assert.ok(most > .5);
  face.mood('rest'); run(face, 1); assert.ok(face.pose.mouth < .01);
});
test('a long gap does not throw the head about, and a mood can be a still picture', () => {
  const face = make('hear'); face.lookAt(1, 1, 9); for (let i = 0; i < 20; i++) face.advance(30);
  assert.ok(Math.abs(face.pose.head[0]) < 1);
  face.mood('wait'); face.settle(); assert.deepEqual([...face.pose.gaze], [...MOODS.wait.look[0][0]]); assert.equal(face.pose.open, MOODS.wait.open);
});
test('an unknown mood is refused by name', () => assert.throws(() => make('rest').mood('angry'), /Unknown mood "angry".*rest/));
test('nothing is fetched from elsewhere, and the font license is beside the font', () => {
  for (const name of ['index.html', 'face.js', 'sky.js', 'page.js']) assert.doesNotMatch(read(name), /https?:\/\//, name);
  assert.match(read('fonts/LICENSE-ATKINSON.txt'), /SIL Open Font License, Version 1\.1/i);
});
