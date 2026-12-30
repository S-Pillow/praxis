// Audio samples: notices, pinned library, score and analysis arithmetic. No browser and no sound.
// Real audio output is measured in audio-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const base = new URL('../../catalog/examples/', import.meta.url);
const read = p => fs.readFileSync(new URL(p, base), 'utf8'), blob = p => { const b = fs.readFileSync(new URL(p, base)); return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'); };
const {STONES, MOODS, createScore} = await import(new URL('tidebell-generative-soundscape/score.mjs', base));
const {VOICES, lengthOf, createSounds} = await import(new URL('detent-interface-sounds/ui-sound.mjs', base));
const {createEar} = await import(new URL('pressing-audio-print/listen.mjs', base));

test('Tone.js is the reviewed build and every notice inside it is kept', () => {
  assert.equal(blob('tidebell-generative-soundscape/lib/Tone.js'), 'd7b9e2075a4117d290b95f95c530eec5429eaa27');
  const notices = read('tidebell-generative-soundscape/LICENSE-TONE.txt');
  for (const name of ['tone@15.5.115', 'standardized-audio-context@25.3.77', 'automation-events@7.1.10', 'tslib@2.8.1', '@babel/runtime@7.27.1']) assert.ok(notices.includes('======== ' + name), name);
  for (const owner of ['Yotam Mann', 'Christoph Guttandin', 'Microsoft Corporation', 'Sebastian McKenzie']) assert.ok(notices.includes(owner), owner);
});
test('no recordings, outside addresses or page-load audio are shipped', () => {
  for (const dir of ['tidebell-generative-soundscape', 'detent-interface-sounds', 'pressing-audio-print']) for (const file of fs.readdirSync(new URL(dir + '/', base), {recursive: true}).map(String)) {
    assert.doesNotMatch(file, /\.(mp3|wav|ogg|m4a|flac|aac|webm|map)$/i, file);
    if (/\.(mjs|html)$/.test(file)) assert.doesNotMatch(read(dir + '/' + file), /https?:\/\/|\bfetch\(|XMLHttpRequest|sendBeacon|autoplay|MediaRecorder/, file);
  }
});
test('the score is repeatable, stays on the stones and leaves rests', () => {
  const write = (seed, mood) => { const next = createScore(seed); return Array.from({length: 512}, () => next(MOODS[mood])); };
  assert.deepEqual(write(7, 'dawn'), write(7, 'dawn')); assert.notDeepEqual(write(7, 'dawn'), write(8, 'dawn'));
  assert.deepEqual(STONES.map(s => s.degree).sort(), [0, 1, 2, 3, 4, 5, 6]);
  for (const mood of Object.keys(MOODS)) {
    const bars = write(3, mood), notes = bars.flat(); assert.equal(MOODS[mood].notes.length, 7);
    assert.ok(notes.every(n => STONES[n.stone] && n.velocity > 0 && n.velocity <= .8)); assert.equal(new Set(notes.map(n => n.stone)).size, 7, mood + ' uses every stone');
    bars.forEach((b, i) => { if (Math.floor(i / 8) % 4 === 3 && i % 8 > 3) assert.equal(b.length, 0); });
  }
  const count = m => write(3, m).flat().length; assert.ok(count('night') < count('dawn') && count('dawn') < count('haze'));
});
test('every voice has the same six short sounds, and silence is safe', async () => {
  for (const [voice, set] of Object.entries(VOICES)) {
    assert.deepEqual(Object.keys(set), ['tick', 'press', 'on', 'off', 'done', 'refuse'], voice);
    for (const [name, parts] of Object.entries(set)) assert.ok(lengthOf(parts) <= (name === 'done' ? 1.2 : name === 'tick' ? .04 : .4), `${voice} ${name}`);
  }
  const kit = createSounds(); assert.equal(await kit.play('tick'), false, 'no audio support: no error'); assert.equal(await kit.play('nonsense'), false); assert.equal(kit.state.audio, 'none'); kit.setEnabled(false); kit.setVolume(2); assert.equal(kit.state.volume, 1); kit.close();
});
// A synthetic spectrum: a quiet hum, with a loud wide burst for 50 ms every `every` seconds.
function listen({every, fps = 60, seconds = 12, gain = 0}) {
  const ear = createEar({sampleRate: 48000, size: 2048}), out = [];
  for (let i = 0; i < seconds * fps; i++) { const t = i / fps, burst = every && t > 1 && (t % every) < .05; const bins = new Float32Array(1024).map((_, k) => (k < 8 ? -45 : burst ? -28 : -76) + gain); out.push({t, ...ear.hear(bins, 1 / fps)}); }
  return out;
}
const hits = run => run.filter(r => r.hit).length;
test('hits are found once each, at any frame rate and recording level', () => {
  for (const options of [{}, {fps: 30}, {fps: 120}, {gain: -12}]) { const n = hits(listen({every: .5, ...options})); assert.ok(n >= 20 && n <= 23, `${JSON.stringify(options)}: ${n} of 22`); }
  assert.equal(hits(listen({every: 0})), 0, 'a steady hum has none');
});
test('the pulse never reaches three flashes in any second', () => {
  const run = listen({every: .16}); assert.ok(hits(run) > 40, 'the sound itself is faster');
  const flashes = run.filter((r, i) => r.pulse === 1 && run[i - 1]?.pulse !== 1).map(r => r.t);
  assert.ok(flashes.length > 10); for (const t of flashes) assert.ok(flashes.filter(x => x >= t && x < t + 1).length <= 3); // three starts span more than .72 s
  for (let i = 1; i < flashes.length; i++) assert.ok(flashes[i] - flashes[i - 1] >= .36 - 1e-6);
});
test('silence, broken input and quiet recordings stay in range', () => {
  const ear = createEar(); let last; for (let i = 0; i < 90; i++) last = ear.hear(new Float32Array(1024).fill(-Infinity), 1 / 60); assert.deepEqual(last.bands, [0, 0, 0, 0]); assert.equal(last.level, 0);
  for (const r of listen({every: .5, gain: -14})) for (const v of [r.level, r.bright, r.pulse, ...r.bands]) assert.ok(v >= 0 && v <= 1);
  const loud = Math.max(...listen({every: .5}).slice(200).map(r => r.bands[3])), quiet = Math.max(...listen({every: .5, gain: -14}).slice(200).map(r => r.bands[3])); assert.ok(quiet > loud * .8, `${quiet} against ${loud}`);
});
