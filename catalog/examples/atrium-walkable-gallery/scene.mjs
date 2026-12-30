// Host page for ATRIUM: picture, pointer, keys and playback. Original Praxis code.
import * as T from 'three';
import {loadPhysics, Playback} from '../shared-rapier-0-21/stage.mjs';
import {DOORS, ENTRY, EYE, PLAN, RAMP, TERRACE, WORKS, buildSolids, triangles} from './gallery.mjs';
import {getNavMeshPositionsAndIndices} from '@recast-navigation/core';
import {PERSON, Visitors, Walker, loadRoutes, mapFloor} from './walk.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), say = text => { $('status').textContent = text; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = {stone: 0xe6d3c0, rose: 0xd1407a, clay: 0xc9623a, ochre: 0xe8a02f, violet: 0x6a3fa0, pale: 0xf3e6d8, water: 0x3f74c4};
const CLOTHES = [0x20344f, 0xf0c34a, 0x2f7d6b, 0xefe6da, 0x8a2f3f, 0x4f6db0, 0xd97a4a, 0x3a3340];
const PLACES = WORKS.map(w => ({x: w.stand[0], y: w.id === 'arc' ? TERRACE : 0, z: w.stand[1], look: {x: w.at[0], y: w.at[1], z: w.at[2]}}));
let active = null, turn = 0;
export function unmount() { turn++; active?.dispose(); active = null; }
export const peek = () => active?.peek(); // where everyone is, for tests
export async function mount() {
  unmount(); const mine = turn;
  let R; try { [R] = await Promise.all([loadPhysics(), loadRoutes()]); } catch { return say('The walking engine could not start in this browser, so a floor plan is shown instead.'); }
  if (mine !== turn) return;
  try { active = start(R); } catch { say('This browser could not start WebGL2, so a floor plan is shown instead.'); }
}
mount();

