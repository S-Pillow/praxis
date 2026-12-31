// Several things changing together, described once and read at any time in any direction.
// Every value is worked out from the time alone, so scrubbing backwards retraces the same path.
const clamp = t => Math.min(1, Math.max(0, t));
export const EASE = {
  linear: t => t,
  in: t => t * t * t,
  out: t => 1 - (1 - t) ** 3,
  inOut: t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2,
  hold: t => t < 1 ? 0 : 1,
};
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;

/**
 * tracks: {name: [[time, value, ease], ...]}. The ease describes the way INTO that key.
 * Values are numbers or equal-length lists of numbers. Before the first and after the last key a track holds.
 * cues: [{at, id, ...}] are the named moments people can jump to.
 */
export class Timeline {
  constructor({duration, tracks, cues = []}) {
    for (const [name, keys] of Object.entries(tracks)) keys.forEach((k, i) => {
      if (i && k[0] <= keys[i - 1][0]) throw new Error(`${name}: keys must go forward in time`);
      if (k[2] && !EASE[k[2]]) throw new Error(`${name}: unknown ease ${k[2]}`);
    });
    Object.assign(this, {duration, tracks, cues: [...cues].sort((a, b) => a.at - b.at)});
  }
  value(name, time) {
    const keys = this.tracks[name], next = keys.findIndex(k => k[0] > time);
    if (next === 0) return keys[0][1];
    if (next < 0) return keys.at(-1)[1];
    const [a, b] = [keys[next - 1], keys[next]];
    return mix(a[1], b[1], EASE[b[2] || 'inOut'](clamp((time - a[0]) / (b[0] - a[0]))));
  }
  at(time) { return Object.fromEntries(Object.keys(this.tracks).map(name => [name, this.value(name, time)])); }
  /** The last cue at or before this time. */
  cue(time) { return this.cues.findLast(c => c.at <= time + 1e-6) || this.cues[0]; }
}
