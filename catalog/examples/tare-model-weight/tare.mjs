// Make a .glb file lighter without a visible difference at the size it will be shown.
// Works in a page, a worker or Node. No DOM, no renderer, no network. Original Praxis code.
//
// One number drives everything: how many pixels the object will cover at its largest.
// Surfaces may then move by about half a pixel at that size. That is the simplifier's own estimate;
// measured afterwards, the worst single points moved a little under one pixel.
// Always start from the original file: lightening a lightened file adds the movement up.
import {Document, WebIO, Logger, getBounds, ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, EXTTextureAVIF, KHRTextureBasisu, dedup, prune, weld, quantize, reorder, compactPrimitive, convertPrimitiveToTriangles, listTextureSlots, MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier} from './lib/model-tools.module.js';

const IMAGE_EXTENSIONS = {'image/webp': EXTTextureWebP, 'image/avif': EXTTextureAVIF, 'image/ktx2': KHRTextureBasisu};
const DATA = /normal|roughness|metallic|occlusion|thickness|transmission|anisotropy/i; // textures that hold numbers, not color
const size3 = m => Math.max(...[0, 4, 8].map(i => Math.hypot(m[i], m[i + 1], m[i + 2])));

async function open(bytes, notes) {
  const json = header(bytes), known = new Set(ALL_EXTENSIONS.map(e => e.EXTENSION_NAME));
  if (json.extensionsUsed?.includes('KHR_draco_mesh_compression')) throw new TypeError('This file is packed with Draco. Export it again without Draco compression.');
  const lost = (json.extensionsUsed || []).filter(n => !known.has(n));
  if (lost.some(n => json.extensionsRequired?.includes(n))) throw new TypeError('This file needs a feature this tool does not know: ' + lost.join(', '));
  if (lost.length) notes.push('Left out features this tool does not know: ' + lost.join(', ') + '.');
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
  const io = new WebIO().setLogger(new Logger(Logger.Verbosity.SILENT)).registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
  const doc = await io.readBinary(bytes); doc.setLogger(new Logger(Logger.Verbosity.SILENT));
  return {io, doc};
}

// The JSON part of a .glb file, after checking that it is one.
export function header(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 20 || v.getUint32(0, true) !== 0x46546c67 || v.getUint32(4, true) !== 2 || v.getUint32(8, true) > bytes.length || v.getUint32(12, true) > bytes.length - 20) throw new TypeError('This is not a complete .glb file (glTF 2.0).');
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + v.getUint32(12, true))));
}

function weigh(bytes, doc) {
  const json = header(bytes), views = json.bufferViews || [], pictures = new Set((json.images || []).map(i => i.bufferView)), root = doc.getRoot();
  let images = 0, geometry = 0, memory = 0, triangles = 0, draws = 0;
  views.forEach((v, i) => { const n = Object.values(v.extensions || {}).find(e => e?.byteLength)?.byteLength ?? v.byteLength; if (pictures.has(i)) images += n; else geometry += n; });
  for (const t of root.listTextures()) { const [w, h] = t.getSize() || [0, 0]; memory += w * h * (t.getMimeType() === 'image/ktx2' ? 1 : 4) * 4 / 3; }
  for (const a of root.listAccessors()) memory += a.getByteLength();
  for (const n of root.listNodes()) for (const p of n.getMesh()?.listPrimitives() || []) { draws++; triangles += count(p); }
  return {bytes: bytes.length, geometry, images, rest: bytes.length - geometry - images, triangles, draws, memory: Math.round(memory)};
}
const count = p => { const n = (p.getIndices() || p.getAttribute('POSITION'))?.getCount() || 0, m = p.getMode(); return m === 4 ? n / 3 : m > 4 ? Math.max(0, n - 2) : 0; };

// What a file weighs, and where. `memory` is a graphics memory estimate, not a measurement.
export async function inspect(bytes) { const {doc} = await open(bytes, []); return weigh(bytes, doc); }

