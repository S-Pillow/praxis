// Host page for MELD: the figure, dragging pieces and the controls. Original Praxis code.
import * as T from 'three';
import {createSculpture, piece} from './sculpt.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status'), dot = $('dot');
const FIGURE = () => [piece('ball', [0, .98, 0], 1), piece('ring', [-.12, 2.62, 0], .66, [0, 24, 0]), piece('block', [-.98, .5, .25], .6, [0, 28, 0]), piece('rod', [.92, 1.72, -.1], .92, [0, 0, -14]), piece('ball', [.22, 1.12, .92], .56, [0, 0, 0], true)];
const DEFAULTS = {soft: 45, turn: 18};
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

function start() {
  const lifetime = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, .1, 60), figure = createSculpture(), center = new T.Vector3(0, 1.62, 0); scene.background = new T.Color(0xc4ccc4); scene.add(figure.object);
  const picked = name => document.querySelector(`input[name=${name}]:checked`).value, caster = new T.Raycaster(), spot = new T.Vector2(), plane = new T.Plane(), touch = new T.Vector3(), offset = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
  let pieces = FIGURE(), chosen = 0, frame = 0, last = 0, clock = 0, drifting = false, lost = false, disposed = false, tilt = .1;

  function draw(now) {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (drifting) { clock += last ? Math.min((now - last) / 1000, .1) : 0; last = now; }
    const shown = clock ? pieces.map((q, i) => ({...q, at: q.at.clone().add(new T.Vector3(Math.sin(clock * .7 + i * 2.1) * .28, Math.sin(clock * .9 + i * 1.3) * .24 + (i ? 0 : .1), Math.cos(clock * .6 + i * 1.7) * .22))})) : pieces;
    figure.set(shown, Number($('soft').value) / 100); figure.look(picked('look'));
    const a = Number($('turn').value) * Math.PI / 180, d = camera.aspect < .8 ? 10.4 : 8.2;
    camera.position.set(Math.sin(a) * Math.cos(tilt) * d, center.y + Math.sin(tilt) * d, Math.cos(a) * Math.cos(tilt) * d); camera.lookAt(center); camera.updateMatrixWorld();
    renderer.render(scene, camera);
    const p = shown[chosen].at.clone().project(camera); dot.style.left = (p.x * .5 + .5) * 100 + '%'; dot.style.top = (.5 - p.y * .5) * 100 + '%';
    $('softOut').textContent = Number($('soft').value) < 4 ? 'sharp seams' : Number($('soft').value) < 40 ? 'soft seams' : Number($('soft').value) < 90 ? 'flowing' : 'melted'; $('turnOut').textContent = $('turn').value + '°';
    if (drifting) redraw();
  }
  const redraw = () => { if (!disposed && !lost && !document.hidden) frame ||= requestAnimationFrame(draw); };
  const drift = go => { drifting = go; last = 0; $('motion').textContent = go ? 'Hold still' : 'Let it drift'; redraw(); };
  // Dragging works on what is on screen, so take the drifting shape as the new pose first.
  const settle = () => { if (!clock) return; if (drifting) drift(false); pieces.forEach((q, i) => q.at.add(new T.Vector3(Math.sin(clock * .7 + i * 2.1) * .28, Math.sin(clock * .9 + i * 1.3) * .24 + (i ? 0 : .1), Math.cos(clock * .6 + i * 1.7) * .22))); clock = 0; pieces.forEach(keep); };
  const keep = q => { q.at.x = T.MathUtils.clamp(q.at.x, -1.5, 1.5); q.at.y = T.MathUtils.clamp(q.at.y, .1, 3.3); q.at.z = T.MathUtils.clamp(q.at.z, -1.5, 1.5); };
  function choose(i) { chosen = i; document.querySelector(`input[name=piece][value="${i}"]`).checked = true; $('carve').checked = pieces[i].carve; $('size').value = pieces[i].size * 100; redraw(); }
  for (const input of document.querySelectorAll('input[name=piece]')) on(input, 'change', () => choose(Number(input.value)));
  for (const input of document.querySelectorAll('input[name=look]')) on(input, 'change', redraw);
  on($('soft'), 'input', redraw); on($('turn'), 'input', redraw);
  on($('size'), 'input', () => { settle(); pieces[chosen].size = Number($('size').value) / 100; redraw(); });
  on($('carve'), 'change', () => { settle(); pieces[chosen].carve = $('carve').checked; redraw(); });
  on($('motion'), 'click', () => drift(!drifting));
  on($('reset'), 'click', () => { drift(false); clock = 0; tilt = .1; pieces = FIGURE(); for (const [id, v] of Object.entries(DEFAULTS)) $(id).value = v; document.querySelector('input[value=porcelain]').checked = true; choose(0); });
  const spin = (x, y) => { const v = Number($('turn').value) + x; $('turn').value = ((v + 180) % 360 + 360) % 360 - 180; tilt = T.MathUtils.clamp(tilt + y, -.12, 1.1); redraw(); };
  const aim = e => { const box = canvas.getBoundingClientRect(); spot.set((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2); caster.setFromCamera(spot, camera); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let held = false, grip = null;
  on(canvas, 'pointerdown', e => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; settle(); figure.set(pieces, Number($('soft').value) / 100); aim(e); const found = figure.pick(caster.ray); held = !!found;
    if (found) { choose(found.index); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(touch), found.point); offset.copy(pieces[chosen].at).sub(found.point); }
  });
  on(canvas, 'pointermove', e => {
    if (!e.isPrimary || !canvas.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY];
    if (!held) return spin(dx * -.4, dy * .005);
    aim(e); if (caster.ray.intersectPlane(plane, touch)) { pieces[chosen].at.copy(touch).add(offset); keep(pieces[chosen]); redraw(); }
  });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const [x, y] = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key] || []; if (x === undefined) return;
    e.preventDefault(); if (e.shiftKey) return spin(x * 6, y * .08);
    settle(); right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); pieces[chosen].at.addScaledVector(right, x * .12).addScaledVector(up, y * .12); keep(pieces[chosen]); redraw();
  });
  on(document, 'visibilitychange', () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else redraw(); });
  on(matchMedia('(prefers-reduced-motion: reduce)'), 'change', e => { if (e.matches && drifting) drift(false); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; drifting = false; $('controls').disabled = true; dot.hidden = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });
  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); redraw();
  };
  canvas.hidden = dot.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = ''; choose(Number(picked('piece')));
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    figure.dispose(); scene.clear(); renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = dot.hidden = true; $('still').style.display = ''; $('motion').textContent = 'Let it drift'; status.textContent = '';
  };
}
