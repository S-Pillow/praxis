// Interface sounds made on the spot with Web Audio: no files, no libraries, no page code.
// Rules built in: silent until a person acts, one switch turns everything off, ticks and presses
// that would arrive late are dropped, repeats are thinned, and the audio hardware rests when idle.

// Each voice is a list of short parts. f: pitch in Hz, to: pitch it slides to, at: start in
// seconds, d: length, g: loudness 0 to 1, noise: filtered noise around f instead of a tone.
export const VOICES = {
  wood: {
    tick: [{noise: 1, f: 2600, d: .012, g: .5}, {f: 900, to: 620, d: .022, g: .3}],
    press: [{noise: 1, f: 1500, d: .016, g: .5}, {f: 310, to: 190, d: .06, g: .6}],
    on: [{noise: 1, f: 1800, d: .012, g: .4}, {f: 330, to: 300, d: .06, g: .5}, {f: 495, to: 460, at: .07, d: .09, g: .55}],
    off: [{noise: 1, f: 1800, d: .012, g: .4}, {f: 495, to: 460, d: .06, g: .5}, {f: 330, to: 290, at: .07, d: .09, g: .5}],
    done: [{f: 523, to: 515, d: .16, g: .6}, {f: 659, to: 650, at: .15, d: .16, g: .6}, {f: 784, to: 775, at: .3, d: .32, g: .65}, {noise: 1, f: 2200, at: .3, d: .014, g: .3}],
    refuse: [{f: 165, to: 140, d: .09, g: .75}, {f: 156, to: 130, at: .13, d: .12, g: .75}, {noise: 1, f: 500, d: .02, g: .4}],
  },
  glass: {
    tick: [{f: 3100, d: .03, g: .2}, {f: 5200, d: .016, g: .1}],
    press: [{f: 1250, d: .09, g: .32}, {f: 3420, d: .04, g: .12}],
    on: [{f: 1175, d: .12, g: .3}, {f: 1760, at: .07, d: .26, g: .32}, {f: 4850, at: .07, d: .08, g: .07}],
    off: [{f: 1760, d: .1, g: .28}, {f: 1175, at: .07, d: .22, g: .3}],
    done: [{f: 1319, d: .5, g: .3}, {f: 1976, at: .14, d: .6, g: .3}, {f: 2637, at: .28, d: .9, g: .3}, {f: 7100, at: .28, d: .12, g: .05}],
    refuse: [{f: 740, to: 698, d: .13, g: .4}, {f: 698, to: 659, at: .15, d: .2, g: .4}],
  },
  relay: {
    tick: [{noise: 1, f: 4200, d: .006, g: .6}],
    press: [{noise: 1, f: 3000, d: .008, g: .7}, {noise: 1, f: 1700, at: .028, d: .01, g: .45}],
    on: [{noise: 1, f: 2600, d: .009, g: .7}, {f: 880, shape: 'square', at: .02, d: .05, g: .12}, {f: 1320, shape: 'square', at: .08, d: .07, g: .12}],
    off: [{noise: 1, f: 2000, d: .009, g: .7}, {f: 1320, shape: 'square', at: .02, d: .05, g: .12}, {f: 880, shape: 'square', at: .08, d: .07, g: .12}],
    done: [0, .14, .28].map(at => ({f: 1568, shape: 'square', at, d: .08, g: .16})),
    refuse: [{f: 196, shape: 'square', d: .1, g: .2}, {f: 196, shape: 'square', at: .15, d: .16, g: .2}],
  },
};
// These answer a touch, so a late one is worse than none. The others carry news and may wait
// for the audio to wake, which can take over a second in Firefox. In milliseconds.
const patienceFor = name => name === 'tick' || name === 'press' ? 160 : 2500;
export const lengthOf = parts => Math.max(...parts.map(p => (p.at || 0) + p.d));

