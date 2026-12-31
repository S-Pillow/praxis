// Standing three-dimensional letters for an existing Three.js scene. Original Praxis code.
import * as T from 'three';
import {Font} from './lib/FontLoader.js';

const ease = t => 1 - (1 - t) ** 4;
/** Loads an outline file made by lib/convert.py, or any Three.js typeface.json you have the rights to use. */
export async function loadFont(url) { const r = await fetch(url); if (!r.ok) throw new Error('Font outline not found: ' + r.status); return new Font(await r.json()); }

/**
 * One mesh per letter, standing on y = 0, centered on x = 0, facing +z. Letter height is `size` world units.
 * `face` and `side` are separate materials, so the depth can carry its own color.
 */
export function createLettering(font, {size = 3, depth = 1.1, bevel = .035, tracking = .02, face = new T.MeshStandardMaterial({color: 0xffffff}), side = face} = {}) {
  const group = new T.Group(), cache = new Map(), scale = size * font.data.resolution / font.data.capHeight;
  let letters = [], width = 0, shown = 1;
  const solid = char => { if (!cache.has(char)) { const g = new T.ExtrudeGeometry(font.generateShapes(char, scale), {depth, curveSegments: 10, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3}); g.translate(0, 0, -depth / 2); cache.set(char, g); } return cache.get(char); };
  const has = char => char in font.data.glyphs;
  function rise(p) {
    shown = Math.min(1, Math.max(0, p)); const n = letters.length, share = n > 1 ? .55 : 1, tall = size * 1.35 + bevel; // each letter takes `share` of the whole
    letters.forEach((m, i) => { const t = ease(Math.min(1, Math.max(0, (shown - (n > 1 ? i / (n - 1) : 0) * (1 - share)) / share))); m.position.y = -tall * (1 - t); m.rotation.x = -.35 * (1 - t); m.visible = t > 0; });
  }
  return {
    group, get width() { return width; }, get progress() { return shown; },
    /** Returns the characters it could not draw. */
    setText(text) {
      letters.forEach(m => group.remove(m)); letters = []; let x = 0; const unit = scale / font.data.resolution, missing = [];
      for (const char of text) { if (!has(char)) { missing.push(char); continue; } if (font.data.glyphs[char].o) { const m = new T.Mesh(solid(char), [face, side]); m.position.x = x; m.castShadow = m.receiveShadow = true; letters.push(m); group.add(m); } x += font.data.glyphs[char].ha * unit + tracking * size; }
      width = Math.max(0, x - tracking * size); group.position.x = -width / 2; rise(shown); return missing;
    },
    /** 0 is fully underground, 1 is standing. Reversible; letters follow one another. */
    rise,
    dispose() { group.clear(); letters = []; for (const g of cache.values()) g.dispose(); cache.clear(); new Set([face, side]).forEach(m => m.dispose()); },
  };
}
