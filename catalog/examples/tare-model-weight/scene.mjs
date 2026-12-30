// Host page for TARE: two versions of one file in one view, and what each weighs. Original Praxis code.
import * as T from 'three';
import {GLTFLoader} from './lib/gltf-loader.module.js';
import {MeshoptDecoder} from './lib/model-tools.module.js';
import {jarFile, paintJar} from './jar.mjs';
import {buildLamp, DEFAULTS} from '../filament-procedural-lamp/lamp.mjs';
import {toGLB} from '../shared-object-kit/glb.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const START = {yaw: .45, pitch: .22}, FOV = 24;
const size = b => b < 1e6 ? (b / 1e3).toFixed(b < 1e4 ? 1 : 0) + ' KB' : (b / 1e6).toFixed(b < 1e7 ? 2 : 1) + ' MB', whole = n => Math.round(n).toLocaleString('en-US');
const pixelsOf = v => Math.round(60 * (3000 / 60) ** (v / 100) / 10) * 10; // 60 to 3,000, finer at the small end

const SOURCES = {
  async jar() { const c = new OffscreenCanvas(4096, 2048); paintJar(c.getContext('2d'), c.width, c.height); return jarFile({bytes: new Uint8Array(await (await c.convertToBlob({type: 'image/png'})).arrayBuffer()), mime: 'image/png'}); },
  async lamp() { const lamp = buildLamp(DEFAULTS), bytes = toGLB(lamp.root); lamp.dispose(); return bytes; },
};

let renderer = null, active = null;
export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: true}); }
  catch { status.textContent = 'This browser could not start WebGL2, so a drawing is shown instead.'; return unmount; }
  active = start(); return unmount;
}
mount();