const noiseFor = new WeakMap();
function noise(context) {
  if (!noiseFor.has(context)) {
    const buffer = context.createBuffer(1, context.sampleRate * .25, context.sampleRate), data = buffer.getChannelData(0); let seed = 1;
    for (let i = 0; i < data.length; i++) { seed = seed * 16807 % 2147483647; data[i] = seed / 1073741824 - 1; } // the same noise every time
    noiseFor.set(context, buffer);
  }
  return noiseFor.get(context);
}
// Works on a live or an offline context, so a sound can be drawn or measured without playing it.
export function schedule(context, output, parts, when, pitch = 1) {
  return parts.map(({f, to = f, at = 0, d, g, noise: noisy, shape = 'sine'}) => {
    const start = when + at, end = start + d, level = context.createGain(); let source;
    if (noisy) {
      source = context.createBufferSource(); source.buffer = noise(context);
      const band = context.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = f * pitch; band.Q.value = 1.1;
      source.connect(band).connect(level);
    } else {
      source = context.createOscillator(); source.type = shape;
      source.frequency.setValueAtTime(f * pitch, start); source.frequency.exponentialRampToValueAtTime(to * pitch, end);
      source.connect(level);
    }
    level.gain.setValueAtTime(0, start); level.gain.linearRampToValueAtTime(g, start + Math.min(.003, d / 4)); // a tiny fade-in avoids clicks
    level.gain.exponentialRampToValueAtTime(.0008, end); level.gain.linearRampToValueAtTime(0, end + .004);
    level.connect(output); source.start(start); source.stop(end + .005); return source;
  });
}
export async function render(parts, {pitch = 1, sampleRate = 44100} = {}) {
  const context = new OfflineAudioContext(1, Math.ceil((lengthOf(parts) + .03) * sampleRate), sampleRate);
  schedule(context, context.destination, parts, 0, pitch);
  return (await context.startRendering()).getChannelData(0);
}

export function createSounds({voice = 'wood', volume = .6, enabled = true, voices = VOICES, busiest = 10} = {}) {
  let context = null, output = null, sleeper = 0, closed = false, ringing = 0, news = 0; const last = {};
  const loudness = () => volume * volume;                       // squared, so the slider feels even
  const rest = () => { clearTimeout(sleeper); sleeper = setTimeout(() => { if (!ringing) context?.suspend(); }, 10000); };
  function open() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Context) return false;
    context = new Context({latencyHint: 'interactive'}); output = context.createGain(); output.gain.value = loudness();
    const guard = context.createDynamicsCompressor(); guard.threshold.value = -8; guard.ratio.value = 12; guard.attack.value = .002; guard.release.value = .1;
    output.connect(guard).connect(context.destination); return true;
  }
  return {
    // Call from a click, key press or drag. pitch bends the sound, for example with a slider's
    // position. Resolves true if it was played; it never throws, because a missing sound must
    // never break the action it belongs to.
    async play(name, {pitch = 1} = {}) {
      const asked = performance.now(), parts = voices[voice]?.[name];
      if (closed || !enabled || !volume || !parts || asked - (last[name] ?? -1e9) < 28 || ringing >= busiest) return false;
      last[name] = asked; clearTimeout(sleeper);
      try {
        if (!context && !open()) return false;
        if (context.state !== 'running') {
          const patience = patienceFor(name), mine = patience > 160 ? ++news : 0;
          await Promise.race([context.resume(), new Promise(done => setTimeout(done, patience))]);
          if (closed) return false;
          const late = performance.now() - asked > patience, replaced = mine && mine !== news; // only the latest news is still true
          if (!enabled || !volume || context.state !== 'running' || late || replaced || ringing >= busiest) { rest(); return false; }
          last[name] = performance.now();
        }
        ringing++; const sources = schedule(context, output, parts, context.currentTime + .002, pitch);
        const end = sources.reduce((a, b, i) => (parts[i].at || 0) + parts[i].d >= lengthOf(parts) ? b : a);
        end.onended = () => { ringing--; rest(); }; return true;
      } catch { return false; }
    },
    setVoice(v) { if (voices[v]) voice = v; },
    setVolume(v) { volume = Math.min(1, Math.max(0, v)); output?.gain.setTargetAtTime(enabled ? loudness() : 0, context.currentTime, .01); },
    setEnabled(on) { enabled = on; output?.gain.setTargetAtTime(on ? loudness() : 0, context.currentTime, .005); }, // also cuts what is ringing
    get state() { return {voice, volume, enabled, ringing, audio: closed ? 'closed' : context?.state ?? 'none'}; },
    close() { closed = true; clearTimeout(sleeper); context?.close(); context = null; output = null; },
  };
}
