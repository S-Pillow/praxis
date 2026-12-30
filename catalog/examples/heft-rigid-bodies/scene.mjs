// Host page for HEFT: picture, pointer, keys and playback. Original Praxis code.
import * as T from 'three';
import {loadPhysics, Simulation, Hand, Playback} from '../shared-rapier-0-21/stage.mjs';
import {CAST, GRAVITY, LETTER_DEPTH, LETTER_SIZE, ROOM, STRENGTH, TRACE, addBody, addRoom, dropHeight, kick, setGravity, weigh} from './bodies.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), say = text => { $('status').textContent = text; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let active = null, turn = 0;
export function unmount() { turn++; active?.dispose(); active = null; }
export const peek = () => active?.peek(); // body positions, for tests
export async function mount() {
  unmount(); const mine = turn;
  let R; try { R = await loadPhysics(); } catch { return say('The physics engine could not start in this browser, so a drawing is shown instead.'); }
  if (mine !== turn) return;
  try { active = start(R); } catch { say('This browser could not start WebGL2, so a drawing is shown instead.'); }
}
mount();

// ---- Looks -------------------------------------------------------------------------
function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c58a4c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const y = (i * 67) % 256; g.strokeStyle = `rgba(${i % 3 ? '92,52,20' : '238,190,128'},${.1 + (i * 37 % 20) / 90})`; g.lineWidth = 1 + i % 3; g.beginPath();
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 256 * Math.PI * 2 + i) * 5); g.stroke();
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.repeat.set(.5, .5); return t;
}
// A few glowing panels, baked into reflections, so steel looks like steel without an image file.
function studio(renderer) {
  const room = new T.Scene(); room.background = new T.Color(0x24584f);
  for (const [x, y, z, w, h, k] of [[0, 9, 3, 12, 5, 7], [-9, 3, 3, 4, 9, 5], [9, 2, 5, 3, 8, 3], [-4, 1.5, 10, 9, 9, 1.5], [5, 0, 11, 5, 9, .7], [0, -6, 0, 14, 8, .5]]) {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(k, k * .97, k * .9), side: T.DoubleSide})); p.position.set(x, y, z); p.lookAt(0, 0, 0); room.add(p);
  }
  const maker = new T.PMREMGenerator(renderer), map = maker.fromScene(room, .03); maker.dispose();
  room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return map;
}
function shapeFor(item) {
  if (item.kind === 'ball') return new T.SphereGeometry(item.size, 40, 28);
  const edge = item.kind === 'letter' ? .035 : .03, depth = item.kind === 'letter' ? LETTER_DEPTH : item.size * 2;
  const h = item.size, points = item.kind === 'letter' ? TRACE[item.name].map(([x, y]) => [x * LETTER_SIZE, y * LETTER_SIZE]) : [[-h, -h], [h, -h], [h, h], [-h, h]];
  const g = new T.ExtrudeGeometry(new T.Shape(points.map(p => new T.Vector2(...p))), {depth: depth - edge * 2, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 3, curveSegments: 1});
  return g.translate(0, 0, edge - depth / 2);
}

