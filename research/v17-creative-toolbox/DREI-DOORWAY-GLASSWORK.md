# Drei Vanilla review, DOORWAY and GLASSWORK

2026-12-30. Source: pmndrs/drei-vanilla, pin 28978f680f9071e4f4794611781c19f46de48e35 (MIT). Catalog 5,527. Sample source commit b6291a500fccdc7aee4774b10d3a78db5141b454.

## Gaps found first

Searches for a portal between two scenes, a doorway into another world, glass that distorts the scenery behind it, and light patterns through glass returned unrelated guides, flat glass interface styles or underwater samples. Those two gaps set the scope.

## Rights and choices

| Part | Decision |
|---|---|
| MeshPortalMaterial and its soft edge | Used in DOORWAY, no source changes; notice kept |
| Caustics | Tried and set aside. It brightens the outline of the glass but does not move light to where it lands. GLASSWORK uses original Praxis light tracing |
| MeshTransmissionMaterial | Not used; includes borrowed sources, and Three.js already bends the view through glass |
| Soft shadows (PCSS), Splat | Not used; outside code whose terms were not cleared |
| Cloud | Not used; depends on a downloaded image |
| Trail, Sparkles | Not used; WAKE already covers them |

## Found while testing

- Stepping through the door changed the color of the distance, because one side was drawn straight to the screen and the other through a picture. Both now take the same route, and crossing changes no more than an ordinary step.
- With no bending, the light reaching the table matches the expected total within 3 percent and does not gather anywhere. With bending, the total never rises, so bright spots are light moved, not added.

## Sample starter

`python catalog/examples/start.py <part of a name>` opens any sample, is reachable only from the same computer, and sets the file types that some Windows PCs get wrong. It works from any folder, which avoids the missing-page error the owner met with the older instructions.

## Not established

Real graphics card speed, Firefox, Safari, physical phones or screen readers for these two samples. GitHub CI had not run when this was written.

## Owner feedback

30 December 2026: GLASSWORK was "really cool"; DOORWAY was less impressive but served its purpose. He did not say which computer or browser he used, so this is not a compatibility result.

## Next

Not chosen yet. Emil Kowalski motion work is already being worked on separately, as the owner confirmed on 30 December 2026; do not start it again here.
