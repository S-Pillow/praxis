// Host page for CUMULUS: the mountains, the flight and the controls. Original Praxis code.
import * as T from 'three';
import {createClouds, daylight} from './clouds.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const DEFAULTS = {height: 285, cover: 58, sun: 10}, DETAIL = [.5, .36, .26], FULL = DETAIL[0], RING = 7.5, SPEED = .11; // kilometres, and kilometres a second
let renderer = null, active = null;

export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: false}); }
  catch (error) { status.textContent = 'This browser could not start WebGL2, so the drawing is shown instead.'; return unmount; }
  active = start();
  return unmount;
}
mount();

// Ridged mountains, highest in the middle of the ring we fly around. Kilometres.
export function ground(x, z) {
  let sum = 0, size = .8, scale = .27, carry = 1;
  for (let i = 0; i < 8; i++) {
    const X = x * scale + i * 17.3, Z = z * scale - i * 9.1, a = Math.floor(X), b = Math.floor(Z), u = X - a, v = Z - b, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v);
    const r = (p, q) => { const s = Math.sin(p * 127.1 + q * 311.7) * 43758.5453; return s - Math.floor(s); };
    const n = (r(a, b) * (1 - f) + r(a + 1, b) * f) * (1 - g) + (r(a, b + 1) * (1 - f) + r(a + 1, b + 1) * f) * g, ridge = (1 - Math.abs(n * 2 - 1)) ** 2;
    sum += ridge * size * carry; carry = Math.min(1, .25 + ridge * 1.2); size *= .5; scale *= 2.07;
  }
  const d = Math.hypot(x, z);
  return sum * (.5 + 2.1 * Math.exp(-((d / 4.6) ** 2)) + .8 * Math.exp(-(((d - 16) / 4) ** 2))) + .5 * Math.exp(-((d / 1.8) ** 2)) - .15;
}

function mountains() {
  const n = 560, half = 24, g = new T.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), p = g.attributes.position;
  // Points are packed closer together near the middle.
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), far = v => half * v * (.35 + .65 * v * v); p.setXYZ(i, far(x), 0, far(z)); p.setY(i, ground(p.getX(i), p.getZ(i))); }
  g.computeVertexNormals();
  const color = new Float32Array(p.count * 3), rock = new T.Color(0x57524d), grass = new T.Color(0x39462c), snow = new T.Color(0xf3f6fa), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), flat = g.attributes.normal.getY(i), patch = Math.sin(p.getX(i) * 9) * Math.sin(p.getZ(i) * 7) * .15;
    c.copy(grass).lerp(rock, T.MathUtils.smoothstep(y + patch * .5, .5, 1.2)).lerp(rock, 1 - T.MathUtils.smoothstep(flat, .55, .85)).lerp(snow, T.MathUtils.smoothstep(y + patch, 1.5, 2) * T.MathUtils.smoothstep(flat, .42, .68)); c.toArray(color, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(color, 3));
  return new T.Mesh(g, new T.MeshStandardMaterial({vertexColors: true, roughness: 1}));
}

