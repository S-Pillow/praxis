# ELASTIC: type that shares its width

Headlines that always fill their container exactly. Point at a letter and it grows wide and heavy while its neighbors give up precisely that much space. Also a menu that goes bold without moving.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/elastic-variable-type/index.html`. Opening the file directly will not work.

**Reuse:** `elastic.mjs` has no page code and no dependencies. It needs a loaded variable font with width and weight axes; the bundled one is `../shared-type/anybody.woff2`.

- `elasticLine(el, {thin, full, rest, reach, swell})` fits one line to its container and returns `attend(0..1)`, `attend(null)` to let go, and `destroy`. It measures every letter at 13 settings once, then solves for the widths, so moving the pointer needs no measuring.
- `steadyWeight(el)` finds the narrower width at which the bold is as long as the regular and stores it in `--steady-width` and `--steady-weight` for use in a hover rule.

**Input:** pointer, touch, or the slider for keyboard use. With reduced motion, the type does not follow a passing pointer; pressing and the slider still work, without easing.

**Limits:** one line of plain text per element; kerning is off, because the letters are placed separately. Very short lines become very tall. The real text stays available to screen readers. Not meant for body text.

**Sources:** original Praxis code. Anybody is under the SIL Open Font License; see `../shared-type`.
