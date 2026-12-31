# SLIPSTREAM: text that makes way

An article in columns that parts around a shape you can drag. The words run on both sides of an ampersand, letter or disc, following its real outline, and are set again on every movement.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/slipstream-text-flow/index.html`. Opening the file directly will not work. Keep the sibling `shared-type` folder, or use your own font.

**Reuse:** `flow.mjs` has no page code.

- `flow(el)` takes an element holding plain paragraphs. `draw(shape, {sides})` sets the text; `sides: 'one'` keeps each line on the wider side, which is easier to read. `destroy()` puts the paragraphs back.
- `silhouette(size, paint)` turns anything you can draw on a canvas, including an image you have rights to, into a shape. Give it `x` and `y`.
- `openings(shape, y, height, left, right)` is the geometry alone, usable with SVG or canvas text.

**When not to use it:** for one fixed shape at the edge of a column, CSS `shape-outside` with a float is simpler and needs no script. CSS cannot run text on both sides of a shape.

**Input:** drag, touch, or arrow keys (Shift for bigger steps). Drift is opt-in, pauses in a hidden tab and stops for a new reduced-motion setting. Without JavaScript the article is ordinary paragraphs.

**Limits:** plain text only: links and italics inside the paragraphs are lost in the visible copy. Text running on both sides is slower to read; use it for display, not long reading. The original paragraphs stay for screen readers, and the visible lines are hidden from them. No hyphenation.

**Sources:** `lib/pretext.module.js` is @chenglou/pretext 1.0.0 (MIT), joined unmodified by `lib/build.sh`. `LICENSE-PRETEXT.txt` also carries the Chromium, WebKit, ICU and Unicode notices; keep all of it. The page, article and `flow.mjs` are original.
