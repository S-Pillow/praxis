// TIDEBELL's music: a seeded score and a Tone.js instrument. No page code, no pictures.
// Pass in the Tone namespace, so nothing here loads or starts audio by itself.

// Seven stones around the listener. angle: degrees from straight ahead, right is positive.
// degree: place in the scale. Tall stones are low notes, so the row can be read before it is heard.
export const STONES = [
  {angle: -74, distance: 8.5, degree: 3}, {angle: -45, distance: 11, degree: 5}, {angle: -21, distance: 7.5, degree: 1},
  {angle: 3, distance: 13, degree: 0}, {angle: 20, distance: 8.2, degree: 4}, {angle: 47, distance: 10, degree: 2}, {angle: 77, distance: 7.8, degree: 6},
].map(s => ({...s, height: 3.7 - s.degree * .38, x: Math.sin(s.angle * Math.PI / 180) * s.distance, z: -Math.cos(s.angle * Math.PI / 180) * s.distance}));

export const MOODS = {
  dawn: {bpm: 58, density: .42, notes: ['D3', 'A3', 'B3', 'D4', 'E4', 'F#4', 'A4'], drone: ['D2', 'A2'], brightness: 700, bells: 5},
  haze: {bpm: 76, density: .6, notes: ['G3', 'B3', 'D4', 'E4', 'G4', 'A4', 'B4'], drone: ['G2', 'D3'], brightness: 1300, bells: 8},
  night: {bpm: 46, density: .32, notes: ['C3', 'G3', 'Ab3', 'C4', 'Eb4', 'F4', 'G4'], drone: ['C2', 'G2'], brightness: 380, bells: 3},
};

// Small seeded generator: the same seed always writes the same piece.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Call once per eighth note. The melody walks by small steps, returns to the low stone at bar
// starts, and rests for half of every fourth bar.
export function createScore(seed = 7) {
  const random = seeded(seed); let step = 0, degree = 3;
  return function next({density}) {
    const place = step % 8, bar = Math.floor(step / 8); step++;
    const chance = random(), move = random(), force = random(), events = [];
    const add = (d, velocity) => events.push({stone: STONES.findIndex(s => s.degree === d), velocity});
    if (place === 0 && chance < .7) add(0, .55 + force * .2);
    else if (!(bar % 4 === 3 && place > 3) && chance < density * (place % 2 ? .55 : 1.15)) {
      const jump = [-2, -1, -1, 1, 1, 2][Math.floor(move * 6)];
      degree += degree + jump < 1 || degree + jump > 6 ? -jump : jump;
      add(degree, .3 + force * .45);
    }
    return events;
  };
}

