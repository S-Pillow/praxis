// Rebuilds drei-subset.module.js from pinned Drei Vanilla source. Not needed to use the samples.
//   git clone https://github.com/pmndrs/drei-vanilla, check out 28978f680f9071e4f4794611781c19f46de48e35
//   npm i esbuild@0.25.12
//   node build.mjs <path to drei-vanilla> <folder with node_modules> <output file>
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const [source, modules, out] = process.argv.slice(2).map(p => path.resolve(p));
const {build} = createRequire(path.join(modules, 'x.js'))('esbuild');
const result = await build({
  stdin: {resolveDir: path.join(source, 'src'), loader: 'ts', contents: `
export {MeshPortalMaterial, meshPortalMaterialApplySDF} from './core/MeshPortalMaterial'`},
  absWorkingDir: source, bundle: true, minifySyntax: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', legalComments: 'inline',
  nodePaths: [path.join(modules, 'node_modules')],
  plugins: [{name: 'three', setup(b) { b.onResolve({filter: /^three$/}, () => ({path: 'three', external: true})); }}],
  banner: {js: '// Subset of Drei Vanilla (MIT, Poimandres), built from pinned source by build.mjs.\\n// Keep LICENSE-DREI-VANILLA.txt beside this file. No source changes, data files or network addresses.'.replaceAll('\\n', '\n')},
});
fs.writeFileSync(out, result.outputFiles[0].text.replace(/^\/\/ .*(node_modules\/)/gm, '// $1'));
