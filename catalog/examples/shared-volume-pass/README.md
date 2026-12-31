# Shared volume pass

`volume.mjs` draws fog, cloud, dust or any other see-through volume into an ordinary Three.js scene. You write the walk through the volume; it handles scene depth, reduced-size drawing, clean enlargement and refining when the view is still. Set `scale` at any time to trade sharpness for speed. Used by `cumulus-volumetric-clouds` and `nave-light-shafts`. Original Praxis code; needs only `shared-three-r182`.
