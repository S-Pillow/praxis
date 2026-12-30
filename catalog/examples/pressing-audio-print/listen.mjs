// Turns sound into a few steady numbers a picture can use. No page code and no libraries.
// createEar() is plain arithmetic: give it one spectrum at a time and it runs anywhere.
// createTap() connects it to a live Web Audio node.

export const BANDS = [[30, 160], [160, 800], [800, 3000], [3000, 11000]]; // bass, body, voice and edge, air; in Hz
const clamp = v => Math.min(1, Math.max(0, v));

export function createEar({sampleRate = 48000, size = 2048, floor = -78, attack = .015, release = .15, gap = .14, flashGap = .36} = {}) {
  const bin = sampleRate / size, half = size / 2, spans = BANDS.map(([a, b]) => [Math.max(1, Math.round(a / bin)), Math.min(half - 1, Math.round(b / bin))]);
  const old = new Float32Array(half), bands = [0, 0, 0, 0], loudest = [.12, .12, .12, .12], recent = [];
  let level = 0, bright = .4, time = 0, lastHit = -9, lastFlash = -9, pulse = 0, primed = false;
  return {
    // decibels: one value per frequency bin, as AnalyserNode.getFloatFrequencyData gives.
    // dt: seconds since the last call. Results do not depend on the screen's frame rate.
    hear(decibels, dt) {
      time += dt; let flux = 0, count = 0, weight = 0, centre = 0;
      const up = 1 - Math.exp(-dt / attack), down = 1 - Math.exp(-dt / release);
      spans.forEach(([from, to], b) => {
        let sum = 0;
        for (let i = from; i <= to; i++) {
          const v = clamp((decibels[i] - floor) / -floor); sum += v * v;
          const rise = v - old[i]; if (rise > 0) flux += rise; old[i] = v; count++;
          const w = v * v; weight += w; centre += w * Math.log2(i * bin);
        }
        const raw = Math.sqrt(sum / (to - from + 1));
        loudest[b] = Math.max(.12, raw, loudest[b] * Math.exp(-dt / 12));   // learns how loud this recording is, over seconds
        const aim = raw < .02 ? 0 : clamp(raw / loudest[b]); bands[b] += (aim - bands[b]) * (aim > bands[b] ? up : down);
      });
      flux /= count;
      const mean = recent.reduce((a, f) => a + f, 0) / (recent.length || 1), spread = Math.sqrt(recent.reduce((a, f) => a + (f - mean) ** 2, 0) / (recent.length || 1));
      // A hit: much more new energy than the last second usually had, and not right after another.
      const hit = primed && recent.length > 8 && flux > .012 && flux > mean + spread * 1.6 && time - lastHit >= gap;
      recent.push(flux); while (recent.length > 60) recent.shift(); primed = true;
      if (hit) lastHit = time;
      const flash = hit && time - lastFlash >= flashGap; if (flash) { lastFlash = time; pulse = 1; } else pulse *= Math.exp(-dt / .16);
      const total = bands[0] * .4 + bands[1] * .3 + bands[2] * .2 + bands[3] * .1; level += (total - level) * (total > level ? up : down);
      if (weight > .001) bright += (clamp((centre / weight - 7) / 5.5) - bright) * (1 - Math.exp(-dt / .09)); // 0 is dark, 1 is sharp
      // pulse is limited to under three a second, so it is safe to drive something bright with it.
      return {level, bands: [...bands], bright, hit, pulse};
    },
  };
}

export function createTap(context, {size = 2048} = {}) {
  const node = context.createAnalyser(); node.fftSize = size; node.smoothingTimeConstant = 0; node.minDecibels = -100;
  const bins = new Float32Array(size / 2), ear = createEar({sampleRate: context.sampleRate, size});
  return {node, hear(dt) { node.getFloatFrequencyData(bins); return ear.hear(bins, dt); }};
}

// A short original groove, so the page has something to play without shipping a recording.
export async function makeGroove({bars = 12, bpm = 104, sampleRate = 32000} = {}) {
  const beat = 60 / bpm, length = bars * 4 * beat + 1.2, c = new OfflineAudioContext(1, Math.ceil(length * sampleRate), sampleRate);
  const out = c.createGain(); out.gain.value = .42; out.connect(c.destination);
  const hiss = c.createBuffer(1, sampleRate, sampleRate), d = hiss.getChannelData(0); let seed = 11; for (let i = 0; i < d.length; i++) { seed = seed * 16807 % 2147483647; d[i] = seed / 1073741824 - 1; }
  const tone = (type, f, to, at, len, g, cut = 9000) => { const o = c.createOscillator(), v = c.createGain(), l = c.createBiquadFilter(); o.type = type; l.frequency.value = cut; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + Math.min(len, .12)); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g, at + .004); v.gain.exponentialRampToValueAtTime(.0006, at + len); o.connect(l).connect(v).connect(out); o.start(at); o.stop(at + len); };
  const brush = (f, at, len, g) => { const s = c.createBufferSource(), v = c.createGain(), b = c.createBiquadFilter(); s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .7; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(.0006, at + len); s.connect(b).connect(v).connect(out); s.start(at, at % .5); s.stop(at + len); };
  const roots = [55, 43.65, 65.41, 49], chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]], tune = [659.3, 0, 587.3, 523.3, 0, 440, 523.3, 0];
  for (let bar = 0; bar < bars; bar++) {
    const t = bar * 4 * beat, k = Math.floor(bar / 2) % 4, part = Math.floor(bar * 4 / bars), quiet = part === 2;
    for (let q = 0; q < 4; q++) {
      if (!quiet || q === 0) tone('sine', 150, 46, t + q * beat, .3, .95);
      if (part > 0 && q % 2 && !quiet) brush(1900, t + q * beat, .18, 1.1);
      for (const half of [0, .5]) { if (part > 0) brush(8200, t + (q + half) * beat, half ? .09 : .04, quiet ? .25 : .7); tone('sawtooth', roots[k] * (half && q === 3 ? 2 : 1), roots[k] * (half && q === 3 ? 2 : 1), t + (q + half) * beat, .24, .4, 420); }
    }
    for (const f of chords[k]) tone('triangle', f, f, t + (bar % 2 ? beat * .5 : 0), quiet ? 2.2 : 1.1, .17);
    if (part > 1) tune.forEach((f, i) => { if (f) tone('square', f, f, t + i * beat / 2, .26, .16, 4200); });
  }
  return c.startRendering();
}
// Plain 16-bit WAV, so generated sound can go through the same <audio> player as a person's file.
export function toWav(buffer) {
  const data = buffer.getChannelData(0), view = new DataView(new ArrayBuffer(44 + data.length * 2)), text = (at, s) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
  return new Blob([view.buffer], {type: 'audio/wav'});
}
