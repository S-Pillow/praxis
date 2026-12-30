// Subset of Drei Vanilla (MIT, Poimandres), built from pinned source by build.mjs.
// Keep LICENSE-DREI-VANILLA.txt beside this file. No source changes, data files or network addresses.

// src/core/MeshPortalMaterial.ts
import * as THREE2 from "three";

// src/core/shaderMaterial.ts
import * as THREE from "three";
function shaderMaterial(uniforms, vertexShader, fragmentShader, onInit) {
  let entries = Object.entries(uniforms);
  class Material2 extends THREE.ShaderMaterial {
    static {
      this.key = THREE.MathUtils.generateUUID();
    }
    constructor(parameters) {
      super({
        uniforms: entries.reduce((acc, [name, value]) => {
          let uniform = THREE.UniformsUtils.clone({ [name]: { value } });
          return {
            ...acc,
            ...uniform
          };
        }, {}),
        vertexShader,
        fragmentShader
      });
      for (let [name] of entries)
        Object.defineProperty(this, name, {
          get: () => this.uniforms[name].value,
          set: (v) => this.uniforms[name].value = v
        });
      Object.assign(this, parameters), onInit?.(this);
    }
  }
  return Material2;
}

// src/helpers/constants.ts
import { REVISION } from "three";
var getVersion = () => parseInt(REVISION.replace(/\D+/g, "")), version = /* @__PURE__ */ getVersion();

// src/helpers/Pass.ts
import { OrthographicCamera, PlaneGeometry, Mesh } from "three";
var FullScreenQuad = class {
  constructor(material) {
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.geometry = new PlaneGeometry(2, 2);
    this.mesh = new Mesh(this.geometry, material);
  }
  get material() {
    return this.mesh.material;
  }
  set material(value) {
    this.mesh.material = value;
  }
  dispose() {
    this.mesh.geometry.dispose();
  }
  render(renderer) {
    renderer.render(this.mesh, this.camera);
  }
};

