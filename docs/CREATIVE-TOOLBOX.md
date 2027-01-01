# The creative toolbox

Praxis 1.7 comes with working samples, not just advice about them. There are 40 cataloged samples and templates here. BEACON ISLAND and ORION were added after 1.7.0, so the 1.7.0 downloads hold the other 38. Each is a page you can open, a piece of source you can read, and usually a module you can reuse.

They exist to raise the ceiling. An assistant that can only describe a doorway into another world will probably give you a gradient. One that has read a working doorway can build yours.

**On this page:** [Complete websites](#complete-websites) · [Places and atmosphere](#places-and-atmosphere) · [Objects and materials](#objects-and-materials) · [Physics and walkable spaces](#physics-and-walkable-spaces) · [Typography](#typography) · [Motion and interaction](#motion-and-interaction) · [Sound](#sound) · [Interface parts](#interface-parts) · [Single-file studies](#single-file-studies) · [Reusing the code](#reusing-the-code) · [Limits](#limits)

## Open one

You need Python 3 and a copy of the 1.7 repository. Run this from its top folder:

```bash
python catalog/examples/start.py            # list everything
python catalog/examples/start.py doorway    # open one by part of its name
```

Your browser opens the page. Only your computer can reach it. Press Ctrl+C to stop. On some systems the command is `python3`.

**Seeing a blank page?** You probably opened the HTML file directly. Browsers block code modules loaded from disk, so most samples need the command above.

Everything runs offline. Libraries, fonts and data are included. In an installed plugin the samples are inside the package, but where they land depends on the app, so ask your assistant to find and open one.

## Let your assistant choose

You don't have to pick from this page. When you ask for an interface, the assistant can search the catalog and may get up to two matching samples back, each with the command that opens it. To steer it:

> Use Praxis. Look at the DOORWAY sample for the transition technique, but make it fit our brand. No snow.

> Use Praxis. No 3D. Find me something quiet for a long article.

If the lookup misses something you can see on this page, name it. The search matches words. It does not have taste.

## Complete websites

Five whole pages with real structure, copy, states and phone layouts. Change the words, colors and data and you have a starting point. Forms, tickets and bookings are samples and are not connected to anything.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/adit.webp" alt="Red winding tower over a mine shaft, with the words Go down and listen" width="240" /> | **[ADIT](../catalog/examples/template-adit-descent/)**<br />`template-adit-descent` | An immersive 3D site where scrolling goes down a mine, while times, prices and access stay ordinary readable text. | `journey.mjs` turns scrolling into camera movement. `light.mjs` lights any round room. |
| <img src="assets/samples/loudfield.webp" alt="Festival page with enormous green lettering on pink and orange" width="240" /> | **[LOUDFIELD](../catalog/examples/template-loudfield-festival/)**<br />`template-loudfield-festival` | A festival with a line-up, a timetable on one clock, and a personal plan that spots clashes. | Three colors per day recolor the whole page. Edit the lists in the HTML. |
| <img src="assets/samples/tidehouse.webp" alt="Restaurant page with a large drawn mackerel under red lettering" width="240" /> | **[TIDEHOUSE](../catalog/examples/template-tidehouse-restaurant/)**<br />`template-tidehouse-restaurant` | A restaurant with a menu, diet filters, a booking form and hours that say whether the kitchen is open now. | Five colors and two typefaces at the top of the stylesheet. |
| <img src="assets/samples/margin.webp" alt="Magazine article titled The lighthouse that walked" width="240" /> | **[MARGIN](../catalog/examples/template-margin-longread/)**<br />`template-margin-longread` | A long read with margin notes that open in place on a phone, and a figure driven by its own data table. | Suits a case study, annual report or museum story. |
| <img src="assets/samples/quay.webp" alt="Port dashboard with a timeline of ships above a table" width="240" /> | **[QUAY](../catalog/examples/template-quay-operations/)**<br />`template-quay-operations` | A calm operations screen: timeline, sortable table and detail panel, always showing the same selection. | The table is the only copy of the data, so replace its rows and the timeline follows. |

## Places and atmosphere

Whole environments made in code, with no image files behind them.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/doorway.webp" alt="Stone doorway in a snowy wood opening onto a green meadow" width="240" /> | **[DOORWAY](../catalog/examples/doorway-portal/)**<br />`doorway-portal` | A door in a snowy wood. Look through it into another world, then walk in. | `doorway.mjs` joins any two Three.js scenes. |
| <img src="assets/samples/seachange.webp" alt="Standing stones in a flowering meadow" width="240" /> | **[SEACHANGE](../catalog/examples/seachange-environment-transition/)**<br />`seachange-environment-transition` | A meadow becomes a sea bed, then a lava field, with the change spreading through the place itself. | `passage.mjs` blends two scenes, driven by one number. |
| <img src="assets/samples/cumulus.webp" alt="Mountain peaks above a sea of cloud" width="240" /> | **[CUMULUS](../catalog/examples/cumulus-volumetric-clouds/)**<br />`cumulus-volumetric-clouds` | Clouds with real thickness. Sink through them, or look up from the valley. | `clouds.mjs` works in your own lit scene. |
| <img src="assets/samples/nave.webp" alt="Colored light falling through tall windows into a dark hall" width="240" /> | **[NAVE](../catalog/examples/nave-light-shafts/)**<br />`nave-light-shafts` | Sunbeams you can see in the dusty air, colored by the glass they pass through. | `shafts.mjs` needs one shadow-casting light. |
| <img src="assets/samples/ascent.webp" alt="View over a coast from high in the atmosphere" width="240" /> | **[ASCENT](../catalog/examples/ascent-atmosphere/)**<br />`ascent-atmosphere` | One climb from 300 metres to space. Blue sky, sunset and the planet's edge come from the same calculation. | Heavy to start: it works out the sky on your graphics card first. |
| <img src="assets/samples/outbound.webp" alt="Spiral galaxy with a small marker reading Home" width="240" /> | **[OUTBOUND](../catalog/examples/outbound-star-flight/)**<br />`outbound-star-flight` | Scroll from the night sky out through 5,080 real stars to the whole galaxy, then come home. | `flight.mjs` is driven by one number, so a slider or timer can fly it too. |
| <img src="assets/samples/underwater.webp" alt="Sunbeams, kelp and a shoal of fish under water" width="240" /> | **[Underwater light](../catalog/examples/mengto-underwater/)**<br />`mengto-underwater` | Light falling through moving water onto kelp and a shoal of fish. | A lighting module by Meng To, shown in a Praxis scene. |
| <img src="assets/samples/landscape.webp" alt="Grassland and pale hills in morning light" width="240" /> | **[Landscape](../catalog/examples/mengto-landscape/)**<br />`mengto-landscape/accessible` | Meng To's grassland and mountains, adapted so it opens still and moves only when asked. | The untouched original is beside it: `start.py mengto-landscape`. |

## Objects and materials

Things you can turn, cut, take apart and save.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/filament.webp" alt="Yellow desk lamp beside sliders for its dimensions" width="240" /> | **[FILAMENT](../catalog/examples/filament-procedural-lamp/)**<br />`filament-procedural-lamp` | A desk lamp of 28 named parts, built from eight dimensions and a color. Change a number and it still fits together. | `lamp.mjs` has no page code. Saves as a `.glb` file. |
| <img src="assets/samples/beacon.webp" alt="Toy lighthouse, cottage and tugboat on a square block of sea beside the words Beacon Island" width="240" /> | **[BEACON ISLAND](../catalog/examples/beacon-island-diorama/)**<br />`beacon-island-diorama` | A landing-page hero with a toy island to turn, in day, sunset and night. It needs no WebGL and opens straight from disk. | `diorama.js` draws any small flat-colored scene on a 2D canvas. |
| <img src="assets/samples/trace.webp" alt="Picture of a blue vase beside the 3D version made from it" width="240" /> | **[TRACE](../catalog/examples/trace-reference-object/)**<br />`trace-reference-object` | Turns one picture of an object on a plain backdrop into an editable 3D object. | It tells you what it had to assume. A single picture cannot show the back. |
| <img src="assets/samples/glasswork.webp" alt="Glass ball bending a red and white cloth" width="240" /> | **[GLASSWORK](../catalog/examples/glasswork-refraction/)**<br />`glasswork-refraction` | Glass that bends what is behind it and focuses light inside its own shadow. | `glass.mjs`. Add your own closed shape. |
| <img src="assets/samples/meld.webp" alt="Smooth white sculpture made of joined shapes" width="240" /> | **[MELD](../catalog/examples/meld-distance-sculpture/)**<br />`meld-distance-sculpture` | Five simple shapes that flow into one sculpture, from sharp joints to fully melted. | `sculpt.mjs` sits in an ordinary Three.js scene. |
| <img src="assets/samples/carve.webp" alt="Cylinder cut open to show the parts inside" width="240" /> | **[CARVE](../catalog/examples/carve-boolean-solid/)**<br />`carve-boolean-solid` | Cuts a real solid, so there are true inner walls for light to fall on. | For looking at, not for manufacturing: the cut mesh is not guaranteed watertight. |
| <img src="assets/samples/wake.webp" alt="Glowing trail reflected in dark water" width="240" /> | **[WAKE](../catalog/examples/wake-particle-trails/)**<br />`wake-particle-trails` | Sparks, mist and ribbons that follow a moving object. | Three presets to adapt. |
| <img src="assets/samples/tare.webp" alt="Painted jar split between original and lighter version, with size bars" width="240" /> | **[TARE](../catalog/examples/tare-model-weight/)**<br />`tare-model-weight` | Makes a 3D file lighter for the size it is shown at. The sample jar goes from 9.57 MB to 399 KB. | Works as a page, a module and a command line. |

## Physics and walkable spaces

Weight, balance and room to move, using the Rapier physics engine.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/atrium.webp" alt="Visitors in a bright museum looking at a bronze knot" width="240" /> | **[ATRIUM](../catalog/examples/atrium-walkable-gallery/)**<br />`atrium-walkable-gallery` | A museum you can walk through, with visitors who find their own way round a closed door. | One floor plan in metres makes the picture, the walls and the walkable map. |
| <img src="assets/samples/heft.webp" alt="Letters spelling HEFT in steel, wood, rubber and ice on a tray" width="240" /> | **[HEFT](../catalog/examples/heft-rigid-bodies/)**<br />`heft-rigid-bodies` | Letters in steel, wood, rubber and ice to throw about. Then try it on the Moon. | `bodies.mjs` holds density, grip and bounce for each material. |
| <img src="assets/samples/tether.webp" alt="Hanging mobile of red, yellow and blue shapes" width="240" /> | **[TETHER](../catalog/examples/tether-balanced-mobile/)**<br />`tether-balanced-mobile` | A hanging mobile that works out where each rod must hang to balance. Cut a cord and see. | Balance is calculated, not posed. |

## Typography

Real text throughout: it stays selectable and readable.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/monolith.webp" alt="Huge solid letters reading STAND UP on red sand" width="240" /> | **[MONOLITH](../catalog/examples/monolith-lettering/)**<br />`monolith-lettering` | Your words as giant solid letters on open ground, throwing long shadows. | `lettering.mjs` adds them to any Three.js scene. |
| <img src="assets/samples/cadence.webp" alt="Pink page with the headline Every letter knows when to come in" width="240" /> | **[CADENCE](../catalog/examples/cadence-text-motion/)**<br />`cadence-text-motion` | Text that arrives by letter, word or line, and can turn back halfway. | `cadence.mjs`, no dependencies. |
| <img src="assets/samples/elastic.webp" alt="Orange page filled edge to edge by three lines of black type" width="240" /> | **[ELASTIC](../catalog/examples/elastic-variable-type/)**<br />`elastic-variable-type` | Headlines that always fill the line. Point at a letter and its neighbors make room. | Needs a variable font. One is included. |
| <img src="assets/samples/slipstream.webp" alt="Article text parting around a large red ampersand" width="240" /> | **[SLIPSTREAM](../catalog/examples/slipstream-text-flow/)**<br />`slipstream-text-flow` | Article columns that part around a shape you can drag. | `flow.mjs` follows the outline of anything you draw. |
| <img src="assets/samples/folio.webp" alt="Quiet article page titled The width of a comfortable sentence" width="240" /> | **[FOLIO](../catalog/examples/folio-editorial/)**<br />`folio-editorial` | A quiet article, properly set, with no JavaScript at all. | Two variables control the line length and vertical rhythm. |

## Motion and interaction

How things move when people change their minds, which they do.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/overture.webp" alt="Courtyard with pink walls, a tree and striped sunlight" width="240" /> | **[OVERTURE](../catalog/examples/overture-timeline-scene/)**<br />`overture-timeline-scene` | A building over one day. Camera, light and words share one timeline. | Scrolling, a slider or buttons can all drive it. |
| <img src="assets/samples/hawser.webp" alt="Harbour chart with a sheet listing arrivals" width="240" /> | **[HAWSER](../catalog/examples/hawser-gesture-sheet/)**<br />`hawser-gesture-sheet` | Drag, throw, swipe away and hold to confirm, on a harbour chart. | Uses `gesture.mjs` and `spring.mjs` from `shared-motion`. |
| <img src="assets/samples/relay.webp" alt="Grid of illustrated moths" width="240" /> | **[RELAY](../catalog/examples/relay-shared-continuity/)**<br />`relay-shared-continuity` | A picture that grows from its tile and returns to it, even when you interrupt it. | Uses `layout.mjs` from `shared-motion`. |
| <img src="assets/samples/reversal.webp" alt="Graphs of panels being closed while still opening" width="240" /> | **[REVERSAL](../catalog/examples/reversal-interruption-bench/)**<br />`reversal-interruption-bench` | A test bench that records why some animations jump when interrupted. | Point `measure.mjs` at your own animation. |

## Sound

Nothing plays until someone asks for it.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/tidebell.webp" alt="Standing stones in still water at dawn" width="240" /> | **[TIDEBELL](../catalog/examples/tidebell-generative-soundscape/)**<br />`tidebell-generative-soundscape` | Standing stones that play generated music, each lit on the note it rings. | Built with Tone.js. |
| <img src="assets/samples/pressing.webp" alt="Page that prints a song as a spiral, beside its controls" width="240" /> | **[PRESSING](../catalog/examples/pressing-audio-print/)**<br />`pressing-audio-print` | Prints a song as a spiral you can save. Your files and microphone stay on the device. | `listen.mjs` turns sound into steady numbers for any picture. |
| <img src="assets/samples/detent.webp" alt="Black and white kitchen timer on yellow" width="240" /> | **[DETENT](../catalog/examples/detent-interface-sounds/)**<br />`detent-interface-sounds` | Interface sounds with manners, on a kitchen timer that clicks. | `ui-sound.mjs`: six meanings, three voices, no sound files. |

## Interface parts

Real controls that work with a keyboard, a finger or a mouse.

| | Sample | What it does | To reuse it |
| --- | --- | --- | --- |
| <img src="assets/samples/tactile.webp" alt="Lever, rotary knob, stop button and key caps" width="240" /> | **[TACTILE](../catalog/examples/components-tactile-controls/)**<br />`components-tactile-controls` | Eight controls that feel like objects, from a lever switch to a guarded stop button. | Copy one numbered block of CSS and its markup. |
| <img src="assets/samples/working-parts.webp" alt="Before and after slider beside a list that can be reordered" width="240" /> | **[WORKING PARTS](../catalog/examples/components-working-parts/)**<br />`components-working-parts` | Before-and-after slider, hold to confirm, undo notices, reorder, command search and a billing switch. | Six functions, no dependencies. |
| <img src="assets/samples/orion.webp" alt="Dark hooded head with glowing blue eyes inside a ring, beside a chat" width="240" /> | **[ORION](../catalog/examples/orion-living-face/)**<br />`orion-living-face` | A living face for an assistant. He looks at you, listens, thinks, reads, talks, waits for your permission and sleeps. | `face.js` has no page code: choose a mood, a direction and a loudness. |

## Single-file studies

Fifteen more pages, each one HTML file with nothing beside it. They came earlier in 1.7 and cover narrower ideas. Open them the same way.

| Name | What it shows |
| --- | --- |
| `lumen-product-showcase` | A cinematic product page for an invented lamp |
| `offset-creative-portfolio` | A loud, print-like studio portfolio |
| `solstice-field-experience` | Three scroll-linked chapters sharing one particle world |
| `noctiluca-observatory` | A layered night landscape in SVG |
| `section-geometric-cutaway` | A bearing sliced open, drawn without WebGL |
| `prism-optical-matter`, `mercury-liquid-surface`, `vesper-living-atmosphere` | Optical glass, liquid metal and drifting atmosphere as shaders |
| `forma-geometry-of-light`, `nebula-order-within-chaos`, `undertow-current-field` | Solid 3D form, particle sculpture and a flowing current |
| `aurora-kinetic-typography`, `aurora-native` | Moving color inside live text, with and without WebGL |
| `expressive-interactions`, `p1-interactions` | Small interaction studies: text effects, reveals and buttons |

## Reusing the code

1. **Start with the sample's README.** It names the reusable module, what to pass in and what it can't do.
2. **Copy the module and its shared folder.** Many samples lean on one of these:

   | Shared folder | Holds |
   | --- | --- |
   | [`shared-three-r182`](../catalog/examples/shared-three-r182/) | Three.js r182 |
   | [`shared-motion`](../catalog/examples/shared-motion/) | Springs, gestures, layout changes, timelines and measuring |
   | [`shared-type`](../catalog/examples/shared-type/) | Three open variable fonts |
   | [`shared-nature-kit`](../catalog/examples/shared-nature-kit/) | Ground, rock, trees, grass and sky, made from numbers |
   | [`shared-object-kit`](../catalog/examples/shared-object-kit/) | Turned, swept and cut solids, and saving as `.glb` |
   | [`shared-volume-pass`](../catalog/examples/shared-volume-pass/) | Fog, cloud and dust in a normal scene |
   | [`shared-rapier-0-21`](../catalog/examples/shared-rapier-0-21/) | The Rapier physics engine, with stepping and dragging helpers |
   | [`shared-drei-vanilla`](../catalog/examples/shared-drei-vanilla/) | The portal material DOORWAY uses |

3. **Keep the license files.** Original Praxis code is Apache-2.0. Bundled libraries and fonts keep their own terms, in files beside them. The [third-party notices](../THIRD_PARTY_NOTICES.md#bundled-sample-libraries-and-fonts) list them all.
4. **Change the look.** The samples show technique. If your site looks like the sample, the job is half done.

## Limits

- **Tested** automatically in Chromium and Firefox. The owner also tried many of them by hand on a Windows PC and a phone.
- **Not tested** in Safari, with screen readers, or on most real graphics cards.
- **Some are heavy.** ASCENT and CUMULUS ask the most of a graphics card. Try them on your slowest target device before you commit.
- **Reduced motion** is respected by the Praxis samples that move on their own. Check it again once you have changed the code. Meng To's untouched landscape does not ask first, which is why the adapted copy exists.
- **These are samples.** Text, prices, ships, moths and restaurants are invented. Nothing is connected to a live service.

How each was made, checked and licensed is recorded in the [toolbox research notes](../research/v17-creative-toolbox/).
