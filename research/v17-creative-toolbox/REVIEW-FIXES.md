# Fixes from the 30 December toolbox review

The owner's review of `de86d33` was checked by reproducing each finding, then these were fixed.

- `start.py` opens a sample's own page before its extra pages, so `mengto-landscape` reaches the original again.
- ASCENT, CARVE, CUMULUS, DOORWAY, FILAMENT, GLASSWORK, NAVE, SEACHANGE and WAKE: a finger dragged up or down on the picture now turns or steers it. Before, `touch-action: pan-y` gave that movement to page scrolling and cancelled the drag. The canvas now uses `pinch-zoom`, so two fingers still zoom. Controls beside or below the picture leave room to scroll, which the test measures.
- The same samples except WAKE measured drags with `movementX`, which Firefox left at zero for touch input in a WebDriver run. They now use the finger's position.
- CARVE and WAKE leave Ctrl, Alt and Meta arrow keys to the browser. If WebGL is refused when they are mounted again, they say so instead of throwing.
- CARVE hid its still diagram with a property that SVG elements ignore, so the diagram stayed behind the picture. It is now really hidden.
- The underwater page asks for WebGL2 and floating-point color rendering before it tries.

Checked in Chromium with software rendering, and by touch drags in Firefox 162 through WebDriver. Not checked on a physical phone or in Safari.

TARE, TRACE and MELD also measure some drags with `movementX`; they were outside this change.
