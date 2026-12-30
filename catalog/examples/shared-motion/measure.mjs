// Watch what an element really does on screen, frame by frame, and say what went wrong.
// The idea of interrupting part way and comparing the next frame with its neighbours is adapted
// from Emil Kowalski's `improve-animations` skill (INTERRUPT), MIT. See LICENSE-EMIL.txt.

/** Sample `read()` every frame until it has been still for `quiet` ms or `limit` ms have passed. */
export function record(read, {quiet = 250, limit = 5000} = {}) {
  // Frame timestamps, not the clock: a frame that starts late still shows the picture meant for its timestamp.
  // Read once the frame is over, when everything that moves has moved, including what only just started.
  // Reading sooner would pair each picture with the next frame's timestamp, and with uneven frames that
  // reads as a jump that nobody saw.
  const samples = [], marks = [], {port1, port2} = new MessageChannel(); let begin, stillSince, frame, waiting;
  const done = new Promise(resolve => {
    // A frame that ends unread, because the next has already begun, is left out rather than guessed at.
    const look = now => { begin ??= stillSince = now; waiting = now; frame = requestAnimationFrame(look); port2.postMessage(0); };
    port1.onmessage = () => {
      if (waiting === undefined) return;
      const now = waiting, value = read(); waiting = undefined;
      if (samples.at(-1)?.t === now - begin) samples.pop(); // two frames can carry the same time: keep the later picture
      const last = samples.at(-1);
      if (!last || Math.abs(value - last.value) > .05) stillSince = now;
      samples.push({t: now - begin, value});
      if (now - stillSince > quiet && samples.length > 3 || now - begin > limit) { cancelAnimationFrame(frame); port1.close(); resolve({samples, marks}); }
    };
    frame = requestAnimationFrame(look);
  });
  return {done, mark: name => { const now = performance.now(); marks.push({t: begin === undefined ? 0 : now - begin, name}); stillSince = now; }};
}

/**
 * samples: [{t, value}] in milliseconds and any unit. marks: [{t}] when the person acted.
 * jumps         frames that moved in a way no continuous path could: outside the range between the
 *               speed just before and the speed just after, by more than `least` units
 *               `dt` is the longest of the three frames compared. A long frame can hide a whole turn, so
 *               treat a jump with a `dt` above 40 ms as unproven
 * abruptness    0 to 1: how much of the turn at the first mark happened in a single frame. Null without a turn
 * overshoot, settled and longestFrame speak for themselves
 */
export function analyse({samples, marks = []}, {least = 4} = {}) {
  const steps = samples.slice(1).map((s, i) => { const dt = Math.max(1, s.t - samples[i].t), by = s.value - samples[i].value; return {t: s.t, dt, by, speed: by / dt}; });
  const jumps = steps.map((s, i) => ({...s, dt: Math.max(s.dt, steps[i - 1]?.dt ?? 0, steps[i + 1]?.dt ?? 0), own: s.dt})).filter((s, i) => {
    const before = steps[i - 1]?.speed ?? 0, after = steps[i + 1]?.speed ?? 0, low = Math.min(before, after), high = Math.max(before, after);
    const outside = Math.max(s.speed - high, low - s.speed, 0);
    return outside * s.own > least && outside > Math.max(Math.abs(before), Math.abs(after)) * .5;
  }).map(s => ({t: s.t, by: s.by, dt: s.dt}));
  const end = samples.at(-1).value, start = samples[0].value, values = samples.map(s => s.value), span = Math.max(...values) - Math.min(...values);
  const lastMoving = samples.findLastIndex(s => Math.abs(s.value - end) > Math.max(.5, span * .005));
  let abruptness = null; const at = marks.length ? steps.findIndex(s => s.t > marks[0].t) : -1;
  if (at > 0) {
    const from = steps[at - 1].speed, near = steps.slice(at - 1, at + 12), to = near.reduce((far, s) => Math.abs(s.speed - from) > Math.abs(far - from) ? s.speed : far, from);
    if (from * to < 0) abruptness = Math.min(1, Math.max(...near.slice(1).map((s, i) => Math.abs(s.speed - near[i].speed))) / Math.abs(to - from));
  }
  return {jumps, abruptness, settled: samples[Math.min(samples.length - 1, lastMoving + 1)].t, overshoot: Math.max(0, ...values.map(v => end >= start ? v - end : end - v)), longestFrame: Math.max(0, ...steps.map(s => s.dt)), end};
}
