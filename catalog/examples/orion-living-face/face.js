// A living face: one dark sculpted head that looks around, blinks, listens, thinks, reads, talks and sleeps.
// No library and no page code. Load it as an ordinary script; it adds one global, LivingFace.
//   const face = LivingFace.create(canvas);
//   face.mood('hear');  face.lookAt(.8, -.3, 2);  face.advance(seconds);  face.draw();
// Directions run from -1 to 1: x to the viewer's right, y up, [0, 0] is the viewer.
(() => {
'use strict';
const SHADER = `
precision highp float;
uniform vec2 uRes;uniform mat3 uRot;uniform vec2 uGaze,uOpen,uBrow;uniform float uLow,uFrown,uMouth,uSmile,uGlow,uFinish,uTime,uPupil;
const float K=168.;const float EY=.07;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(ra,rb,h);}
float face(vec3 p){
 vec3 q=vec3(sqrt(p.x*p.x+.0004),p.yz);float br=mix(uBrow.x,uBrow.y,smoothstep(-.12,.12,p.x));
 float d=ell(p-vec3(0,.20,-.08),vec3(.55,.70,.72));
 vec3 j=p-vec3(0,-.27-uMouth*.03,.03);j.x/=mix(1.,.84,smoothstep(.0,-.75,p.y));
 d=smin(d,ell(j,vec3(.49,.63,.60))*.9,.30);
 d=smin(d,ell(p-vec3(0,-.77-uMouth*.06,.37),vec3(.17,.11,.14)),.24);
 d=smin(d,ell(q-vec3(.29,-.15+uSmile*.035,.43),vec3(.15,.10,.15)),.24);
 d=smax(d,-ell(q-vec3(.262,EY-.01,.765),vec3(.215,.115,.17)),.15);
 d=smin(d,cap(q,vec3(.05,.190+br*.045-uFrown*.05,.630),vec3(.41,.225+br*.08,.475),.048,.028),.15);
 d=smin(d,cap(p,vec3(0,.20,.610),vec3(0,-.19,.745),.030,.050),.14);
 float my=-.465+q.x*q.x*(uSmile*.9-.2);
 d=smin(d,ell(q-vec3(.0,my+.030,.600),vec3(.145,.034,.06)),.08);
 d=smin(d,ell(q-vec3(.0,my-.042-uMouth*.05,.592),vec3(.11,.040,.06)),.08);
 d=smax(d,-ell(q-vec3(.0,my-uMouth*.022,.69),vec3(.145,.006+uMouth*.045,.07)),.03);
 return d;}
float gap(vec3 p){ // the opening in the helm: wide at the eyes, cheek guards below
 float x=sqrt(p.x*p.x+.0009);float w=mix(.235,.535,smoothstep(-.80,.02,p.y));
 float top=.37+.34*x-1.05*x*x;
 return max(smax((x-w)*.9,(p.y-top)*.9,.07),-p.z);}
float helm(vec3 p){
 float d=ell(p-vec3(0,.24,-.12),vec3(.70,.82,.85));
 vec3 j=p-vec3(0,-.34,-.02);j.x/=mix(1.,.80,smoothstep(.0,-.8,p.y));
 d=smin(d,ell(j,vec3(.64,.70,.70))*.9,.26);
 d=smin(d,cap(p,vec3(0,.50,.66),vec3(0,1.025,-.05),.014,.022),.06);
 d=smax(d,-gap(p),.022);
 d=smin(d,cap(p,vec3(0,-.60,-.22),vec3(0,-1.9,-.30),.34,.44),.16);
 return d;}
float head(vec3 p){return min(face(p),helm(p));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 lids(float t,float o,float low){float i=1.-t;
 float u=148.*i*i*i+423.*t*i*i+426.*t*t*i+154.*t*t*t;float l=148.*i*i*i+495.*t*i*i+498.*t*t*i+154.*t*t*t;
 float m=mix(u,l,.62);return vec2(mix(m,u-2.5*max(o-1.,0.)*4.,min(o,1.)),mix(m,l,min(o,1.)*(1.-low*.55)));}
vec4 eyes(vec3 p){ // rgb light, a = inside the opening
 float sd=p.x<0.?-1.:1.;vec2 e=vec2(160.+p.x*K,153.-(p.y-EY)*K);
 float ox=sd<0.?e.x-84.:236.-e.x;float t=ox/60.;if(p.z<.2||t<-.25||t>1.25)return vec4(0);
 float o=sd<0.?uOpen.x:uOpen.y;vec2 c=lids(clamp(t,0.,1.),o,uLow);
 float dist=max(max(c.x-e.y,e.y-c.y),max(-ox,ox-60.));
 float in_=smoothstep(.5,-.5,dist)*smoothstep(.02,.12,o);
 vec2 g=vec2(160.+sd*44.+uGaze.x*13.,153.-uGaze.y*6.);vec2 v=e-g;
 float r=length(v/vec2(21.,14.));
 vec3 col=vec3(.03,.19,.28);
 col=mix(col,vec3(.31,.80,.91),smoothstep(1.,.45,r));col=mix(col,vec3(.79,.97,1.),smoothstep(.45,.10,r));
 float f=length(v/vec2(3.1*uPupil,6.6));col+=vec3(.55,.62,.6)*smoothstep(1.,.3,f);
 float edge=smoothstep(1.3,.0,abs(dist))*smoothstep(.0,.2,o+.15);
 col=col*in_*(.75+.45*uGlow)+vec3(.30,.66,.76)*edge*.55;
 col+=vec3(.1,.5,.62)*exp(-max(dist,0.)*.22)*(1.-in_)*.34*min(o,1.)*uGlow;
 return vec4(col,in_);}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.x*3.12;uv.y-=.02;
 if(abs(uv.x)>1.12||uv.y>1.22){gl_FragColor=vec4(0);return;} // never reaches the head: skip the slow part
 vec3 ro=vec3(uv*.93,4.),rd=normalize(vec3(uv*.035,-1.));
 vec3 o=uRot*ro,d=uRot*rd;float t=2.4,h=1.,mn=1.,tm=2.4;
 for(int i=0;i<80;i++){h=head(o+d*t);if(h<mn){mn=h;tm=t;}if(h<.0012||t>6.)break;t+=h*.9;}
 float px=4.6/uRes.x;
 if(mn>px){gl_FragColor=vec4(0);return;}t=tm;
 vec3 p=o+d*t;vec2 k=vec2(1,-1)*.0035;
 vec3 n=normalize(k.xyy*head(p+k.xyy)+k.yyx*head(p+k.yyx)+k.yxy*head(p+k.yxy)+k.xxx*head(p+k.xxx));
 vec3 w=n*uRot; // back to the viewer's space
 float ndv=clamp(w.z,0.,1.);
 float ao=clamp(head(p+n*.12)/.12,0.,1.);ao*=.5+.5*clamp(head(p+n*.28)/.28,0.,1.);
 float isH=step(helm(p),face(p));
 float cav=mix(.25,1.,smoothstep(.35,.95,ao));
 float rim=pow(1.-ndv,mix(3.6,3.,isH))*cav;float side=.22+.9*smoothstep(-.5,1.,dot(w.xy,normalize(vec2(-.75,.66))));
 float back=smoothstep(.2,1.,dot(w.xy,normalize(vec2(.8,-.5))))*.5;
 float key=pow(clamp(dot(w,normalize(vec3(-.58,.66,.48))),0.,1.),1.7);
 float fill=clamp(dot(w,normalize(vec3(.75,.05,.5))),0.,1.);
 vec3 hv=normalize(vec3(-.45,.55,1.2));float sp=pow(clamp(dot(w,hv),0.,1.),38.);
 vec3 q=vec3(abs(p.x),p.yz);float el=length((q-vec3(.262,EY-.01,.66))*vec3(1.,1.35,1.));
 float spill=exp(-el*el*16.)*.5*(uOpen.x+uOpen.y)*uGlow;
 float mouthL=exp(-pow(length((q-vec3(0,-.475,.64))*vec3(1.,3.6,1.)),2.)*60.)*uMouth;
 float lum=(key*(.40+.25*(1.-isH))+fill*.14+.03+.10*ndv*(1.-isH))*ao+rim*(side+back)*.95+spill*.38*ao+mouthL*.5;
 float fade=smoothstep(-1.42,-.86,p.y);vec3 col;
 vec3 ice=vec3(.54,.87,.94);
 if(uFinish<.5){
  vec3 base=mix(vec3(.135,.255,.295),vec3(.034,.060,.076),isH);
  col=vec3(.006,.013,.018)+base*(key*1.25+fill*.34+.10+.16*ndv*(1.-isH))*ao;
  col+=ice*rim*(side+back)*.62+vec3(.45,.68,.75)*sp*mix(.07,.16,isH)*ao;
  col+=vec3(.05,.42,.55)*spill*.50*ao*(1.-isH*.6)+vec3(.2,.75,.88)*mouthL*.16;
  float gp=gap(p);col+=isH*ice*(smoothstep(.016,.004,abs(gp-.016))*.55+exp(-max(gp,0.)*26.)*.05)*step(0.,p.z)*(.55+.45*uGlow)*smoothstep(-.86,-.62,p.y);
  col+=isH*ice*smoothstep(.011,.004,abs(p.x))*step(.40,p.y)*step(-.2,p.z)*.30;
  if(isH>.5){vec2 m=vec2(atan(p.x,p.z+.3)*.9,p.y)*17.;for(int i=0;i<2;i++){vec2 g=floor(m);float s=hash(g+float(i)*9.);vec2 c=fract(m)-.5-(vec2(hash(g+3.),hash(g+7.))-.5)*.7;
   float z=mix(.05,.13,pow(s,8.));col+=mix(vec3(.55,.85,1.),vec3(1.,.95,.9),hash(g+5.))*step(.62,s)*smoothstep(z,z*.2,length(c))*(.25+.9*pow(s,10.))*(.8+.2*sin(uTime*(.4+s)+s*50.));m=m*1.7+4.3;}}
 }else{
  col=vec3(.008,.016,.022);vec2 sph=vec2(atan(p.x,p.z+.35)*.88,p.y);
  for(int i=0;i<4;i++){float fi=float(i);float an=.5+fi*1.9;vec2 a=mat2(cos(an),-sin(an),sin(an),cos(an))*sph*(24.+fi*9.)+fi*17.3;vec2 g=floor(a);
   vec2 c=fract(a)-.5-(vec2(hash(g+3.1),hash(g+7.7))-.5)*.5;float s=hash(g+fi*5.);
   float l=clamp(lum*1.9,0.,1.3);float on=smoothstep(s*.9,s*.9+.12,l);
   float sz=mix(.09,.22,hash(g+1.9)*clamp(l+.2,0.,1.));
   col+=mix(vec3(.35,.72,.85),vec3(.93,.99,1.),hash(g+2.2))*on*smoothstep(sz,sz*.2,length(c))*(.85+.15*sin(uTime*(.5+s)+s*40.))*(.45+.8*l);}
  float gp=gap(p);col+=isH*ice*smoothstep(.016,.004,abs(gp-.016))*.35*step(0.,p.z)*smoothstep(-.86,-.62,p.y);
  col+=ice*rim*(side+back)*.25;
 }
 vec4 e=eyes(p);col=mix(col,vec3(0),e.a)+e.rgb;
 float a=smoothstep(px,px*.15,mn)*fade;
 col=1.-exp(-col*1.55);
 gl_FragColor=vec4(col*a,a);}
`;
const you = [0, 0], aside = [.85, .25], down = [.75, -.7];
// Each mood is only numbers. `look`: [direction, how often]. `hold` and `blink`: seconds, from and to.
// open, low: eyelids. brow, frown, smile, tilt, glow: the expression. read: eyes follow lines of text, to the right.
// turn: take the directions in order. nod, lean, pulse: small extras.
const MOODS = {
  rest: {look: [[you, 4.5], [[-.8, .45], 1], [aside, 1.4], [[-.45, -.35], 1], [[.35, .6], .9]], hold: [1.2, 3.1], blink: [2.4, 5.5], open: 1, brow: 0, low: .08, smile: .25, tilt: 0, glow: .9},
  hear: {look: [[you, 7], [[.12, -.1], 1.4], [[-.14, .05], 1.4]], hold: [1.4, 3], blink: [3, 6], open: 1.1, brow: .55, low: .05, smile: .35, tilt: .13, glow: 1.1, nod: 1, lean: .05},
  think: {look: [[[-.75, .8], 3], [[.55, .85], 2], [[-.25, .95], 1], [you, .8]], hold: [1.2, 2.8], blink: [2.2, 4.5], open: .86, brow: -.1, frown: .6, low: .18, smile: 0, tilt: -.07, glow: 1, pulse: 1},
  work: {look: [[[.9, .1], 1]], read: 1, hold: [.25, .4], blink: [4, 8], open: .82, brow: 0, frown: .45, low: .2, smile: 0, tilt: .04, glow: 1.1},
  talk: {look: [[you, 6], [[-.45, .3], 1.3], [aside, 1.5], [[.3, -.3], 1]], hold: [1.1, 2.6], blink: [1.5, 3.4], open: 1, brow: .2, low: .14, smile: .5, tilt: 0, glow: 1},
  wait: {look: [[[.9, .05], 3], [you, 3]], turn: 1, hold: [1.6, 2.6], blink: [2.4, 5], open: 1.06, brow: .7, low: .04, smile: .1, tilt: .06, glow: 1},
  sleep: {look: [[[0, -.35], 1]], hold: [5, 9], blink: [90, 99], open: 0, brow: -.1, low: 0, smile: .2, tilt: .08, glow: .4, asleep: 1}
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-dt * rate));
const UNIFORMS = 'uRes uRot uGaze uOpen uBrow uLow uFrown uMouth uSmile uGlow uFinish uTime uPupil'.split(' ');

function create(canvas, {moods = MOODS, mood: first = 'rest', random = Math.random, sharpness = 1.5} = {}) {
  const between = (a, b) => a + random() * (b - a);
  let name = first, now = moods[first], T = 0, lid = 1;
  const eye = {x: 0, y: 0, fromX: 0, fromY: 0, t: 1, time: .05}, goal = {x: 0, y: 0};
  const head = {x: 0, y: 0, vx: 0, vy: 0, roll: 0, vr: 0, toX: 0, toY: 0, turnX: 0, turnY: 0, at: 0};
  const is = {open: 1, brow: 0, browR: 0, frown: 0, low: .1, smile: .2, glow: .9, mouth: 0, lean: 0};
  let nextLook = 1, nextBlink = 2, blink = -1, blinkTime = .24, twice = false, focus = null, focusEnd = 0;
  let last = -1, line = 0, column = 0, beat = 0, quirk = 0, hello = 0, voice = 0, finish = 0;

  const startBlink = time => { blink = 0; blinkTime = time || between(.2, .28); twice = random() < .14; };
  // The eyes jump first. The head follows a moment later.
  function look(x, y) {
    const d = Math.hypot(x - goal.x, y - goal.y);
    if (d < .01) return;
    goal.x = x; goal.y = y; eye.fromX = eye.x; eye.fromY = eye.y; eye.t = 0; eye.time = .045 + d * .055;
    head.toX = x; head.toY = y; head.at = T + (d > .25 ? .07 : .3);
    if (d > .55 && blink < 0 && random() < .65) startBlink(.2);
  }
  // Any direction, by weight, but rarely the same one twice running.
  function choose() {
    const all = now.look, weight = i => all[i][1] * (i === last ? .35 : 1);
    if (now.turn) return all[last = (last + 1) % all.length][0];
    let k = random() * all.reduce((sum, _, i) => sum + weight(i), 0);
    for (let i = 0; i < all.length; i++) if ((k -= weight(i)) <= 0) return all[last = i][0];
    return all[0][0];
  }
  function step(dt) {
    T += dt;
    if (!now.asleep && focus && T < focusEnd) { look(...focus); nextLook = T + .5; }
    else if (T > nextLook) {
      if (now.read && random() > .06) {
        if (++column > 4) { column = 0; line = (line + 1) % 4; }
        look(.70 + column * .075, .26 - line * .11); nextLook = T + between(.18, .34);
      } else {
        const p = now.read ? you : choose();
        look(p[0] + between(-.05, .05), p[1] + between(-.05, .05)); nextLook = T + between(...now.hold) * (p === you ? 1.25 : 1);
      }
      quirk = random() < .3 ? between(.2, .7) * (random() < .5 ? -1 : 1) : 0; // one eyebrow
    }
    // The head turns 62% of the way on a spring, and the eyes make up the rest.
    if (T > head.at) { head.turnX = head.toX * .62; head.turnY = head.toY * .62; }
    const k = 46, c = 2 * Math.sqrt(k) * .92;
    head.vx += (head.turnX - head.x) * k * dt - head.vx * c * dt; head.x += head.vx * dt;
    head.vy += (head.turnY - head.y) * k * dt - head.vy * c * dt; head.y += head.vy * dt;
    head.vr += (now.tilt - head.x * .05 + Math.sin(T * .23) * .014 - head.roll) * 18 * dt - head.vr * 8 * dt; head.roll += head.vr * dt;
    eye.t = Math.min(1, eye.t + dt / eye.time);
    const e = eye.t * eye.t * (3 - 2 * eye.t), drift = eye.t === 1 ? Math.sin(T * 2.1) * Math.sin(T * 3.7) * .018 : 0;
    eye.x = eye.fromX + (goal.x - head.x - eye.fromX) * e + drift; eye.y = eye.fromY + (goal.y - head.y - eye.fromY) * e;
    // Blinking is quick to close and slower to open.
    if (blink < 0 && T > nextBlink && !now.asleep) startBlink();
    lid = 1;
    if (blink >= 0) {
      blink += dt / blinkTime;
      lid = blink < .34 ? 1 - blink / .34 : blink < .46 ? 0 : (blink - .46) / .54;
      if (blink >= 1) { blink = -1; lid = 1; nextBlink = T + (twice ? .1 : between(...now.blink)); twice = false; }
    }
    // `true` mumbles on its own; a number is a loudness from your own sound.
    const mouth = voice === true ? Math.pow(Math.abs(Math.sin(T * 9.2) * Math.sin(T * 5.3 + 1)), .7) * .95 : clamp(+voice || 0, 0, 1);
    beat = ease(beat, 0, 5, dt); hello = ease(hello, 0, 1.1, dt);
    const up = goal.y > .3 ? goal.y * .35 : 0, lower = goal.y < -.2 ? -goal.y * .16 : 0, brow = now.brow + up + beat * .7 + hello * .8;
    is.open = ease(is.open, now.open - lower + hello * .12, now.asleep ? 1.6 : 9, dt);
    is.brow = ease(is.brow, brow + Math.max(0, quirk), 7, dt); is.browR = ease(is.browR, brow + Math.max(0, -quirk), 7, dt);
    is.frown = ease(is.frown, now.frown || 0, 5, dt); is.low = ease(is.low, now.low + hello * .35, 6, dt); is.smile = ease(is.smile, now.smile + hello * .9, 5, dt);
    is.glow = ease(is.glow, now.glow + (now.pulse ? Math.sin(T * 2.6) * .22 : 0), 6, dt); is.mouth = ease(is.mouth, mouth, 24, dt); is.lean = ease(is.lean, now.lean || 0, 4, dt);
  }

  // ---------- drawing ----------
  const gl = canvas.getContext('webgl', {premultipliedAlpha: true, antialias: false, powerPreference: 'low-power'});
  let at = null, scale = 1;
  function prepare() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [gl.FRAGMENT_SHADER, SHADER]]) {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    }
    gl.bindAttribLocation(program, 0, 'a'); gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(program, n)]));
  }
  if (gl) {
    prepare();
    // Phones take the graphics away from pages in the background. Draw again when it comes back.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); at = null; });
    canvas.addEventListener('webglcontextrestored', () => { prepare(); draw(); });
  }
  const times = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o; };
  function draw() {
    if (!at || !canvas.clientWidth) return;
    const q = Math.min(devicePixelRatio || 1, sharpness) * scale, w = Math.round(canvas.clientWidth * q), h = Math.round(canvas.clientHeight * q);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    const breath = Math.sin(T * (now.asleep ? .9 : 1.35)) * .012, nod = now.nod ? Math.max(0, Math.sin(T * 1.1)) * Math.sin(T * 5) * .035 : 0;
    const yaw = head.x * .62, pitch = -head.y * .42 + breath + nod + beat * .07 + (now.asleep ? .1 : 0) - is.lean * .6;
    const [ca, sa, cb, sb, cr, sr] = [yaw, pitch, head.roll].flatMap(a => [Math.cos(a), Math.sin(a)]);
    // From the viewer's space to the head's: undo roll, then pitch, then yaw.
    const m = times([ca, 0, -sa, 0, 1, 0, sa, 0, ca], times([1, 0, 0, 0, cb, sb, 0, -sb, cb], [cr, -sr, 0, sr, cr, 0, 0, 0, 1]));
    gl.uniformMatrix3fv(at.uRot, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
    gl.uniform2f(at.uRes, w, h); gl.uniform2f(at.uGaze, clamp(eye.x * 1.5, -1.15, 1.15), clamp(eye.y * 1.3, -1, 1));
    gl.uniform2f(at.uOpen, is.open * lid, is.open * lid); gl.uniform2f(at.uBrow, is.brow, is.browR);
    for (const [n, v] of [['uLow', is.low], ['uFrown', is.frown], ['uMouth', is.mouth], ['uSmile', is.smile], ['uGlow', is.glow], ['uFinish', finish], ['uTime', T], ['uPupil', 1 + (now.nod ? .35 : 0) + hello * .5]]) gl.uniform1f(at[n], v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    supported: !!gl,
    get name() { return name; },
    get time() { return T; },
    get line() { return line; }, // while reading: 0 to 3
    get pose() { return {gaze: [goal.x, goal.y], head: [head.x, head.y, head.roll], open: is.open * lid, brow: is.brow, smile: is.smile, mouth: is.mouth, glow: is.glow}; },
    get finish() { return finish; },
    set finish(v) { finish = v; },          // 0 glass, 1 starlight
    get voice() { return voice; },
    set voice(v) { voice = v; },            // false, true, or a loudness from 0 to 1
    get scale() { return scale; },
    set scale(v) { scale = clamp(v, .4, 1); }, // smaller is softer and quicker
    mood(next) {
      if (!Object.hasOwn(moods, next)) throw new RangeError(`Unknown mood "${next}". Choose from: ${Object.keys(moods).join(', ')}`);
      name = next; now = moods[next]; last = -1; nextLook = T; line = column = 0; voice = 0; focus = null;
    },
    lookAt(x, y, seconds = 2) { focus = [clamp(x, -1, 1), clamp(y, -1, 1)]; focusEnd = T + seconds; },
    greet() { hello = 1; focus = [0, 0]; focusEnd = T + 2.5; startBlink(.22); },
    nod() { beat = 1; },
    // Moves time on. Two half steps keep the springs steady; a long gap counts as a short one.
    advance(seconds) { const dt = clamp(seconds, 0, .05) / 2; step(dt); step(dt); },
    // The mood as a still picture, for people who asked for less motion.
    settle() {
      const [x, y] = focus && T < focusEnd ? focus : now.look[0][0];
      Object.assign(goal, {x, y}); Object.assign(eye, {x: x * .38, y: y * .38, t: 1});
      Object.assign(head, {x: x * .62, y: y * .62, toX: x, toY: y, turnX: x * .62, turnY: y * .62, roll: now.tilt, vx: 0, vy: 0, vr: 0});
      for (const k of ['open', 'brow', 'low', 'smile', 'glow']) is[k] = now[k];
      Object.assign(is, {browR: now.brow, frown: now.frown || 0, mouth: 0, lean: now.lean || 0}); lid = 1; blink = -1; hello = beat = 0;
    },
    draw
  };
}
globalThis.LivingFace = {create, MOODS};
})();
