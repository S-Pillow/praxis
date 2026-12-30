#!/usr/bin/env node
// Lighten a .glb file from the command line. Shape work needs nothing installed. Original Praxis code.
//   node tare-cli.mjs in.glb out.glb --pixels 1000 [--drift 0.5] [--texture 1024] [--no-pack] [--images webp|ktx2]
// For pictures, install the tools once in your own project folder and run the command from there:
//   npm i sharp@0.35.6                       (webp: small downloads)
//   npm i sharp@0.35.6 ktx2-encoder@0.6.0    (ktx2: also stays compressed in graphics memory)
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {inspect, optimize} from './tare.mjs';

// Image step for Node. `load` brings in a package from the caller's own project.
export function nodeImage(kind, load) {
  return async ({bytes, width, height, longest, color}) => {
    const sharp = (await load('sharp')).default, k = Math.min(1, longest / Math.max(width, height));
    if (kind === 'webp') return {mime: 'image/webp', bytes: new Uint8Array(await sharp(bytes).resize(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k)), {fit: 'fill'}).webp({quality: color ? 82 : 95, exact: true}).toBuffer())};
    // Graphics chips store these pictures in 4 by 4 blocks, so both sides must divide by four.
    const four = v => Math.max(4, Math.round(v * k / 4) * 4);
    const {data, info} = await sharp(bytes).resize(four(width), four(height), {fit: 'fill'}).ensureAlpha().raw().toBuffer({resolveWithObject: true});
    // Color uses the small ETC1S form. Normal and roughness maps need the finer UASTC form.
    // The encoder prints its own log. Keep that out of the result.
    const print = console.log; console.log = () => {};
    try {
      const {encodeToKTX2} = await load('ktx2-encoder');
      const out = await encodeToKTX2(bytes, {enableDebug: false, isUASTC: !color, needSupercompression: !color, qualityLevel: 190, generateMipmap: true, isKTX2File: true, isPerceptual: color, isSetKTX2SRGBTransferFunc: color, imageDecoder: async () => ({data: new Uint8Array(data), width: info.width, height: info.height})});
      return {mime: 'image/ktx2', bytes: new Uint8Array(out)};
    } finally { console.log = print; }
  };
}

async function main() {
  const {values: o, positionals: [from, to]} = parseArgs({allowPositionals: true, options: {pixels: {type: 'string', default: '1000'}, drift: {type: 'string', default: '0.5'}, texture: {type: 'string', default: '0'}, images: {type: 'string'}, 'no-pack': {type: 'boolean', default: false}}});
  if (!from) throw new Error('Usage: node tare-cli.mjs in.glb out.glb --pixels 1000 [--images webp|ktx2]');
  const show = (name, w) => console.log(`${name.padEnd(9)} ${(w.bytes / 1e3).toFixed(1).padStart(9)} KB  shape ${(w.geometry / 1e3).toFixed(1)}, pictures ${(w.images / 1e3).toFixed(1)}, other ${(w.rest / 1e3).toFixed(1)}  triangles ${w.triangles}, draws ${w.draws}, graphics memory about ${(w.memory / 1e6).toFixed(2)} MB`);
  const bytes = new Uint8Array(fs.readFileSync(from));
  if (!to) return show('file', await inspect(bytes));
  if (path.resolve(from) === path.resolve(to)) throw new Error('Choose a different output name, so the original is kept.');
  if (o.images && !['webp', 'ktx2'].includes(o.images)) throw new Error('--images must be webp or ktx2');
  const here = createRequire(path.join(process.cwd(), 'x.js'));
  const load = async name => { let file; try { file = here.resolve(name); } catch (e) { if (e.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') file = path.join(process.cwd(), 'node_modules', name, 'dist/node/index.js'); else throw new Error(`${name} is not installed here. See the top of tare-cli.mjs.`); } return import(pathToFileURL(file)); };
  const r = await optimize(bytes, {pixels: Number(o.pixels), drift: Number(o.drift), texture: Number(o.texture), pack: !o['no-pack'], image: o.images ? nodeImage(o.images, load) : null});
  fs.writeFileSync(to, r.bytes);
  show('original', r.before); show('lighter', r.after); console.log(`surface moved by about ${r.drift.toFixed(2)} of a pixel at ${o.pixels} pixels`); r.notes.forEach(n => console.log(n));
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main().catch(e => { console.error(e.message); process.exitCode = 1; });
