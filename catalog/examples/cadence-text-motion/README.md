# CADENCE: text motion kit

Text that arrives by letter, word or line, a paragraph that fills with color as it is scrolled, one word replacing another, rolling figures, and a sentence travelling along a curve. No framework.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/cadence-text-motion/index.html`. Opening the file directly will not work. Keep the sibling `shared-type` folder, or remove it and use your own font.

**Reuse:** `cadence.mjs` has no page code and no dependencies.

- `reveal(el, {effect, by, order, duration, stagger, easing})` returns `play`, `reverse`, `pause`, `seek(0..1)`, `progress` and `destroy`. Effects: rise (masked), focus (blur), fold, spread, type. Orders: start, end, center, scatter. Reversing halfway retraces the same path. Lines come from the real layout and are found again when the width changes.
- `readAlong(el, {waiting})` colors words with scroll position, both ways. `onScroll(el, fn)` gives any element a reversible 0 to 1.
- `swapper(el).to(word)` replaces a word while the line closes up around it. Calling it midway continues from what is on screen.
- `split(el, {letters})` is the shared base. It accepts plain text only and refuses nested markup, rather than losing it.

**Accessibility:** the real sentence stays in the page for screen readers; the moving pieces are a hidden copy. With reduced motion, reveals and swaps go straight to the result, the slider still works, and the curved sentence rests in full view. Unread words in the scrolling paragraph keep 4.9 to 1 contrast.

**Limits:** splitting by letter turns off kerning and ligatures; call `destroy()` when an entrance is over to get them back. Connected scripts such as Arabic are never split by letter. Search in page may find the hidden original rather than the moving copy.

**Sources:** `lib/number-flow.module.js` is number-flow 0.6.2 with esm-env 1.2.2 (both MIT), joined unmodified by `lib/build.sh`; used only for the rolling figures. Keep both LICENSE files. Everything else is original Praxis code.