// pixels: the most screen pixels the object's longest side will ever cover (count device pixels, so double it for a sharp phone).
// drift: how many of those pixels a surface may move. texture: longest side in texels, or 0 to choose from pixels.
// pack: also compress geometry; the page that loads the file then needs a meshopt decoder.
// image: optional ({bytes, mime, width, height, longest, color}) => {bytes, mime} or null, to resize and re-encode textures.
export async function optimize(bytes, {pixels = 1000, drift = .5, texture = 0, pack = true, image = null} = {}) {
  if (!(pixels >= 16 && pixels <= 16384)) throw new RangeError('pixels must be from 16 to 16384');
  if (!(drift > 0 && drift <= 16)) throw new RangeError('drift must be above 0 and at most 16');
  const notes = [], {io, doc} = await open(bytes, notes), root = doc.getRoot(), before = weigh(bytes, doc);
  const scenes = root.listScenes(), longest = Math.max(0, ...scenes.map(s => { const {min, max} = getBounds(s); return Math.max(...max.map((v, i) => v - min[i])); }).filter(Number.isFinite));
  if (!longest) throw new TypeError('There is nothing visible in this file.');
  const allowed = longest / pixels * drift;

  await doc.transform(dedup({keepUniqueNames: true}), weld());
  let worst = 0, morphs = 0, finest = Infinity;
  for (const mesh of root.listMeshes()) {
    // One shape can be used at several sizes. The largest use decides.
    const scale = Math.max(0, ...mesh.listParents().filter(p => p.propertyType === 'Node').map(n => (n.getSkin() ? 1 : size3(n.getWorldMatrix())) * instanceScale(n)));
    if (!scale) continue;
    for (const p of mesh.listPrimitives()) {
      if (p.getMode() < 4) continue;
      if (p.listTargets().length) { morphs++; continue; }
      if (p.getMode() > 4) convertPrimitiveToTriangles(p);
      worst = Math.max(worst, thin(p, allowed / scale) * scale);
    }
    finest = Math.min(finest, allowed / scale / Math.max(...extent(mesh)));
  }
  if (morphs) notes.push(`${morphs} shape${morphs > 1 ? 's' : ''} that can change form kept every triangle.`);

  if (image) for (const t of root.listTextures()) {
    const data = t.getImage(), [width, height] = t.getSize() || [], mime = t.getMimeType(); if (!data || !width || mime === 'image/ktx2') continue;
    // An image usually wraps around an object, so about twice the pixels are needed.
    const limit = texture || Math.min(4096, 2 ** Math.ceil(Math.log2(pixels * 2))), color = !listTextureSlots(t).some(s => DATA.test(s));
    const made = await image({bytes: data, mime, width, height, longest: Math.min(limit, Math.max(width, height)), color});
    if (!made || (made.mime !== 'image/ktx2' && made.bytes.length >= data.length)) continue; // never swap for something heavier
    t.setImage(made.bytes).setMimeType(made.mime).setURI('');
    if (IMAGE_EXTENSIONS[made.mime]) doc.createExtension(IMAGE_EXTENSIONS[made.mime]).setRequired(true);
  }

  await doc.transform(prune({keepLeaves: true, keepAttributes: true, keepSolidTextures: true, keepExtras: true}));
  // Rounding positions must cost far less than the allowed movement.
  const bits = Math.max(12, Math.min(16, Math.ceil(Math.log2(4 / finest))));
  await doc.transform(quantize({quantizePosition: bits, quantizeNormal: 10, quantizeTexcoord: 14}), reorder({encoder: MeshoptEncoder, target: pack ? 'size' : 'performance'}));
  if (pack) doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE});
  else for (const e of root.listExtensionsUsed()) if (e.extensionName === 'EXT_meshopt_compression') e.dispose();
  const out = await io.writeBinary(doc), after = weigh(out, doc);
  if (out.length >= bytes.length) { notes.push('The file was already as light as this tool can make it, so it is unchanged.'); return {bytes, before, after: before, drift: 0, notes}; }
  return {bytes: out, before, after, drift: worst / longest * pixels, notes};
}

