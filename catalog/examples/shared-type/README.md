# Shared typefaces

Three variable fonts used by the typography samples. Unmodified latin subset files from the Fontsource npm packages, renamed. Licensed under the SIL Open Font License 1.1; keep the matching LICENSE file with any copy. The license allows use and bundling, but not selling the font files on their own.

| File | Typeface | Axes | npm source |
|---|---|---|---|
| `anybody.woff2` | Anybody | width 50 to 150, weight 100 to 900 | `@fontsource-variable/anybody@6.0.1`, `files/anybody-latin-standard-normal.woff2` |
| `fraunces.woff2` | Fraunces | optical size 9 to 144, weight 100 to 900, SOFT, WONK | `@fontsource-variable/fraunces@6.0.2`, `files/fraunces-latin-full-normal.woff2` |
| `literata.woff2` | Literata | optical size 7 to 72, weight 200 to 900 | `@fontsource-variable/literata@6.0.2`, `files/literata-latin-opsz-normal.woff2` |
| `literata-italic.woff2` | Literata Italic | as above | same package, `files/literata-latin-opsz-italic.woff2` |

Link `fonts.css` to use them. Latin letters only: text in other scripts falls back to a system font. Literata has old-style and tabular figures and fractions, but no true small capitals.