// ---- The study ---------------------------------------------------------------------
function start(R) {
  const renderer = new T.WebGLRenderer({canvas, antialias: true});
  const lifetime = new AbortController(), {signal} = lifetime, on = (target, type, handler) => target.addEventListener(type, handler, {signal});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .5, 90), env = studio(renderer);
  scene.background = new T.Color(0x174840); scene.fog = new T.Fog(0x174840, 20, 46); scene.environment = env.texture; scene.environmentIntensity = .75;
  const sun = new T.DirectionalLight(0xfff0d8, 3.4); sun.position.set(-6, 11, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, {left: -10, right: 10, top: 10, bottom: -6, near: 1, far: 34}); scene.add(sun, sun.target);
  const ground = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshStandardMaterial({color: 0x1d5b4f, roughness: 1, envMapIntensity: .25})); ground.rotation.x = -Math.PI / 2; ground.position.y = -2.45; ground.receiveShadow = true;
  // The tray tips over a roller. Physics keeps the tray still and swings gravity instead.
  const tray = new T.Group(), pale = new T.MeshStandardMaterial({color: 0xe9dfc6, roughness: .82, envMapIntensity: .5});
  const plank = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), pale); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; tray.add(m); };
  const {x: X, z: Z} = ROOM; plank(X * 2 + .3, .3, Z * 2 + .3, 0, -.15, 0);
  for (const s of [-1, 1]) { plank(.15, .42, Z * 2 + .3, s * (X + .075), .06, 0); plank(X * 2, .3, .15, 0, 0, s * (Z + .075)); }
  const roller = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, Z * 1.7, 64), new T.MeshStandardMaterial({color: 0xffb35c, roughness: .6, envMapIntensity: .5})); roller.rotation.x = Math.PI / 2; roller.position.y = -2.42; roller.castShadow = roller.receiveShadow = true;
  scene.add(ground, roller, tray);

  const wood = grain(), look = {
    steel: () => new T.MeshStandardMaterial({color: 0xb4bcc0, metalness: 1, roughness: .27}),
    wood: () => new T.MeshStandardMaterial({map: wood, roughness: .68, envMapIntensity: .5}),
    rubber: () => new T.MeshStandardMaterial({color: 0xf0573f, roughness: .78, envMapIntensity: .5}),
    ice: () => new T.MeshStandardMaterial({color: 0xc6eef6, roughness: .06, transparent: true, opacity: .72, envMapIntensity: 1.6}),
  };
  const meshes = CAST.map((item, i) => { const m = new T.Mesh(shapeFor(item), look[item.material]()); m.castShadow = true; m.receiveShadow = item.material !== 'ice'; m.userData.i = i; tray.add(m); return m; });

  let sim, bodies, hand, chosen = -1, lost = false, disposed = false, borrowed = false;
  const nameOf = i => `${CAST[i].material} ${CAST[i].name}, ${weigh(bodies[i].mass())}`;
  const strength = () => GRAVITY[document.querySelector('input[name=gravity]:checked').value], tilt = () => Number($('tilt').value) * Math.PI / 180;
  function build(dropped) {
    sim?.dispose(); sim = new Simulation(R); hand = new Hand(sim, {strength: STRENGTH}); addRoom(R, sim.world);
    bodies = CAST.map((item, i) => sim.link(addBody(R, sim.world, dropped ? {...item, at: [item.at[0], dropHeight(i), item.at[2]], turn: item.turn + Math.sin(i * 3) * .5} : item), meshes[i]));
    setGravity(sim, strength(), tilt());
  }
  function draw() { if (!lost && !disposed) { tray.rotation.z = -tilt(); renderer.render(scene, camera); } }
  const loop = new Playback({signal, busy: () => hand.body || !sim.resting, onChange: playing => { $('motion').textContent = playing ? 'Pause' : 'Play'; },
    frame: seconds => { if (seconds) sim.advance(seconds); draw(); }});
  // While paused, a change still answers: it jumps to where things come to rest.
  const respond = () => { if (!loop.playing) sim.settle(GRAVITY.moon === strength() ? 14 : 8); loop.call(); };
  function choose(i, quiet) {
    if (chosen >= 0) meshes[chosen].material.emissive.setHex(0);
    chosen = i; if (i >= 0) meshes[i].material.emissive.setHex(0x3a1c00);
    if (i >= 0 && !quiet) say(`Chosen: ${nameOf(i)}. Arrow keys push it, space tosses it.`); loop.call();
  }
  // A shove has a limit too, so the same key moves wood easily and steel barely.
  function shove(x, y, z) {
    if (chosen < 0) choose(0); const b = bodies[chosen], m = b.mass(), k = Math.min(m, 4500);
    b.applyImpulse({x: x * k, y: y * k, z: z * k}, true); respond();
  }

  const ray = new T.Raycaster(), plane = new T.Plane(), at = new T.Vector2(), hit = new T.Vector3();
  const aim = e => { const b = canvas.getBoundingClientRect(); at.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(at, camera); };
  let pointer = null;
  function release() {
    if (pointer === null) return; pointer = null; canvas.classList.remove('holding'); hand.drop(); canvas.style.touchAction = '';
    if (borrowed) { borrowed = false; loop.playing = false; respond(); } else loop.call();
  }
  // Touch: a finger that lands on an object holds it; anywhere else still scrolls the page.
  on(canvas, 'pointerdown', e => {
    if (pointer !== null || e.button) return; aim(e); const found = ray.intersectObjects(meshes)[0]; if (!found) return;
    pointer = e.pointerId; canvas.setPointerCapture(pointer); canvas.classList.add('holding');
    const i = found.object.userData.i; plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(hit).negate(), found.point);
    hand.take(bodies[i], tray.worldToLocal(found.point.clone())); choose(i, true);
    const weight = bodies[i].mass() * strength(); say(weight > STRENGTH ? `Holding ${nameOf(i)}. Too heavy to lift here, so it only drags. Try the Moon.` : `Holding ${nameOf(i)}.`);
    if (!loop.playing) { borrowed = true; loop.playing = true; } loop.call();
  });
  canvas.addEventListener('touchstart', e => { const t = e.changedTouches[0]; aim(t); if (ray.intersectObjects(meshes).length) e.preventDefault(); }, {signal, passive: false});
  on(canvas, 'pointermove', e => {
    if (e.pointerId !== pointer) return; aim(e); if (!ray.ray.intersectPlane(plane, hit)) return; tray.worldToLocal(hit);
    hand.target = {x: T.MathUtils.clamp(hit.x, -X, X), y: T.MathUtils.clamp(hit.y, .1, 7), z: T.MathUtils.clamp(hit.z, -Z, Z)};
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(canvas, type, e => { if (e.pointerId === pointer) release(); });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const push = {ArrowLeft: [-2.6, .8, 0], ArrowRight: [2.6, .8, 0], ArrowUp: [0, .8, -2.6], ArrowDown: [0, .8, 2.6], ' ': [0, 6, 0]}[e.key];
    if (push) shove(...push); else if (e.key === 'n' || e.key === 'N') choose((chosen + 1) % CAST.length); else return;
    e.preventDefault();
  });
  for (const input of document.querySelectorAll('input[name=gravity]')) on(input, 'change', () => { setGravity(sim, strength(), tilt()); if (!strength()) kick(bodies, .5); say(''); respond(); });
  on($('tilt'), 'input', () => { const d = Number($('tilt').value); $('tilt').setAttribute('aria-valuetext', d ? `${Math.abs(d)} degrees ${d > 0 ? 'right' : 'left'}` : 'Level'); setGravity(sim, strength(), tilt()); respond(); });
  on($('kick'), 'click', () => { kick(bodies); respond(); });
  on($('next'), 'click', () => choose((chosen + 1) % CAST.length));
  on($('drop'), 'click', () => { release(); build(true); respond(); });
  on($('reset'), 'click', () => { release(); $('tilt').value = 0; $('tilt').setAttribute('aria-valuetext', 'Level'); document.querySelector('input[value=earth]').checked = true; choose(-1); say(''); build(false); respond(); });
  on($('motion'), 'click', () => loop.play(!loop.playing));
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; loop.play(false); $('controls').disabled = true; say('The graphics context was lost. Reload the page to continue.'); });

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height);
    renderer.setSize(w, h, false); camera.aspect = w / h; const half = Math.tan(camera.fov * Math.PI / 360);
    const far = Math.max(4.3 / half, 7.1 / (half * camera.aspect)); camera.position.set(0, 1.2 + far * .2, far); camera.lookAt(0, .9, 0); scene.fog.near = far * 1.1; scene.fog.far = far * 2.5; camera.updateProjectionMatrix(); draw();
  }
  build(false); $('still').hidden = true; canvas.hidden = false; $('controls').disabled = false;
  if (reduced.matches) sim.settle(6);
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  say(reduced.matches ? 'Your system asks for reduced motion, so movement starts paused. Changes jump to where things land. Press Play to watch them fall.' : '');
  loop.play(!reduced.matches);
  function dispose() {
    if (disposed) return; disposed = true; lifetime.abort(); observer.disconnect(); loop.stop(); sim.dispose();
    scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); wood.dispose(); env.dispose(); sun.dispose(); scene.clear(); renderer.dispose();
    canvas.hidden = true; $('still').hidden = false; $('controls').disabled = true;
  }
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return {dispose, peek: () => ({at: bodies.map(b => ({...b.translation()})), resting: sim.resting, chosen, mass: bodies.map(b => b.mass())})};
}