function instanceScale(node) { const s = node.getExtension('EXT_mesh_gpu_instancing')?.getAttribute('SCALE'); if (!s) return 1; let m = 0; for (let i = 0, v = []; i < s.getCount(); i++) m = Math.max(m, ...s.getElement(i, v).map(Math.abs)); return m; }
function extent(mesh) { const lo = [Infinity, Infinity, Infinity], hi = lo.map(v => -v); for (const p of mesh.listPrimitives()) { const a = p.getAttribute('POSITION'); if (!a) continue; const l = a.getMinNormalized([]), h = a.getMaxNormalized([]); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], l[i]); hi[i] = Math.max(hi[i], h[i]); } } return hi.map((v, i) => v - lo[i]); }

// Drop triangles from one shape while its surface stays within `limit`. Returns the simplifier's own error estimate.
// Shading direction, texture position and vertex color count as differences too, so highlights and patterns hold.
function thin(p, limit) {
  const read = a => { const n = a.getElementSize(), out = new Float32Array(a.getCount() * n); for (let i = 0, v = []; i < a.getCount(); i++) { a.getElement(i, v); for (let k = 0; k < n; k++) out[i * n + k] = v[k]; } return out; };
  const position = p.getAttribute('POSITION'), old = p.getIndices(); if (!position || !old || old.getCount() < 6) return 0;
  const extras = [['NORMAL', .5], ['TEXCOORD_0', 1], ['COLOR_0', 1]].map(([n, w]) => [p.getAttribute(n), w]).filter(([a]) => a).map(([a, w]) => ({data: read(a), n: a.getElementSize(), w}));
  const stride = extras.reduce((s, e) => s + e.n, 0), total = position.getCount(), mixed = new Float32Array(total * Math.max(1, stride)); let at = 0;
  for (const e of extras) { for (let i = 0; i < total; i++) for (let k = 0; k < e.n; k++) mixed[i * stride + at + k] = e.data[i * e.n + k]; at += e.n; }
  const index = new Uint32Array(old.getArray()), points = read(position), flags = ['ErrorAbsolute'];
  const [next, error] = stride ? MeshoptSimplifier.simplifyWithAttributes(index, points, 3, mixed, stride, extras.flatMap(e => Array(e.n).fill(e.w)), null, 0, limit, flags) : MeshoptSimplifier.simplify(index, points, 3, 0, limit, flags);
  if (!next.length || next.length >= index.length) return 0; // a part never disappears
  p.setIndices(old.clone().setArray(next)); if (!old.listParents().some(o => o.propertyType === 'Primitive')) old.dispose();
  compactPrimitive(p);
  return error;
}

// The camera distance at which a version made for `pixels` may take over from a heavier one.
// longest: the object's longest side in scene units. fov: vertical, in degrees. screen: canvas height in device pixels.
export const swapDistance = (longest, pixels, fov, screen) => longest * screen / (2 * Math.tan(fov * Math.PI / 360) * pixels);

// Texture step for browsers: resize, then WebP. Some browsers cannot write WebP; the original format is kept there.
export async function canvasImage({bytes, mime, width, height, longest, color}) {
  const k = Math.min(1, longest / Math.max(width, height)), w = Math.max(1, Math.round(width * k)), h = Math.max(1, Math.round(height * k));
  const bitmap = await createImageBitmap(new Blob([bytes], {type: mime}), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
  const canvas = new OffscreenCanvas(w, h), g = canvas.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bitmap, 0, 0, w, h); bitmap.close();
  let blob = await canvas.convertToBlob({type: 'image/webp', quality: color ? .82 : .95});
  if (blob.type !== 'image/webp') blob = await canvas.convertToBlob({type: mime === 'image/jpeg' ? mime : 'image/png', quality: .9});
  return {bytes: new Uint8Array(await blob.arrayBuffer()), mime: blob.type};
}
