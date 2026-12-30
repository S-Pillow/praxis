// Host page for WAKE: scene, steering and playback. Original Praxis code.
import * as T from 'three';
import {BatchedRenderer} from 'three.quarks';
import {createEffects, pathAt, softDot, FLOOR} from './effects.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const TINT = {sparks: 0xff8a3c, mist: 0x7fd6cf, ribbons: 0xe07ab4};
const picked = () => document.querySelector('input[name=trail]:checked').value;
let renderer;
try { renderer = new T.WebGLRenderer({canvas, antialias: true}); }
catch (error) { canvas.hidden = true; status.textContent = 'This browser could not start WebGL2, so the trail cannot be shown.'; }
let active = null;
export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  if (!renderer) renderer = new T.WebGLRenderer({canvas, antialias: true});
  active = start();
  return unmount;
}
if (renderer) mount();

function start() {
  const lifetime = new AbortController();
  const on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  let disposed = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(); scene.background = new T.Color(0x15101a); scene.fog = new T.Fog(0x15101a, 8, 17);
  const camera = new T.PerspectiveCamera(36, 1, .1, 60);
  const floor = new T.Mesh(new T.CircleGeometry(30, 72), new T.MeshStandardMaterial({color: 0x5a4650, roughness: .48, metalness: .3}));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR;
  const lead = new T.Group();
  const gem = new T.Mesh(new T.OctahedronGeometry(.085), new T.MeshBasicMaterial({color: 0xffffff}));
  const light = new T.PointLight(0xffffff, 16, 9, 1.7);
  const halo = new T.Sprite(new T.SpriteMaterial({map: softDot(.08), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false}));
  halo.scale.setScalar(1.7);
  lead.add(gem, halo, light); scene.add(floor, lead, new T.HemisphereLight(0x7a6078, 0x120c14, 1.7));

  const particles = new BatchedRenderer(); scene.add(particles);
  const sets = createEffects(lead.position);
  for (const system of Object.values(sets).flat()) { particles.addSystem(system); lead.add(system.emitter); }

  let playing = false, auto = true, clock = 0, last = 0, raf = 0, lost = false, current = '';
  const goal = new T.Vector3(), velocity = new T.Vector3();

  function choose(name) {
    current = name;
    for (const [key, systems] of Object.entries(sets)) for (const system of systems) {
      system.emitter.visible = key === name;
      if (key === name) { system.restart(); system.play(); } else system.stop();
    }
    light.color.set(TINT[name]); halo.material.color.set(TINT[name]); gem.material.color.set(TINT[name]).lerp(new T.Color(1, 1, 1), .72);
  }
  // Spring toward the goal: velocity carries over, so changing direction never snaps.
  function step(dt) {
    clock += dt;
    if (auto) pathAt(clock, goal);
    velocity.addScaledVector(goal.clone().sub(lead.position), 26 * dt).multiplyScalar(Math.exp(-6.2 * dt));
    lead.position.addScaledVector(velocity, dt);
    gem.rotation.set(clock * 1.3, clock * .9, 0);
    lead.updateMatrixWorld(true);
    particles.update(dt);
  }
  const advance = seconds => { for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60); };
  const draw = () => { if (!lost && !disposed) renderer.render(scene, camera); };
  function tick(now) {
    raf = 0;
    if (!playing || lost || disposed) return;
    const dt = Math.min(last ? (now - last) / 1000 : 1 / 60, .05) * Number($('speed').value) / 100;
    last = now; step(dt); draw(); raf = requestAnimationFrame(tick);
  }
  function play(on) {
    playing = on; last = 0; cancelAnimationFrame(raf); raf = 0;
    $('motion').textContent = on ? 'Pause' : 'Play';
    if (on) raf = requestAnimationFrame(tick); else draw();
  }
  function drift(on) { auto = on; $('auto').setAttribute('aria-pressed', String(on)); }
  // While paused, a change still answers: it moves on a moment and holds there.
  const settle = seconds => { if (!playing) { advance(seconds); draw(); } };

  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), point = new T.Vector2();
  const limit = () => goal.set(T.MathUtils.clamp(goal.x, -4.2, 4.2), T.MathUtils.clamp(goal.y, FLOOR + .3, 2), 0);
  on(canvas, 'pointermove', e => {
    if (e.pointerType !== 'mouse' && !e.isPrimary) return;
    const b = canvas.getBoundingClientRect();
    point.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    ray.setFromCamera(point, camera);
    if (ray.ray.intersectPlane(plane, goal)) { limit(); drift(false); settle(.35); }
  });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // preserve browser shortcuts
    const d = {ArrowLeft: [-.55, 0], ArrowRight: [.55, 0], ArrowUp: [0, .35], ArrowDown: [0, -.35]}[e.key];
    if (!d) return;
    e.preventDefault(); drift(false); goal.x += d[0]; goal.y += d[1]; limit(); settle(.35);
  });
  for (const input of document.querySelectorAll('input[name=trail]')) on(input, 'change', () => { choose(picked()); settle(2.4); });
  on($('motion'), 'click', () => play(!playing));
  on($('auto'), 'click', () => { drift(!auto); settle(.6); });
  on(document, 'visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (playing && !raf) { last = 0; raf = requestAnimationFrame(tick); } });
  on(reduced, 'change', e => { if (e.matches) play(false); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; play(false); $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });

  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect();
    renderer.setSize(Math.max(1, box.width), Math.max(1, box.height), false);
    camera.aspect = Math.max(1, box.width) / Math.max(1, box.height);
    camera.position.set(0, 1.15, camera.aspect < 1 ? 13 : 9.2); camera.lookAt(0, .1, 0);
    camera.updateProjectionMatrix(); draw();
  };
  pathAt(0, lead.position); goal.copy(lead.position);
  choose(picked()); advance(3.2); // open with a formed trail, not an empty scene
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  canvas.hidden = false; $('controls').disabled = false; drift(true);
  status.textContent = reduced.matches ? 'Your system asks for reduced motion, so this starts paused. Press Play to run it.' : '';
  play(!reduced.matches);
  const dispose = () => {
    if (disposed) return;
    disposed = true; playing = false; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(raf); raf = 0;
    const geometries = new Set(), materials = new Set(), textures = new Set();
    const collect = o => { if(o.geometry) geometries.add(o.geometry); if(o.material) for(const m of [o.material].flat()) { materials.add(m); if(m.map) textures.add(m.map); } };
    scene.traverse(collect);
    for (const system of Object.values(sets).flat()) { collect({material:system.getRendererSettings().material}); system.stop(); system.dispose(); }
    for (const batch of particles.batches) { batch.removeFromParent(); }
    particles.batches.length = 0; particles.systemToBatchIndex.clear();
    for(const g of geometries) g.dispose(); for(const m of materials) m.dispose(); for(const t of textures) t.dispose();
    scene.clear(); renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = true;
  };
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return dispose;
}
