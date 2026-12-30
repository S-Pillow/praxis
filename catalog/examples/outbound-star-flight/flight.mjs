// A flight from the night sky, out through its own stars, to the whole galaxy. Original Praxis code; needs Three.js and shared-motion.
//
// The idea: every star first sits on a sphere around the viewer, as the sky looks. Once the camera is exactly at the
// middle, the stars slide out to their real distances. From the middle nobody can see that happen. Then the camera moves,
// and a flat pattern turns out to be deep.
//
// One unit is 100 light-years. There is no page, renderer or clock in here: give it a camera and a number from 0 to 4.
import * as T from 'three';
import {Timeline} from '../shared-motion/timeline.mjs';
import {starTable, NAMES} from './stars.mjs';

const TAU = Math.PI * 2, rad = T.MathUtils.degToRad, smooth = T.MathUtils.smoothstep, V = (...a) => new T.Vector3(...a), NEAR = 8.9;
const equatorial = (ra, dec) => { const a = ra / 24 * TAU, d = rad(dec); return V(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)); };
const NGP = equatorial(12.857, 27.13), CORE = equatorial(17.761, -29.01); // north pole and center of our galaxy

const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** A pattern to fly through: lines between names from stars.mjs. `reach` is how deep it is, in light-years. */
export const ORION = {reach: 1260, lines: [['Meissa', 'Betelgeuse'], ['Betelgeuse', 'Alnitak'], ['Alnitak', 'Alnilam'], ['Alnilam', 'Mintaka'], ['Mintaka', 'Bellatrix'], ['Bellatrix', 'Meissa'], ['Betelgeuse', 'Bellatrix'], ['Alnitak', 'Saiph'], ['Saiph', 'Rigel'], ['Rigel', 'Mintaka']]};

/** Turns sky coordinates into x west, y up, z north, for a clock time in mid-January. */
export function skyMatrix(hours, latitude = 52, m = new T.Matrix4()) {
  const t = (5.6 + (hours - 22) * 1.0027) / 24 * TAU, c = Math.cos(t), s = Math.sin(t), f = rad(latitude), sf = Math.sin(f), cf = Math.cos(f);
  return m.set(s, -c, 0, 0, c * cf, s * cf, sf, 0, -c * sf, -s * sf, cf, 0, 0, 0, 0, 1);
}

/** The stops. 0 the sky, 1 the pattern, 2 the pattern from the side, 3 the galaxy, 4 home again. */
export const STOPS = ['sky', 'pattern', 'side', 'galaxy', 'home'];
export const plan = new Timeline({duration: 4, tracks: {
  turn: [[0, -1.8], [1, 0, 'out']],                                  // hours before the time asked for
  gaze: [[0, [-14, 9]], [1, [0, 0]]],                                // degrees beside and above the pattern
  zoom: [[0, 1.12], [1, .78], [1.2, .78], [2, 1], [3.74, 1], [4, .92]],
  milky: [[0, 1], [1, .45], [1.5, 0], [3.82, 0], [4, .8]],
  lines: [[.35, 0], [.95, 1], [2.2, 1], [2.6, 0]],
  names: [[.75, 0], [.95, 1], [2.1, 1], [2.4, 0]],
  sight: [[1.3, 0], [1.9, 1], [2.2, 1], [2.6, 0]],
  home: [[1.4, 0], [1.8, 1], [3.1, 1], [3.5, 0]],
  depth: [[1.04, 0], [1.16, 1], [3.74, 1], [3.82, 0]],
  side: [[1.16, 0], [2, 1, 'inOut'], [3.38, 1], [3.74, 0, 'linear']],
  far: [[2, 0], [3, 1, 'inOut'], [3.46, 0, 'linear']],
  galaxy: [[2.3, 0], [2.8, 1], [3.08, 1], [3.36, 0]],
}});