function start() {
  const lifetime = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(58, 1, .02, 90), clouds = createClouds(renderer), sun = new T.DirectionalLight(), sky = new T.HemisphereLight();
  scene.add(mountains(), sun, sky);
  const look = {yaw: 0, pitch: 0}, toSun = new T.Vector3();
  let frame = 0, last = 0, along = 0, wind = 0, flying = false, dirty = true, lost = false, disposed = false;

  function place() {
    const v = Object.fromEntries(Object.keys(DEFAULTS).map(id => [id, Number($(id).value)])), day = daylight(v.sun), e = v.sun * Math.PI / 180;
    toSun.set(-Math.cos(e) * .98, Math.sin(e), Math.cos(e) * -.2).normalize();
    clouds.set({cover: v.cover / 100, sun: toSun, time: wind, ...day});
    sun.position.copy(toSun).multiplyScalar(40); sun.color.copy(day.sunColor); sun.intensity = 1.5; sky.color.copy(day.zenith).lerp(day.horizon, .4); sky.groundColor.copy(day.horizon).multiplyScalar(.35); sky.intensity = 2.6;
    const x = Math.sin(along / RING) * RING, z = Math.cos(along / RING) * RING, floor = ground(x, z) + .12, height = Math.max(floor, v.height / 100);
    camera.position.set(x, height, z);
    // Face along the ring, turned a little toward the summit.
    camera.rotation.set(look.pitch - T.MathUtils.smoothstep(height, 1.8, 4) * .2 + (1 - T.MathUtils.smoothstep(height, .5, 1.4)) * .12, along / RING + .62 + look.yaw, 0, 'YXZ');
    $('heightOut').textContent = Math.round(height * 100) * 10 + ' m'; $('height').setAttribute('aria-valuetext', $('heightOut').textContent + ', ' + where(height));
    $('where').textContent = where(height); $('coverOut').textContent = v.cover < 15 ? 'almost clear' : v.cover < 45 ? 'scattered' : v.cover < 75 ? 'broken' : 'solid'; $('sunOut').textContent = v.sun + '°';
  }
  const where = h => h < 1.2 ? 'below the clouds' : h < 2.5 ? 'level with the clouds' : 'above the clouds';
  function draw(now) {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (flying) { const gap = last ? Math.max(0, now - last) : 0, dt = Math.min(gap / 1000, .1); last = now; pace(gap); along += dt * SPEED; wind += dt; dirty = true; }
    if (dirty) place(); clouds.render(scene, camera, dirty); dirty = false;
    if (!flying && clouds.detail !== FULL) { clouds.detail = FULL; dirty = true; } // standing still, there is time for all of it
    if (flying || dirty || !clouds.settled) frame = requestAnimationFrame(draw);
  }
  // In flight, watch how long frames take. Too slow for a while: a smaller cloud picture. Easy for a good while: a larger one again.
  let slow = 0, easy = 0, ceiling = 0;
  function pace(gap) {
    if (!gap || gap > 1000) return; if (gap > 26) { slow++; easy = 0; } else { slow = Math.max(0, slow - .5); easy++; }
    const at = DETAIL.indexOf(clouds.detail); if (slow > 9 && at < DETAIL.length - 1) { clouds.detail = DETAIL[at + 1]; ceiling = at + 1; slow = easy = 0; } else if (easy > 600 && at > ceiling - 1 && at > 0) { clouds.detail = DETAIL[at - 1]; easy = 0; ceiling = at; }
  }
  const redraw = () => { dirty = true; if (!disposed && !lost && !document.hidden) frame ||= requestAnimationFrame(draw); };
  const fly = go => { flying = go; last = slow = easy = 0; $('motion').textContent = go ? 'Hold here' : 'Fly'; redraw(); };
  for (const id of Object.keys(DEFAULTS)) on($(id), 'input', redraw);
  on($('motion'), 'click', () => fly(!flying));
  on($('reset'), 'click', () => { fly(false); along = wind = 0; for (const [id, v] of Object.entries(DEFAULTS)) $(id).value = v; Object.assign(look, {yaw: 0, pitch: 0}); redraw(); });
  const turn = (x, y) => { look.yaw += x; look.pitch = T.MathUtils.clamp(look.pitch + y, -1.2, 1.2); redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * .003, dy * .003); } });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const step = {ArrowLeft: [.1, 0], ArrowRight: [-.1, 0], ArrowUp: [0, .07], ArrowDown: [0, -.07]}[e.key];
    if (step) { e.preventDefault(); turn(...step); }
  });
  on(document, 'visibilitychange', () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else redraw(); });
  on(matchMedia('(prefers-reduced-motion: reduce)'), 'change', e => { if (e.matches && flying) fly(false); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; flying = false; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });
  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(w, h, false); clouds.setSize(renderer.domElement.width, renderer.domElement.height);
    camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 72 : 58; camera.updateProjectionMatrix(); redraw();
  };
  canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = '';
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    clouds.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); scene.clear(); renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = true; $('still').style.display = ''; $('motion').textContent = 'Fly'; status.textContent = '';
  };
}
