# Shared motion code

Six small modules with no outside dependencies and no page code. `spring.mjs` and `layout.mjs` need `loop.mjs`; the rest stand alone.

| File | What it gives you |
|---|---|
| `spring.mjs` | A spring that can be redirected at any moment and keeps its speed. Solved exactly, so the path does not depend on the screen's refresh rate |
| `gesture.mjs` | Pointer tracking, speed at release, rubber-band edges, throwing to a stop, and the swipe-to-dismiss decision |
| `layout.mjs` | `Glide` moves items to new places after a layout change, `between` morphs one box into another without stretching, `lift` lets a removed item fade while others close the gap |
| `timeline.mjs` | Several values keyed over one time, readable forwards or backwards |
| `measure.mjs` | Records an element each frame and reports jumps, delay, overshoot and settling |
| `loop.mjs` | One animation loop that sleeps when nothing moves, the time of the frame on screen, and the live reduced-motion setting |

Used by `hawser-gesture-sheet`, `relay-shared-continuity`, `overture-timeline-scene` and `reversal-interruption-bench`.

**Reduced motion:** `calm()` reports the setting. `Glide` obeys it by itself. A `Spring` does not, so call `set` instead of `to`, as the samples do. Direct dragging stays on because the person is causing it.

**Source:** original Praxis code. The release rules in `gesture.mjs`, the removal pattern behind `lift` and the interruption test behind `measure.mjs` are adapted from [emilkowalski/skills](https://github.com/emilkowalski/skills) at 3ee2f065beba5b627beba0217d79d17b9c2a8423, MIT. Keep `LICENSE-EMIL.txt` with them.
