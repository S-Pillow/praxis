// Rebuilds the two bundled libraries from pinned npm packages. Not needed to use the sample.
//   In an empty folder: npm init -y && npm i --ignore-scripts esbuild@0.28.2 three@0.182.0 meshoptimizer@1.3.0 @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1
//   node build.mjs <that folder> <output folder>
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const [modules, out] = process.argv.slice(2).map(p => path.resolve(p));
const {build} = createRequire(path.join(modules, 'x.js'))('esbuild');
// The pixel helpers are only used by texture steps this subset leaves out, and they build code from text, which strict sites block.
const still = {name: 'still', setup(b) {
  b.onResolve({filter: /^ndarray(-pixels|-lanczos)?$/}, a => ({path: a.path, namespace: 'still'}));
  b.onLoad({filter: /.*/, namespace: 'still'}, () => ({contents: "const no = () => { throw new Error('Pixel work is not in this subset'); }; export default no; export const getPixels = no, savePixels = no, lanczos2 = no, lanczos3 = no;"}));
}};
const make = async (name, contents, external, banner) => {
  const r = await build({stdin: {contents, resolveDir: modules, loader: 'js'}, absWorkingDir: modules, bundle: true, minify: true, format: 'esm', target: 'es2022', external, write: false, charset: 'utf8', legalComments: 'none', metafile: true, plugins: [still], banner: {js: banner}});
  fs.writeFileSync(path.join(out, name), r.outputFiles[0].text);
  const used = new Set(); for (const [k, v] of Object.entries(Object.values(r.metafile.outputs)[0].inputs)) if (v.bytesInOutput) used.add(k.split('node_modules/')[1]?.split('/').slice(0, k.includes('/@') ? 2 : 1).join('/'));
  console.log(name, r.outputFiles[0].contents.length, [...used].filter(Boolean).join(', '));
};
await make('model-tools.module.js', `
export {Document, WebIO, Logger, getBounds} from '@gltf-transform/core';
export {ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, EXTTextureAVIF, KHRTextureBasisu} from '@gltf-transform/extensions';
export {dedup, prune, weld, quantize, reorder, compactPrimitive, convertPrimitiveToTriangles, listTextureSlots} from '@gltf-transform/functions';
export {MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';`, ['node:fs', 'node:path'],
`// Subset of glTF Transform 4.5.1 (Don McCurdy, MIT) and meshoptimizer 1.3.0 (Arseny Kapoulkine, MIT), with the small MIT
// packages they need, built from pinned npm packages by build.mjs. Keep ../LICENSES.txt. Makes no network requests.`);
await make('gltf-loader.module.js', `
export {GLTFLoader} from './node_modules/three/examples/jsm/loaders/GLTFLoader.js';`, ['three'],
`// GLTFLoader from Three.js r182 (MIT), built from the pinned npm package by build.mjs. Keep ../../shared-three-r182.`);
