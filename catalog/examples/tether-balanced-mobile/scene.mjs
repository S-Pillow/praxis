// Host page for TETHER: picture, pointer, keys and playback. Original Praxis code.
import * as T from 'three';
import {loadPhysics, Simulation, Hand, Playback} from '../shared-rapier-0-21/stage.mjs';
import {AIR, DESIGN, LIFT, THICK, breeze, buildMobile, outline, reweigh} from './mobile.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), say = text => { $('status').textContent = text; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = {red: 0xc8321f, yellow: 0xe9b41f, black: 0x1a1f29, blue: 0x2a5da8}, TOP = {x: -.55, y: 6.1, z: 0}, STRANDS = 7;
let active = null, turn = 0;
export function unmount() { turn++; active?.dispose(); active = null; }
export const peek = () => active?.peek(); // rod angles and positions, for tests
export async function mount() {
  unmount(); const mine = turn;
  let R; try { R = await loadPhysics(); } catch { return say('The physics engine could not start in this browser, so a drawing is shown instead.'); }
  if (mine !== turn) return;
  try { active = start(R); } catch { say('This browser could not start WebGL2, so a drawing is shown instead.'); }
}
mount();

function start(R) {
  const renderer = new T.WebGLRenderer({canvas, antialias: true});
  const lifetime = new AbortController(), {signal} = lifetime, on = (target, type, handler) => target.addEventListener(type, handler, {signal});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .5, 90); scene.background = new T.Color(0xc5d3da);
  const sun = new T.DirectionalLight(0xfff4e4, 2.5); sun.position.set(-5, 9.5, 14); sun.target.position.set(0, 2.5, -2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .02; sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 36});
  scene.add(sun, sun.target, new T.HemisphereLight(0xe6f1fa, 0x9aa7a8, 1.9));
  const plaster = new T.MeshStandardMaterial({color: 0xc5d3da, roughness: 1}), wall = new T.Mesh(new T.PlaneGeometry(80, 40), plaster), floor = new T.Mesh(new T.PlaneGeometry(80, 30), plaster);
  wall.position.set(0, 20, -5); floor.rotation.x = -Math.PI / 2; floor.position.z = 10; wall.receiveShadow = floor.receiveShadow = true; scene.add(wall, floor);

  const steel = new T.MeshStandardMaterial({color: 0x20262f, roughness: .5, metalness: .3}), world = new T.Group(); scene.add(world);
  const strands = new T.InstancedMesh(new T.CylinderGeometry(.011, .011, 1, 6), steel, 9 * STRANDS); strands.castShadow = true; strands.frustumCulled = false; scene.add(strands);
  let sim, mobile, hand, meshes = [], times = {}, hung = {}, lost = false, disposed = false, borrowed = false, pointer = null;

  function picture(piece) {
    const n = piece.node;
    if (n.span) {
      const h = piece.hook, bow = new T.CatmullRomCurve3([[-h, -LIFT], [-h * .5, -LIFT * .3], [0, 0], [(n.span - h) * .5, -LIFT * .3], [n.span - h, -LIFT]].map(([x, y]) => new T.Vector3(x, y, 0)));
      const m = new T.Mesh(new T.TubeGeometry(bow, 48, .024, 8), steel); m.castShadow = true;
      for (const [x, y] of [[-h, -LIFT], [0, 0], [n.span - h, -LIFT]]) { const ring = new T.Mesh(new T.TorusGeometry(.05, .014, 8, 20), steel); ring.position.set(x, y, 0); ring.castShadow = true; m.add(ring); }
      return m;
    }
    const g = new T.ExtrudeGeometry(new T.Shape(outline(n, 72).map(p => new T.Vector2(...p))), {depth: THICK * .4, bevelThickness: THICK * .3, bevelSize: .01, bevelOffset: -.01, bevelSegments: 2}); g.translate(0, 0, -THICK * .2);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({color: COLORS[n.color], roughness: .55})); m.castShadow = m.receiveShadow = true; m.userData.piece = piece; return m;
  }
  function clear() { sim?.dispose(); sim = null; world.traverse(o => { o.geometry?.dispose(); if (o.material !== steel) o.material?.dispose(); }); world.clear(); }
  function hang() {
    clear(); sim = new Simulation(R, {rate: 120, iterations: 8}); hand = new Hand(sim, {speed: 7, strength: 60});
    sim.world.createCollider(R.ColliderDesc.cuboid(30, 1, 30).setTranslation(0, -1, 0).setFriction(.7));
    for (const z of [-6, 7]) sim.world.createCollider(R.ColliderDesc.cuboid(30, 20, 1).setTranslation(0, 10, z)); // the wall, and one you cannot see
    mobile = buildMobile(R, sim, reweigh(DESIGN, hung), {top: TOP}); sim.beforeStep.add(breeze(mobile, () => Number($('wind').value) / 45));
    meshes = mobile.pieces.map(p => { const m = picture(p); world.add(m); sim.link(p.body, m); return m; }).filter(m => m.userData.piece);
    for (const [name, k] of Object.entries(times)) mobile.setLoad(name, k / (hung[name] ?? 1));
  }
  const v = new T.Vector3(), u = new T.Vector3(), up = new T.Vector3(0, 1, 0), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3();
  // Cords are drawn from the bodies: straight when tight, sagging when slack, a stub when cut.
  function cords() {
    let i = 0;
    for (const c of mobile.cords) {
      const [a, b] = mobile.ends(c), gap = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), sag = c.cut ? 0 : Math.sqrt(Math.max(0, 3 / 8 * c.length * (c.length - gap)));
      const end = c.cut ? {x: a.x, y: a.y - c.length * .4, z: a.z} : b, at = t => [a.x + (end.x - a.x) * t, a.y + (end.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (end.z - a.z) * t];
      for (let k = 0; k < STRANDS; k++, i++) {
        v.set(...at(k / STRANDS)); u.set(...at((k + 1) / STRANDS)).sub(v); const long = u.length();
        Q.setFromUnitVectors(up, S.copy(u).normalize()); M.compose(v.addScaledVector(u, .5), Q, S.set(1, long, 1)); strands.setMatrixAt(i, M);
      }
    }
    strands.instanceMatrix.needsUpdate = true;
  }
  function draw() { if (!lost && !disposed && sim) { cords(); renderer.render(scene, camera); } }
  const loop = new Playback({signal, onChange: playing => { $('motion').textContent = playing ? 'Pause' : 'Play'; }, frame: seconds => { if (seconds) sim.advance(seconds); draw(); }});
  // While paused, a change still answers: it jumps to where everything hangs still.
  function respond() {
    if (!loop.playing) { const wind = $('wind').value; $('wind').value = 0; for (const p of mobile.pieces) p.body.setLinearDamping(2); sim.settle(12); for (const p of mobile.pieces) p.body.setLinearDamping(AIR); $('wind').value = wind; }
    loop.call();
  }
  const picked = () => mobile.by($('shape').value), grams = p => Math.round(p.node.mass * p.load * 100) * 10;
  function show(announce) {
    const p = picked(), held = mobile.held(p); for (const m of meshes) m.material.emissive.setHex(m.userData.piece === p ? 0x2a1408 : 0);
    $('weight').value = Math.round((times[p.name] ?? 1) * 100); $('grams').textContent = grams(p) + ' g'; $('weight').setAttribute('aria-valuetext', grams(p) + ' grams');
    $('cut').disabled = mobile.cords.find(c => c.piece === p).cut; if (announce) say(held ? `${p.name}, ${grams(p)} g.` : `${p.name} is no longer hanging.`);
  }
  function choose(name, announce = true) { $('shape').value = name; show(announce); loop.call(); }

  const ray = new T.Raycaster(), plane = new T.Plane(), at = new T.Vector2(), hit = new T.Vector3();
  const aim = e => { const b = canvas.getBoundingClientRect(); at.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(at, camera); };
  function release() {
    if (pointer === null) return; pointer = null; canvas.classList.remove('holding'); hand.drop();
    if (borrowed) { borrowed = false; loop.playing = false; respond(); }
  }
  on(canvas, 'pointerdown', e => {
    if (pointer !== null || e.button) return; aim(e); const found = ray.intersectObjects(meshes)[0]; if (!found) return;
    pointer = e.pointerId; canvas.setPointerCapture(pointer); canvas.classList.add('holding'); const {piece} = found.object.userData;
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(hit).negate(), found.point); hand.take(piece.body, found.point); choose(piece.name);
    if (!loop.playing) { borrowed = true; loop.playing = true; } loop.call();
  });
  canvas.addEventListener('touchstart', e => { aim(e.changedTouches[0]); if (ray.intersectObjects(meshes).length) e.preventDefault(); }, {signal, passive: false});
  on(canvas, 'pointermove', e => { if (e.pointerId !== pointer) return; aim(e); if (ray.ray.intersectPlane(plane, hit)) hand.target = {x: hit.x, y: Math.max(.1, hit.y), z: hit.z}; });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on(canvas, type, e => { if (e.pointerId === pointer) release(); });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const push = {ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 0, -1], ArrowDown: [0, 0, 1]}[e.key]; if (!push) return; e.preventDefault();
    const b = picked().body, k = b.mass() * 1.6; b.applyImpulse({x: push[0] * k, y: 0, z: push[2] * k}, true);
    if (!loop.playing) sim.settle(.4); loop.call();
  });
  on($('shape'), 'change', () => choose($('shape').value));
  on($('weight'), 'input', () => { const p = picked(), k = Number($('weight').value) / 100; times[p.name] = k; mobile.setLoad(p.name, k / (hung[p.name] ?? 1)); $('grams').textContent = grams(p) + ' g'; $('weight').setAttribute('aria-valuetext', grams(p) + ' grams'); respond(); });
  on($('balance'), 'click', () => { release(); hung = {...times}; hang(); show(); say('Each hook has moved to its new balance point.'); respond(); });
  on($('cut'), 'click', () => { const p = picked(); release(); mobile.cut(mobile.cords.find(c => c.piece === p)); show(); say(`${p.name} cut loose. What it was balancing now leans.`); $('shape').focus({focusVisible: false}); respond(); });
  on($('wind'), 'input', () => loop.call());
  on($('reset'), 'click', () => { release(); times = {}; hung = {}; $('wind').value = 25; hang(); show(); say(''); respond(); });
  on($('motion'), 'click', () => loop.play(!loop.playing));
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; loop.play(false); $('controls').disabled = true; say('The graphics context was lost. Reload the page to continue.'); });

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height), half = Math.tan(camera.fov * Math.PI / 360);
    // On a narrow page the words would cover the mobile, so it is fitted into the space above them.
    const free = w < 1000 ? Math.max(h * .5, h - document.querySelector('header').offsetHeight - 24) : h;
    renderer.setSize(w, h, false); camera.aspect = w / free; camera.setViewOffset(w, free, 0, 0, w, h); const far = Math.max(3.75 / half, 4.7 / (half * camera.aspect));
    camera.position.set(0, 3.4, far); camera.lookAt(0, 3.4, 0); camera.updateProjectionMatrix(); draw();
  }
  hang(); $('shape').replaceChildren(...mobile.shapes.map(p => new Option(p.name, p.name))); show();
  $('still').hidden = true; canvas.hidden = false; $('controls').disabled = false;
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  say(reduced.matches ? 'Your system asks for reduced motion, so the mobile starts still. Changes jump to where it settles. Press Play to let it drift.' : '');
  loop.play(!reduced.matches);
  function dispose() {
    if (disposed) return; disposed = true; lifetime.abort(); observer.disconnect(); loop.stop(); clear();
    scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); strands.dispose(); sun.dispose(); scene.clear(); renderer.dispose();
    canvas.hidden = true; $('still').hidden = false; $('controls').disabled = true;
  }
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return {dispose, peek: () => ({tilt: Object.fromEntries(mobile.pieces.filter(p => p.node.span).map(p => [p.name, mobile.tilt(p.name)])), at: Object.fromEntries(mobile.pieces.map(p => [p.name, {...p.body.translation()}])), held: mobile.pieces.filter(p => mobile.held(p)).map(p => p.name)})};
}
