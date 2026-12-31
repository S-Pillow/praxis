// Seabed, kelp and a shoal for the underwater page. Original Praxis code.
// Everything here reads MengTo's light through the shared uniforms, so a shaft that
// crosses the water also crosses the sand, the leaves and the backs of the fish.
import {LIGHT_GLSL,WATER_GLSL} from './underwater-light.mjs';

export const FLOOR=-5.5;
// Needs LIGHT_GLSL and WATER_GLSL first, and uCameraPosition, uSunDirection and uTime.
export const SEA_GLSL=/* glsl */`
vec3 openWater(vec3 ray){return mix(vec3(.006,.030,.046),vec3(.022,.125,.165),smoothstep(-.7,.6,ray.y));}
// Highlights roll off, shadows keep their depth.
vec3 seaTone(vec3 x){x=pow(max(vec3(0.),x/(1.+x)),vec3(1./2.2));return mix(x,x*x*(3.-2.*x),.85)*1.04;}
float seaHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float seaNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(seaHash(i),seaHash(i+vec2(1,0)),f.x),mix(seaHash(i+vec2(0,1)),seaHash(i+vec2(1,1)),f.x),f.y);}
float dunes(vec2 p){float wide=seaNoise(p*.16)*1.5+seaNoise(p*.41+7.)*.5;
  return wide+.055*sin(p.x*3.1+p.y*1.2+seaNoise(p*.5)*7.);}
vec3 seabed(vec3 ray,vec3 water){
  if(ray.y>-.02)return water;
  float t=(${FLOOR.toFixed(1)}+1.-uCameraPosition.y)/ray.y;
  // Three small corrections find the dune surface under a flat first guess.
  for(int i=0;i<3;i++){vec3 q=uCameraPosition+ray*t;t+=(q.y-(${FLOOR.toFixed(1)}+dunes(q.xz)))/max(-ray.y,.12)*.8;}
  vec3 p=uCameraPosition+ray*t;vec2 e=vec2(.06+t*.004,0.);
  float h=dunes(p.xz);vec3 n=normalize(vec3(h-dunes(p.xz+e.xy),e.x,h-dunes(p.xz+e.yx)));
  float grain=mix(1.,.86+.28*seaNoise(p.xz*34.),1.-smoothstep(6.,22.,t));
  float web=pow(1.-abs(swell(p.xz*1.25,uTime*1.3)),9.)+.7*pow(1.-abs(swell(p.xz*2.3+3.7,uTime*1.7)),9.);
  vec3 sand=vec3(.34,.33,.24)*grain*(.35+.65*seaNoise(p.xz*.7+3.));
  vec3 lit=sand*(vec3(.10,.24,.27)+vec3(.42,.72,.66)*max(dot(n,uSunDirection),0.)*(.5+1.9*web*(1.-smoothstep(10.,34.,t))));
  return mix(water,lit,exp(-max(t,0.)*.062)*smoothstep(-.02,-.06,ray.y));
}`;

const VARYINGS='varying vec3 vPlace,vFace;varying vec2 vSkin;';
const LOOK=/* glsl */`
precision highp float;
uniform vec3 uSunDirection,uCameraPosition;uniform float uTime;uniform sampler2D uShafts;uniform vec2 uShaftTexel,uPixel;
${VARYINGS}
${LIGHT_GLSL}${WATER_GLSL}${SEA_GLSL}
// Distance fades everything into the same water and shafts that are drawn behind it.
void finish(vec3 color,float clearness){
  vec3 to=vPlace-uCameraPosition;float far=length(to);vec3 ray=to/far;
  vec3 behind=openWater(ray)+underwaterShafts(gl_FragCoord.xy*uPixel,ray)*.9;
  vec3 hdr=mix(behind,color,exp(-far*clearness));
  gl_FragColor=vec4(seaTone(hdr),1.);
}`;

