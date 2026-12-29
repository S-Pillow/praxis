# SECTION geometric cutaway

Original standalone Praxis HTML/CSS/Canvas 2D implementation, inspired by the clipping-plane concept inspected in three.js examples/webgl_clipping.html at 6b5476eac1df93b549aa3667671dbf80b0da71e1 (blob 1aa77acd14a1ff0c1eecf5cb33f98dd6a796e464, MIT license). No upstream code, dependencies, textures or private VESPER material copied. Original Praxis Apache-2.0 repository source.

The study clips procedural triangulated concentric spheres against a movable plane using polygon intersection. Analytic plane-sphere intersections form section disks. Orthographic camera controls and CPU depth sorting illustrate spatial inspection without WebGL. Limitations: painter sorting is an illustrative approximation, not depth-buffer rendering; no clipping shadows, arbitrary plane normals, imported meshes or CAD-grade solid boolean operations. No claim of actual browser behavior until verified. Static diagram and native keyboard controls included. No continuous animation.

Run: open catalog/examples/section-geometric-cutaway.html in a browser. Adapt radii, material colors, plane bounds and projection independently. Related creative intent: cutaway, inspect interior, section view, clipping plane, sliced geometry, layered solid, cross section, orthographic orbit. Distinct from VESPER's comparative image split.
