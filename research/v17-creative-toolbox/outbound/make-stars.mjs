// Writes catalog/examples/outbound-star-flight/stars.mjs.
// Usage: node make-stars.mjs <folder of the unpacked npm package @johnmorrisdotca/hoshi-stars@1.7.0> > stars.mjs
//
// Used from that package (MIT): position, visual magnitude, B-V color and spectral type of the 5,080 stars to magnitude 6.0.
// They come from the Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991), as served by NASA's HEASARC.
// Not used: the package's parallaxes, which come from other catalogs. No Hipparcos, Gaia or Tycho file is read (those are CC BY-NC).
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {STAR_ROWS} = await import(pathToFileURL(path.resolve(process.argv[2], 'dist/data/stars.js')));
const NAMED = {Betelgeuse: 2061, Rigel: 1713, Bellatrix: 1790, Saiph: 2004, Mintaka: 1852, Alnilam: 1903, Alnitak: 1948, Meissa: 1879, Sirius: 2491, Procyon: 2943, Aldebaran: 1457, Capella: 1708, Castor: 2891, Pollux: 2990, Polaris: 424, Schedar: 168, Caph: 21, Navi: 264, Ruchbah: 403, Segin: 542, Dubhe: 4301, Merak: 4295, Phecda: 4554, Megrez: 4660, Alioth: 4905, Mizar: 5054, Alkaid: 5191};
// Rounded published distances in light-years for the stars this sample labels. See ../OUTBOUND.md.
const PUBLISHED = {Betelgeuse: 550, Rigel: 860, Bellatrix: 250, Saiph: 650, Mintaka: 1200, Alnilam: 1250, Alnitak: 1260, Meissa: 1100};

// Everything else is placed by brightness: how bright a star of that spectral type usually is, against how bright it looks.
// absolute magnitude at subtype for classes V, III, I (approximate textbook values)
const K=[['O',5,-5.7,-6.3,-6.8],['O',9,-4.5,-5.6,-6.5],['B',0,-4,-5.1,-6.4],['B',2,-2.45,-3.9,-6.4],['B',5,-1.2,-2.2,-6.4],['B',8,-.25,-1.2,-6.6],['A',0,.65,0,-6.6],['A',5,1.95,.7,-6.8],['F',0,2.7,1.5,-6.7],['F',5,3.5,1.6,-6.6],['G',0,4.4,1,-6.3],['G',5,5.1,.9,-6],['K',0,5.9,.7,-5.9],['K',5,7.35,-.2,-5.8],['M',0,8.8,-.4,-5.6],['M',5,12.3,-.3,-5.6],['M',9,15,-.2,-5.6]];
function absolute(sp){const m=sp.match(/([OBAFGKM])(\d(?:\.\d)?)?/);if(!m)return null;const x='OBAFGKM'.indexOf(m[1])*10+ +(m[2]??5);const c=sp.split(/[+\/]/)[0].slice(m.index+1);
 const col=/III/.test(c)&&!/^[^I]*II?-III/.test(c)?'III':/Ia|Ib|(^|[^IV])I([^IV]|$)/.test(c)&&!/II/.test(c)?'I':/II/.test(c)?'II':/IV/.test(c)?'IV':/V/.test(c)?'V':'GKM'.includes(m[1])?'III':'V';
 const P=K.map(k=>['OBAFGKM'.indexOf(k[0])*10+k[1],...k.slice(2)]);let i=P.findIndex(p=>p[0]>=x);if(i<0)i=P.length-1;const a=P[Math.max(0,i-1)],b=P[i],t=b[0]===a[0]?0:Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));const v=j=>a[j]+(b[j]-a[j])*t;
 return {I:/Iab/.test(c)?v(3)+.5:/Ia/.test(c)?v(3)-.6:/Ib/.test(c)?v(3)+1.6:v(3),II:(v(2)+v(3)+1)/2,III:v(2),IV:(v(1)+v(2))/2,V:v(1)}[col]}


const rows = STAR_ROWS.trim().split('\n').map(r => r.split('|')), out = new DataView(new ArrayBuffer(rows.length * 10)), byStar = Object.fromEntries(Object.entries(NAMED).map(([n, hr]) => [hr, n])), index = {};
rows.forEach((f, i) => {
  const ra = f[4] / 864000 * 2 * Math.PI, dec = f[5] / 3600 * Math.PI / 180, mag = f[8] / 100, bv = f[9] === '' ? .6 : f[9] / 100, name = byStar[f[0]], usual = absolute(f[10]);
  const ly = PUBLISHED[name] ?? (usual === null ? 800 : 3.2616 * 10 ** ((mag - usual + 5) / 5));
  [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)].forEach((v, k) => out.setInt16(i * 10 + k * 2, Math.round(v * 32767), true));
  out.setUint8(i * 10 + 6, Math.round((mag + 2) * 25)); out.setInt8(i * 10 + 7, Math.max(-128, Math.min(127, Math.round(bv * 50)))); out.setUint16(i * 10 + 8, Math.max(4, Math.min(20000, Math.round(ly))), true);
  if (name) index[name] = i;
});
console.log(`// Made by research/v17-creative-toolbox/outbound/make-stars.mjs. Do not edit by hand.
// The ${rows.length.toLocaleString('en')} stars people can see without a telescope, brightest first: real position, brightness and color from the
// Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991), as served by NASA's HEASARC.
// Read from the npm package @johnmorrisdotca/hoshi-stars 1.7.0 (MIT, see LICENSE-HOSHI-STARS.txt).
// Distance is a rounded published figure for Orion's eight named stars and an ESTIMATE from brightness and
// spectral type for all others: half are within about a third of the true figure, and some are several times out.
const PACKED = '${Buffer.from(out.buffer).toString('base64')}';
export const NAMES = ${JSON.stringify(index)};
export const PUBLISHED = ${JSON.stringify(PUBLISHED)};

let table = null;
/** {count, dir: x, y, z toward each star (x to the March equinox, z to the north pole), mag, bv, ly} */
export function starTable() {
  if (table) return table;
  const raw = Uint8Array.from(atob(PACKED), c => c.charCodeAt(0)), view = new DataView(raw.buffer), count = raw.length / 10;
  table = {count, dir: new Float32Array(count * 3), mag: new Float32Array(count), bv: new Float32Array(count), ly: new Float32Array(count)};
  for (let i = 0; i < count; i++) {
    const v = [0, 2, 4].map(k => view.getInt16(i * 10 + k, true)), size = Math.hypot(...v); v.forEach((x, k) => { table.dir[i * 3 + k] = x / size; });
    table.mag[i] = raw[i * 10 + 6] / 25 - 2; table.bv[i] = view.getInt8(i * 10 + 7) / 50; table.ly[i] = view.getUint16(i * 10 + 8, true);
  }
  return table;
}`);