// ---- The works, all drawn in code ---------------------------------------------------
function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const PAINTINGS = {
  tide: () => paint(1024, 600, (g, w, h) => { g.fillStyle = '#f7efe2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 11; i++) { g.fillStyle = `hsl(${196 + i * 5} ${58 - i * 2}% ${86 - i * 6.4}%)`; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, 26 + i * h / 11 + Math.sin(x / w * 7 + i * .62) * (18 + i * 2)); g.lineTo(w, h); g.fill(); } }),
  noon: () => paint(1000, 700, (g, w, h) => { g.fillStyle = '#7e2d55'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#f3c9a0'; g.fillRect(w / 2, 0, w / 2, h); g.fillStyle = '#ee8a35'; for (const x of [.25, .75]) { g.beginPath(); g.arc(w * x, h * .47, h * .27, 0, 7); g.fill(); } }),
  grid: () => paint(1020, 600, (g, w, h) => { g.fillStyle = '#f5ecd9'; g.fillRect(0, 0, w, h); for (let y = 0, k = 0; y < 9; y++) for (let x = 0; x < 15; x++, k++) { const r = Math.sin(k * 12.9898) * 43758.5453, f = r - Math.floor(r); if (f < .14) continue; g.fillStyle = f > .9 ? '#c9623a' : f > .8 ? '#2f7d6b' : f > .5 ? '#2b1a2e' : '#8a7a86'; g.fillRect(24 + x * 65, 20 + y * 63, 26 + f * 32, 24 + (1 - f) * 28); } }),
};
function sculpture(id) {
  const g = new T.Group(), add = (geometry, material, x, y, z) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  if (id === 'knot') add(new T.TorusKnotGeometry(.44, .11, 160, 20, 2, 5), new T.MeshStandardMaterial({color: 0xb87333, metalness: .35, roughness: .38}), 0, .02, 0);
  if (id === 'stack') { let y = 0; [[.5, .2, 0x5f5a66], [.36, .24, 0xa79a94], [.42, .13, 0x3d3843], [.24, .2, 0xc7b7a6], [.15, .15, 0x7a6f78]].forEach(([r, h, c], i) => { const m = add(new T.SphereGeometry(1, 32, 20), new T.MeshStandardMaterial({color: c, roughness: .9}), Math.sin(i * 2) * .05, y + h, Math.cos(i * 3) * .04); m.scale.set(r, h, r * .86); y += h * 1.93; }); }
  if (id === 'arc') { const m = new T.MeshStandardMaterial({color: 0xc9623a, roughness: .7}); add(new T.TorusGeometry(.36, .1, 16, 40, Math.PI), m, 0, .6, 0); for (const s of [-1, 1]) add(new T.CylinderGeometry(.1, .1, .6, 24), m, s * .36, .3, 0); g.rotation.y = .6; }
  return g;
}

function start(R) {
  const renderer = new T.WebGLRenderer({canvas, antialias: true});
  const lifetime = new AbortController(), {signal} = lifetime, on = (target, type, handler) => target.addEventListener(type, handler, {signal});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .08, 120); scene.background = new T.Color(0xf4d9c6);
  const sun = new T.DirectionalLight(0xffe9cf, 2.5); sun.position.set(-9, 15, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, {left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 45}); scene.add(sun, new T.HemisphereLight(0xffeede, 0xd9b09c, 2.3));

  // The building, from the same plan the walls and routes use.
  const building = new T.Group(), art = new T.Group(); scene.add(building, art);
  const matte = Object.fromEntries(Object.entries(COLORS).map(([k, color]) => [k, new T.MeshStandardMaterial({color, roughness: k === 'water' ? .15 : .95})]));
  const box = b => { const m = new T.Mesh(new T.BoxGeometry(b.w, b.to - b.from, b.d), matte[b.color]); m.position.set(b.x, (b.from + b.to) / 2, b.z); m.castShadow = b.name !== 'floor'; m.receiveShadow = true; building.add(m); return m; };
  PLAN.forEach(box); const slabs = Object.fromEntries(Object.entries(DOORS).map(([k, d]) => { const m = box(d); m.visible = false; return [k, m]; }));
  const side = new T.Shape([new T.Vector2(0, 0), new T.Vector2(RAMP.d, 0), new T.Vector2(RAMP.d, RAMP.top)]), ramp = new T.Mesh(new T.ExtrudeGeometry(side, {depth: RAMP.w, bevelEnabled: false}), matte.pale);
  ramp.rotation.y = Math.PI / 2; ramp.position.set(RAMP.x - RAMP.w / 2, 0, RAMP.z + RAMP.d / 2); ramp.castShadow = ramp.receiveShadow = true; building.add(ramp);
  WORKS.forEach((w, i) => {
    let m;
    if (PAINTINGS[w.id]) {
      // A little of its own light, so a painting on the shaded side still reads.
      const map = PAINTINGS[w.id](), picture = new T.MeshStandardMaterial({map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: w.hang === 'north face' ? .45 : .12, roughness: .9});
      m = new T.Mesh(new T.BoxGeometry(...w.size, .06), [0, 1, 2, 3, 4, 5].map(f => f === (w.hang === 'north face' ? 5 : 4) ? picture : matte.pale)); m.receiveShadow = true;
    } else m = sculpture(w.id);
    m.position.set(...w.at); m.userData.work = i; art.add(m);
  });

  // People: a tapered coat and a head. You are the one in violet, seen only from above.
  const coat = new T.LatheGeometry([[.0, 0], [.2, 0], [.235, .06], [.2, .7], [.225, 1.12], [.17, 1.3], [.07, 1.38], [0, 1.39]].map(p => new T.Vector2(...p)), 24), head = new T.SphereGeometry(.125, 20, 16);
  const SKIN = [0x8d5a3b, 0xe0b08c, 0x5c3a28, 0xc68b63];
  const person = (color, i) => { const g = new T.Group(); for (const [geo, c, y] of [[coat, color, 0], [head, SKIN[i % 4], 1.53]]) { const m = new T.Mesh(geo, new T.MeshStandardMaterial({color: c, roughness: .85})); m.position.y = y; m.castShadow = true; g.add(m); } scene.add(g); return g; };
  const figures = CLOTHES.map(person), self = person(0x5b2a86, 1); { const nose = new T.Mesh(new T.ConeGeometry(.1, .34, 16), new T.MeshStandardMaterial({color: 0x5b2a86})); nose.rotation.x = -Math.PI / 2; nose.position.set(0, .06, -.42); self.add(nose); }

  const world = new R.World({x: 0, y: -9.81, z: 0}), doors = buildSolids(R, world), you = new Walker(R, world, ENTRY);
  const shells = figures.map((_, i) => { const b = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -20 - i, 0)); const c = world.createCollider(R.ColliderDesc.capsule(PERSON.height / 2 - PERSON.radius, PERSON.radius), b); return {b, c}; });
  const people = new Set(shells.map(s => s.c.handle));
  let floor, visitors, closed = [], overlay = null, yaw = ENTRY.heading, pitch = -.04, goal = null, lost = false, disposed = false, borrowed = false, stuck = 0;
  const trail = new T.InstancedMesh(new T.CircleGeometry(.07, 16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0x5b2a86}), 90); trail.count = 0; trail.frustumCulled = false; scene.add(trail);

  function remap(starts) {
    visitors?.dispose(); floor?.dispose(); floor = mapFloor(triangles(closed));
    visitors = new Visitors(floor, {places: PLACES, starts, you: you.feet}); showFloor();
  }
  function showFloor() {
    if (overlay) { scene.remove(overlay); overlay.geometry.dispose(); overlay.material.dispose(); overlay = null; }
    if ($('floor').getAttribute('aria-pressed') !== 'true') return;
    const [at, index] = getNavMeshPositionsAndIndices(floor.navMesh), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setIndex(index);
    overlay = new T.Mesh(g, new T.MeshBasicMaterial({color: 0x2f9d86, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2})); overlay.position.y = .03; scene.add(overlay);
  }
  const spot = new T.Matrix4();
  function showTrail(path) {
    let n = 0; if (path) for (let i = 1, carry = .5; i < path.length; i++) { const a = path[i - 1], b = path[i], d = Math.hypot(b.x - a.x, b.z - a.z); let s = carry; for (; s < d && n < 90; s += .5) { const t = s / d; trail.setMatrixAt(n++, spot.makeTranslation(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + .05, a.z + (b.z - a.z) * t)); } carry = s - d; }
    trail.count = n; trail.instanceMatrix.needsUpdate = true;
  }
  const card = (title, note) => { $('title').textContent = title; $('note').textContent = note; };
  const toward = (p, q) => Math.atan2(p.x - q.x, p.z - q.z), eyeLevel = () => document.querySelector('input[name=view]:checked').value === 'eye';
  const lookAt = p => { const f = you.feet; return {yaw: toward(f, p), pitch: Math.atan2((p.y ?? f.y + EYE) - f.y - EYE, Math.hypot(p.x - f.x, p.z - f.z)) * .8}; };
  const swing = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

  // ---- Being led somewhere ----
  const gap = (p, i) => { const q = visitors.people[i].agent.position(); return Math.hypot(p.x - q.x, p.z - q.z); };
  // The free place closest to `p`, so arriving at once never puts you inside somebody.
  function clear(p) {
    for (let r = 0; r < 1.6; r += .2) for (let k = 0; k < (r ? 12 : 1); k++) { const q = floor.nearest({x: p.x + Math.cos(k * Math.PI / 6) * r, y: p.y, z: p.z + Math.sin(k * Math.PI / 6) * r}); if (q && floor.route(p, q) && shells.every((_, i) => gap(q, i) > PERSON.radius * 2 + .1)) return q; }
    return p;
  }
  function lead(to, work = null) {
    const path = floor.route(you.feet, to);
    if (!path) { halt(); say(work === null ? 'There is no way to walk there.' : `No way through to ${WORKS[work].title}. Open a door.`); return loop.call(); }
    say(''); goal = {to: path[path.length - 1], work, path}; stuck = 0;
    if (!loop.playing || borrowed) { you.put(clear(goal.to)); visitors.sync(you.feet); return arrive(true); } // paused: arrive at once, without the walk
    visitors.sync(you.feet); visitors.guide(goal.to); showTrail(path); if (work !== null) say(`Walking to ${WORKS[work].title}.`); loop.call();
  }
  function halt() { goal = null; showTrail(null); visitors.sync(you.feet); }
  function arrive(sharp) {
    const {work} = goal; halt(); facing = work === null ? null : lookAt(PLACES[work].look);
    if (work !== null) { card(WORKS[work].title, WORKS[work].note); say(''); }
    if (sharp && facing) { ({yaw, pitch} = facing); facing = null; } loop.call();
  }
  let facing = null;
  const keys = new Set();
  function walk(dt) {
    const f = keys.has('up') - keys.has('down'), s = keys.has('right') - keys.has('left'), r = keys.has('turnRight') - keys.has('turnLeft');
    if (f || s || r) {
      if (goal) halt(); facing = null; let x, z;
      if (eyeLevel()) { yaw -= r * 1.9 * dt; x = -Math.sin(yaw) * f + Math.cos(yaw) * s; z = -Math.cos(yaw) * f - Math.sin(yaw) * s; }
      else { x = s + r; z = -f; if (x || z) yaw = swing(yaw, Math.atan2(-x, -z), Math.min(1, dt * 9)); }
      const long = Math.hypot(x, z); if (long) {
        // Someone who has already bumped into you must not pin you there.
        const here = you.feet, touching = new Set(shells.filter((_, i) => gap(here, i) < PERSON.radius * 2 + .06).map(q => q.c.handle));
        you.move(x / long * PERSON.pace * 1.5 * dt, z / long * PERSON.pace * 1.5 * dt, dt, c => touching.has(c.handle)); visitors.sync(you.feet); }
    } else if (goal) {
      const v = visitors.lead, speed = Math.hypot(v.x, v.z), at = you.feet, agent = visitors.you.position(); you.move(agent.x - at.x, agent.z - at.z, dt, c => people.has(c.handle));
      if (speed > .25) { yaw = swing(yaw, Math.atan2(-v.x, -v.z), Math.min(1, dt * 2.6)); pitch += (-.04 - pitch) * Math.min(1, dt * 2); }
      stuck = speed < .1 ? stuck + dt : 0; const now = you.feet;
      if (Math.hypot(now.x - goal.to.x, now.z - goal.to.z) < .3 || stuck > 3) arrive();
      else if (Math.hypot(now.x - agent.x, now.z - agent.z) > .3) { visitors.sync(now); visitors.guide(goal.to); }
    } else if (facing) { yaw = swing(yaw, facing.yaw, Math.min(1, dt * 4)); pitch += (facing.pitch - pitch) * Math.min(1, dt * 4); if (Math.abs(swing(0, facing.yaw - yaw, 1)) < .004) facing = null; }
  }
  function advance(seconds) {
    for (let left = Math.min(seconds, .1); left > 1e-6;) {
      const dt = Math.min(left, 1 / 60); left -= dt;
      if (!borrowed) { visitors.update(dt); place(); }
      walk(dt);
    }
  }
  function place() { visitors.people.forEach((p, i) => { const at = p.agent.position(); shells[i].b.setNextKinematicTranslation({x: at.x, y: at.y + PERSON.height / 2 + .02, z: at.z}); figures[i].position.copy(at); figures[i].rotation.y = p.heading; }); }
  function draw() {
    if (lost || disposed) return; const f = you.feet; self.position.copy(f); self.rotation.y = yaw; self.visible = !eyeLevel();
    if (eyeLevel()) { camera.fov = camera.aspect < 1 ? 74 : 60; camera.position.set(f.x, f.y + EYE, f.z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
    else { camera.fov = 34; const half = Math.tan(17 * Math.PI / 180), far = Math.max(9.6 / half, 14.4 / (half * camera.aspect)); camera.position.set(0, far * .8, far * .6 + 1); camera.lookAt(0, 0, .8); }
    camera.updateProjectionMatrix(); renderer.render(scene, camera);
  }
  const loop = new Playback({signal, onChange: playing => { $('motion').textContent = playing ? 'Pause visitors' : 'Play visitors'; if (!playing && goal) halt(); }, frame: seconds => { if (seconds) advance(seconds); draw(); }});
  // While paused you can still walk with the keys; only the visitors stand still.
  function borrow(want) { if (want && !loop.playing) { borrowed = true; loop.playing = true; } else if (!want && borrowed) { borrowed = false; loop.playing = false; } loop.call(); }

  // ---- Input ----
  const KEYS = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight', w: 'up', s: 'down', a: 'left', d: 'right'};
  const keyOf = e => KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  on(canvas, 'keydown', e => { if (e.ctrlKey || e.altKey || e.metaKey) return; const k = keyOf(e); if (!k) return; e.preventDefault(); keys.add(k); borrow(true); });
  on(window, 'keyup', e => { const k = keyOf(e); if (k && keys.delete(k) && !keys.size) borrow(false); });
  const letGo = () => { if (keys.size) { keys.clear(); borrow(false); } }; on(canvas, 'blur', letGo); on(window, 'blur', letGo);
  const ray = new T.Raycaster(), at = new T.Vector2(); let press = null;
  on(canvas, 'pointerdown', e => { if (press || e.button) return; press = {id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, moved: false}; canvas.setPointerCapture(e.pointerId); });
  on(canvas, 'pointermove', e => {
    if (e.pointerId !== press?.id) return; const dx = e.clientX - press.x, dy = e.clientY - press.y; if (Math.hypot(dx, dy) > 7) press.moved = true; if (!press.moved || !eyeLevel()) return;
    facing = null; const k = camera.fov * Math.PI / 180 / canvas.clientHeight; yaw = press.yaw + dx * k; pitch = T.MathUtils.clamp(press.pitch + dy * k, -1.1, 1); loop.call();
  });
  on(canvas, 'pointerup', e => {
    if (e.pointerId !== press?.id) return; const {moved} = press; press = null; if (moved) return;
    const b = canvas.getBoundingClientRect(); at.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(at, camera);
    const hit = ray.intersectObjects([building, art]).find(h => h.object.visible); if (!hit) return;
    for (let o = hit.object; o; o = o.parent) if (o.userData.work !== undefined) return lead(PLACES[o.userData.work], o.userData.work);
    if (hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y > .6) lead(hit.point); else say('That is a wall. Tap the floor or a work.');
  });
  for (const type of ['pointercancel', 'lostpointercapture']) on(canvas, type, e => { if (e.pointerId === press?.id) press = null; });
  $('works').replaceChildren(...WORKS.map((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = w.title; on(b, 'click', () => lead(PLACES[i], i)); return b; }));
  for (const input of document.querySelectorAll('input[name=view]')) on(input, 'change', () => loop.call());
  for (const k of Object.keys(DOORS)) on($(k), 'click', () => {
    const shut = !closed.includes(k); closed = shut ? [...closed, k] : closed.filter(c => c !== k); doors[k].setEnabled(shut); slabs[k].visible = shut; world.step();
    $(k).setAttribute('aria-pressed', String(shut)); $(k).textContent = `${shut ? 'Open' : 'Close'} ${DOORS[k].name}`;
    const was = goal; remap(visitors.snapshot()); const safe = floor.nearest(you.feet); if (safe && Math.hypot(safe.x - you.feet.x, safe.z - you.feet.z) > .15) you.put(safe); visitors.sync(you.feet); place();
    say(closed.length === 2 ? 'Both doors are closed. Nobody can cross between the courts.' : closed.length ? `Everyone now goes round by the ${DOORS[closed[0] === 'north' ? 'south' : 'north'].name}.` : 'Both doors are open.');
    goal = null; showTrail(null); if (was) lead(was.to, was.work); loop.call();
  });
  on($('floor'), 'click', () => { $('floor').setAttribute('aria-pressed', String($('floor').getAttribute('aria-pressed') !== 'true')); showFloor(); loop.call(); });
  on($('motion'), 'click', () => { letGo(); loop.play(!loop.playing); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; loop.play(false); $('controls').disabled = true; say('The graphics context was lost. Reload the page to continue.'); });

  // Start with half the people looking at something and half on their way.
  remap(figures.map((_, i) => { const p = PLACES[i % 6], q = i < 6 ? p : PLACES[(i + 1) % 6], a = i * 2.4; return {x: q.x + Math.cos(a) * .7, y: q.y, z: q.z + Math.sin(a) * .7, goal: i % 6, wait: i < 6 && i % 2 ? 2 + i : i < 6 ? .5 + i : 0, heading: toward(q, q.look)}; }));
  place(); world.step();
  const observer = new ResizeObserver(() => { const b = canvas.parentElement.getBoundingClientRect(); renderer.setSize(Math.max(1, b.width), Math.max(1, b.height), false); camera.aspect = Math.max(1, b.width) / Math.max(1, b.height); draw(); }); observer.observe(canvas.parentElement);
  $('still').hidden = true; canvas.hidden = false; $('controls').disabled = false;
  say(reduced.matches ? 'Your system asks for reduced motion, so visitors stand still and choosing a work takes you straight there.' : '');
  loop.play(!reduced.matches);
  function dispose() {
    if (disposed) return; disposed = true; lifetime.abort(); observer.disconnect(); loop.stop(); visitors.dispose(); floor.dispose(); world.free();
    scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); } }); trail.dispose(); sun.dispose(); scene.clear(); renderer.dispose();
    canvas.hidden = true; $('still').hidden = false; $('controls').disabled = true; card('Walk the gallery', 'Closed for now.');
  }
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return {dispose, peek: () => ({you: {...you.feet}, yaw, walking: !!goal, trail: trail.count, people: visitors.people.map(p => ({...p.agent.position()})), closed: [...closed]})};
}
