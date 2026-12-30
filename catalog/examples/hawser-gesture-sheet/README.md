# HAWSER: gestures that hold on

An invented harbour with four things to handle: a sheet with three resting places, a tide strip you can throw, boats you swipe away, and a button you hold to clear them all.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/hawser-gesture-sheet/index.html`. Opening the file directly will not work because browsers block modules from disk. Keep the sibling `shared-motion` folder.

**What to look for**

- Everything follows the pointer exactly while it is down, and takes over its speed when it lifts. Grab the sheet while it is still moving and it stops under your finger.
- The chart darkens and moves from the same number as the sheet, so they stay together when you change direction.
- A quick flick counts as well as a long drag, and flicking back cancels.
- When a boat leaves, the rest close the gap at once. Undo works at any moment.
- The hold button is decided by a timer; the fill only shows it.

**Keyboard and other input:** arrow keys, Home and End on the sheet handle and the tide strip, Escape to close the sheet, a Clear button on every boat, hold Space or Enter on the hold button. A click sent by assistive technology asks for a second activation instead of a hold.

**Reduced motion:** dragging still follows the pointer. Everything else goes straight to its place.

**Reuse:** the physics and gesture code is in `shared-motion`. `app.mjs` shows how to wire a sheet, a thrown strip and a swipe list to it.

**Sources:** original Praxis page and chart. The adapted release rules and their MIT notice are described in `shared-motion/README.md`. Harbour, boats and tide are invented; not for navigation.