function start() {
  const life = new AbortController(), on = (t, type, f) => t.addEventListener(type, f, {signal: life.signal});
  const worker = new Worker(new URL('./worker.mjs', import.meta.url), {type: 'module'}), waiting = new Map();
  let done = false, lost = false, frame = 0, split = .5, turn = 0, timer = 0, ids = 0, own = null, original = null, left = null, right = null, result = null, longest = 1;
  const view = {...START}, cache = {};
  const ask = (job, rest) => new Promise((resolve, reject) => { waiting.set(++ids, {resolve, reject}); worker.postMessage({id: ids, job, ...rest}); });
  worker.onmessage = ({data}) => { const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); data.error ? w.reject(new Error(data.error)) : w.resolve(data.result); };
  worker.onerror = () => { for (const w of waiting.values()) w.reject(new Error('The background worker could not start.')); waiting.clear(); };

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.setScissorTest(true);
  const camera = new T.PerspectiveCamera(FOV, 1, .01, 100), environment = room(), ground = new T.Color(0xcfd8d6);
  const mesh = new T.MeshBasicMaterial({color: 0x14201f, wireframe: true, transparent: true, opacity: .55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});
  const world = () => { const s = new T.Scene(); s.environment = environment.texture; const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(-2, 3, 2.5); s.add(sun); s.environmentIntensity = .85; return s; };
  const scenes = [world(), world()];

  // Both files go through the ordinary Three.js loader, exactly as they would in a finished page.
  const show = async bytes => { const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.slice().buffer, ''); return g.scene; };
  const drop = o => o?.traverse(m => { m.geometry?.dispose(); for (const x of [m.material].flat()) if (x) { for (const v of Object.values(x)) if (v?.isTexture) { v.source.data?.close?.(); v.dispose(); } x.dispose(); } });

  function draw() {
    frame = 0; if (lost || done || !left) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, half = FOV * Math.PI / 360, real = $('real').checked;
    // At real size the longest side covers the chosen number of device pixels. Otherwise the object fills the stage.
    const cover = real ? pixelsOf($('pixels').value) / renderer.getPixelRatio() : Math.min(h * .8, w * .8), away = longest * h / (2 * Math.tan(half) * cover);
    camera.near = away / 50; camera.far = away * 50 + longest * 4; camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch)).multiplyScalar(away + longest * .3); camera.lookAt(0, 0, 0);
    const line = Math.round(w * split);
    renderer.setClearColor(ground); renderer.autoClear = false;
    for (const [s, x, wide] of [[scenes[0], 0, line], [scenes[1], line, w - line]]) {
      if (wide < 1) continue; renderer.setScissor(x, 0, wide, h); renderer.clear(); renderer.render(s, camera);
      if ($('lines').checked) { s.overrideMaterial = mesh; renderer.render(s, camera); s.overrideMaterial = null; }
    }
  }
  const redraw = () => { if (!done && !lost) frame ||= requestAnimationFrame(draw); };

  const place = object => { object.updateMatrixWorld(true); const holder = new T.Group(); holder.add(object); holder.position.copy(center).negate(); return holder; };
  const center = new T.Vector3();
  const swap = (side, object) => { const s = scenes[side], old = side ? right : left; if (old) { s.remove(old); drop(old); } const now = object && place(object); if (now) s.add(now); if (side) right = now; else left = now; };
  const label = () => { $('pixelsOut').textContent = whole(pixelsOf($('pixels').value)) + ' pixels'; };
  const bar = (id, w, most) => { const i = $(id).firstElementChild; i.style.width = `calc((100% - 7em) * ${w.bytes / most})`; i.innerHTML = [['shape', w.geometry], ['picture', w.images], ['rest', w.rest]].map(([c, n]) => `<b class="${c}" style="flex:${n} 0 0"></b>`).join(''); $(id).lastElementChild.textContent = size(w.bytes); };
  const say = r => {
    bar('barBefore', r.before, r.before.bytes); bar('barAfter', r.after, r.before.bytes);
    $('facts').textContent = `Triangles: ${whole(r.before.triangles)} to ${whole(r.after.triangles)}. Graphics memory: about ${size(r.before.memory)} to ${size(r.after.memory)}. At this size the surface moved by about ${r.drift < .05 ? 'nothing' : r.drift.toFixed(1) + ' of a pixel'}.${r.notes.length ? ' ' + r.notes.join(' ') : ''}`;
  };
  const failed = e => { status.textContent = e.message || 'This file could not be read.'; };

  // Only the newest request counts, so dragging a slider never shows a stale answer.
  async function lighten() {
    const mine = ++turn; status.textContent = 'Working out the lighter version.'; $('save').disabled = true;
    try {
      const r = await ask('optimize', {bytes: original, options: {pixels: pixelsOf($('pixels').value), texture: Number($('texture').value), pack: $('pack').checked}});
      if (mine !== turn || done) return;
      const object = await show(r.bytes); if (mine !== turn || done) return drop(object);
      swap(1, object); result = r; say(r); status.textContent = ''; $('save').disabled = false; redraw();
    } catch (e) { if (mine === turn && !done) failed(e); }
  }
  async function choose(name) {
    const mine = ++turn; clearTimeout(timer); status.textContent = name === 'jar' ? 'Making the jar.' : 'Opening the file.'; $('save').disabled = true;
    try {
      await new Promise(f => setTimeout(f)); // let the message appear first
      const bytes = name === 'own' ? own : cache[name] ||= await SOURCES[name](); if (mine !== turn || done) return;
      const object = await show(bytes); if (mine !== turn || done) return drop(object);
      object.updateMatrixWorld(true); const box = new T.Box3().setFromObject(object), span = box.getSize(new T.Vector3()); if (box.isEmpty()) throw new Error('There is nothing visible in this file.');
      original = bytes; longest = Math.max(span.x, span.y, span.z); box.getCenter(center); swap(0, object); swap(1, null); redraw(); await lighten();
    } catch (e) { if (mine === turn && !done) failed(e); }
  }

  const later = () => { label(); clearTimeout(timer); ++turn; $('save').disabled = true; timer = setTimeout(lighten, 180); redraw(); };
  on($('pixels'), 'input', later); for (const id of ['texture', 'pack']) on($(id), 'change', later);
  for (const id of ['lines', 'real']) on($(id), 'change', redraw);
  on($('object'), 'change', () => choose($('object').value));
  const take = async f => { if (!f) return; const bytes = new Uint8Array(await f.arrayBuffer()); if (done) return; own = bytes; const o = $('object').querySelector('[value=own]'); o.hidden = false; o.textContent = f.name; $('object').value = 'own'; choose('own'); };
  on($('file'), 'change', () => { take($('file').files[0]); $('file').value = ''; });
  on($('stage'), 'dragover', e => e.preventDefault()); on($('stage'), 'drop', e => { e.preventDefault(); take(e.dataTransfer.files[0]); });
  on($('save'), 'click', () => { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([result.bytes], {type: 'model/gltf-binary'})); link.download = ($('object').value === 'own' ? $('object').selectedOptions[0].textContent.replace(/\.glb$/i, '') : $('object').value) + '-lighter.glb'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); });
  const settle = () => { $('object').value = 'jar'; $('pixels').value = 66; $('texture').value = '0'; $('pack').checked = true; $('lines').checked = $('real').checked = false; Object.assign(view, START); cut(.5); label(); };
  on($('reset'), 'click', () => { settle(); choose('jar'); });

  const cut = v => { split = Math.max(0, Math.min(1, v)); const p = split * 100; $('split').style.left = p + '%'; $('split').setAttribute('aria-valuenow', Math.round(p)); $('leftName').style.right = `calc(${100 - p}% + 18px)`; $('rightName').style.left = `calc(${p}% + 18px)`; redraw(); };
  on($('split'), 'pointerdown', e => $('split').setPointerCapture(e.pointerId));
  on($('split'), 'pointermove', e => { if ($('split').hasPointerCapture(e.pointerId)) { const r = canvas.getBoundingClientRect(); cut((e.clientX - r.left) / r.width); } });
  on($('split'), 'keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const to = {ArrowLeft: split - .05, ArrowDown: split - .05, ArrowRight: split + .05, ArrowUp: split + .05, Home: 0, End: 1}[e.key]; if (to !== undefined) { e.preventDefault(); cut(to); } });
  const look = (dx, dy) => { view.yaw -= dx; view.pitch = Math.max(-1.2, Math.min(1.4, view.pitch + dy)); redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; look(dx * .008, dy * .006); } });
  on(canvas, 'keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const step = {ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1]}[e.key]; if (step) { e.preventDefault(); look(...step); } });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; ++turn; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });

  const resize = () => { renderer.setSize(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), false); if (frame) cancelAnimationFrame(frame); frame = 0; draw(); };
  canvas.hidden = $('split').hidden = false; $('still').style.display = 'none'; $('controls').disabled = false;
  settle(); const observer = new ResizeObserver(resize); observer.observe($('stage')); choose('jar');
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });

  return () => {
    if (done) return; done = true; life.abort(); observer.disconnect(); cancelAnimationFrame(frame); clearTimeout(timer); worker.terminate(); waiting.clear();
    swap(0, null); swap(1, null); mesh.dispose(); environment.dispose(); renderer.dispose(); renderer = null;
    canvas.hidden = $('split').hidden = true; $('still').style.display = ''; $('controls').disabled = true; status.textContent = '';
  };

  // Soft boxes for the glaze to reflect, rendered once. No image files.
  function room() {
    const s = new T.Scene(); s.background = new T.Color(0xaeb9b8);
    for (const [w, h, x, y, z, k] of [[4, 4, -5, 4, 3, 7], [2, 6, 6, 2, 2, 5], [9, 9, 0, -5, 0, .25], [6, 1, 0, 6, -3, 3]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(k, k, k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .03); g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
  }
}
