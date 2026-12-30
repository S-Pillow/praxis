# MONOLITH: letters that cast shadows

Your own words as huge solid letters on open ground. They rise from the sand one after another, and a low sun throws their shadows toward you. Sun height and direction, step back, walk around, sink and rise.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/monolith-lettering/index.html`. Opening the file directly will not work. Keep the sibling `shared-three-r182` and `shared-type` folders.

**Reuse:** `lettering.mjs` adds standing letters to an existing Three.js scene. `loadFont(url)`, then `createLettering(font, {size, depth, bevel, face, side})` gives `group`, `setText`, `rise(0..1)` and `dispose`. Front and sides are separate materials.

**Another typeface:** `lib/convert.py` turns a variable or static font into the outline file, joining overlapping strokes first; without that step solid letters get walls inside them. Check that the font license allows conversion.

**Motion:** the letters rise once on opening. With reduced motion they are already standing. Pressing the button halfway turns the movement around. Frames are drawn only when something changes.

**Limits:** needs WebGL2; a flat heading is shown without it. Plain Latin letters, figures and punctuation only, no kerning, one line. Shadows are hard-edged at a distance.

**Sources:** `lib/FontLoader.js` is the unmodified Three.js r182 file (MIT, notice in `../shared-three-r182`). `lib/anybody-black.typeface.json` is a fixed instance of Anybody, width 118 and weight 900, under the SIL Open Font License; keep `../shared-type/LICENSE-ANYBODY.txt` with it. The rest is original Praxis code.
