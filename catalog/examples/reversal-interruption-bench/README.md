# REVERSAL: what happens when people change their mind

A bench that opens four panels, closes them part way, records every frame and draws the result. The panels travel the same distance and differ only in how the motion is built.

**Run:** from the repository root, `python -m http.server 8000`, then open `/catalog/examples/reversal-interruption-bench/index.html`. Opening the file directly will not work because browsers block modules from disk. Keep the sibling `shared-motion` folder.

**What it shows**

| Built with | Interrupted early |
|---|---|
| Keyframe animation | Jumps to fully open, then closes |
| Transition with a lock | Ignores the click and ends in the wrong state |
| Transition | No jump, but its speed flips in one frame |
| Spring | No jump, and it slows down before it comes back |

Interrupt late and the keyframe panel looks fine, because it is already almost open. That is why this fault survives ordinary testing.

**Use it on your own page:** `record(read)` in `shared-motion/measure.mjs` samples any number you can read from the page, and `analyse` reports jumps, how abrupt the turn was, overshoot and settling time. Read the value from `getComputedStyle`, not from your own state. `bench.run([0, 180])` in the console repeats a test.

**Limits:** it measures position in the browser it runs in. It does not judge taste, and a slow machine can miss frames; the bench says so and gives no verdict when a frame took longer than 90 ms.

**Reduced motion:** nothing moves until a button is pressed. The panels do move then, since the motion is the thing being tested, and the page says so first.

**Sources:** original Praxis code. The test itself follows Emil Kowalski's MIT-licensed interruption procedure; see `shared-motion/README.md`.