// One bell per stone, each heard from where its stone stands, over a low drone and a wash of sea.
// onNote(stone, velocity) is called on the animation frame when that note becomes audible.
export async function createRig(Tone, {seed = 7, mood = 'dawn', volume = .7, onNote = () => {}} = {}) {
  const made = [], keep = node => { made.push(node); return node; };
  const limiter = keep(new Tone.Limiter(-3)).toDestination();
  const gate = keep(new Tone.Gain(0)).connect(limiter);          // sound on, volume and pause
  const mix = keep(new Tone.Gain(.85)).connect(gate);
  const hall = keep(new Tone.Reverb({decay: 6, preDelay: .03, wet: 1})); hall.connect(mix);
  const send = keep(new Tone.Gain(.3)).connect(hall);
  const bed = keep(new Tone.Gain(0)).connect(mix);
  const meter = keep(new Tone.Meter({normalRange: true, smoothing: .85})); bed.connect(meter); // before the gate: mute does not stop the picture

  // Chromium skips a panner that has nothing to play, so after a turn in silence the next note
  // would begin at its old position. An inaudible constant keeps every panner up to date.
  const awake = keep(new Tone.Signal(1e-5));
  const bells = STONES.map(({x, z}) => {
    const panner = keep(new Tone.Panner3D({panningModel: 'HRTF', positionX: x, positionY: .6, positionZ: z, refDistance: 5, rolloffFactor: .7})).connect(mix);
    const bell = keep(new Tone.FMSynth({
      harmonicity: 2.76, modulationIndex: MOODS[mood].bells, volume: -9,
      oscillator: {type: 'sine'}, modulation: {type: 'sine'},
      envelope: {attack: .003, decay: 3.6, sustain: 0, release: 1.5},
      modulationEnvelope: {attack: .002, decay: .7, sustain: .04, release: .8},
    }));
    awake.connect(panner); bell.connect(panner); bell.connect(send);
    return {bell, last: 0};
  });
  const air = keep(new Tone.Filter({type: 'lowpass', frequency: MOODS[mood].brightness, Q: .4})).connect(bed);
  const breath = keep(new Tone.LFO({frequency: .07, min: .35, max: 1})), swell = keep(new Tone.Gain(.5)).connect(air); breath.connect(swell.gain);
  const drones = MOODS[mood].drone.map((note, i) => keep(new Tone.FatOscillator({frequency: note, type: 'triangle', count: 3, spread: 14, volume: -17 - i * 3})).connect(swell));
  const surf = keep(new Tone.AutoFilter({frequency: .09, baseFrequency: 180, octaves: 2.4, wet: 1})).connect(bed);
  const sea = keep(new Tone.Noise({type: 'pink', volume: -27})).connect(surf);

  let current = mood, playing = false, muted = false, level = volume, disposed = false, bedsRunning = false;
  const score = createScore(seed), transport = Tone.getTransport();
  transport.bpm.value = MOODS[mood].bpm;
  const setGate = (on, seconds = .2) => gate.gain.rampTo(on && !muted ? level * level : 0, seconds); // squared: the slider feels even
  function ring(stone, velocity, time) {
    const voice = bells[stone];
    time = Math.max(time, voice.last + .03); voice.last = time;   // one bell cannot be struck twice at the same instant
    voice.bell.triggerAttackRelease(MOODS[current].notes[STONES[stone].degree], 1.2, time, velocity);
    Tone.getDraw().schedule(() => { if (!disposed) onNote(stone, velocity); }, time);
  }
  const loop = keep(new Tone.Loop(time => { for (const e of score(MOODS[current])) ring(e.stone, e.velocity, time); }, '8n')).start(0);
  await hall.ready;

  return {
    play() { if (!bedsRunning) { bedsRunning = true; for (const n of [breath, surf, sea, ...drones]) n.start(); } playing = true; bed.gain.rampTo(1, 1.5); setGate(true); transport.start(); },
    pause() { playing = false; transport.pause(); bed.gain.rampTo(0, .25); setGate(false, .25); },
    strike(stone, velocity = .7) { setGate(true, .02); ring(stone, velocity, Tone.now()); },
    setVolume(v) { level = v; setGate(playing, .08); },
    setMuted(on) { muted = on; setGate(playing, .08); },
    setMood(name) {
      current = name; const m = MOODS[name];
      transport.bpm.rampTo(m.bpm, 2); air.frequency.rampTo(m.brightness, 2);
      drones.forEach((d, i) => d.frequency.rampTo(m.drone[i], 2)); for (const {bell} of bells) bell.modulationIndex.rampTo(m.bells, 1);
    },
    // Which way the listener faces, in radians. 0 is straight ahead, right is positive.
    // Firefox cannot glide the listener while rendering to a file, so there the direction is set at once.
    face(yaw) {
      const x = Math.sin(yaw), z = -Math.cos(yaw), c = Tone.getContext();
      if (c.isOffline) { const l = c.rawContext.listener; l.forwardX.value = x; l.forwardZ.value = z; return; }
      const l = Tone.getListener(); l.forwardX.rampTo(x, .05); l.forwardZ.rampTo(z, .05);
    },
    level: () => { const v = meter.getValue(); return Math.min(1, (Array.isArray(v) ? v[0] : v) * 9); },
    dispose() { if (disposed) return; disposed = true; transport.stop(); transport.cancel(); Tone.getDraw().cancel(); for (const n of made.reverse()) n.dispose(); },
  };
}
