# RELAY: the same object, wherever it goes

A drawer of nine invented moths. Open one and its picture travels to the large view; close it half way and it turns round. Filter, sort and rearrange the drawer while things are still moving.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/relay-shared-continuity/index.html`. Opening the file directly will not work because browsers block modules from disk. Keep the sibling `shared-motion` folder.

**What to look for**

- Opening and closing are one number between 0 and 1, so any reversal carries on from the exact picture on screen. The picture is cropped and scaled, never stretched.
- The page answers again the instant you close, before the picture has landed. You can open a second moth while the first is still returning.
- Previous and Next slide in the direction you are going, and fast clicking goes straight to the last one asked for. Closing returns to the tile of the moth you ended on.
- The dark tab is a second copy of the row, uncovered where the choice is, so background and text change together.
- Tiles that leave fade where they stand while the rest close up. Tiles in hand push the others aside.

**Keyboard and other input:** every tile has a grip that takes arrow keys, Home and End, and announces the new position. In the large view: left, right, Escape, and Tab stays inside. Swipe the large picture on touch.

**Reduced motion:** the large view appears in place with a short fade, tiles go straight to their new places, and dragging still follows the pointer.

**Limits:** Previous and Next keep the order the drawer had when the view opened. The order is not saved.

**Reuse:** `Glide` and `between` in `shared-motion/layout.mjs` do the moving. `moths.mjs` draws the pictures from numbers and can be replaced by your own images, provided the tile and the large picture have the same proportions.

**Sources:** original Praxis page, moths and text. The pattern of taking a removed item out of the flow, the direction-aware steps and the clipped tab copy follow ideas in Emil Kowalski's MIT-licensed skills; see `shared-motion/README.md`.
