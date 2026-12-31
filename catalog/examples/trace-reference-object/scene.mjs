// Host page for TRACE: pictures, outline editor, 3D view and saving. Original Praxis code.
import * as T from 'three';
import {build, cutOut, match, readFlat, readTurned, silhouette, symmetry, outlineOf} from './trace.mjs';
import {finish} from '../shared-object-kit/shapes.mjs';
import {toGLB} from '../shared-object-kit/glb.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status'), sheet = $('sheet'), NS = 'http://www.w3.org/2000/svg';
const chosen = name => document.querySelector(`input[name=${name}]:checked`)?.value, LONGEST = 360;

// Reference pictures drawn here, so no image files are needed. They only stand in for a
// photo: the tracing sees nothing but their pixels.
const DRAW = {
  vase(g) {
    const s = g.createLinearGradient(95, 0, 265, 0); [[0, '#20506b'], [.3, '#4d93ab'], [.62, '#2b6480'], [1, '#12364a']].forEach(c => s.addColorStop(...c));
    g.fillStyle = s; g.beginPath(); g.moveTo(146, 40); g.lineTo(214, 40); g.quadraticCurveTo(218, 47, 208, 52); g.bezierCurveTo(190, 78, 196, 104, 214, 128); g.bezierCurveTo(274, 176, 268, 254, 212, 312); g.lineTo(212, 324); g.lineTo(148, 324); g.lineTo(148, 312); g.bezierCurveTo(92, 254, 86, 176, 146, 128); g.bezierCurveTo(164, 104, 170, 78, 152, 52); g.quadraticCurveTo(142, 47, 146, 40); g.fill();
    g.save(); g.clip(); g.fillStyle = '#e2b457'; g.fillRect(60, 176, 240, 12); g.fillRect(60, 196, 240, 4); g.fillStyle = 'rgba(12,30,44,.55)'; g.fillRect(60, 300, 240, 30); g.restore();
  },
  pawn(g) {
    const s = g.createLinearGradient(110, 0, 250, 0); [[0, '#7c4a2a'], [.35, '#c98a55'], [1, '#5b321b']].forEach(c => s.addColorStop(...c));
    g.fillStyle = s; g.beginPath(); g.arc(180, 88, 42, 0, 7); g.fill();
    g.beginPath(); g.moveTo(158, 120); g.lineTo(202, 120); g.lineTo(222, 134); g.lineTo(218, 146); g.lineTo(200, 150); g.bezierCurveTo(200, 200, 214, 236, 232, 262); g.lineTo(240, 276); g.lineTo(236, 288); g.lineTo(250, 300); g.lineTo(250, 324); g.lineTo(110, 324); g.lineTo(110, 300); g.lineTo(124, 288); g.lineTo(120, 276); g.lineTo(128, 262); g.bezierCurveTo(146, 236, 160, 200, 160, 150); g.lineTo(142, 146); g.lineTo(138, 134); g.closePath(); g.fill();
  },
  key(g) {
    g.fillStyle = '#a8842c'; g.beginPath(); g.arc(180, 92, 58, 0, 2 * Math.PI); g.moveTo(208, 92); g.arc(180, 92, 28, 0, 2 * Math.PI); g.fill('evenodd');
    g.beginPath(); g.moveTo(166, 140); g.lineTo(166, 326); g.lineTo(194, 326); g.lineTo(194, 312); g.lineTo(232, 312); g.lineTo(232, 292); g.lineTo(214, 292); g.lineTo(214, 276); g.lineTo(236, 276); g.lineTo(236, 256); g.lineTo(194, 256); g.lineTo(194, 140); g.closePath(); g.fill();
    g.fillStyle = '#c4a14a'; g.fillRect(172, 156, 6, 160);
  },
};
function drawn(name) {
  const c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d', {willReadFrequently: true});
  const paper = g.createLinearGradient(0, 0, 0, 360); paper.addColorStop(0, '#f3f0ea'); paper.addColorStop(1, '#e6e2da'); g.fillStyle = paper; g.fillRect(0, 0, 360, 360); DRAW[name](g); return c;
}

