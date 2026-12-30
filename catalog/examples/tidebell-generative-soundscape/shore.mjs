// TIDEBELL's picture: still water, standing stones and rings. It knows nothing about audio;
// call strike() when a note sounds and set swell from any 0 to 1 loudness.
import * as T from 'three';

export const LIGHT = {
  dawn: {zenith: '#7f9cb0', horizon: '#f3cdb0', sun: '#ffe3c0', deep: '#4e6068', stone: '#4c4a52', glow: '#ff7a3d', sunAt: [-.35, .1, -1]},
  haze: {zenith: '#a9c9c6', horizon: '#f1f0df', sun: '#ffffff', deep: '#6d8a84', stone: '#5c6763', glow: '#f2a900', sunAt: [.4, .55, -1]},
  night: {zenith: '#0d1430', horizon: '#3d4a70', sun: '#c9d6ff', deep: '#080d1c', stone: '#1b2036', glow: '#ffb35c', sunAt: [.3, .32, -1]},
};
const RINGS = 14;
const SKY = `uniform vec3 zenith,horizon,sun,sunAt;
vec3 sky(vec3 d){float up=max(d.y,0.);float s=max(dot(normalize(d),normalize(sunAt)),0.);
 return mix(horizon,zenith,pow(up,.52))+sun*(pow(s,900.)*.9+pow(s,24.)*.16);}`;
const END = '\n#include <colorspace_fragment>\n';

function stoneShape(height, seed) {
  const g = new T.CylinderGeometry(.34, .52, height + 1.2, 9, 14), p = g.attributes.position, v = new T.Vector3();
  const wave = (a, b) => Math.sin(a * 2.1 + seed * 5.3) * .5 + Math.sin(b * 3.7 + seed * 2.9) * .3 + Math.sin((a + b) * 6.1 + seed) * .14;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const h = (v.y + height / 2 + .6) / (height + 1.2);
    v.x *= 1.25 + wave(v.y, v.z) * .2; v.z *= .72 + wave(v.x, v.y) * .16;
    v.x += Math.sin(seed * 9) * .28 * h; if (h > .93) v.y -= .22 * (1 + Math.sin(seed * 7 + v.x * 4));
    p.setXYZ(i, v.x, v.y + height / 2 - .6, v.z);
  }
  const flat = g.toNonIndexed(); g.dispose(); flat.computeVertexNormals(); return flat;
}