// src/core/MeshPortalMaterial.ts
var MeshPortalMaterial = shaderMaterial(
  {
    blur: 0,
    map: null,
    sdf: null,
    size: 0,
    resolution: /* @__PURE__ */ new THREE2.Vector2()
  },
  `varying vec2 vUv;
   void main() {
     gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
     vUv = uv;
   }`,
  `uniform sampler2D sdf;
   uniform sampler2D map;
   uniform float blur;
   uniform float size;
   uniform float time;
   uniform vec2 resolution;
   varying vec2 vUv;
   #include <packing>
   void main() {
     vec2 uv = gl_FragCoord.xy / resolution.xy;
     vec4 t = texture2D(map, uv);
     float k = blur;
     float d = texture2D(sdf, vUv).r/size;
     float alpha = 1.0 - smoothstep(0.0, 1.0, clamp(d/k + 1.0, 0.0, 1.0));
     gl_FragColor = vec4(t.rgb, blur == 0.0 ? t.a : t.a * alpha);
     #include <tonemapping_fragment>
     #include <${version >= 154 ? "colorspace_fragment" : "encodings_fragment"}>
   }`
), makeSDFGenerator = (clientWidth, clientHeight, renderer) => {
  let finalTarget = new THREE2.WebGLRenderTarget(clientWidth, clientHeight, {
    minFilter: THREE2.LinearMipmapLinearFilter,
    magFilter: THREE2.LinearFilter,
    type: THREE2.FloatType,
    format: THREE2.RedFormat,
    generateMipmaps: !0
  }), outsideRenderTarget = new THREE2.WebGLRenderTarget(clientWidth, clientHeight, {
    minFilter: THREE2.NearestFilter,
    magFilter: THREE2.NearestFilter
  }), insideRenderTarget = new THREE2.WebGLRenderTarget(clientWidth, clientHeight, {
    minFilter: THREE2.NearestFilter,
    magFilter: THREE2.NearestFilter
  }), outsideRenderTarget2 = new THREE2.WebGLRenderTarget(clientWidth, clientHeight, {
    minFilter: THREE2.NearestFilter,
    magFilter: THREE2.NearestFilter
  }), insideRenderTarget2 = new THREE2.WebGLRenderTarget(clientWidth, clientHeight, {
    minFilter: THREE2.NearestFilter,
    magFilter: THREE2.NearestFilter
  }), outsideRenderTargetFinal = new THREE2.WebGLRenderTarget(clientWidth, clientHeight, {
    minFilter: THREE2.NearestFilter,
    magFilter: THREE2.NearestFilter,
    type: THREE2.FloatType,
    format: THREE2.RedFormat
  }), insideRenderTargetFinal = new THREE2.WebGLRenderTarget(clientWidth, clientHeight, {
    minFilter: THREE2.NearestFilter,
    magFilter: THREE2.NearestFilter,
    type: THREE2.FloatType,
    format: THREE2.RedFormat
  }), uvRender = new FullScreenQuad(
    new THREE2.ShaderMaterial({
      uniforms: { tex: { value: null } },
      vertexShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`
      ),
      fragmentShader: (
        /*glsl*/
        `
        uniform sampler2D tex;
        varying vec2 vUv;
        #include <packing>
        void main() {
          gl_FragColor = pack2HalfToRGBA(vUv * (round(texture2D(tex, vUv).x)));
        }`
      )
    })
  ), uvRenderInside = new FullScreenQuad(
    new THREE2.ShaderMaterial({
      uniforms: { tex: { value: null } },
      vertexShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`
      ),
      fragmentShader: (
        /*glsl*/
        `
        uniform sampler2D tex;
        varying vec2 vUv;
        #include <packing>
        void main() {
          gl_FragColor = pack2HalfToRGBA(vUv * (1.0 - round(texture2D(tex, vUv).x)));
        }`
      )
    })
  ), jumpFloodRender = new FullScreenQuad(
    new THREE2.ShaderMaterial({
      uniforms: {
        tex: { value: null },
        offset: { value: 0 },
        level: { value: 0 },
        maxSteps: { value: 0 }
      },
      vertexShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`
      ),
      fragmentShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        uniform sampler2D tex;
        uniform float offset;
        uniform float level;
        uniform float maxSteps;
        #include <packing>
        void main() {
          float closestDist = 9999999.9;
          vec2 closestPos = vec2(0.0);
          for (float x = -1.0; x <= 1.0; x += 1.0) {
            for (float y = -1.0; y <= 1.0; y += 1.0) {
              vec2 voffset = vUv;
              voffset += vec2(x, y) * vec2(${1 / clientWidth}, ${1 / clientHeight}) * offset;
              vec2 pos = unpackRGBATo2Half(texture2D(tex, voffset));
              float dist = distance(pos.xy, vUv);
              if(pos.x != 0.0 && pos.y != 0.0 && dist < closestDist) {
                closestDist = dist;
                closestPos = pos;
              }
            }
          }
          gl_FragColor = pack2HalfToRGBA(closestPos);
        }`
      )
    })
  ), distanceFieldRender = new FullScreenQuad(
    new THREE2.ShaderMaterial({
      uniforms: {
        tex: { value: null },
        size: { value: new THREE2.Vector2(clientWidth, clientHeight) }
      },
      vertexShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`
      ),
      fragmentShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        uniform sampler2D tex;
        uniform vec2 size;
        #include <packing>
        void main() {
          gl_FragColor = vec4(distance(size * unpackRGBATo2Half(texture2D(tex, vUv)), size * vUv), 0.0, 0.0, 0.0);
        }`
      )
    })
  ), compositeRender = new FullScreenQuad(
    new THREE2.ShaderMaterial({
      uniforms: {
        inside: { value: insideRenderTargetFinal.texture },
        outside: { value: outsideRenderTargetFinal.texture },
        tex: { value: null }
      },
      vertexShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`
      ),
      fragmentShader: (
        /*glsl*/
        `
        varying vec2 vUv;
        uniform sampler2D inside;
        uniform sampler2D outside;
        uniform sampler2D tex;
        #include <packing>
        void main() {
          float i = texture2D(inside, vUv).x;
          float o =texture2D(outside, vUv).x;
          if (texture2D(tex, vUv).x == 0.0) {
            gl_FragColor = vec4(o, 0.0, 0.0, 0.0);
          } else {
            gl_FragColor = vec4(-i, 0.0, 0.0, 0.0);
          }
        }`
      )
    })
  );
  return (image) => {
    let ft = finalTarget;
    image.minFilter = THREE2.NearestFilter, image.magFilter = THREE2.NearestFilter, uvRender.material.uniforms.tex.value = image, renderer.setRenderTarget(outsideRenderTarget), uvRender.render(renderer);
    let passes = Math.ceil(Math.log(Math.max(clientWidth, clientHeight)) / Math.log(2)), lastTarget = outsideRenderTarget, target = null;
    for (let i = 0; i < passes; i++) {
      let offset = Math.pow(2, passes - i - 1);
      target = lastTarget === outsideRenderTarget ? outsideRenderTarget2 : outsideRenderTarget, jumpFloodRender.material.uniforms.level.value = i, jumpFloodRender.material.uniforms.maxSteps.value = passes, jumpFloodRender.material.uniforms.offset.value = offset, jumpFloodRender.material.uniforms.tex.value = lastTarget.texture, renderer.setRenderTarget(target), jumpFloodRender.render(renderer), lastTarget = target;
    }
    renderer.setRenderTarget(outsideRenderTargetFinal), distanceFieldRender.material.uniforms.tex.value = target.texture, distanceFieldRender.render(renderer), uvRenderInside.material.uniforms.tex.value = image, renderer.setRenderTarget(insideRenderTarget), uvRenderInside.render(renderer), lastTarget = insideRenderTarget;
    for (let i = 0; i < passes; i++) {
      let offset = Math.pow(2, passes - i - 1);
      target = lastTarget === insideRenderTarget ? insideRenderTarget2 : insideRenderTarget, jumpFloodRender.material.uniforms.level.value = i, jumpFloodRender.material.uniforms.maxSteps.value = passes, jumpFloodRender.material.uniforms.offset.value = offset, jumpFloodRender.material.uniforms.tex.value = lastTarget.texture, renderer.setRenderTarget(target), jumpFloodRender.render(renderer), lastTarget = target;
    }
    return renderer.setRenderTarget(insideRenderTargetFinal), distanceFieldRender.material.uniforms.tex.value = target.texture, distanceFieldRender.render(renderer), renderer.setRenderTarget(ft), compositeRender.material.uniforms.tex.value = image, compositeRender.render(renderer), renderer.setRenderTarget(null), ft;
  };
}, meshPortalMaterialApplySDF = (portalMesh, resolution, gl) => {
  let maskRenderTarget = new THREE2.WebGLRenderTarget(resolution, resolution), portalMat = portalMesh.material, tempMesh = new THREE2.Mesh(portalMesh.geometry, new THREE2.MeshBasicMaterial()), boundingBox = new THREE2.Box3().setFromBufferAttribute(
    tempMesh.geometry.attributes.position
  ), orthoCam = new THREE2.OrthographicCamera(
    boundingBox.min.x * (1 + 2 / resolution),
    boundingBox.max.x * (1 + 2 / resolution),
    boundingBox.max.y * (1 + 2 / resolution),
    boundingBox.min.y * (1 + 2 / resolution),
    0.1,
    1e3
  );
  orthoCam.position.set(0, 0, 1), orthoCam.lookAt(0, 0, 0), gl.setRenderTarget(maskRenderTarget), gl.render(tempMesh, orthoCam);
  let sdf = makeSDFGenerator(resolution, resolution, gl)(maskRenderTarget.texture), readSdf = new Float32Array(resolution * resolution);
  gl.readRenderTargetPixels(sdf, 0, 0, resolution, resolution, readSdf);
  let min = 1 / 0;
  for (let i = 0; i < readSdf.length; i++)
    readSdf[i] < min && (min = readSdf[i]);
  min = -min, portalMat.size = min, portalMat.sdf = sdf.texture, gl.setRenderTarget(null);
};
export {
  MeshPortalMaterial,
  meshPortalMaterialApplySDF
};