export function createSeaLife(T,uniforms){
  uniforms.uPixel={value:new T.Vector2(1,1)};
  let seed=11;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const scene=new T.Scene(),made=[];
  const add=(geometry,count,vertexShader,fragmentShader)=>{
    const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:LOOK+fragmentShader,side:T.DoubleSide});
    const mesh=new T.Mesh(geometry,material);geometry.instanceCount=count;mesh.frustumCulled=false;scene.add(mesh);made.push(geometry,material);
  };
  const shape=(pos,skin,idx)=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('skin',new T.Float32BufferAttribute(skin,2));g.setIndex(idx);return g;};

  // One plant: a stem with long leaves in turn left and right. x and z are widths, y is 0 to 1 up the plant.
  {
    const pos=[],skin=[],idx=[],leaves=30;
    for(let i=0;i<=20;i++){const y=i/20,w=.035*(1.1-y);pos.push(-w,y,0,w,y,0);skin.push(0,y,0,y);if(i<20){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    for(let l=0;l<leaves;l++){
      const y=.05+.93*l/leaves,turn=l*2.4,long=(.75+.45*Math.sin(l*1.7))*(1.05-y*.5),c=Math.cos(turn),s=Math.sin(turn),start=pos.length/3;
      for(let k=0;k<=5;k++){const f=k/5,out=long*f,wide=.11*Math.sin(Math.PI*Math.pow(f,.7))+.004,up=y+.055*f-.05*f*f*f;
        pos.push(c*out-s*wide,up,s*out+c*wide,c*out+s*wide,up,s*out-c*wide);skin.push(f,y,f,y);
        if(k<5){const a=start+k*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    }
    const g=shape(pos,skin,idx),place=[],count=64;
    for(let i=0;i<count;i++){
      // Two stands with a clearing between, so the light has somewhere to fall.
      const side=rnd()<.55?-1:1,z=-6-Math.pow(rnd(),.8)*34,x=side*(3.4+rnd()*9+(-z)*.30);
      place.push(x,z,7+rnd()*8,rnd()*6.283);
    }
    g.setAttribute('plant',new T.InstancedBufferAttribute(new Float32Array(place),4));
    add(g,count,/* glsl */`
      attribute vec4 plant;attribute vec2 skin;uniform float uTime;${VARYINGS}
      void main(){
        float tall=plant.z,up=position.y,a=plant.w,c=cos(a),s=sin(a);
        vec3 p=vec3(c*position.x-s*position.z,position.y*tall,s*position.x+c*position.z);
        float bend=up*up*(1.1+.5*sin(uTime*.45+a)),wave=.28*sin(uTime*.8-up*5.+a*2.)*up+.10*sin(uTime*1.3+skin.x*3.+up*20.+a)*skin.x;
        p.x+=bend+wave;p.z+=wave*.6;p.y-=bend*bend*.06;
        vPlace=p+vec3(plant.x,${(FLOOR+.4).toFixed(1)},plant.y);vFace=normalize(vec3(s,.5,c));vSkin=skin;
        gl_Position=projectionMatrix*viewMatrix*vec4(vPlace,1.);
      }`,/* glsl */`
      void main(){
        vec3 ray=normalize(vPlace-uCameraPosition);
        float dapple=underwaterDapple(vPlace,uTime),through=pow(max(dot(ray,uSunDirection),0.),3.);
        vec3 leaf=mix(vec3(.030,.055,.022),vec3(.085,.115,.030),vSkin.y)*(.8+.35*sin(vSkin.x*26.));
        vec3 color=leaf*(vec3(.30,.55,.55)+vec3(.9,1.,.6)*dapple*(.35+2.6*through));
        finish(color,.050);
      }`);
  }
  // One fish along x, nose at +1: a slim body closed by a forked tail and two fins.
  {
    const pos=[],skin=[],idx=[],rings=12,around=8;
    for(let i=0;i<=rings;i++){const f=i/rings,x=1-1.65*f,h=.30*Math.pow(Math.sin(Math.PI*Math.pow(f,.62)),.8)+.022,w=h*.42;
      for(let k=0;k<around;k++){const a=k/around*6.2832;pos.push(x,Math.sin(a)*h,Math.cos(a)*w);skin.push(f,Math.sin(a));}
      if(i<rings)for(let k=0;k<around;k++){const a=i*around+k,b=i*around+(k+1)%around;idx.push(a,b,a+around,b,b+around,a+around);}}
    const fin=(...p)=>{const a=pos.length/3;for(const [x,y] of p){pos.push(x,y,0);skin.push(1.2,y>0?.6:-.4);}for(let i=1;i<p.length-1;i++)idx.push(a,a+i,a+i+1);};
    fin([-.58,0],[-1.08,.34],[-.90,0]);fin([-.58,0],[-.90,0],[-1.08,-.34]);fin([.30,.27],[-.12,.46],[-.30,.20]);fin([.05,-.27],[-.22,-.42],[-.30,-.19]);
    const g=shape(pos,skin,idx),swim=[],size=[],count=170;
    for(let i=0;i<count;i++){const a=rnd()*6.283,d=Math.pow(rnd(),.6);swim.push(Math.cos(a)*d*6.2,(rnd()-.5)*3.6*(1.2-d),Math.sin(a)*d*3.6,rnd());size.push(.17+rnd()*.13,rnd()*6.283);}
    g.setAttribute('swim',new T.InstancedBufferAttribute(new Float32Array(swim),4));g.setAttribute('size',new T.InstancedBufferAttribute(new Float32Array(size),2));
    add(g,count,/* glsl */`
      attribute vec4 swim;attribute vec2 skin,size;uniform float uTime;${VARYINGS}
      // The whole shoal follows one slow loop; each fish keeps its place in it, loosely.
      vec3 loop(float t){return vec3(sin(t)*5.5+1.,2.2+1.0*sin(t*2.+.6),-12.5+4.0*cos(t));}
      void main(){
        float t=uTime*.11+2.15+swim.x*.018;
        vec3 heading=normalize(loop(t+.02)-loop(t)),side=normalize(cross(heading,vec3(0.,1.,0.))),up=cross(side,heading);
        vec3 middle=loop(t)+vec3(swim.x+.35*sin(uTime*.5+size.y),swim.y+.25*sin(uTime*.7+size.y*2.),swim.z);
        float back=1.-position.x,wag=.10*back*sin(uTime*(6.+2.*swim.w)+size.y-back*1.7);
        vec3 p=position;p.z+=wag;
        vPlace=middle+(heading*p.x+up*p.y+side*p.z)*size.x*2.3;
        vFace=normalize(up*position.y*1.6+side*position.z*3.);vSkin=skin;
        gl_Position=projectionMatrix*viewMatrix*vec4(vPlace,1.);
      }`,/* glsl */`
      void main(){
        float dapple=underwaterDapple(vPlace,uTime),light=max(dot(normalize(vFace),uSunDirection),0.);
        // Dark backs and silver bellies: how open-water fish hide from above and below.
        vec3 skinColor=mix(vec3(.42,.52,.52),vec3(.035,.075,.095),smoothstep(-.35,.45,vSkin.y));
        skinColor=mix(skinColor,vec3(.55,.62,.55),smoothstep(.10,.0,abs(vSkin.y-.08))*step(vSkin.x,1.)*.7);
        if(length(vec2((vSkin.x-.14)*5.,vSkin.y-.28))<.24)skinColor=vec3(.01);
        vec3 color=skinColor*(vec3(.12,.27,.30)+vec3(.85,1.,.85)*(light*1.3+.12)*dapple);
        finish(color,.045);
      }`);
  }
  return {scene,dispose(){for(const x of made)x.dispose();}};
}
