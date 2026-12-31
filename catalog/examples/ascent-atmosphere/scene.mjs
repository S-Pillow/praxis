// Host page for ASCENT: looking around, the climb and the controls. Original Praxis code.
import * as T from 'three';
import {createPlanet, horizonDip} from './atmosphere.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
// Add ?bounces=2 to the address to start faster on a slow graphics card.
const bounces = T.MathUtils.clamp(parseInt(new URLSearchParams(location.search).get('bounces')) || 4, 1, 4);
const LOW = 300, HIGH = 2e7, CLIMB_SECONDS = 16;
// Equal slider steps multiply the height, so every part of the climb gets room.
const heightAt = value => LOW * Math.pow(HIGH / LOW, value / 1000);
const PLACES = [[0, 'Low over the surface'], [1500, 'Just below the clouds'], [3200, 'In among the clouds'], [5400, 'Above the clouds, where airliners fly'], [15000, 'Higher than any airliner'], [3e4, 'Weather balloon country, and the sky turns black'], [1e5, 'Past the usual line for the edge of space'], [3.5e5, 'Where space stations orbit'], [5e5, 'Low orbit, looking back'], [6e6, 'The whole planet comes into view']];
let renderer = null, active = null;

export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: false}); }
  catch (error) { status.textContent = 'This browser could not start WebGL2, so the diagram is shown instead.'; return unmount; }
  active = start();
  return unmount;
}
mount();

function start() {
  const lifetime = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, .1, 10), planet = createPlanet(renderer);
  scene.add(planet.mesh);
  const look = {yaw: 0, pitch: 0};
  let frame = 0, last = 0, sharp = 1, slow = 0, climbing = false, ready = false, lost = false, disposed = false;
  const air = () => document.querySelector('input[name=air]:checked').value;

  function draw(now) {
    frame = 0;
    if (disposed || lost || !ready || document.hidden) return;
    pace(now);
    if (climbing) {
      const dt = last ? Math.min((now - last) / 1000, .1) : 0; last = now;
      const next = Math.min(1000, climbed + dt * 1000 / CLIMB_SECONDS); climbed = next; $('climb').value = next;
      if (next >= 1000) climb(false);
    }
    const value = climbing ? climbed : Number($('climb').value), height = heightAt(value), dip = horizonDip(height), sun = Number($('sun').value);
    planet.set({altitude: height, sunHeight: sun, sunTurn: 24, clouds: Number($('cloud').value) / 100});
    // Keep the horizon in view, then tip down to hold the whole planet from far out.
    const far = T.MathUtils.smoothstep(Math.log10(height), 6.1, 7.2), down = T.MathUtils.lerp(dip - camera.fov * .1, 86, far);
    camera.rotation.set(-(down - look.pitch) * Math.PI / 180, look.yaw * Math.PI / 180, 0, 'YXZ');
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    $('height').textContent = height < 1000 ? Math.round(height / 10) * 10 + ' m' : height < 1e4 ? (height / 1000).toFixed(1) + ' km' : Math.round(height / 1000).toLocaleString('en') + ' km';
    $('place').textContent = PLACES.findLast(([from]) => height >= from)[1];
    $('climb').setAttribute('aria-valuetext', $('height').textContent);
    $('sunOut').textContent = sun + '°'; $('cloudOut').textContent = $('cloud').value + '%';
    if (climbing || (sharp < 1 && grip === null)) redraw();
  }
  let climbed = 0;
  // Slow cards get a softer picture while it moves, and full sharpness the moment it rests.
  let drawn = 0;
  function pace(now) {
    const moving = climbing || grip !== null, gap = now - drawn; drawn = now;
    let next = sharp;
    if (!moving) { next = 1; slow = 0; }
    else if (gap < 400) { slow = slow * .8 + gap * .2; if (slow > 26 && sharp > .45) { next = Math.max(.45, sharp * .8); slow = 18; } }
    if (next !== sharp) { sharp = next; size(); }
  }
  const redraw = () => { if (!disposed && !lost && !document.hidden) frame ||= requestAnimationFrame(draw); };
  function climb(go) {
    climbing = go; last = 0; climbed = Number($('climb').value);
    if (go && climbed >= 1000) climbed = 0;
    $('motion').textContent = go ? 'Pause' : 'Climb to space'; redraw();
  }
  async function breathe() {
    status.textContent = 'Working out how light moves through this air…';
    $('controls').disabled = !ready;
    // Let the message paint before the graphics card gets busy.
    await new Promise(done => setTimeout(done, 50));
    if (disposed || lost) return;
    try {
      if (!await planet.prepare(air(), bounces)) return;
      if (disposed || lost) return;
      ready = true; canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = ''; resize();
    } catch (error) { if (!disposed && !lost) { climb(false); status.textContent = 'This graphics card could not work out the atmosphere.'; } }
  }

  for (const id of ['sun', 'cloud']) on($(id), 'input', redraw);
  on($('climb'), 'input', () => { if (climbing) climb(false); redraw(); });
  on($('motion'), 'click', () => climb(!climbing));
  for (const input of document.querySelectorAll('input[name=air]')) on(input, 'change', breathe);
  const turn = (yaw, pitch) => { look.yaw = (look.yaw + yaw) % 360; look.pitch = T.MathUtils.clamp(look.pitch + pitch, -40, 80); redraw(); };
  // A finger lifted: one last frame at full sharpness.
  for (const type of ['pointerup', 'pointercancel']) on(canvas, type, e => { if (e.isPrimary) { grip = null; if (sharp < 1) redraw(); } });
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * .12, dy * .1); } });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const step = {ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 4], ArrowDown: [0, -4]}[e.key];
    if (step) { e.preventDefault(); turn(...step); }
  });
  on(document, 'visibilitychange', () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else redraw(); });
  on(matchMedia('(prefers-reduced-motion: reduce)'), 'change', e => { if (e.matches && climbing) climb(false); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; climbing = false; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });

  function size() {
    const box = canvas.parentElement.getBoundingClientRect(), width = Math.max(1, box.width), height = Math.max(1, box.height);
    // The picture is soft by nature, so cap the pixels rather than the frame rate.
    renderer.setPixelRatio(sharp * Math.min(devicePixelRatio || 1, Math.sqrt(2.2e6 / (width * height)), 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.fov = camera.aspect < 1 ? 66 : 50; camera.updateProjectionMatrix();
  }
  const resize = () => { size(); redraw(); };
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement);
  breathe();

  const dispose = () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    planet.dispose(); scene.clear(); renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = true; $('still').style.display = ''; $('motion').textContent = 'Climb to space'; status.textContent = '';
  };
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return dispose;
}
