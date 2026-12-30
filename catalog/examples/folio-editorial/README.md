# FOLIO: a quiet page, properly set

A restrained article page with no JavaScript and no effects. It shows what careful setting looks like: a measured line length, one line grid for everything, optical sizes, a three-line initial, side notes, a hanging quotation mark, balanced titles, old-style figures in sentences and tabular figures in the table.

**Open:** `index.html` works directly from disk. Keep the sibling `shared-type` folder or change the font.

**Adapt:** the variables at the top of the style block control everything. Change `--line` and the vertical rhythm follows; change `--measure` for the line length. Tick "Show the line grid" to check your own content. The shared grid is exact on the wide layout; on narrow screens the larger lead and quotation use fractions of a line. Notes move from the margin into the text on narrow screens. A print style is included.

**Limits:** `initial-letter`, `text-wrap: pretty` and `hanging-punctuation` are not supported by every browser. The initial has a float fallback, the quotation mark hangs by indent, and the others are skipped harmlessly. The figures in the table were counted from this essay in Chromium; replace them with your own content. The visible checkbox is a demonstration aid; remove it in real use.

**Sources:** original Praxis text and code. Literata is under the SIL Open Font License; see `../shared-type`.
