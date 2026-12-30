// Save a Three.js object as one .glb file (glTF 2.0). Original Praxis code.
//
// Keeps the part tree, names, positions, normals, vertex colors and basic metal/rough
// materials, so parts stay separate and movable elsewhere. Leaves out lights, cameras,
// textures, clear coat, instancing, skinning and animation. Hidden objects are skipped.
export function toGLB(root, {generator = 'Praxis object kit'} = {}) {
  const chunks = [], views = [], accessors = [], meshes = [], materials = [], nodes = [], known = new Map();
  let bytes = 0;
  const store = (array, target) => {
    const data = new Uint8Array(array.buffer, array.byteOffset, array.byteLength), pad = (4 - data.length % 4) % 4;
    views.push({buffer: 0, byteOffset: bytes, byteLength: data.length, target}); chunks.push(data, new Uint8Array(pad)); bytes += data.length + pad;
    return views.length - 1;
  };
  const once = (thing, make) => { if (!known.has(thing)) known.set(thing, make()); return known.get(thing); };
  const attribute = (a, box) => {
    const e = {bufferView: store(new Float32Array(a.array), 34962), componentType: 5126, count: a.count, type: 'VEC' + a.itemSize};
    if (box) { e.min = [0, 1, 2].map(k => Infinity); e.max = [0, 1, 2].map(k => -Infinity); const f = new Float32Array(a.array); f.forEach((v, i) => { const k = i % 3; e.min[k] = Math.min(e.min[k], v); e.max[k] = Math.max(e.max[k], v); }); }
    accessors.push(e); return accessors.length - 1;
  };
  const material = m => once(m, () => {
    if (!m.isMeshStandardMaterial) throw new TypeError('only standard and physical materials can be saved: ' + m.type);
    const e = {name: m.name || undefined, pbrMetallicRoughness: {baseColorFactor: [...m.color.toArray(), m.opacity], metallicFactor: m.metalness, roughnessFactor: m.roughness}};
    const glow = m.emissive.toArray().map(v => Math.min(1, v * m.emissiveIntensity)); if (glow.some(v => v > 0)) e.emissiveFactor = glow;
    if (m.transparent) e.alphaMode = 'BLEND'; if (m.side === 2) e.doubleSided = true;
    return materials.push(e) - 1;
  });
  const shape = g => once(g, () => {
    if (!g.index || !g.attributes.normal) throw new TypeError('geometry needs an index and normals');
    const attributes = {POSITION: attribute(g.attributes.position, true), NORMAL: attribute(g.attributes.normal)};
    if (g.attributes.color) attributes.COLOR_0 = attribute(g.attributes.color);
    accessors.push({bufferView: store(new Uint32Array(g.index.array), 34963), componentType: 5125, count: g.index.count, type: 'SCALAR'});
    return {attributes, indices: accessors.length - 1};
  });
  const visit = o => {
    if (!o.visible || o.isLight || o.isCamera) return null;
    if (o.isInstancedMesh || o.isSkinnedMesh) throw new TypeError('instanced and skinned meshes are not supported');
    const e = {name: o.name || undefined}, at = nodes.push(e) - 1;
    o.updateMatrix();
    if (o.position.lengthSq()) e.translation = o.position.toArray();
    if (Math.abs(o.quaternion.w) < 1) e.rotation = o.quaternion.clone().normalize().toArray();
    if (o.scale.x !== 1 || o.scale.y !== 1 || o.scale.z !== 1) e.scale = o.scale.toArray();
    if (o.isMesh) e.mesh = once(o.geometry.uuid + o.material.uuid, () => meshes.push({name: o.name || undefined, primitives: [{...shape(o.geometry), material: material(o.material)}]}) - 1);
    const children = o.children.map(visit).filter(i => i !== null); if (children.length) e.children = children;
    return at;
  };
  const top = visit(root);
  if (top === null || !meshes.length) throw new TypeError('nothing visible to save');
  const json = new TextEncoder().encode(JSON.stringify({asset: {version: '2.0', generator}, scene: 0, scenes: [{nodes: [top]}], nodes, meshes, materials, accessors, bufferViews: views, buffers: [{byteLength: bytes}]}));
  const jsonSize = Math.ceil(json.length / 4) * 4, out = new Uint8Array(12 + 8 + jsonSize + 8 + bytes), head = new DataView(out.buffer);
  [0x46546c67, 2, out.length, jsonSize, 0x4e4f534a].forEach((v, i) => head.setUint32(i * 4, v, true));
  out.fill(32, 20, 20 + jsonSize); out.set(json, 20);
  head.setUint32(20 + jsonSize, bytes, true); head.setUint32(24 + jsonSize, 0x004e4942, true);
  let at = 28 + jsonSize; for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}