export function createShore(renderer, stones, {mood = 'dawn', still = false} = {}) {
  const scene = new T.Scene(), mirrored = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, .1, 400);
  camera.rotation.order = 'YXZ'; camera.position.set(0, 1.75, 0);
  const target = new T.WebGLRenderTarget(4, 4, {samples: 0});
  const now = {...LIGHT[mood]}, light = {zenith: {value: new T.Color(now.zenith)}, horizon: {value: new T.Color(now.horizon)}, sun: {value: new T.Color(now.sun)}, sunAt: {value: new T.Vector3(...now.sunAt)}};
  const deep = {value: new T.Color(now.deep)}, stone = {value: new T.Color(now.stone)}, glow = {value: new T.Color(now.glow)};
  const rings = Array.from({length: RINGS}, () => new T.Vector4(0, 0, 99, 0)); // x, z, age, strength
  const uniforms = {...light, deep, glow, rings: {value: rings}, clock: {value: 0}, swell: {value: .2}, still: {value: still ? 1 : 0}, mirror: {value: target.texture}, size: {value: new T.Vector2()}};

  const dome = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, uniforms: light,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;${SKY}void main(){gl_FragColor=vec4(sky(normalize(d)),1.);${END}}`}));
  const water = new T.Mesh(new T.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new T.ShaderMaterial({uniforms,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform vec3 deep,glow;uniform vec4 rings[${RINGS}];uniform float clock,swell,still;uniform sampler2D mirror;uniform vec2 size;${SKY}
    void main(){
      vec3 toEye=cameraPosition-w;float far=length(toEye);vec3 eye=toEye/far;vec2 slope=vec2(0.);float lit=0.;
      // Swell: a few long waves whose height follows the measured loudness.
      for(int i=0;i<5;i++){float f=float(i),a=f*2.4+.6,k=.9+f*.75;vec2 dir=vec2(cos(a),sin(a));
        slope+=dir*cos(dot(w.xz,dir)*k+clock*(.5+f*.21)+f*7.)*(.012+.05*swell)/(1.+f*.35);}
      slope*=1./(1.+far*.05);
      // Rings: a short packet of waves leaving each struck stone.
      for(int i=0;i<${RINGS};i++){vec4 r=rings[i];if(r.w<.004)continue;vec2 v=w.xz-r.xy;float d=length(v)+.001;
        float x=d-mix(.6+r.z*1.7,1.5,still),fall=r.w*exp(-r.z*.55)/(1.+d*.16),env=exp(-x*x*2.2);
        slope+=v/d*fall*env*(4.4*x*cos(x*7.)+7.*sin(x*7.))*.05;lit+=fall*env*(.55+.45*cos(x*7.));}
      vec3 n=normalize(vec3(-slope.x,1.,-slope.y)),back=reflect(-eye,n);back.y=abs(back.y);
      vec3 seen=sky(back);
      vec4 m=texture2D(mirror,gl_FragCoord.xy/size+n.xz*vec2(.1,.22)/(1.+far*.03));
      seen=mix(seen,m.rgb,m.a);
      float bounce=.12+.88*pow(1.-max(dot(n,eye),0.),2.6);
      vec3 c=mix(deep,seen,bounce)+glow*lit*.34;
      gl_FragColor=vec4(mix(c,sky(vec3(-eye.x,.012,-eye.z)),1.-exp(-far*far*.00012)),1.);${END}}`}));
  scene.add(dome, water);

  const stoneMeshes = stones.map((s, i) => {
    const heat = {value: 0}, geometry = stoneShape(s.height, i + 1);
    const make = flipped => {
      const mesh = new T.Mesh(geometry, new T.ShaderMaterial({uniforms: {...light, stone, glow, heat, flipped: {value: flipped ? 1 : 0}},
        vertexShader: 'varying vec3 n,w;varying float h;uniform float flipped;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;h=position.y;n=normalize(mat3(modelMatrix)*normal);if(flipped>.5)n.y=-n.y;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `varying vec3 n,w;varying float h;uniform vec3 stone,glow;uniform float heat;${SKY}
        float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float speck(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(hash(i),hash(i+o.yxx),f.x),mix(hash(i+o.xyx),hash(i+o.yyx),f.x),f.y),mix(mix(hash(i+o.xxy),hash(i+o.yxy),f.x),mix(hash(i+o.xyy),hash(i+o.yyy),f.x),f.y),f.z);}
        void main(){if(h<-.02)discard;vec3 N=normalize(n);float grain=.6*speck(vec3(w.x*2.2,h*5.,w.z*2.2))+.4*speck(vec3(w.x*7.,h*13.,w.z*7.));
          vec3 c=stone*(sky(vec3(N.x,abs(N.y)+.25,N.z))*.75+sun*max(dot(N,normalize(sunAt)),0.)*.7+.1)*(.62+.6*grain)*(.72+.5*max(dot(N,normalize(vec3(sunAt.x*3.,.8,.6))),0.));
          c=mix(c,stone*.35,smoothstep(.22,.05,h)*.7);
          float rise=exp(-h*mix(2.6,.55,heat));c+=glow*heat*rise*(.5+1.1*grain);
          float far=length(cameraPosition-w);
          gl_FragColor=vec4(mix(c,horizon,1.-exp(-far*.014)),1.);${END}}`}));
      mesh.position.set(s.x, 0, s.z); mesh.rotation.y = -s.angle * Math.PI / 180 + Math.sin(i * 4) * .5; if (flipped) mesh.scale.y = -1;
      return mesh;
    };
    const mesh = make(false); mesh.userData.stone = i; scene.add(mesh); mirrored.add(make(true));
    return {mesh, heat};
  });

  let next = 0, yaw = 0;
  const goal = {zenith: light.zenith.value.clone(), horizon: light.horizon.value.clone(), sun: light.sun.value.clone(), deep: deep.value.clone(), stone: stone.value.clone(), glow: glow.value.clone(), sunAt: light.sunAt.value.clone()};
  const pairs = () => [[light.zenith, goal.zenith], [light.horizon, goal.horizon], [light.sun, goal.sun], [deep, goal.deep], [stone, goal.stone], [glow, goal.glow], [light.sunAt, goal.sunAt]];
  const ray = new T.Raycaster(), old = new T.Color();
  return {
    camera,
    strike(i, strength = .7) { rings[next].set(stones[i].x, stones[i].z, 0, strength); next = (next + 1) % RINGS; stoneMeshes[i].heat.value = Math.min(1, .45 + strength * .7); },
    setMood(name) { const l = LIGHT[name]; for (const k of ['zenith', 'horizon', 'sun', 'deep', 'stone', 'glow']) goal[k].set(l[k]); goal.sunAt.set(...l.sunAt); },
    setStill(on) { uniforms.still.value = on ? 1 : 0; },
    turn(to) { yaw = to; camera.rotation.y = -yaw; },
    step(dt, swell) {
      if (!uniforms.still.value) { uniforms.clock.value += dt; uniforms.swell.value += (swell - uniforms.swell.value) * (1 - Math.exp(-dt * 2)); }
      for (const r of rings) { r.z += dt; if (r.z > 9) r.w = 0; }
      for (const s of stoneMeshes) s.heat.value = s.heat.value < .004 ? 0 : s.heat.value * Math.exp(-dt * .9);
      const k = 1 - Math.exp(-dt * 1.8); for (const [from, to] of pairs()) from.value.lerp(to, k);
    },
    finishMood() { for (const [from, to] of pairs()) from.value.copy(to); },
    busy: () => rings.some(r => r.w > 0) || stoneMeshes.some(s => s.heat.value > 0),
    resize(w, h) { camera.aspect = w / h; camera.fov = w < h ? 62 : 48; camera.rotation.x = w < h ? -.02 : -.045; camera.updateProjectionMatrix(); renderer.getDrawingBufferSize(uniforms.size.value); target.setSize(uniforms.size.value.x, uniforms.size.value.y); },
    draw() {
      renderer.getClearColor(old); const alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(mirrored, camera);
      renderer.setRenderTarget(null); renderer.setClearColor(old, alpha); renderer.render(scene, camera);
    },
    pick(x, y) { ray.setFromCamera(new T.Vector2(x, y), camera); return ray.intersectObjects(stoneMeshes.map(s => s.mesh))[0]?.object.userData.stone ?? -1; },
    dispose() { target.dispose(); for (const s of [scene, mirrored]) { s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); s.clear(); } },
  };
}
