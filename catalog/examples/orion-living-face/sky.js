// The night behind the face: Orion's stars where they belong, the rest invented, and a dome with its shutter open.
globalThis.NightSky = (() => {
'use strict';
// Right ascension in hours, declination in degrees, drawn size, color.
const ORION = [[5.919, 7.41, 2.2, '#ffc9a0'], [5.242, -8.20, 2.3, '#cfe2ff'], [5.419, 6.35, 1.7, '#d6e6ff'], [5.533, -.30, 1.6, '#dbe9ff'], [5.604, -1.20, 1.7, '#dbe9ff'],
  [5.679, -1.94, 1.6, '#dbe9ff'], [5.796, -9.67, 1.6, '#d6e6ff'], [5.585, 9.93, 1.1, '#dbe9ff'], [5.590, -5.91, 1.1, '#ffd9e2']];
const canvas = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});

// The same size always gives the same sky.
function draw(target) {
  const w = target.clientWidth, h = target.clientHeight, q = Math.min(devicePixelRatio || 1, 2);
  if (!w || !h) return;
  target.width = Math.round(w * q); target.height = Math.round(h * q);
  const x = target.getContext('2d'), wide = w > 860, cx = wide ? w * .262 : w * .5, cy = h * (wide ? .52 : .42), degree = (wide ? h : h * .8) / 21;
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  x.scale(q, q);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05080f'); g.addColorStop(.6, '#0a1822'); g.addColorStop(1, '#14303a'); x.fillStyle = g; x.fillRect(0, 0, w, h);

  // A band of soft dust. Drawn three times too strong and then laid on at a third: faint colors on their own turn into streaks.
  const dust = canvas(960, 600), y = dust.getContext('2d'); y.scale(4, 4); y.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 300; i++) {
    const t = r(), u = (r() + r() + r() - 1.5) * .34, px = t * 300 - 30, py = 150 - t * 170 + u * 150 + 10, R = 6 + r() * 20, a = (.012 + .03 * r()) * 3, k = r();
    const c = k < .62 ? '70,150,175' : k < .9 ? '120,140,190' : '200,130,120', s = k < .9 ? 1 : .8, soft = y.createRadialGradient(px, py, 0, px, py, R);
    for (let j = 0; j <= 4; j++) soft.addColorStop(j / 4, `rgba(${c},${a * s * (1 - j / 4) ** 1.5})`);
    y.fillStyle = soft; y.fillRect(px - R, py - R, R * 2, R * 2);
  }
  const cover = Math.max(w / 960, h / 600);
  x.globalCompositeOperation = 'lighter'; x.imageSmoothingQuality = 'high'; x.globalAlpha = 1 / 3;
  x.drawImage(dust, (w - 960 * cover) / 2, (h - 600 * cover) / 2, 960 * cover, 600 * cover); x.globalAlpha = 1;
  // A little grain hides the steps between dark colors.
  const grain = canvas(128, 128), z = grain.getContext('2d'), dots = z.createImageData(128, 128);
  for (let i = 0; i < dots.data.length; i += 4) { dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = r() * 5; dots.data[i + 3] = 255; }
  z.putImageData(dots, 0, 0); x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, w, h);

  const star = (px, py, size, color) => {
    x.fillStyle = color; x.globalAlpha = Math.min(1, size); x.beginPath(); x.arc(px, py, .35 + size * 1.05, 0, 7); x.fill();
    if (size > 1.1) { const halo = x.createRadialGradient(px, py, 0, px, py, size * 9); halo.addColorStop(0, color); halo.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .3; x.fillStyle = halo; x.beginPath(); x.arc(px, py, size * 9, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  };
  const colors = ['#cfe9f5', '#ffffff', '#bcd6ff', '#ffe3c8'];
  for (let i = 0, n = w * h / 1500; i < n; i++) star(r() * w, r() * h, .12 + r() ** 6 * .95, colors[r() * 4 | 0]);
  for (const [hours, degrees, size, color] of ORION) star(cx - (hours - 5.6) * 15 * degree, cy - degrees * degree, size, color);
  x.globalCompositeOperation = 'source-over';
  for (const [base, rise, color] of [[.90, .07, '#0c1a21'], [.955, .05, '#070e13']]) {
    x.fillStyle = color; x.beginPath(); x.moveTo(0, h); let v = 0;
    for (let i = 0; i <= w + 7; i += 7) { v = (v + (r() - .5) * .35) * .985; x.lineTo(i, h * (base - rise * (.5 + .5 * Math.sin(i / w * 9 + base * 40)) - v * .012)); }
    x.lineTo(w + 7, h); x.fill();
  }
}

function dome(svg) {
  const ribs = [];
  for (let i = 0; i < 9; i++) { const a = 800 + i * 92; ribs.push(`<path d="M${a} 920Q${a - 30 + i * 16} 380 ${560 + i * 26} -260"/>`); }
  for (let i = 0; i < 4; i++) ribs.push(`<path d="M${-10 - i * 70} 920Q${20 - i * 60} 420 ${240 - i * 40} -260"/>`);
  svg.innerHTML = `<defs><linearGradient id="w1" x1="0" x2="1"><stop offset="0" stop-color="#1c2328"/><stop offset=".35" stop-color="#14181b"/><stop offset="1" stop-color="#101316"/></linearGradient><linearGradient id="w2" x1="1" x2="0"><stop offset="0" stop-color="#1a2025"/><stop offset="1" stop-color="#101316"/></linearGradient></defs>
<path d="M742 920Q690 400 560 -60H1500V920Z" fill="url(#w1)"/><path d="M36 920Q40 420 176 -60H-60V920Z" fill="url(#w2)"/>
<g fill="none" stroke="#2b343a" stroke-width="2">${ribs.join('')}<path d="M716 620Q1080 560 1500 640M690 420Q1040 330 1500 400M640 180Q980 80 1500 130"/></g>
<path d="M742 920Q690 400 560 -60" fill="none" stroke="#4f8594" stroke-width="3"/><path d="M36 920Q40 420 176 -60" fill="none" stroke="#3a616d" stroke-width="3"/>`;
}
return {draw, dome};
})();
