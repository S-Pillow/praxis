import {createUnderwaterLight,LIGHT_GLSL,WATER_GLSL,FULLSCREEN_VERTEX} from './underwater-light.mjs';
import {createSeaLife,SEA_GLSL} from './sea-life.mjs';
const $=id=>document.getElementById(id);
const T=globalThis.THREE, canvas=$('view'), status=$('status');
let renderer,light,life,geometry,material,observer,raf=0,playing=false,last=0,time=0,lost=false;
const dispose=()=>{cancelAnimationFrame(raf);observer?.disconnect();light?.dispose();life?.dispose();geometry?.dispose();material?.dispose();renderer?.dispose()};
try{
 if(!T||T.REVISION!=='149')throw Error('Pinned Three.js r149 dependency unavailable');
 renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false});
 if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float'))throw Error('WebGL2 with half-float color rendering is required');
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 const camera=new T.PerspectiveCamera(65,1,.1,100);
 camera.position.set(0,0,0);
 const uniforms={uSunDirection:{value:new T.Vector3()},uTime:{value:0},uCameraPosition:{value:camera.position},uCameraWorld:{value:camera.matrixWorld},uInverseProjection:{value:camera.projectionMatrixInverse}};
 const makeLight=()=>createUnderwaterLight(T,{uniforms,resolution:Number($('quality').value)});
 light=makeLight();
 const fragment=`
 precision highp float;
 varying vec2 vUv;
 uniform vec3 uSunDirection,uCameraPosition;
 uniform float uTime;
 uniform mat4 uCameraWorld,uInverseProjection;
 uniform sampler2D uShafts;
 uniform vec2 uShaftTexel;
 ${LIGHT_GLSL}
 ${WATER_GLSL}
 ${SEA_GLSL}
 void main(){
 vec4 vr=uInverseProjection*vec4(vUv*2.-1.,1.,1.);
 vec3 ray=normalize((uCameraWorld*vec4(vr.xyz,0.)).xyz);
 vec3 sunRay=ray;
 vec3 surface=surfaceUnderside(ray,sunRay);
 vec3 shafts=underwaterShafts(vUv,ray);
 vec3 base=openWater(ray);
 base=seabed(ray,base);
 float sun=pow(max(dot(sunRay,uSunDirection),0.),100.)*smoothstep(.01,.2,ray.y);
 vec3 hdr=base+surface+shafts+sun*vec3(.7,.85,.6);
 gl_FragColor=vec4(seaTone(hdr),1.);
 }`;
 geometry=new T.PlaneGeometry(2,2);
 material=new T.ShaderMaterial({uniforms,vertexShader:FULLSCREEN_VERTEX,fragmentShader:fragment,depthTest:false,depthWrite:false});
 const scene=new T.Scene(), screen=new T.OrthographicCamera(-1,1,1,-1,0,1), quad=new T.Mesh(geometry,material);
 quad.frustumCulled=false;scene.add(quad);
 life=createSeaLife(T,uniforms);
 function draw(){
 if(lost)return;
 const pitch=Number($('pitch').value)*Math.PI/180, sun=Number($('sun').value)*Math.PI/180;
 camera.lookAt(0,Math.sin(pitch),-Math.cos(pitch));camera.updateMatrixWorld();
 uniforms.uSunDirection.value.set(.35,Math.sin(sun),-Math.cos(sun)).normalize();
 uniforms.uTime.value=time;uniforms.uShaftGain.value=Number($('gain').value);
 light.render(renderer);renderer.setRenderTarget(null);
 // Water first, then the plants and fish in front of it.
 renderer.autoClear=true;renderer.render(scene,screen);renderer.autoClear=false;renderer.render(life.scene,camera);renderer.autoClear=true;
 }
 function resize(){
 const box=canvas.parentElement.getBoundingClientRect();
 renderer.setSize(Math.max(1,box.width),Math.max(1,box.height),false);
 camera.aspect=box.width/Math.max(1,box.height);camera.updateProjectionMatrix();
 const size=renderer.getDrawingBufferSize(new T.Vector2());light.setSize(size.x,size.y);uniforms.uPixel.value.set(1/size.x,1/size.y);draw();
 }
 function tick(now){if(!playing||lost)return;time+=last?Math.min((now-last)/1000,.05):0;last=now;draw();raf=requestAnimationFrame(tick)}
 function motion(on){playing=on;cancelAnimationFrame(raf);last=0;$('motion').textContent=on?'Pause motion':'Play motion';$('motion').setAttribute('aria-pressed',String(on));if(on&&!lost)raf=requestAnimationFrame(tick);else draw()}
 for(const id of ['pitch','sun','gain'])$(id).addEventListener('input',draw);
 $('quality').addEventListener('change',()=>{light.dispose();light=makeLight();resize()});
 $('motion').addEventListener('click',()=>motion(!playing));
 $('reset').addEventListener('click',()=>{motion(false);time=0;$('pitch').value=8;$('sun').value=45;$('gain').value=3.6;$('quality').value='.5';light.dispose();light=makeLight();resize()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;motion(false);$('controls').disabled=true;status.textContent='Graphics context lost. Reload to restart the study.'});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)motion(false)});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');reduced.addEventListener('change',e=>{if(e.matches)motion(false)});
 observer=new ResizeObserver(resize);observer.observe(canvas.parentElement);resize();
 $('controls').disabled=false;status.textContent='Renderer initialized. Motion is opt-in. Adjust the controls to explore the lighting.';
 window.addEventListener('pagehide',dispose,{once:true});
}catch(error){dispose();canvas.hidden=true;status.textContent='Renderer unavailable: '+error.message}
