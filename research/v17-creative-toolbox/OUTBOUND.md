# OUTBOUND: a star flight as a reusable sample

Date: 2026-12-30. Sample: `catalog/examples/outbound-star-flight/`. Tests: `tests/creative-toolbox/outbound.test.mjs`, `outbound-browser.test.mjs`.

## Why

A blind build with Praxis made a planetarium website. Its best part was a flight from the night sky, out through the stars, to the whole galaxy. This sample is that flight without the planetarium: no town, horizon, shows or tickets.

## The method

Stars start on a sphere around the camera. While the camera is exactly at the center, they slide out to their real distances, which cannot be seen from there. When the camera moves, the pattern has depth. One number from 0 to 4 drives everything, so scrolling, a slider or a timer can all fly it, forward or backward. The way out is exponential: each stretch of scrolling multiplies the distance.

## Star data and terms

| Source | Terms found | Decision |
|---|---|---|
| Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991), served by NASA's HEASARC | data.gov lists the HEASARC table as a US government work with public access. The catalog has no formal license text of its own. | Used: position, magnitude, B-V color, spectral type |
| npm `@johnmorrisdotca/hoshi-stars` 1.7.0, a packed copy of that table | MIT. Its notice says the catalog's own documentation calls it public domain. | Used as the file we read; license kept beside the sample |
| Parallaxes in that package (Yale parallax catalog) | Terms depend on the origin | Not used |
| ESA Hipparcos and Tycho | CC BY-NC 3.0 IGO: no commercial use without permission | Not used |
| HYG database | Share-alike | Not used |

`outbound/make-stars.mjs` rebuilds `stars.mjs` from the npm package. It keeps every star in that file, to magnitude 6.0: 5,080 stars in 10 bytes each.

## Distances

Rounded, for the eight named stars of Orion:

| Star | Light-years | From |
|---|---|---|
| Betelgeuse | 550 | Joyce et al. 2020 (168 pc). Other work puts it nearer 700. |
| Rigel | 860 | de Almeida et al. 2022 (0.26 kpc; their other model gives 0.42 kpc) |
| Alnilam | 1,250 | Oplištilová et al. 2025, arXiv 2507.02276 (384 ± 8 pc). Older sources say about 2,000. |
| Alnitak, Mintaka | 1,260, 1,200 | Encyclopedia summaries; not traced to a paper here |
| Bellatrix, Saiph, Meissa | 250, 650, 1,100 | Encyclopedia summaries; not traced to a paper here |

All other distances are estimates: the usual true brightness for that spectral type against how bright the star looks. Against published distances the median error was a factor of 1.33, and a few stars were three to four times out. Thirteen carbon and similar stars have no usual value and are set at 800 light-years. These numbers place dots; the page never prints them.

## Checked

- The bright stars used in the original site agree with the catalog within 0.04 degrees.
- Chromium and Firefox 162 with software drawing. Not a real graphics card, a real phone, Safari or a screen reader.
