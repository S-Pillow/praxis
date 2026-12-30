// Host page for ATRIUM: picture, pointer, keys and playback. Original Praxis code.
import * as T from 'three';
import {loadPhysics, Playback} from '../shared-rapier-0-21/stage.mjs';
import {DOORS, ENTRY, EYE, PLAN, RAMP, TERRACE, WORKS, buildSolids, triangles} from './gallery.mjs';
import {getNavMeshPositionsAndIndices} from '@recast-navigation/core';
import {PERSON, Visitors, Walker, loadRoutes, mapFloor} from './walk.mjs';
import {Mirror, bakeRoom, inRoom} from './light.mjs';
import {BEAMS, ROOF, block, canvas as sheet, metres, outside, person, surfaces, texture} from './looks.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), say = text => { $('status').textContent = text; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = {stone: 0xe6d3c0, rose: 0xcf4a7c, clay: 0xc4653f, ochre: 0xe2a03c, violet: 0x6f4a9e, pale: 0xf4eadf, water: 0x2f6f8c};
// Coat, trousers, skin, hair, and how each visitor wears them.
const LOOKS = [
  [0x24395a, 0x2b2a30, 0x8d5a3b, 0x1d1512, {cut: 'short', behind: true}], [0xe3b23c, 0x4a4f5c, 0xe0b08c, 0x7a4a2a, {cut: 'bob'}],
  [0x2f7d6b, 0xcdbfa8, 0x5c3a28, 0x17100e, {cut: 'bun', long: true}], [0xece2d3, 0x55483f, 0xc68b63, 0x2a1c16, {cut: 'short'}],
  [0x8a2f3f, 0x26222b, 0xe6bd9c, 0xb9b2aa, {cut: 'bob', long: true}], [0x4f6db0, 0x2e3440, 0xc68b63, 0x1b1413, {cut: 'bun'}],
  [0xd0703f, 0x3b4656, 0x5c3a28, 0x17100e, {cut: 'bald', behind: true}], [0x3f3547, 0x8b7f73, 0xe0b08c, 0x9a5a2c, {cut: 'short', long: true}],
].map(([coat, legs, skin, hair, more]) => ({coat, legs, skin, hair, ...more})), YOU = {coat: 0x5b2a86, legs: 0x33264a, skin: 0xc68b63, hair: 0x2a1c16, cut: 'short'};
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
const paint = (w, h, draw) => texture(sheet(w, h, draw));
const PAINTINGS = {
  tide: () => paint(1024, 600, (g, w, h) => { g.fillStyle = '#f7efe2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 11; i++) { g.fillStyle = `hsl(${196 + i * 5} ${58 - i * 2}% ${86 - i * 6.4}%)`; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, 26 + i * h / 11 + Math.sin(x / w * 7 + i * .62) * (18 + i * 2)); g.lineTo(w, h); g.fill(); } }),
  noon: () => paint(1000, 700, (g, w, h) => { g.fillStyle = '#7e2d55'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#f3c9a0'; g.fillRect(w / 2, 0, w / 2, h); g.fillStyle = '#ee8a35'; for (const x of [.25, .75]) { g.beginPath(); g.arc(w * x, h * .47, h * .27, 0, 7); g.fill(); } }),
  grid: () => paint(1020, 600, (g, w, h) => { g.fillStyle = '#f5ecd9'; g.fillRect(0, 0, w, h); for (let y = 0, k = 0; y < 9; y++) for (let x = 0; x < 15; x++, k++) { const r = Math.sin(k * 12.9898) * 43758.5453, f = r - Math.floor(r); if (f < .14) continue; g.fillStyle = f > .9 ? '#c9623a' : f > .8 ? '#2f7d6b' : f > .5 ? '#2b1a2e' : '#8a7a86'; g.fillRect(24 + x * 65, 20 + y * 63, 26 + f * 32, 24 + (1 - f) * 28); } }),
};
function sculpture(id, finish, rock) {
  const g = new T.Group(), add = (geometry, material, x, y, z) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  if (id === 'knot') add(new T.TorusKnotGeometry(.44, .11, 260, 32, 2, 5), finish({color: 0xc98a4b, metalness: 1, roughness: .24}), 0, .02, 0);
  // River stones: spheres pushed gently out of round, each its own way.
  if (id === 'stack') { let y = 0; [[.5, .2, 0x6c6672], [.36, .24, 0xb5a89f], [.42, .13, 0x45404b], [.24, .2, 0xd6c6b3], [.15, .15, 0x857a82]].forEach(([r, h, c], i) => {
    const ball = new T.SphereGeometry(1, 48, 32), at = ball.attributes.position; for (let k = 0; k < at.count; k++) { const u = at.getX(k), v = at.getY(k), w = at.getZ(k), m = 1 + .035 * Math.sin(u * 2.3 + i * 2) + .03 * Math.sin(w * 2.9 + v + i * 5); at.setXYZ(k, u * m, v, w * m); } ball.computeVertexNormals();
    const m = add(ball, finish({color: c, roughness: .72, map: rock, bumpMap: rock, bumpScale: .6}), Math.sin(i * 2) * .05, y + h, Math.cos(i * 3) * .04); m.scale.set(r, h, r * .86); y += h * 1.93; }); }
  if (id === 'arc') { const m = finish({color: 0xc55a35, roughness: .34}); add(new T.TorusGeometry(.36, .1, 28, 72, Math.PI), m, 0, .6, 0); for (const s of [-1, 1]) add(new T.CylinderGeometry(.1, .1, .6, 40), m, s * .36, .3, 0); g.rotation.y = .6; }
  return g;
}

function start(R) {
  const renderer = new T.WebGLRenderer({canvas, antialias: true});
  const lifetime = new AbortController(), {signal} = lifetime, on = (target, type, handler) => target.addEventListener(type, handler, {signal});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .08, 120), page = new T.Color(0xf4d9c6); scene.background = page;
  const sun = new T.DirectionalLight(0xffe2bd, 5.2); sun.position.set(-9, 15, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .05; sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, {left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 45}); scene.add(sun);

  // Soft light: sky through the skylights and the glow the walls pass on to each other.
  const linear = hex => new T.Color(hex).toArray(), solid = b => ({...b, albedo: linear(COLORS[b.color ?? 'pale'])});
  const room = bakeRoom({
    boxes: [...PLAN, {x: RAMP.x, z: RAMP.z, w: RAMP.w, d: RAMP.d, from: 0, to: RAMP.top / 2, color: 'pale'}, ...ROOF].map(solid),
    sun: {toward: sun.position, color: sun.color.toArray().map(c => c * sun.intensity * .85)}, sky: ([, y]) => y > 0 ? [2.5 - y * .7, 2.5 - y * .4, 2.55] : [.8, .76, .58],
    bounce: [.56, .52, .49], size: {min: [-12.7, -.05, -8.3], max: [12.7, 3.45, 8.4]},
  });
  const skin = surfaces(), mirror = new Mirror(), finish = (look, glass) => inRoom(new T.MeshStandardMaterial(look), room, glass);
  const glossy = more => ({map: mirror.map, on: mirror.on, pixels: mirror.pixels, ...more});

  // The building, from the same plan the walls and routes use.
  const building = new T.Group(), art = new T.Group(), roof = new T.Group(), trim = new T.Group(), beyond = outside(); scene.add(building, art, roof, trim, beyond);
  const plaster = color => finish({color, map: skin.plaster.map, bumpMap: skin.plaster.bump, bumpScale: .7, roughness: .93});
  const matte = Object.fromEntries(Object.entries(COLORS).map(([k, color]) => [k, k === 'stone' ? finish({map: skin.floor, roughness: .34}, glossy({blur: .014, gain: 2.4})) : k === 'water' ? finish({color, bumpMap: skin.ripple, bumpScale: 2.5, roughness: .06}, glossy({ripple: .03, gain: 1.6})) : k === 'pale' ? finish({color, map: skin.honed, roughness: .6}) : plaster(color)]));
  const timber = finish({map: skin.wood, roughness: .55}), iron = finish({color: 0x2b2630, metalness: .6, roughness: .45}), brass = finish({color: 0xc79a4f, metalness: 1, roughness: .3}), ceiling = finish({color: 0xf6efe6, roughness: .95}), joists = inRoom(timber.clone(), room);
  const put = (parent, geometry, material, x, y, z) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const box = (b, parent = building, material = matte[b.color]) => {
    const h = b.to - b.from, at = [b.x, (b.from + b.to) / 2, b.z], soft = b.name === 'plinth' || b.name === 'step' || b.name === 'terrace';
    const m = put(parent, metres(soft ? block(b.w, h, b.d, .014) : new T.BoxGeometry(b.w, h, b.d), new T.Matrix4().makeTranslation(...at), material === timber || material === joists ? b.w > b.d && b.w > h ? 'x' : b.d > h ? 'z' : 'y' : undefined), material, ...at); m.castShadow = b.name !== 'floor'; return m;
  };
  let water; for (const b of PLAN) {
    if (b.name === 'pool') { // a stone rim around still water
      const rim = .16; for (const s of [-1, 1]) { box({...b, x: b.x + s * (b.w - rim) / 2, w: rim, color: 'pale'}); box({...b, z: b.z + s * (b.d - rim) / 2, d: rim, w: b.w - rim * 2, color: 'pale'}); } water = box({...b, w: b.w - rim * 2, d: b.d - rim * 2, to: b.to - .05});
    } else if (b.name === 'bench') { // oak slats on iron legs
      for (let i = 0; i < 5; i++) { const at = [b.x, b.to - .03, b.z + (i - 2) * .121]; put(building, metres(block(b.w, .06, .108, .008), new T.Matrix4().makeTranslation(...at), 'x'), timber, ...at); }
      for (const s of [-1, 1]) { put(building, block(.05, b.to - .1, .5, .006), iron, b.x + s * .85, (b.to - .06) / 2 - .01, b.z); }
    } else box(b);
    // Dark skirting, set just proud of each wall, so walls meet the floor cleanly.
    if (/wall|divider|screen/.test(b.name)) box({...b, w: b.w + .024, d: b.d + .024, to: .09}, trim, iron);
  }
  // The roof, and flat tops for the walls that show only once the roof is lifted off.
  const caps = new T.Group(); scene.add(caps); for (const b of PLAN) if (/wall|divider|screen/.test(b.name)) box({...b, from: b.to, to: b.to + .012}, caps).receiveShadow = false;
  ROOF.forEach(b => box(b, roof, ceiling)); BEAMS.forEach(b => box(b, roof, joists));
  const slabs = Object.fromEntries(Object.entries(DOORS).map(([k, d]) => { const m = box(d, building, timber); m.visible = false; return [k, m]; }));
  const side = new T.Shape([new T.Vector2(0, 0), new T.Vector2(RAMP.d, 0), new T.Vector2(RAMP.d, RAMP.top)]), ramp = new T.Mesh(metres(new T.ExtrudeGeometry(side, {depth: RAMP.w, bevelEnabled: false})), matte.pale);
  ramp.rotation.y = Math.PI / 2; ramp.position.set(RAMP.x - RAMP.w / 2, 0, RAMP.z + RAMP.d / 2); ramp.castShadow = ramp.receiveShadow = true; building.add(ramp);
  // Brass edging on the terrace and its steps, so a change of level is easy to see.
  for (const b of PLAN) if (b.name === 'step' || b.name === 'terrace') box({x: b.x - b.w / 2 + .03, z: b.name === 'step' ? b.z : -2.95, w: .035, d: b.name === 'step' ? b.d - .04 : 1.4, from: b.to, to: b.to + .004}, trim, brass);
  box({x: 7.55, z: -2.23, w: 3, d: .035, from: TERRACE, to: TERRACE + .004}, trim, brass); box({x: 11.95, z: -2.23, w: 1.2, d: .035, from: TERRACE, to: TERRACE + .004}, trim, brass);
  // A lamp for each work that hangs or stands away from the sun.
  const cans = [], lamp = (from, to, power, wide) => { const l = new T.SpotLight(0xffe6c8, power, 9, wide, .9, 2); l.position.set(...from); l.target.position.set(...to); scene.add(l, l.target); const can = put(roof, new T.CylinderGeometry(.05, .06, .2, 20), iron, ...from); can.lookAt(...to); can.rotateX(-Math.PI / 2); can.castShadow = false; cans.push(can); };
  lamp([-7.4, 3.25, -5.6], [-7.4, 1.7, -8.2], 60, .72); lamp([5.2, 3.2, .7], [5.2, 1.7, 3.1], 48, .66); lamp([8.9, 3.25, -4.6], [10.6, 1.6, -6.4], 20, .4); lamp([5.2, 3.25, 5.9], [5.2, 1.7, 3.5], 40, .66);
  WORKS.forEach((w, i) => {
    let m;
    if (PAINTINGS[w.id]) {
      const [a, b] = w.size, front = w.hang === 'north face' ? -1 : 1, picture = finish({map: PAINTINGS[w.id](), roughness: .82}); m = new T.Group();
      const face = put(m, new T.PlaneGeometry(a, b), picture, 0, 0, front * .031); if (front < 0) face.rotation.y = Math.PI; face.castShadow = false;
      for (const s of [-1, 1]) { put(m, metres(block(.035, b + .11, .1, .005), null, 'y'), timber, s * (a / 2 + .037), 0, front * .015); put(m, metres(block(a + .04, .035, .1, .005), null, 'x'), timber, 0, s * (b / 2 + .037), front * .015); } put(m, new T.BoxGeometry(a + .06, b + .06, .03), iron, 0, 0, -front * .01);
    } else m = sculpture(w.id, finish, skin.rock);
    m.position.set(...w.at); m.userData.work = i; art.add(m);
  });

  // People. You are the one in violet, seen only from above.
  const cloth = finish({vertexColors: true, roughness: .88}), dress = look => { const g = person(look, cloth); scene.add(g); return g; }, figures = LOOKS.map(dress), self = dress(YOU);
  { const nose = new T.Mesh(new T.ConeGeometry(.1, .34, 16), new T.MeshBasicMaterial({color: 0x5b2a86})); nose.rotation.x = -Math.PI / 2; nose.position.set(0, .06, -.46); self.add(nose); }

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
      const from = you.feet; walk(dt); self.userData.walk(Math.min(.1, Math.hypot(you.feet.x - from.x, you.feet.z - from.z)), dt);
      skin.ripple.offset.x = (skin.ripple.offset.x + dt * .02) % 1; skin.ripple.offset.y = (skin.ripple.offset.y + dt * .013) % 1;
    }
  }
  function place() { visitors.people.forEach((p, i) => { const at = p.agent.position(); shells[i].b.setNextKinematicTranslation({x: at.x, y: at.y + PERSON.height / 2 + .02, z: at.z}); const f = figures[i]; f.userData.walk(Math.min(.1, Math.hypot(at.x - f.position.x, at.z - f.position.z)), 1 / 60); f.position.copy(at); f.rotation.y = p.heading; }); }
  function draw() {
    if (lost || disposed) return; const f = you.feet; self.position.copy(f); self.rotation.y = yaw; self.visible = !eyeLevel();
    if (eyeLevel()) { camera.fov = camera.aspect < 1 ? 74 : 60; camera.position.set(f.x, f.y + EYE, f.z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
    else { camera.fov = 34; const half = Math.tan(17 * Math.PI / 180), far = Math.max(9.6 / half, 14.4 / (half * camera.aspect)); camera.position.set(0, far * .8, far * .6 + 1); camera.lookAt(0, 0, .8); }
    camera.updateProjectionMatrix();
    // From above the roof is lifted off, but its shadow stays, so both views share one light.
    renderer.shadowMap.needsUpdate = true; // once a frame, shared by the reflection and the picture
    const inside = eyeLevel(); for (const m of [ceiling, joists]) m.colorWrite = m.depthWrite = inside; beyond.visible = inside; caps.visible = !inside; for (const c of cans) c.visible = inside; mirror.on.value = 0;
    if (inside && level < RATIOS.length - 1) { const marks = [floorMesh, water, trail]; if (overlay) marks.push(overlay); mirror.draw(renderer, scene, camera, marks); mirror.on.value = 1; }
    renderer.render(scene, camera);
  }
  // If frames take too long, draw fewer pixels, then drop the floor's reflection. Never the light.
  const RATIOS = [2, 1.25, 1, .75], ratio = () => Math.min(devicePixelRatio || 1, RATIOS[level]); let level = 0, slow = 0, last = 0;
  function pace() {
    const now = performance.now(), gap = now - last; last = now; if (gap > 1500) return; slow = Math.max(0, slow + (gap > 40 ? 1 : -1)); if (slow < 14 || level === RATIOS.length - 1) return;
    const was = ratio(); slow = 0; do level++; while (level < RATIOS.length - 1 && ratio() === was); fit();
  }
  const loop = new Playback({signal, onChange: playing => { $('motion').textContent = playing ? 'Pause visitors' : 'Play visitors'; if (!playing && goal) halt(); }, frame: seconds => { if (seconds) { pace(); advance(seconds); } draw(); }});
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
  // What metal and glaze reflect: the room itself, seen from the middle of the larger court.
  const floorMesh = building.children[0]; self.visible = false; let echo; { renderer.shadowMap.needsUpdate = true; const maker = new T.PMREMGenerator(renderer); echo = maker.fromScene(scene, 0, .1, 100, {size: 256, position: new T.Vector3(3.4, 1.7, .6)}); maker.dispose(); } scene.environment = echo.texture;
  function fit() { const b = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, b.width), h = Math.max(1, b.height); renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false); mirror.resize(canvas.width, canvas.height); camera.aspect = w / h; }
  const observer = new ResizeObserver(() => { fit(); draw(); }); observer.observe(canvas.parentElement);
  $('still').hidden = true; canvas.hidden = false; $('controls').disabled = false;
  say(reduced.matches ? 'Your system asks for reduced motion, so visitors stand still and choosing a work takes you straight there.' : '');
  loop.play(!reduced.matches);
  function dispose() {
    if (disposed) return; disposed = true; lifetime.abort(); observer.disconnect(); loop.stop(); visitors.dispose(); floor.dispose(); world.free();
    scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.bumpMap?.dispose(); m?.dispose(); } }); room.dispose(); mirror.dispose(); echo.dispose(); trail.dispose(); sun.dispose(); scene.clear(); renderer.dispose();
    canvas.hidden = true; $('still').hidden = false; $('controls').disabled = true; card('Walk the gallery', 'Closed for now.');
  }
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return {dispose, peek: () => ({you: {...you.feet}, yaw, walking: !!goal, trail: trail.count, people: visitors.people.map(p => ({...p.agent.position()})), closed: [...closed]})};
}
