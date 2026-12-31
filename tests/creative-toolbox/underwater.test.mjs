import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {createUnderwaterLight, DEFAULTS, LIGHT_GLSL, WATER_GLSL, SHAFT_FRAGMENT, FULLSCREEN_VERTEX} from '../../catalog/examples/mengto-underwater/underwater-light.mjs';

const base=new URL('../../catalog/examples/',import.meta.url);
const bytes=p=>fs.readFileSync(new URL(p,base));
const blob=p=>{const b=bytes(p);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
// Actual pinned Three.js UMD build, isolated in a VM. No WebGL context is
// constructed in these tests. A renderer spy checks the render-call contract.
const context=vm.createContext({console});
vm.runInContext(bytes('mengto-landscape/assets/three.min.js').toString('utf8'),context);
const T=context.THREE;
function uniforms(){
 const camera=new T.PerspectiveCamera(65,1,.1,100);
 camera.updateMatrixWorld();
 return {uSunDirection:{value:new T.Vector3(.3,.7,-.6).normalize()},
 uTime:{value:0},uCameraPosition:{value:camera.position},
 uCameraWorld:{value:camera.matrixWorld},uInverseProjection:{value:camera.projectionMatrixInverse}};
}
test('exact upstream bytes and both licenses',()=>{
 assert.equal(T.REVISION,'149');
 assert.equal(blob('mengto-underwater/underwater-light.mjs'),'21296c0b26daa8a277db01ca80eceb874114e0a5');
 assert.equal(blob('mengto-underwater/LICENSE-MENGTO.txt'),'b3a5f823a69b4b010f92930ac09e8a776daf65c6');
 assert.equal(blob('mengto-landscape/assets/three.min.js'),'4494cf4e8d37049896b6051da6edfe44a83355af');
 assert.equal(blob('mengto-landscape/LICENSE-THREE.txt'),'d07e209686512b9ac93d7df5481a4a6f622093e7');
});
test('missing shared uniforms rejected',()=>{
 assert.throws(()=>createUnderwaterLight(T),/uniforms/);
 for(const key of Object.keys(uniforms())){
  const u=uniforms();delete u[key];
  assert.throws(()=>createUnderwaterLight(T,{uniforms:u}),new RegExp(key));
 }
});
test('actual Three.js objects, target dimensions and shared uniform identity',()=>{
 const u=uniforms(),light=createUnderwaterLight(T,{uniforms:u,resolution:.5});
 try{
  assert.equal(light.uniforms,u);assert.equal(light.material.uniforms,u);
  assert.equal(u.uShafts.value,light.target.texture);
  assert.equal(light.target.texture.type,T.HalfFloatType);
  assert.equal(light.target.depthBuffer,false);
  assert.equal(u.uShaftGain.value,DEFAULTS.gain);
  assert.deepEqual(light.setSize(801,601),{width:401,height:301});
  assert.equal(light.target.width,401);assert.equal(light.target.height,301);
  assert.equal(u.uShaftTexel.value.x,1/401);assert.equal(u.uShaftTexel.value.y,1/301);
  assert.deepEqual(light.setSize(0,0),{width:1,height:1});
 }finally{light.dispose()}
});
test('render calls, prior target restoration and disposal events',()=>{
 const u=uniforms(),light=createUnderwaterLight(T,{uniforms:u});
 const prior=new T.WebGLRenderTarget(2,2),calls=[];let target=prior,quad;
 const renderer={getRenderTarget:()=>target,setRenderTarget:x=>{target=x;calls.push(x)},clear:()=>calls.push('clear'),render:(scene,camera)=>{quad=scene.children[0];assert.equal(quad.material,light.material);assert.equal(camera.isOrthographicCamera,true);calls.push('render')}};
 light.render(renderer);
 assert.deepEqual(calls,[light.target,'clear','render',prior]);assert.equal(target,prior);
 const disposed=[];for(const [name,obj] of [['target',light.target],['material',light.material],['geometry',quad.geometry]])obj.addEventListener('dispose',()=>disposed.push(name));
 light.dispose();prior.dispose();assert.deepEqual(disposed.sort(),['geometry','material','target']);
});
test('shader exports and host wiring present (not shader compilation)',()=>{
 assert.match(SHAFT_FRAGMENT,/i<26/);assert.ok(SHAFT_FRAGMENT.includes(LIGHT_GLSL));
 assert.match(WATER_GLSL,/underwaterShafts/);assert.match(FULLSCREEN_VERTEX,/gl_Position/);
 const host=bytes('mengto-underwater/host.mjs').toString('utf8');
 assert.match(host,/EXT_color_buffer_float/);assert.match(host,/createUnderwaterLight/);assert.match(host,/light.render\(renderer\)/);
});
