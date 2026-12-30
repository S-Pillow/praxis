// Host page for MONOLITH: ground, sun, camera and controls. Original Praxis code.
import * as T from 'three';
import {createLettering, loadFont} from './lettering.mjs';
const $ = id => document.getElementById(id), canvas = $('view'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
const LOW = {sky: 0x8f6f9c, edge: 0xffb27a, sun: 0xffa562, ground: 0xd98f69, fill: 0xf0c4b4}, HIGH = {sky: 0x3f93b8, edge: 0xd3ecec, sun: 0xfff4de, ground: 0xe6b88c, fill: 0xcfe6f0};
let renderer, active = null, font;
const failed = text => { canvas.hidden = true; $('still').hidden = false; $('controls').disabled = true; $('status').textContent = text; };
export function unmount() { active?.(); active = null; canvas.hidden = true; $('still').hidden = false; $('controls').disabled = true; }
export async function mount() {
  unmount();
  try { renderer ||= new T.WebGLRenderer({canvas, antialias: true}); } catch { return failed('This browser could not start WebGL2, so a flat version is shown.'); }
  try { font ||= await loadFont(new URL('./lib/anybody-black.typeface.json', import.meta.url)); } catch (e) { return failed(e.message); }
  if (!active) active = start(); return unmount;
}
// Wind ripples and grain for the ground, drawn once. Fixed seed, so every visit looks the same.
function ripples() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), image = g.createImageData(n, n), wave = Math.PI * 2 / n; let seed = 7;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { seed = seed * 16807 % 2147483647; const bend = Math.sin(x * wave * 2) * 9 + Math.sin(x * wave * 5 + 1) * 4, v = 128 + Math.sin((y + bend) * wave * 22) * 46 * (.6 + .4 * Math.sin(x * wave * 3 + y * wave * 2)) + (seed / 2147483647 - .5) * 46; image.data.set([v, v, v, 255], (y * n + x) * 4); }
  g.putImageData(image, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 8; return t;
}
function start() {
  const life = new AbortController(), on = (el, type, f, more) => el.addEventListener(type, f, {signal: life.signal, ...more});
  canvas.hidden = false; $('still').hidden = true; $('controls').disabled = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, .1, 900); scene.fog = new T.Fog(0xffffff, 60, 330);
  const face = new T.MeshStandardMaterial({color: 0xfff0dc, roughness: .72}), side = new T.MeshStandardMaterial({color: 0xc4412f, roughness: .8}), words = createLettering(font, {face, side}); scene.add(words.group);
  const bump = ripples(), ground = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshStandardMaterial({roughness: 1, bumpMap: bump, bumpScale: 1.6})); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const sun = new T.DirectionalLight(0xffffff, 4); sun.castShadow = true; sun.shadow.mapSize.set(4096, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3; const fill = new T.HemisphereLight(0xffffff, 0xffffff, 1.5); scene.add(sun, sun.target, fill);
  const dome = new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {sky: {value: new T.Color()}, edge: {value: new T.Color()}}, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 sky,edge;varying vec3 d;void main(){gl_FragColor=vec4(mix(edge,sky,smoothstep(0.,.42,normalize(d).y)),1.);\n#include <colorspace_fragment>\n}'})); scene.add(dome);
  let raf = 0, last = 0, going = 0, lost = false, yaw = .3, pitch = .03;
  const corner = new T.Vector3(), tint = (key, t) => new T.Color(LOW[key]).lerp(new T.Color(HIGH[key]), t);
  function light() {
    const h = Number($('sun').value) * Math.PI / 180, a = Number($('turn').value) * Math.PI / 180, t = T.MathUtils.smoothstep(Number($('sun').value), 8, 42), half = Math.max(6, words.width / 2 + 2);
    sun.position.set(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)).multiplyScalar(half + 30); sun.color.copy(tint('sun', t)); sun.intensity = T.MathUtils.lerp(5.4, 4, t);
    // The shadow falls along the light, so a frame that holds the letters also holds the whole shadow, however long.
    const s = sun.shadow.camera; Object.assign(s, {left: -half, right: half, top: 6, bottom: -4, near: 1, far: half * 2 + 160}); s.updateProjectionMatrix();
    dome.material.uniforms.sky.value.copy(tint('sky', t)); const edge = tint('edge', t); dome.material.uniforms.edge.value.copy(edge); scene.fog.color.copy(edge); ground.material.color.copy(tint('ground', t)); fill.color.copy(tint('fill', t)); fill.groundColor.copy(tint('ground', t)); fill.intensity = T.MathUtils.lerp(2, 1.9, t);
  }
  function view() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    // The closest distance that keeps every corner of the words in the picture, then a walk back from there.
    const back = (Number($('far').value) / 100) ** 2, x = words.width / 2, place = d => { camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, 1.7 + Math.sin(pitch) * d + back * 9, Math.cos(yaw) * Math.cos(pitch) * d); camera.lookAt(0, 1.2, 0); camera.updateMatrixWorld(); };
    camera.updateProjectionMatrix(); let near = 4, far = 400;
    for (let i = 0; i < 18; i++) { const d = (near + far) / 2; place(d); let inside = true; for (const sx of [-x, x]) for (const sy of [0, 3.4]) for (const sz of [-.6, .6]) { corner.set(sx, sy, sz).applyMatrix4(camera.matrixWorldInverse); const ahead = -corner.z; corner.applyMatrix4(camera.projectionMatrix); if (ahead < .5 || Math.abs(corner.x) > .92 || Math.abs(corner.y) > .84) inside = false; } if (inside) far = d; else near = d; }
    const away = far * (1 + back * 5); place(away); scene.fog.near = away + 25; scene.fog.far = away + 330;
  }
  const draw = () => { if (!lost) { light(); view(); renderer.render(scene, camera); } };
  function tick(now) {
    raf = 0; if (lost) return;
    if (going) { const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; words.rise(words.progress + going * dt / 2.6); if (words.progress <= 0 || words.progress >= 1) { going = 0; last = 0; } label(); }
    draw(); if (going && !document.hidden) ask();
  }
  const ask = () => { raf ||= requestAnimationFrame(tick); };
  let standing = true; const label = () => { $('motion').textContent = standing ? 'Sink' : 'Rise'; };
  // Pressing again halfway turns the movement around from where it is.
  function move(up) { standing = up; label(); if (reduced.matches) { going = 0; words.rise(up ? 1 : 0); } else { going = up ? 1 : -1; last = 0; } ask(); }
  function write() { const text = $('text').value.trim().toUpperCase() || ' ', missing = words.setText(text); canvas.setAttribute('aria-label', `The words ${$('text').value.trim() || '(none)'} as huge solid letters on open ground, with long shadows.`); $('status').textContent = missing.length ? `This font file has no ${[...new Set(missing)].join(' ')}. Try plain Latin letters, figures or punctuation.` : 'Drag the picture or use the arrow keys to walk around.'; ask(); }
  on($('text'), 'input', write); for (const id of ['sun', 'turn', 'far']) on($(id), 'input', ask); on($('motion'), 'click', () => move(!standing));
  const look = (x, y) => { yaw = Math.min(1.25, Math.max(-1.25, yaw + x)); pitch = Math.min(1.1, Math.max(0, pitch + y)); ask(); };
  let grab = null; on(canvas, 'pointerdown', e => { grab = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }); on(canvas, 'pointermove', e => { if (!grab) return; look(-(e.clientX - grab[0]) * .005, e.pointerType === 'touch' ? 0 : (e.clientY - grab[1]) * .004); grab = [e.clientX, e.clientY]; }); for (const t of ['pointerup', 'pointercancel']) on(canvas, t, () => { grab = null; });
  on(canvas, 'keydown', e => { const m = {ArrowLeft: [-.09, 0], ArrowRight: [.09, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06]}[e.key]; if (!m || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); look(...m); });
  on(reduced, 'change', () => { if (reduced.matches && going) move(going > 0); }); on(document, 'visibilitychange', () => { last = 0; if (going) ask(); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; going = 0; failed('The graphics context was lost, so a flat version is shown. Reload to try again.'); });
  const sized = new ResizeObserver(ask); sized.observe(canvas);
  standing = true; words.rise(1); write(); label(); draw(); if (!reduced.matches) { words.rise(0); move(true); }
  return () => { life.abort(); cancelAnimationFrame(raf); sized.disconnect(); words.dispose(); sun.shadow.map?.dispose(); bump.dispose(); scene.traverse(o => { if (o.isMesh && !words.group.children.includes(o)) { o.geometry.dispose(); o.material.dispose?.(); } }); renderer.renderLists.dispose(); };
}
mount();