let active = null;
export function unmount() { active?.(); active = null; }
export function mount() { unmount(); active = start(); return unmount; }
mount();

function start() {
  const life = new AbortController(), on = (t, type, f) => t.addEventListener(type, f, {signal: life.signal});
  let done = false, frame = 0, picture, cut, spec, solid, step = 'nothing', source = 0;
  const view = {yaw: -.55, pitch: .22}, stage = studio();
  const say = text => { status.textContent = [text, stage ? '' : 'This browser could not start WebGL2, so the object is not drawn. Tracing and saving still work.'].filter(Boolean).join(' '); };

  function setPicture(bitmap) { // scale down, keep on this device
    const k = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bitmap.width * k)); c.height = Math.max(1, Math.round(bitmap.height * k));
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(bitmap, 0, 0, c.width, c.height); picture = g.getImageData(0, 0, c.width, c.height);
    sheet.setAttribute('viewBox', `0 0 ${c.width} ${c.height}`); sheet.replaceChildren(); const i = document.createElementNS(NS, 'image'); i.setAttribute('href', c.toDataURL()); i.setAttribute('width', c.width); i.setAttribute('height', c.height); sheet.append(i);
    readAgain(true);
  }
  function readAgain(guessKind = false) {
    try {
      cut = cutOut(picture, Number($('cut').value));
      if (guessKind) document.querySelector(`input[name=kind][value=${symmetry(cut) > .97 && !cut.holes ? 'turned' : 'flat'}]`).checked = true;
      const slack = 6 * Math.pow(.1, $('detail').value / 100);
      spec = chosen('kind') === 'turned' ? readTurned(picture, cut, {slack}) : readFlat(picture, cut, {slack});
      const notes = []; if (cut.touches) notes.push('The object runs off the edge of the picture, so part of it is missing.'); if (cut.dropped) notes.push('Only the largest piece was used. Raise or lower the sensitivity if parts are missing.'); if (chosen('kind') === 'turned' && symmetry(cut) < .9) notes.push('The two sides do not match, so spinning it is a poor fit.'); if (chosen('kind') === 'turned' && cut.holes) notes.push('Holes are ignored when spinning.');
      say(notes.join(' ')); step = 'object'; handles(); redraw();
    } catch (error) { spec = solid = null; step = 'nothing'; say(error.message); sheet.querySelector('g')?.remove(); $('score').textContent = '–'; $('scoreNote').textContent = ''; $('assumed').replaceChildren(); stage?.show(null); redraw(); }
    for (const id of ['glb', 'json', 'reset']) $(id).disabled = !spec;
  }

  // The outline and its points, drawn over the picture.
  const toPicture = ([x, y]) => [spec.frame.axis + x * spec.frame.pixels, spec.frame.bottom - y * spec.frame.pixels];
  const path = (points, side = 1) => points.map((p, i) => (i ? 'L' : 'M') + toPicture([p[0] * side, p[1]]).map(v => v.toFixed(1)).join(' ')).join('');
  function handles() {
    sheet.querySelector('g')?.remove(); const g = document.createElementNS(NS, 'g'); sheet.append(g);
    const add = (tag, set) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(set)) e.setAttribute(k, v); g.append(e); return e; };
    if (spec.kind === 'turned') add('line', {class: 'axis', x1: spec.frame.axis, x2: spec.frame.axis, y1: spec.frame.bottom, y2: spec.frame.bottom - spec.frame.pixels});
    add('path', {class: 'line', id: 'outline'});
    spec.points.forEach((_, i) => { const d = add('circle', {class: 'dot', tabindex: 0, role: 'button', r: Math.max(3.4, picture.width / 90)}); d.dataset.i = i; });
    line();
  }
  function line() {
    const turnedOne = spec.kind === 'turned';
    $('outline').setAttribute('d', turnedOne ? path(outlineOf(spec)) + path(outlineOf(spec), -1) : [spec.points, ...spec.holes].map(l => path(outlineOf(spec, l)) + 'Z').join(''));
    for (const d of sheet.querySelectorAll('.dot')) { const p = spec.points[d.dataset.i], [x, y] = toPicture(p); d.setAttribute('cx', x); d.setAttribute('cy', y); d.setAttribute('aria-label', turnedOne ? `Point ${+d.dataset.i + 1} of ${spec.points.length}, ${Math.round(p[1] * 100)}% up, ${Math.round(p[0] * 200)}% wide` : `Point ${+d.dataset.i + 1} of ${spec.points.length}`); }
  }
  function move(i, dx, dy) { // in picture pixels
    const p = spec.points[i], k = 1 / spec.frame.pixels; let x = p[0] + dx * k, y = p[1] - dy * k;
    if (spec.kind === 'turned') { x = Math.max(.002, x); y = Math.min(spec.points[i + 1]?.[1] ?? 1.5, Math.max(spec.points[i - 1]?.[1] ?? -.5, y)); }
    spec.points[i] = [x, y]; line(); step = 'object'; redraw();
  }

  function draw() {
    frame = 0; if (done) return;
    if (spec && step === 'object') {
      spec.depth = spec.kind === 'flat' ? $('thick').value / 100 : undefined; spec.height = $('tall').value / 100;
      try { solid = build(spec); } catch { solid = null; }
      if (solid) { const same = match(cut.mask, silhouette(solid, spec.frame, picture.width, picture.height)); $('score').textContent = (same * 100).toFixed(1) + '%'; $('scoreNote').textContent = 'of the front outline matches the picture. This says nothing about the sides or back.'; stage?.show(finish(solid, 32)); }
      else { $('score').textContent = '–'; $('scoreNote').textContent = 'These points do not make an object. Move one back, or undo your edits.'; stage?.show(null); }
      $('glb').disabled = !solid;
      $('assumed').replaceChildren(...spec.assumed.map(t => Object.assign(document.createElement('li'), {textContent: t}))); step = 'drawn';
    }
    $('thickBox').hidden = chosen('kind') !== 'flat'; $('thickOut').textContent = $('thick').value + '% of height'; $('tallOut').textContent = $('tall').value + ' cm'; $('detailOut').textContent = spec ? spec.points.length + ' points' : ''; $('cutOut').textContent = $('cut').value + '%';
    stage?.draw();
  }
  const redraw = () => { if (!done) frame ||= requestAnimationFrame(draw); };

  let held = null;
  on(sheet, 'pointerdown', e => { const i = e.target.dataset?.i; if (i === undefined) return; held = {i: +i, x: e.clientX, y: e.clientY}; sheet.setPointerCapture(e.pointerId); e.target.focus(); e.preventDefault(); });
  on(sheet, 'pointermove', e => { if (!held) return; const m = sheet.getScreenCTM(); move(held.i, (e.clientX - held.x) / m.a, (e.clientY - held.y) / m.d); held.x = e.clientX; held.y = e.clientY; });
  for (const type of ['pointerup', 'pointercancel']) on(sheet, type, () => { held = null; });
  const ARROWS = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}, plain = e => !(e.altKey || e.ctrlKey || e.metaKey);
  on(sheet, 'keydown', e => { const i = e.target.dataset?.i, a = plain(e) && ARROWS[e.key]; if (i === undefined || !a) return; e.preventDefault(); const k = e.shiftKey ? 8 : 2; move(+i, a[0] * k, a[1] * k); });

  for (const input of document.querySelectorAll('input[name=sample]')) on(input, 'change', () => { source++; $('file').value = ''; setPicture(drawn(input.value)); });
  on($('file'), 'change', async () => {
    const file = $('file').files[0], ticket = ++source; if (!file) return;
    try { const bitmap = await createImageBitmap(file); if (done || ticket !== source) return bitmap.close(); for (const i of document.querySelectorAll('input[name=sample]')) i.checked = false; setPicture(bitmap); bitmap.close(); }
    catch { if (!done && ticket === source) say('That file could not be opened as a picture.'); }
  });
  for (const input of document.querySelectorAll('input[name=kind]')) on(input, 'change', () => readAgain());
  for (const id of ['detail', 'cut']) on($(id), 'input', () => readAgain());
  for (const id of ['thick', 'tall']) on($(id), 'input', () => { if (spec) step = 'object'; redraw(); });
  on($('reset'), 'click', () => readAgain());
  const save = (data, type, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  on($('json'), 'click', () => { if (step === 'object') draw(); save(JSON.stringify(spec, null, 1), 'application/json', 'traced-object.json'); });
  on($('glb'), 'click', () => {
    if (step === 'object') draw(); if (!solid) return;
    const geometry = finish(solid, 32), material = new T.MeshStandardMaterial({name: 'traced-colors', vertexColors: true, roughness: .55}), mesh = new T.Mesh(geometry, material); mesh.name = 'traced-object'; mesh.scale.setScalar(spec.height);
    save(toGLB(mesh), 'model/gltf-binary', 'traced-object.glb'); geometry.dispose(); material.dispose();
  });

  const turn = (dx, dy) => { view.yaw -= dx; view.pitch = Math.max(-.3, Math.min(1.35, view.pitch + dy)); redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * .009, dy * .007); } });
  on(canvas, 'keydown', e => { const a = plain(e) && ARROWS[e.key]; if (a) { e.preventDefault(); turn(-a[0] * .14, -a[1] * .1); } });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); stage.lost = true; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });

  canvas.hidden = !stage; $('controls').disabled = false;
  const observer = new ResizeObserver(() => { stage?.resize(); redraw(); }); observer.observe(canvas.parentElement);
  const first = chosen('sample') || 'vase'; document.querySelector(`input[name=sample][value=${first}]`).checked = true; stage?.resize(); setPicture(drawn(first));

  return () => { if (done) return; done = true; life.abort(); observer.disconnect(); cancelAnimationFrame(frame); stage?.dispose(); sheet.replaceChildren(); canvas.hidden = true; $('controls').disabled = true; };

  function studio() {
    let renderer; try { renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true}); } catch { return null; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.NeutralToneMapping;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .1, 30), mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({vertexColors: true, roughness: .5})); mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false;
    const key = new T.DirectionalLight(0xffffff, 2.6); key.position.set(1.6, 2.6, 2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .006; key.shadow.radius = 5; Object.assign(key.shadow.camera, {left: -1.4, right: 1.4, top: 1.6, bottom: -1.2, near: .5, far: 7});
    const floor = new T.Mesh(new T.CircleGeometry(5, 48), new T.ShadowMaterial({color: 0x17233a, opacity: .26})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    scene.add(mesh, key, floor, new T.HemisphereLight(0xffffff, 0xb9c3d4, 1.5));
    const api = {lost: false,
      show(g) { mesh.geometry.dispose(); mesh.visible = !!g; if (g) { g.computeBoundingSphere(); g.computeBoundingBox(); mesh.geometry = g; floor.position.y = g.boundingBox.min.y - .001; } else mesh.geometry = new T.BufferGeometry(); },
      resize() { const r = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
      draw() {
        if (api.lost) return; const s = mesh.geometry.boundingSphere, c = s?.center || new T.Vector3(0, .5, 0), half = camera.fov * Math.PI / 360, away = (s?.radius || .6) * 1.16 / Math.sin(Math.min(half, Math.atan(Math.tan(half) * camera.aspect)));
        camera.position.set(c.x + Math.sin(view.yaw) * Math.cos(view.pitch) * away, c.y + Math.sin(view.pitch) * away, c.z + Math.cos(view.yaw) * Math.cos(view.pitch) * away); camera.lookAt(c); renderer.render(scene, camera);
      },
      dispose() { mesh.geometry.dispose(); mesh.material.dispose(); floor.geometry.dispose(); floor.material.dispose(); key.shadow.dispose(); renderer.dispose(); }};
    return api;
  }
}
