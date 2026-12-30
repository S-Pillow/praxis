// Invented moths, drawn from a few numbers each. No image files.
const M = (id, name, family, span, note, plate, wing, band, spot, shape) => ({id, name, family, span, note, plate, wing, band, spot, shape});
// shape: [forewing reach, forewing lift, hindwing reach, tail length, bands, eyespot size]
export const MOTHS = [
  M('lantern', 'Lantern Emperor', 'Emperors', 148, 'Flies for one week in late April and never feeds. The pale rings show only when it is startled, which is most of the time.', '#c9563c', '#f0d9a8', '#7a2e22', '#1f2a33', [168, 96, 118, 0, 3, 17]),
  M('sexton', 'Sexton', 'Tigers', 61, 'Found on churchyard walls until the lights went in. Walks further than it flies.', '#e3b23c', '#2b2a33', '#e9dcc0', '#c9563c', [138, 58, 104, 0, 5, 7]),
  M('meltwater', 'Meltwater Hawk', 'Hawks', 104, 'Hovers at the edge of streams on warm nights. You hear it before you see it.', '#2f6f73', '#a9cfc3', '#1d4347', '#f0d9a8', [182, 38, 84, 0, 4, 0]),
  M('comet', 'Paper Comet', 'Emperors', 171, 'The tails spin as it flies and draw a bat away from the body. Older ones have usually lost one.', '#3c4a7a', '#dfe6c3', '#8fa65a', '#c9563c', [156, 88, 104, 128, 2, 13]),
  M('brazier', 'Brazier', 'Tigers', 72, 'Winter food for owls that have not met one before. They do not try twice.', '#1f3a34', '#e8703a', '#1b1c22', '#f0d9a8', [140, 66, 114, 0, 6, 9]),
  M('tallow', 'Tallow Hawk', 'Hawks', 118, 'Comes to honeysuckle just after sunset and leaves before the dew.', '#8a5a78', '#ecd3c4', '#5a2f4c', '#2b2a33', [186, 30, 92, 0, 3, 5]),
  M('quarry', 'Quarry Tiger', 'Tigers', 55, 'Grey on grey stone. The collection has four, and three were caught by leaning on them.', '#a9b4ac', '#5c6670', '#d9ddd0', '#e3b23c', [132, 54, 100, 0, 7, 6]),
  M('vesper', 'Violet Regent', 'Emperors', 133, 'Emerges in the last hour of light, always in the same week as the first frost.', '#d8c6a0', '#6a4b86', '#d9a5b8', '#f4ead0', [164, 104, 126, 0, 4, 21]),
  M('needle', 'Needle Hawk', 'Hawks', 87, 'The fastest thing in the drawer. Drinks on the wing and never lands on the flower.', '#d98c6a', '#33475c', '#f0d9a8', '#c9563c', [190, 18, 74, 0, 2, 0]),
];
export const FAMILIES = ['All', 'Emperors', 'Hawks', 'Tigers'];
/** SVG text for one moth. `key` must be unique on the page, because the wing markings use clip paths. */
export function drawMoth({plate, wing, band, spot, shape: [reach, lift, hind, tail, bands, eye]}, key) {
  const fore = `M0 -34C${reach * .3} ${-lift - 52} ${reach * .8} ${-lift - 46} ${reach} ${-lift - 6}C${reach * .94} ${-lift * .3} ${reach * .7} ${14} ${reach * .44} ${24}C${reach * .2} 24 0 20 0 6Z`;
  const back = `M0 0C${hind * .5} -8 ${hind} 14 ${hind * .96} 58C${hind * .86} 104 ${hind * .5} 112 ${hind * .36 + tail * .12} ${104 + tail}C${hind * .3} ${108 + tail * .7} ${hind * .12} 74 0 44Z`;
  const rings = (n, size, from, x, y) => Array.from({length: n}, (_, i) => `<ellipse cx="${x}" cy="${y}" rx="${size * (from + i * (1 - from) / n)}" ry="${size * .74 * (from + i * (1 - from) / n)}" stroke-width="${(i % 2 ? 2.5 : 7)}"/>`).join('');
  const iris = (x, y, r) => r ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${band}"/><circle cx="${x}" cy="${y}" r="${r * .72}" fill="${spot}"/><circle cx="${x - r * .16}" cy="${y - r * .16}" r="${r * .24}" fill="${wing}"/>` : '';
  const side = `<g clip-path="url(#h${key})"><path d="${back}" fill="${wing}"/><g fill="none" stroke="${band}" opacity=".9">${rings(bands, hind * 1.12, .55, 0, 20)}</g>${iris(hind * .55, 52, eye * .8)}</g><g clip-path="url(#f${key})"><path d="${fore}" fill="${wing}"/><g fill="none" stroke="${band}">${rings(bands, reach * 1.08, .42, 0, -20)}</g><path d="M0 -34C${reach * .3} ${-lift - 52} ${reach * .8} ${-lift - 46} ${reach} ${-lift - 6}" fill="none" stroke="${band}" stroke-width="13"/>${iris(reach * .56, -lift * .5 - 10, eye)}</g>`;
  return `<svg viewBox="0 0 440 440" aria-hidden="true"><defs><clipPath id="f${key}"><path d="${fore}"/></clipPath><clipPath id="h${key}"><path d="${back}"/></clipPath></defs><rect width="440" height="440" fill="${plate}"/><g transform="translate(220 ${222 - tail * .3})"><g>${side}</g><g transform="scale(-1 1)">${side}</g><g fill="none" stroke="${band}" stroke-width="3.5" stroke-linecap="round"><path d="M5-58C16-92 34-108 58-112M-5-58C-16-92-34-108-58-112"/></g><path d="M0-66C15-62 17-34 14-8 12 34 7 66 0 80-7 66-12 34-14-8-17-34-15-62 0-66Z" fill="${band}"/><g stroke="${wing}" stroke-width="3" opacity=".8"><path d="M-12 8H12M-11 22H11M-9 36H9M-7 50H7"/></g></g></svg>`;
}