const STAR_POSITION = `uniform float uDepth; vec4 place(vec3 dir, float dist){ return modelMatrix * vec4(dir * mix(${NEAR.toFixed(3)}, dist, uDepth), 1.); }`;
const tint = bv => { const t = T.MathUtils.clamp((bv + .3) / 2.1, 0, 1), stops = [[.66, .78, 1], [.93, .95, 1], [1, .9, .72], [1, .66, .4]], i = Math.min(2, Math.floor(t * 3)), k = t * 3 - i; return stops[i].map((a, n) => a + (stops[i + 1][n] - a) * k); };

/**
 * pattern: like ORION. hours, latitude: when and where the pattern is seen, in mid-January.
 * small: draw a lighter galaxy, for phones.
 */
export function createStarFlight({pattern = ORION, hours = 22, latitude = 52, small = false} = {}) {
  const sky = new T.Group(), waste = [], keep = x => (waste.push(x), x), r = random(52), table = starTable();
  sky.name = 'star flight'; sky.matrixAutoUpdate = false;
  const shared = {uDepth: {value: 0}, uScale: {value: 1}, uSize: {value: new T.Vector2(1, 1)}}, additive = {transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending};
  const at = name => { const i = NAMES[name]; if (i === undefined) throw new RangeError(`no star called ${name} in stars.mjs`); return {dir: V().fromArray(table.dir, i * 3), dist: table.ly[i] / 100, ly: table.ly[i]}; };
  const members = Object.fromEntries([...new Set(pattern.lines.flat())].map(n => [n, at(n)]));

  // ---------- Stars ----------
  const look = new Float32Array(table.count * 2), hues = new Float32Array(table.count * 3);
  for (let i = 0; i < table.count; i++) { look[i * 2] = table.ly[i] / 100; look[i * 2 + 1] = table.mag[i]; hues.set(tint(table.bv[i]), i * 3); }
  const starGeometry = keep(new T.BufferGeometry()); starGeometry.setAttribute('position', new T.BufferAttribute(table.dir.slice(), 3)); starGeometry.setAttribute('aLook', new T.BufferAttribute(look, 2)); starGeometry.setAttribute('color', new T.BufferAttribute(hues, 3));
  const starMaterial = keep(new T.ShaderMaterial({...additive, uniforms: {...shared, uShrink: {value: 1}}, vertexColors: true,
    vertexShader: `${STAR_POSITION} attribute vec2 aLook; uniform float uScale, uShrink; varying vec3 vC; varying float vA, vG;
      void main(){ gl_Position = projectionMatrix * viewMatrix * place(position, aLook.x); float b = clamp((6.8 - aLook.y) / 7., 0., 1.2);
        vG = smoothstep(.55, .95, b); gl_PointSize = uScale * (2.1 + 6.4 * b * b + 19. * vG) * mix(.5, 1., uShrink); vA = uShrink * (.5 + 1.1 * b); vC = color; }`,
    fragmentShader: `precision highp float; varying vec3 vC; varying float vA, vG; void main(){ float d = length(gl_PointCoord - .5) * 2.; float flat_ = smoothstep(1., .35, d), core = smoothstep(.42, .16, d) + .3 * pow(max(0., 1. - d), 2.4); float a = mix(flat_, core, vG); gl_FragColor = vec4(mix(vC, vec3(1.), .35 * step(d, .25)) * a * vA, 1.); }`}));
  const stars = new T.Points(starGeometry, starMaterial); stars.frustumCulled = false; sky.add(stars);

  // ---------- Lines a constant number of pixels wide: the pattern, and sight-lines from home ----------
  const lineGeometry = list => { const a = [], b = [], w = [], e = [], index = []; list.forEach(([p, q, order], i) => { for (let k = 0; k < 4; k++) { a.push(p.dir.x, p.dir.y, p.dir.z, p.dist); b.push(q.dir.x, q.dir.y, q.dir.z, q.dist); w.push(k & 1 ? 1 : -1, k >> 1); e.push(order ?? i / list.length); } index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); });
    const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(new Array(w.length / 2 * 3).fill(0), 3)); g.setAttribute('aFrom', new T.Float32BufferAttribute(a, 4)); g.setAttribute('aTo', new T.Float32BufferAttribute(b, 4)); g.setAttribute('aEnd', new T.Float32BufferAttribute(w, 2)); g.setAttribute('aOrder', new T.Float32BufferAttribute(e, 1)); g.setIndex(index); return g; };
  const lineMaterial = (color, wide, {gap = 0} = {}) => keep(new T.ShaderMaterial({...additive, side: T.DoubleSide, uniforms: {...shared, uShow: {value: 0}, uColor: {value: new T.Color(color)}},
    vertexShader: `${STAR_POSITION} attribute vec4 aFrom, aTo; attribute vec2 aEnd; attribute float aOrder; uniform vec2 uSize; uniform float uScale, uShow;
      void main(){ vec4 p = place(aFrom.xyz, aFrom.w), q = place(aTo.xyz, aTo.w); float grow = clamp(uShow * 2.2 - aOrder * 1.2, 0., 1.);
        q = mix(p, q, grow * ${(1 - gap).toFixed(3)}); p = mix(p, q, ${gap.toFixed(3)}); vec4 a = viewMatrix * p, b = viewMatrix * q; float n = -.12;
        if (a.z > n && b.z > n) { gl_Position = vec4(2., 2., 2., 1.); return; } if (a.z > n) a = mix(a, b, (n - a.z) / (b.z - a.z)); if (b.z > n) b = mix(b, a, (n - b.z) / (a.z - b.z));
        vec4 A = projectionMatrix * a, B = projectionMatrix * b; vec2 d = (B.xy / B.w - A.xy / A.w) * uSize; d /= max(length(d), 1e-5); vec4 c = aEnd.y < .5 ? A : B; c.xy += vec2(-d.y, d.x) / uSize * aEnd.x * ${wide.toFixed(2)} * uScale * c.w; gl_Position = c; }`,
    fragmentShader: `precision highp float; uniform float uShow; uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor * uShow, 1.); }`}));
  const lines = (list, material) => { const m = new T.Mesh(lineGeometry(list), material); m.frustumCulled = false; sky.add(m); return m; }, home = {dir: V(1, 0, 0), dist: 0};
  const figure = lines(pattern.lines.map(([a, b]) => [members[a], members[b]]), lineMaterial(0xd98d2b, 1.1, {gap: .05})), sight = lines(Object.values(members).map(m => [home, m, 0]), lineMaterial(0x1d3a78, .7));

  // ---------- The Milky Way from inside, and as a drawing from outside ----------
  const bandMaterial = keep(new T.ShaderMaterial({...additive, side: T.BackSide, uniforms: {uShow: {value: 0}, uPole: {value: NGP}, uCore: {value: CORE}},
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; varying vec3 vP; uniform float uShow; uniform vec3 uPole, uCore;
      float h(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ return n(p) * .5 + n(p * 2.1) * .27 + n(p * 4.3) * .15 + n(p * 9.) * .08; }
      void main(){ vec3 d = normalize(vP); float b = dot(d, uPole), c = dot(d, uCore) * .5 + .5, warp = (fbm(d * 3.5) - .5) * .22, wide = mix(.13, .24, c);
        float glow = exp(-pow((b + warp * .5) / wide, 2.)), clouds = smoothstep(.22, .75, fbm(d * 7. + 4.)), rift = smoothstep(.045, .0, abs(b + warp * .55 + .01)) * smoothstep(.35, .6, fbm(d * 5. + 9.));
        float v = glow * (.3 + .9 * clouds) * (1. - rift * .65) * mix(.62, 1.5, c); gl_FragColor = vec4(mix(vec3(.25, .30, .50), vec3(.52, .42, .38), c * clouds) * v * uShow, 1.); }`}));
  const band = new T.Mesh(keep(new T.SphereGeometry(8.7, 48, 32)), bandMaterial); band.renderOrder = -4; band.frustumCulled = false; sky.add(band);
  const count = small ? 16000 : 34000, gp = [], gc = [], gauss = () => (r() + r() + r() + r() - 2) * .9, side = CORE.clone().addScaledVector(NGP, -CORE.dot(NGP)).normalize(), across = NGP.clone().cross(side), center = side.clone().multiplyScalar(260);
  for (let i = 0; i < count; i++) { const bulge = i < count * .2; let x, y, z, warm;
    if (bulge) { const q = Math.abs(gauss()) * 95, a = r() * TAU; x = Math.cos(a) * q * 1.5; y = Math.sin(a) * q * .7; z = gauss() * 34; const c = Math.cos(.5), s = Math.sin(.5); [x, y] = [x * c - y * s, x * s + y * c]; warm = 1; }
    else { const q = 70 + 430 * r() ** .8, arm = Math.floor(r() * 4) * TAU / 4, a = arm + Math.log(q / 70) * 3.6 + .5 + gauss() * (i % 3 === 0 ? 1.5 : .42) + Math.sin(q * .06 + arm * 9) * .09; x = Math.cos(a) * q; y = Math.sin(a) * q; z = gauss() * 11; warm = Math.max(0, .75 - q / 330); }
    const p = center.clone().addScaledVector(side, x).addScaledVector(across, y).addScaledVector(NGP, z), l = .3 + r() * .6, pink = !bulge && r() > .975; gp.push(p.x, p.y, p.z); gc.push(l * (pink ? 1 : .5 + warm * .55), l * (pink ? .42 : .62 + warm * .12), l * (pink ? .5 : 1 - warm * .5)); }
  const galaxyGeometry = keep(new T.BufferGeometry()); galaxyGeometry.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); galaxyGeometry.setAttribute('color', new T.Float32BufferAttribute(gc, 3));
  const galaxyMaterial = keep(new T.ShaderMaterial({...additive, vertexColors: true, uniforms: {uShow: {value: 0}, uScale: shared.uScale, uMany: {value: small ? 1.35 : 1}},
    vertexShader: 'uniform float uScale, uMany; varying vec3 vC; void main(){ vC = color; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uScale * uMany * (1.5 + fract(position.x * 7.3) * 2.6); }',
    fragmentShader: 'precision highp float; uniform float uShow; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * pow(max(0., 1. - d), 1.5) * uShow, 1.); }'}));
  const galaxy = new T.Points(galaxyGeometry, galaxyMaterial); galaxy.frustumCulled = false; sky.add(galaxy);
  const hazeMaterial = keep(new T.ShaderMaterial({...additive, side: T.DoubleSide, uniforms: {uShow: {value: 0}}, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; varying vec2 vU; uniform float uShow; void main(){ float q = length(vU), a = atan(vU.y, vU.x), arm = .5 + .5 * cos(4. * (a - log(max(q, .02) / .117) * 3.6 - .5)); float disc = smoothstep(1., .1, q); vec3 c = vec3(.10, .14, .27) * disc * mix(.35, 1., arm) * smoothstep(.06, .3, q) + vec3(.62, .43, .24) * exp(-q * q * 46.) + vec3(.2, .13, .1) * exp(-q * q * 11.); gl_FragColor = vec4(c * uShow, 1.); }`}));
  const haze = new T.Mesh(keep(new T.PlaneGeometry(1200, 1200)), hazeMaterial); haze.matrixAutoUpdate = false; haze.matrix.makeBasis(side, across, NGP).setPosition(center); haze.frustumCulled = false; sky.add(haze);

  // ---------- Where the camera is ----------
  const end = skyMatrix(hours, latitude), turn = V3 => V3.applyMatrix4(end), middle = turn(Object.values(members).reduce((sum, m) => sum.add(m.dir), V()).normalize());
  const across4 = middle.clone().cross(V(0, 1, 0)).normalize(), upright = across4.clone().cross(middle), reach = pattern.reach / 100;
  const heart = turn(center.clone()), pole = turn(NGP.clone()), beside = pole.clone().cross(turn(side.clone()));
  const eye = V(), target = V(), up = V(), away = V(), out = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), look4 = new T.Matrix4();
  const face = (from, to, upward, q) => q.setFromRotationMatrix(look4.lookAt(from, to, upward)), ease = (s, k) => (k ** s - 1) / (k - 1);
  const place = V(), azimuth = Math.atan2(middle.x, -middle.z), altitude = Math.asin(middle.y);
  let state = plan.at(0);
  return {
    object: sky, count: table.count,
    /** Moves the camera and dresses the sky. at: 0 to 4. tall: an upright screen. fov: the camera's own, before zooming. sway: a small look-around in radians. */
    set(camera, value, {tall = false, fov = 50, sway = {x: 0, y: 0}} = {}) {
      const s = state = plan.at(T.MathUtils.clamp(value, 0, 4));
      skyMatrix(hours + s.turn, latitude, sky.matrix); sky.matrixWorldNeedsUpdate = true;
      const mid = place.copy(middle).multiplyScalar(reach * (tall ? .5 : .47));
      away.copy(across4).multiplyScalar(reach * (tall ? 1.95 : 1.5)).add(mid); out.copy(heart).addScaledVector(pole, tall ? 1500 : 960).addScaledVector(beside, tall ? 1350 : 1200);
      eye.copy(away).lerp(out, ease(s.far, 60)).multiplyScalar(s.side ** 1.4);
      if (s.side > 0) {
        const t = smooth(s.side, 0, 1); up.set(0, 1, 0).lerp(tall ? middle : upright, t).normalize(); target.copy(middle).multiplyScalar(20).lerp(mid, t); face(eye, target, up, q0);
        if (s.far > 0) { face(eye, heart, pole, q1); q0.slerp(q1, smooth(s.far, 0, .75)); } camera.quaternion.copy(q0);
      } else { const az = azimuth + rad(s.gaze[0]), alt = altitude + rad(s.gaze[1]); target.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)); face(eye, target, V(0, 1, 0), camera.quaternion); }
      camera.position.copy(eye); camera.rotateY(-sway.x); camera.rotateX(-sway.y);
      camera.near = Math.max(.06, eye.length() * .002); camera.far = Math.max(60, eye.length() * 6 + 400); camera.fov = fov * s.zoom; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      shared.uDepth.value = s.depth; starMaterial.uniforms.uShrink.value = 1 - .97 * smooth(s.far, .1, .7); stars.visible = s.far < .7;
      figure.visible = s.lines > 0; figure.material.uniforms.uShow.value = s.lines; sight.visible = s.sight > 0; sight.material.uniforms.uShow.value = s.sight;
      band.visible = s.milky > 0; bandMaterial.uniforms.uShow.value = s.milky; galaxy.visible = haze.visible = s.galaxy > 0; galaxyMaterial.uniforms.uShow.value = s.galaxy * .85; hazeMaterial.uniforms.uShow.value = s.galaxy * .8;
      return s;
    },
    /** Tell it the drawing size in CSS pixels and the pixel ratio, so stars and lines keep their size. */
    resize(width, height, ratio = 1) { shared.uSize.value.set(width * ratio, height * ratio); shared.uScale.value = ratio * T.MathUtils.clamp(Math.min(width, height) / 760, .82, 1.5); },
    /** Where a named star is now, for a label. Without a name, or with 'home', where we live. */
    where(name, into = V()) { const m = members[name]; return into.copy(m ? m.dir : V()).multiplyScalar(m ? T.MathUtils.lerp(NEAR, m.dist, state.depth) : 0).applyMatrix4(sky.matrix); },
    /** Light-years between the camera and home. */
    get distance() { return eye.length() * 100; },
    /** The members of the pattern and their distances in light-years. */
    names: Object.fromEntries(Object.entries(members).map(([n, m]) => [n, Math.round(m.ly)])),
    dispose() { sky.removeFromParent(); waste.forEach(x => x.dispose()); },
  };
}
