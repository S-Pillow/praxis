// Rebuilds bruneton-atmosphere.module.js from pinned Takram source. Not needed to use the sample.
//   git clone https://github.com/takram-design-engineering/three-geospatial, check out b012ad06d858fc035d88aacfd73f092f93c994e4
//   npm i esbuild@0.25.12 tiny-invariant@1.3.3 @petamoriken/float16@3.9.3
//   node build.mjs <path to three-geospatial> <folder with node_modules> <output file>
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const [source, modules, out] = process.argv.slice(2).map(p => path.resolve(p));
const {build} = createRequire(path.join(modules, 'x.js'))('esbuild');
const packages = path.join(source, 'packages');
const raw = {name: 'raw', setup(b) {
  b.onResolve({filter: /\?raw$/}, a => ({path: path.relative(source, path.resolve(a.resolveDir, a.path.slice(0, -4))).replaceAll('\\', '/'), namespace: 'raw'}));
  b.onLoad({filter: /.*/, namespace: 'raw'}, a => ({contents: fs.readFileSync(path.join(source, a.path), 'utf8'), loader: 'text'}));
  b.onResolve({filter: /^@takram\/three-geospatial(\/shaders)?$/}, a => ({path: path.join(packages, 'core/src', a.path.endsWith('shaders') ? 'shaders/index.ts' : 'index.ts'), sideEffects: false}));
  // Source change 2 of 2: take turns with a plain timer. Browsers may never send the idle signal to a
  // page that is drawing nothing, which left the tables half done.
  b.onLoad({filter: /helpers[\\/]requestIdleCallback\.ts$/}, () => ({loader: 'ts', contents: 'export const requestIdleCallback = (callback: () => void): unknown => setTimeout(callback, 0)'}));
  // Source change 1 of 2: drop two unused constants that hold upstream data download addresses.
  b.onLoad({filter: /atmosphere[\\/]src[\\/]constants\.ts$/}, a => ({loader: 'ts', contents: fs.readFileSync(a.path, 'utf8').replace(/^const ref = .*\n/m, '').replace(/^export const DEFAULT_\w+_URL = .*\n/gm, '')}));
}};
const result = await build({
  stdin: {resolveDir: path.join(packages, 'atmosphere/src'), loader: 'ts', contents: `
export {AtmosphereMaterialBase} from './AtmosphereMaterialBase'
export {AtmosphereParameters, DensityProfileLayer} from './AtmosphereParameters'
export {PrecomputedTexturesGenerator} from './PrecomputedTexturesGenerator'
export {resolveIncludes} from '@takram/three-geospatial'
export {raySphereIntersection} from '@takram/three-geospatial/shaders'
export {default as common} from './shaders/bruneton/common.glsl?raw'
export {default as definitions} from './shaders/bruneton/definitions.glsl?raw'
export {default as runtime} from './shaders/bruneton/runtime.glsl?raw'`},
  absWorkingDir: source, bundle: true, minifySyntax: true, format: 'esm', target: 'es2022', external: ['three'], nodePaths: [path.join(modules, 'node_modules')],
  tsconfigRaw: {compilerOptions: {experimentalDecorators: true, useDefineForClassFields: false}},
  plugins: [raw], write: false, charset: 'utf8', legalComments: 'inline',
  banner: {js: '// Subset of @takram/three-atmosphere 0.19.1 and @takram/three-geospatial 0.9.1 (MIT), built from pinned source by build.mjs.\n// Contains Precomputed Atmospheric Scattering by Eric Bruneton and INRIA (BSD-3-Clause) and tiny-invariant (MIT).\n// Keep the LICENSE files in the parent folder. No data files or network addresses are included.'},
});
fs.writeFileSync(out, result.outputFiles[0].text.replace(/^\/\/ .*(node_modules\/)/gm, '// $1'));
