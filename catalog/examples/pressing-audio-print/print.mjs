// Draws sound as a spiral print: time runs clockwise from the outer edge to the centre.
// Louder means wider. Blue is bass, red is the body of the sound, yellow is the bright edge,
// and a black tooth marks each hit. Canvas 2D, no page code.
export const INK = {paper: '#fbfbf7', blue: '#2347c5', red: '#e8402c', yellow: '#ffc814', key: '#15161a'};

export function createPrint(size = 1800) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const g = canvas.getContext('2d'), mid = size / 2, outer = size * .472, inner = size * .135;
  let turns = 12, period = 3, last = 0, strokes = 0;
  const place = seconds => { const turn = Math.min(turns, seconds / period); return {angle: turn * 2 * Math.PI - Math.PI / 2, radius: outer - (outer - inner) * turn / turns}; };
  // One thin wedge of ring, from time a to time b, between two distances from the line's centre.
  function wedge(a, b, from, to, color) {
    const p = place(a), q = place(b), more = .0016; g.fillStyle = color; g.beginPath();
    g.arc(mid, mid, Math.max(1, p.radius + to), p.angle, q.angle + more); g.arc(mid, mid, Math.max(1, p.radius + from), q.angle + more, p.angle, true); g.closePath(); g.fill();
  }
  return {
    canvas, place: seconds => { const p = place(seconds); return {angle: p.angle, radius: p.radius / size}; },
    // Long pieces wind tighter lines more slowly, so any length fills the sheet once.
    begin(seconds) { period = Math.min(24, Math.max(2.4, seconds / 13)); turns = Math.max(1, seconds / period); last = 0; strokes = 0; g.globalCompositeOperation = 'source-over'; g.fillStyle = INK.paper; g.fillRect(0, 0, size, size); g.globalCompositeOperation = 'multiply'; },
    add(seconds, {bands, hit}) {
      const a = last, b = Math.min(seconds, turns * period); last = seconds;
      if (b <= a || b - a > 1.5) return;                        // a seek or a long stall leaves a gap, not a smear
      const pitch = (outer - inner) / turns, room = pitch * .5, base = -room * .22, [bass, body, voice, air] = bands.map(v => v ** 1.25);
      const red = base + room * .76 * body, edge = Math.min(1, Math.max(voice, air) * 1.25);
      // The inks stack: bass grows inward from the line, body outward, and the bright edge rides on top.
      if (bass > .02) wedge(a, b, base - room * .9 * bass, base + 1, INK.blue);
      if (body > .02) wedge(a, b, base, red, INK.red);
      if (edge > .02) wedge(a, b, red - 1, red + room * .7 * edge, INK.yellow);
      if (hit) wedge(Math.max(0, b - period * .0015), b + period * .0015, base - room * .3, base + room * .62, INK.key);
      strokes++;
    },
    get strokes() { return strokes; }, get full() { return last >= turns * period; },
  };
}
