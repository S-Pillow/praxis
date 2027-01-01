"""Package qualification: real Git snapshots and extracted helper execution."""
from tests.current_catalog_contract import CURRENT_RECORDS
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile

from scripts import package_plugins as p

ROOT = Path(__file__).resolve().parents[1]
BASE_TREES = {
    'framework': '47451836524e4d33196568eb9986bc3ca926d9c0',
    'catalog': '0078d3edfe7d7a36011a46a98bc6a210816cd75b',
    'knowledge': 'cf31815244adf39a330c4cd349bfbc9ea7f9704d',
    'research': 'c08827a01f24455050fe699aa9b34e2e6663c9fd',
    'skills/specialists.json': 'd612f41ca025915060acba0aa34410288bdc01de',
    'docs/PRD.md': '36e7805c78d800e11220002d4e40002f66996a3c',
}
BASE_SKILLS = {
    'aipf-ui-ux': '77d8999f03a048acf16deb9d280a9ebb9e85b9b9',
    'architecture': '9438329597799f8262390727efe4b3ef07b7a88f',
    'devops-reliability': 'f59c2cbcf73fabb48b344ca76e10c3ab076e91e7',
    'praxis': 'e17e842bdfd618e29681604d269b24d6ee8ca1c2',
    'qa-engineering-quality': 'fce17eae9e095d5dd3ee1788671cb85868b7780d',
    'security-privacy': '367a8fb675c23e69905b5a44eec784e27aa72b9e',
}


def assert_catalog_extension(test, root, commit):
    # Freeze every old blob except the explicitly extended technology index.
    # Compare the old index semantically, including every original record.
    baseline = '0078d3edfe7d7a36011a46a98bc6a210816cd75b'
    def inventory(ref):
        return {item.split(b'\t', 1)[1]: item.split(b'\t', 1)[0]
                for item in p.git(root, 'ls-tree', '-r', '-z', ref).split(b'\0') if item}
    old = inventory(baseline)
    new = inventory(commit + ':catalog')
    additions = {b'entries/praxis-cutaway-examples.json', b'examples/section-geometric-cutaway.html'}
    additions |= {b'entries/mengto-landscape-examples.json', b'examples/mengto-landscape/index.html', b'examples/mengto-landscape/assets/three.min.js', b'examples/mengto-landscape/LICENSE-MENGTO.txt', b'examples/mengto-landscape/LICENSE-THREE.txt', b'examples/mengto-landscape/README.md'}
    additions |= {b'entries/mengto-underwater-examples.json', b'examples/mengto-underwater/underwater-light.mjs', b'examples/mengto-underwater/LICENSE-MENGTO.txt', b'examples/mengto-underwater/README.md', b'examples/mengto-underwater/host.mjs', b'examples/mengto-underwater/sea-life.mjs', b'examples/mengto-underwater/index.html'}
    additions |= {path.encode() for path in (
        'entries/praxis-boolean-examples.json',
        'entries/praxis-particle-trail-examples.json',
        'examples/shared-three-r182/three.module.min.js',
        'examples/shared-three-r182/three.core.min.js',
        'examples/shared-three-r182/LICENSE-THREE.txt',
        'examples/shared-three-r182/README.md',
        'examples/carve-boolean-solid/LICENSE-BVH-CSG.txt',
        'examples/carve-boolean-solid/LICENSE-CDT2D-FAMILY.txt',
        'examples/carve-boolean-solid/LICENSE-MESH-BVH.txt',
        'examples/carve-boolean-solid/README.md',
        'examples/carve-boolean-solid/index.html',
        'examples/carve-boolean-solid/lib/three-bvh-csg.module.js',
        'examples/carve-boolean-solid/lib/three-mesh-bvh.module.js',
        'examples/carve-boolean-solid/scene.mjs',
        'examples/carve-boolean-solid/solid.mjs',
        'examples/wake-particle-trails/LICENSE-QUARKS.txt',
        'examples/wake-particle-trails/README.md',
        'examples/wake-particle-trails/effects.mjs',
        'examples/wake-particle-trails/index.html',
        'examples/wake-particle-trails/lib/quarks.core.module.js',
        'examples/wake-particle-trails/lib/three.quarks.module.js',
        'examples/wake-particle-trails/scene.mjs',
        'entries/praxis-landscape-adaptation-examples.json',
        'examples/mengto-landscape/accessible.html',
        'examples/start.py',
        'entries/praxis-portal-examples.json',
        'examples/doorway-portal/README.md',
        'examples/doorway-portal/doorway.mjs',
        'examples/doorway-portal/index.html',
        'examples/doorway-portal/scene.mjs',
        'examples/doorway-portal/worlds.mjs',
        'examples/shared-drei-vanilla/LICENSE-DREI-VANILLA.txt',
        'examples/shared-drei-vanilla/README.md',
        'examples/shared-drei-vanilla/build.mjs',
        'examples/shared-drei-vanilla/drei-subset.module.js',
        'entries/praxis-glass-examples.json',
        'examples/glasswork-refraction/README.md',
        'examples/glasswork-refraction/glass.mjs',
        'examples/glasswork-refraction/index.html',
        'examples/glasswork-refraction/scene.mjs',
        'entries/praxis-volumetric-cloud-examples.json',
        'entries/praxis-light-shaft-examples.json',
        'entries/praxis-distance-field-examples.json',
        'entries/praxis-environment-transition-examples.json',
        'examples/shared-nature-kit/README.md',
        'examples/shared-nature-kit/nature.mjs',
        'examples/shared-volume-pass/README.md',
        'examples/shared-volume-pass/volume.mjs',
        'examples/cumulus-volumetric-clouds/README.md',
        'examples/cumulus-volumetric-clouds/clouds.mjs',
        'examples/cumulus-volumetric-clouds/index.html',
        'examples/cumulus-volumetric-clouds/scene.mjs',
        'examples/nave-light-shafts/README.md',
        'examples/nave-light-shafts/hall.mjs',
        'examples/nave-light-shafts/index.html',
        'examples/nave-light-shafts/scene.mjs',
        'examples/nave-light-shafts/shafts.mjs',
        'examples/meld-distance-sculpture/README.md',
        'examples/meld-distance-sculpture/index.html',
        'examples/meld-distance-sculpture/scene.mjs',
        'examples/meld-distance-sculpture/sculpt.mjs',
        'examples/seachange-environment-transition/README.md',
        'examples/seachange-environment-transition/index.html',
        'examples/seachange-environment-transition/passage.mjs',
        'examples/seachange-environment-transition/places.mjs',
        'examples/seachange-environment-transition/scene.mjs',
        'entries/praxis-planet-atmosphere-examples.json',
        'examples/ascent-atmosphere/LICENSE-BRUNETON.txt',
        'examples/ascent-atmosphere/LICENSE-TAKRAM.txt',
        'examples/ascent-atmosphere/LICENSE-TINY-INVARIANT.txt',
        'examples/ascent-atmosphere/README.md',
        'examples/ascent-atmosphere/atmosphere.mjs',
        'examples/ascent-atmosphere/index.html',
        'examples/ascent-atmosphere/lib/bruneton-atmosphere.module.js',
        'examples/ascent-atmosphere/lib/build.mjs',
        'examples/ascent-atmosphere/scene.mjs',
        'entries/praxis-procedural-object-examples.json',
        'entries/praxis-reference-object-examples.json',
        'examples/shared-object-kit/README.md',
        'examples/shared-object-kit/glb.mjs',
        'examples/shared-object-kit/shapes.mjs',
        'examples/filament-procedural-lamp/README.md',
        'examples/filament-procedural-lamp/index.html',
        'examples/filament-procedural-lamp/lamp.mjs',
        'examples/filament-procedural-lamp/room.mjs',
        'examples/filament-procedural-lamp/scene.mjs',
        'examples/trace-reference-object/README.md',
        'examples/trace-reference-object/index.html',
        'examples/trace-reference-object/scene.mjs',
        'examples/trace-reference-object/trace.mjs',
        'entries/praxis-soundscape-examples.json',
        'examples/tidebell-generative-soundscape/LICENSE-TONE.txt',
        'examples/tidebell-generative-soundscape/README.md',
        'examples/tidebell-generative-soundscape/index.html',
        'examples/tidebell-generative-soundscape/lib/Tone.js',
        'examples/tidebell-generative-soundscape/scene.mjs',
        'examples/tidebell-generative-soundscape/score.mjs',
        'examples/tidebell-generative-soundscape/shore.mjs',
        'entries/praxis-interface-sound-examples.json',
        'examples/detent-interface-sounds/README.md',
        'examples/detent-interface-sounds/index.html',
        'examples/detent-interface-sounds/timer.mjs',
        'examples/detent-interface-sounds/ui-sound.mjs',
        'entries/praxis-audio-reactive-examples.json',
        'examples/pressing-audio-print/README.md',
        'examples/pressing-audio-print/deck.mjs',
        'examples/pressing-audio-print/index.html',
        'examples/pressing-audio-print/listen.mjs',
        'examples/pressing-audio-print/press.mjs',
        'examples/pressing-audio-print/print.mjs',
        'entries/praxis-typography-examples.json',
        'examples/shared-type/LICENSE-ANYBODY.txt',
        'examples/shared-type/LICENSE-FRAUNCES.txt',
        'examples/shared-type/LICENSE-LITERATA.txt',
        'examples/shared-type/README.md',
        'examples/shared-type/anybody.woff2',
        'examples/shared-type/fonts.css',
        'examples/shared-type/fraunces.woff2',
        'examples/shared-type/literata-italic.woff2',
        'examples/shared-type/literata.woff2',
        'examples/cadence-text-motion/LICENSE-ESM-ENV.txt',
        'examples/cadence-text-motion/LICENSE-NUMBER-FLOW.txt',
        'examples/cadence-text-motion/README.md',
        'examples/cadence-text-motion/cadence.mjs',
        'examples/cadence-text-motion/index.html',
        'examples/cadence-text-motion/lib/build.sh',
        'examples/cadence-text-motion/lib/number-flow.module.js',
        'examples/cadence-text-motion/page.mjs',
        'examples/elastic-variable-type/README.md',
        'examples/elastic-variable-type/elastic.mjs',
        'examples/elastic-variable-type/index.html',
        'examples/elastic-variable-type/page.mjs',
        'examples/folio-editorial/README.md',
        'examples/folio-editorial/index.html',
        'examples/monolith-lettering/README.md',
        'examples/monolith-lettering/index.html',
        'examples/monolith-lettering/lettering.mjs',
        'examples/monolith-lettering/lib/FontLoader.js',
        'examples/monolith-lettering/lib/anybody-black.typeface.json',
        'examples/monolith-lettering/lib/convert.py',
        'examples/monolith-lettering/scene.mjs',
        'examples/slipstream-text-flow/LICENSE-PRETEXT.txt',
        'examples/slipstream-text-flow/README.md',
        'examples/slipstream-text-flow/flow.mjs',
        'examples/slipstream-text-flow/index.html',
        'examples/slipstream-text-flow/lib/build.sh',
        'examples/slipstream-text-flow/lib/pretext.module.js',
        'examples/slipstream-text-flow/page.mjs',
        'entries/praxis-complete-templates.json',
        'entries/praxis-star-flight-examples.json',
        'examples/outbound-star-flight/LICENSE-HOSHI-STARS.txt',
        'examples/outbound-star-flight/README.md',
        'examples/outbound-star-flight/flight.mjs',
        'examples/outbound-star-flight/index.html',
        'examples/outbound-star-flight/scene.mjs',
        'examples/outbound-star-flight/stars.mjs',
        'entries/praxis-diorama-examples.json',
        'examples/beacon-island-diorama/README.md',
        'examples/beacon-island-diorama/diorama.js',
        'examples/beacon-island-diorama/index.html',
        'examples/beacon-island-diorama/island.js',
        'examples/beacon-island-diorama/page.js',
        'entries/praxis-living-face-examples.json',
        'examples/orion-living-face/README.md',
        'examples/orion-living-face/face.js',
        'examples/orion-living-face/fonts/LICENSE-ATKINSON.txt',
        'examples/orion-living-face/fonts/atkinson-hyperlegible-next.woff2',
        'examples/orion-living-face/index.html',
        'examples/orion-living-face/page.js',
        'examples/orion-living-face/sky.js',
        'entries/praxis-immersive-template.json',
        'examples/template-adit-descent/README.md',
        'examples/template-adit-descent/index.html',
        'examples/template-adit-descent/journey.mjs',
        'examples/template-adit-descent/light.mjs',
        'examples/template-adit-descent/looks.mjs',
        'examples/template-adit-descent/mine.mjs',
        'examples/template-adit-descent/page.mjs',
        'examples/template-adit-descent/styles.css',
        'entries/praxis-component-kit-examples.json',
        'examples/template-quay-operations/README.md',
        'examples/template-quay-operations/app.js',
        'examples/template-quay-operations/index.html',
        'examples/template-quay-operations/styles.css',
        'examples/template-tidehouse-restaurant/README.md',
        'examples/template-tidehouse-restaurant/app.js',
        'examples/template-tidehouse-restaurant/fonts/LICENSE-YOUNG-SERIF.txt',
        'examples/template-tidehouse-restaurant/fonts/young-serif-latin-400-normal.woff2',
        'examples/template-tidehouse-restaurant/index.html',
        'examples/template-tidehouse-restaurant/styles.css',
        'examples/template-loudfield-festival/README.md',
        'examples/template-loudfield-festival/app.js',
        'examples/template-loudfield-festival/fonts/LICENSE-BIG-SHOULDERS.txt',
        'examples/template-loudfield-festival/fonts/big-shoulders-display-latin-wght-normal.woff2',
        'examples/template-loudfield-festival/index.html',
        'examples/template-loudfield-festival/styles.css',
        'examples/template-margin-longread/README.md',
        'examples/template-margin-longread/app.js',
        'examples/template-margin-longread/fonts/LICENSE-LITERATA.txt',
        'examples/template-margin-longread/fonts/literata-latin-wght-italic.woff2',
        'examples/template-margin-longread/fonts/literata-latin-wght-normal.woff2',
        'examples/template-margin-longread/index.html',
        'examples/template-margin-longread/styles.css',
        'examples/components-tactile-controls/LICENSE-UIVERSE.txt',
        'examples/components-tactile-controls/README.md',
        'examples/components-tactile-controls/controls.css',
        'examples/components-tactile-controls/controls.js',
        'examples/components-tactile-controls/index.html',
        'examples/components-working-parts/README.md',
        'examples/components-working-parts/index.html',
        'examples/components-working-parts/parts.css',
        'examples/components-working-parts/parts.js',
        'entries/praxis-asset-optimization-examples.json',
        'examples/tare-model-weight/LICENSES.txt',
        'examples/tare-model-weight/README.md',
        'examples/tare-model-weight/index.html',
        'examples/tare-model-weight/jar.mjs',
        'examples/tare-model-weight/lib/build.mjs',
        'examples/tare-model-weight/lib/gltf-loader.module.js',
        'examples/tare-model-weight/lib/model-tools.module.js',
        'examples/tare-model-weight/scene.mjs',
        'examples/tare-model-weight/tare-cli.mjs',
        'examples/tare-model-weight/tare.mjs',
        'examples/tare-model-weight/worker.mjs',
        'entries/praxis-rigid-body-examples.json',
        'entries/praxis-constraint-examples.json',
        'entries/praxis-walkable-examples.json',
        'examples/shared-rapier-0-21/LICENSE-RAPIER.txt',
        'examples/shared-rapier-0-21/LICENSE-RUST-CRATES.txt',
        'examples/shared-rapier-0-21/README.md',
        'examples/shared-rapier-0-21/rapier.mjs',
        'examples/shared-rapier-0-21/stage.mjs',
        'examples/heft-rigid-bodies/README.md',
        'examples/heft-rigid-bodies/bodies.mjs',
        'examples/heft-rigid-bodies/index.html',
        'examples/heft-rigid-bodies/scene.mjs',
        'examples/tether-balanced-mobile/README.md',
        'examples/tether-balanced-mobile/index.html',
        'examples/tether-balanced-mobile/mobile.mjs',
        'examples/tether-balanced-mobile/scene.mjs',
        'examples/atrium-walkable-gallery/LICENSE-RECAST.txt',
        'examples/atrium-walkable-gallery/README.md',
        'examples/atrium-walkable-gallery/gallery.mjs',
        'examples/atrium-walkable-gallery/index.html',
        'examples/atrium-walkable-gallery/lib/recast-core.mjs',
        'examples/atrium-walkable-gallery/lib/recast-generators.mjs',
        'examples/atrium-walkable-gallery/lib/recast-wasm.mjs',
        'examples/atrium-walkable-gallery/light.mjs',
        'examples/atrium-walkable-gallery/looks.mjs',
        'examples/atrium-walkable-gallery/scene.mjs',
        'examples/atrium-walkable-gallery/walk.mjs',
        'entries/praxis-motion-examples.json',
        'examples/shared-motion/LICENSE-EMIL.txt',
        'examples/shared-motion/README.md',
        'examples/shared-motion/gesture.mjs',
        'examples/shared-motion/layout.mjs',
        'examples/shared-motion/loop.mjs',
        'examples/shared-motion/measure.mjs',
        'examples/shared-motion/spring.mjs',
        'examples/shared-motion/timeline.mjs',
        'examples/hawser-gesture-sheet/README.md',
        'examples/hawser-gesture-sheet/app.mjs',
        'examples/hawser-gesture-sheet/index.html',
        'examples/relay-shared-continuity/README.md',
        'examples/relay-shared-continuity/app.mjs',
        'examples/relay-shared-continuity/index.html',
        'examples/relay-shared-continuity/moths.mjs',
        'examples/overture-timeline-scene/README.md',
        'examples/overture-timeline-scene/app.mjs',
        'examples/overture-timeline-scene/index.html',
        'examples/overture-timeline-scene/pavilion.mjs',
        'examples/overture-timeline-scene/score.mjs',
        'examples/reversal-interruption-bench/README.md',
        'examples/reversal-interruption-bench/app.mjs',
        'examples/reversal-interruption-bench/index.html',
    )}
    test.assertEqual(set(new) - set(old), additions)
    test.assertEqual(set(old) - set(new), set())
    relations = {b'relations/technology-requirements.json', b'relations/practical-roles.json'}
    # The search guide describes the current catalog. This is its reviewed v1.7 text.
    test.assertEqual(new.pop(b'SEARCH.md'), old.pop(b'SEARCH.md').replace(
        b'2204155379a4107639c70a876518bb5408ac3699', b'1f95a7c24efb06d00f554444ddf40f41a2504b84'))
    # The three v1.6 pages redrawn in the v1.7 looks review, and their entries, pinned exactly.
    redrawn = {
        'entries/praxis-expressive-examples.json': '485df2d9a0f880d310984a8fc00010e14753ed27',
        'entries/praxis-interaction-examples.json': '0c9be43d8b33a75a79e94f6c2d626ba4df6b8602',
        'entries/praxis-showcase-examples.json': 'ea680201140feba5f64f266ef19f3edb2962e85f',
        'examples/expressive-interactions.html': '01d7ba4727ad8fffc02bb805e2fec9802d057ccc',
        'examples/lumen-product-showcase.html': '2fc22077b7b9b984ef0b2cc03acc83a353fdd8da',
        'examples/p1-interactions.html': '4b6ffe1aa0b4350c8e7fe8bda9341e7c590a49e7',
    }
    for path, blob in redrawn.items():
        test.assertEqual(new[path.encode()], b'100644 blob ' + blob.encode())
        test.assertNotEqual(old[path.encode()], new[path.encode()])
        old[path.encode()] = new[path.encode()]
    test.assertEqual({k:v for k,v in new.items() if k in old and k not in relations},
                     {k:v for k,v in old.items() if k not in relations})
    def repin_redrawn(relation):
        # Only the source commit and blob of the redrawn pages may differ from v1.6.
        for page, ids in (('expressive-interactions', ('text-scramble', 'directional-reveal', 'expanding-gallery')),
                          ('lumen-product-showcase', ('lumen-product-showcase',)),
                          ('p1-interactions', ('caption-reveal', 'masked-glyph', 'magnetic-control'))):
            for name in ids:
                relation['records']['praxis:examples:' + name].update(
                    source_ref='bab0398e912062b7f24a7e4677d14a2dd9bf4eed',
                    inspected_source_blob=redrawn['examples/' + page + '.html'])
    kits = {
        'praxis:templates:quay-operations': '5fa60eeae6ee7dfaca5f29d8c851bb097e6f36f6',
        'praxis:templates:tidehouse-restaurant': 'cc57aea4e652c5bcbaa4d9d7ffdce9df4a50fe4a',
        'praxis:templates:loudfield-festival': 'f67f08d46f81f086f24ef43030acc2e90f19b7cb',
        'praxis:templates:margin-longread': '5bb51aff184c2a6b92ab56dd040f083e9b95c4c6',
        'praxis:examples:tactile-controls': '26c3afada506ffc091af53480050841230175bd6',
        'praxis:examples:working-parts': 'ac92968c8cb9e3a2bfc07d2da0ed76b3a8c739d0',
    }
    before = json.loads(p.git(root, 'show', baseline + ':relations/technology-requirements.json'))
    repin_redrawn(before)
    after = json.loads(p.git(root, 'show', commit + ':catalog/relations/technology-requirements.json'))
    item = after['records'].pop('praxis:examples:section-geometric-cutaway')
    test.assertEqual(item['inspected_source_blob'], '1407b7e62df4f0fc81f7d92f62826409c05096bd')
    test.assertEqual(item['technologies_present'], ['html','css','javascript','canvas2d'])
    landscape = after['records'].pop('mengto:examples:threejs-landscape')
    test.assertEqual(landscape['inspected_source_blob'], '0596646ee26bf7bba7393023f1bd748d732c3023')
    test.assertEqual(landscape['technologies_present'], ['html','css','javascript','canvas2d','webgl'])
    underwater = after['records'].pop('mengto:examples:underwater-lighting')
    test.assertEqual(underwater['inspected_source_blob'], '21296c0b26daa8a277db01ca80eceb874114e0a5')
    test.assertEqual(underwater['technologies_present'], ['html','css','javascript','webgl2'])
    item = after['records'].pop('praxis:examples:carve-boolean-solid')
    test.assertEqual(item['inspected_source_blob'], '63265a5ba7a450d79d7d0b9a542554c2618e0050')
    test.assertEqual(item['technologies_present'], ['html','css','javascript','webgl2'])
    item = after['records'].pop('praxis:examples:landscape-motion-optional')
    test.assertEqual(item['inspected_source_blob'], '9d7084f5e5ced6e8750e9dd47ea520f254c6ac07')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl'])
    item = after['records'].pop('praxis:examples:cumulus-volumetric-clouds')
    test.assertEqual(item['inspected_source_blob'], '66f5d3aafa0bbe826cf8982130087e677e58ad9d')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:nave-light-shafts')
    test.assertEqual(item['inspected_source_blob'], '7b2101fce61ecc8e5b8ce3a2daa2a43269a9bfc1')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl2'])
    item = after['records'].pop('praxis:examples:meld-distance-sculpture')
    test.assertEqual(item['inspected_source_blob'], 'ace8c7849f9a85277df87d6193ecc05e7a8f346d')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:seachange-environment-transition')
    test.assertEqual(item['inspected_source_blob'], '1f372716cf51e5b5793b8267bc226f7470058d64')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl2'])
    item = after['records'].pop('praxis:examples:doorway-portal')
    test.assertEqual(item['inspected_source_blob'], 'cf5fb4814d7ff4283c0e866eb5fcdda1eb5ec87d')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:glasswork-refraction')
    test.assertEqual(item['inspected_source_blob'], 'f344d9a8dd5f5476f530b083bf9d7df5a30a07a8')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:ascent-atmosphere')
    test.assertEqual(item['inspected_source_blob'], 'cd18fa34afb790f159dc6b7e9630075f375bf20e')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:filament-procedural-lamp')
    test.assertEqual(item['inspected_source_blob'], '54d8edbec9396b370f80527052479c5e1313f72b')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:trace-reference-object')
    test.assertEqual(item['inspected_source_blob'], 'edb7ee2e9fc7db6ca990764d3e4d289974f0241b')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl2'])
    item = after['records'].pop('praxis:examples:tare-model-weight')
    test.assertEqual(item['inspected_source_blob'], '57507b50b0ee7aa9991c1ed319b63e10c4a42fe7')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl2'])
    for name, blob, technologies in (
        ('hawser-gesture-sheet', '975c7f7181400a375ff8b9a92643d9debeca245d', ['html', 'css', 'javascript']),
        ('relay-shared-continuity', 'e12338067e67c576de9c0c3a61867b5e34e618c6', ['html', 'css', 'javascript']),
        ('overture-timeline-scene', '9982748c2eaef4b5875ccc6bc972a5296021bf56', ['html', 'css', 'javascript', 'webgl2']),
        ('reversal-interruption-bench', 'd9ead5fc38b947590a521b50a4f8f52eb436b4b0', ['html', 'css', 'javascript']),
    ):
        item = after['records'].pop('praxis:examples:' + name)
        test.assertEqual(item['inspected_source_blob'], blob)
        test.assertEqual(item['technologies_present'], technologies)
    item = after['records'].pop('praxis:examples:wake-particle-trails')
    test.assertEqual(item['inspected_source_blob'], 'c1376ce5ce60188169f8beabc830a07124c5ec82')
    test.assertEqual(item['technologies_present'], ['html','css','javascript','canvas2d','webgl2'])
    item = after['records'].pop('praxis:examples:tidebell-generative-soundscape')
    test.assertEqual(item['inspected_source_blob'], 'ededdbf82862d1b480d8353b57f309733c87e4e5')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:detent-interface-sounds')
    test.assertEqual(item['inspected_source_blob'], '8390c7817f15d7585cc50aa09c254ffc36d2ba22')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d'])
    item = after['records'].pop('praxis:examples:pressing-audio-print')
    test.assertEqual(item['inspected_source_blob'], 'f754247cd6a3cecea021f3eca89495c6d60275e0')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d'])
    for cid, blob, expected in (
        ('praxis:examples:cadence-text-motion', '7fc1d30bb4ea808b08f205bccbc624772a2d0af8', ['html', 'css', 'javascript']),
        ('praxis:examples:elastic-variable-type', 'e948c224eada69d9eb63decd296e447842ade6b8', ['html', 'css', 'javascript']),
        ('praxis:examples:slipstream-text-flow', '500b696f573f2c51ab2889b8d9f52c9b070fe140', ['html', 'css', 'javascript', 'canvas2d']),
        ('praxis:examples:monolith-lettering', 'a01804f4e578649c07bb9a568cb4ffc6804ab973', ['html', 'css', 'javascript', 'canvas2d', 'webgl2']),
        ('praxis:examples:folio-editorial', '79b5e097cbc4b0117a66998b5a6fd9abf996f776', ['html', 'css']),
    ):
        item = after['records'].pop(cid)
        test.assertEqual(item['inspected_source_blob'], blob)
        test.assertEqual(item['technologies_present'], expected)
    for cid, blob in kits.items():
        item = after['records'].pop(cid)
        test.assertEqual(item['inspected_source_blob'], blob)
        test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript'])
    item = after['records'].pop('praxis:examples:orion-living-face')
    test.assertEqual(item['inspected_source_blob'], 'eb1b4238af227f8f016d303727a0b8bdba149ff7')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl'])
    item = after['records'].pop('praxis:examples:beacon-island-diorama')
    test.assertEqual(item['inspected_source_blob'], '2f32ceb8081e86252c4307744598dbdf873e7887')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d'])
    item = after['records'].pop('praxis:examples:outbound-star-flight')
    test.assertEqual(item['inspected_source_blob'], '29114f10ab44cf4d00ee8231531a7089b734b2b1')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:templates:adit-descent')
    test.assertEqual(item['inspected_source_blob'], '2db565d557eb8fff27522c96ab485e172732af11')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:heft-rigid-bodies')
    test.assertEqual(item['inspected_source_blob'], 'a45ea5048fab2c7309b8f5fdea2d742f7d3ca3a3')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl2'])
    item = after['records'].pop('praxis:examples:tether-balanced-mobile')
    test.assertEqual(item['inspected_source_blob'], '0188122fa46f3a63d83e6fb1501cb84c4fc263f7')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'webgl2'])
    item = after['records'].pop('praxis:examples:atrium-walkable-gallery')
    test.assertEqual(item['inspected_source_blob'], '5c8d87ee2fb1bb1e296c34280f7d112e1826d4c2')
    test.assertEqual(item['technologies_present'], ['html', 'css', 'javascript', 'canvas2d', 'webgl2'])
    test.assertEqual(after, before)
    before = json.loads(p.git(root, 'show', baseline + ':relations/practical-roles.json'))
    repin_redrawn(before)
    after = json.loads(p.git(root, 'show', commit + ':catalog/relations/practical-roles.json'))
    item = after['records'].pop('praxis:examples:section-geometric-cutaway')
    test.assertEqual(item['inspected_source_blob'], '1407b7e62df4f0fc81f7d92f62826409c05096bd')
    test.assertEqual(item['role'], 'graphics_study')
    landscape = after['records'].pop('mengto:examples:threejs-landscape')
    test.assertEqual(landscape['inspected_source_blob'], '0596646ee26bf7bba7393023f1bd748d732c3023')
    test.assertEqual(landscape['role'], 'graphics_study')
    underwater = after['records'].pop('mengto:examples:underwater-lighting')
    test.assertEqual(underwater['inspected_source_blob'], '21296c0b26daa8a277db01ca80eceb874114e0a5')
    test.assertEqual(underwater['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:carve-boolean-solid')
    test.assertEqual(item['inspected_source_blob'], '63265a5ba7a450d79d7d0b9a542554c2618e0050')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:landscape-motion-optional')
    test.assertEqual(item['inspected_source_blob'], '9d7084f5e5ced6e8750e9dd47ea520f254c6ac07')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:cumulus-volumetric-clouds')
    test.assertEqual(item['inspected_source_blob'], '66f5d3aafa0bbe826cf8982130087e677e58ad9d')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:nave-light-shafts')
    test.assertEqual(item['inspected_source_blob'], '7b2101fce61ecc8e5b8ce3a2daa2a43269a9bfc1')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:meld-distance-sculpture')
    test.assertEqual(item['inspected_source_blob'], 'ace8c7849f9a85277df87d6193ecc05e7a8f346d')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:seachange-environment-transition')
    test.assertEqual(item['inspected_source_blob'], '1f372716cf51e5b5793b8267bc226f7470058d64')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:doorway-portal')
    test.assertEqual(item['inspected_source_blob'], 'cf5fb4814d7ff4283c0e866eb5fcdda1eb5ec87d')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:glasswork-refraction')
    test.assertEqual(item['inspected_source_blob'], 'f344d9a8dd5f5476f530b083bf9d7df5a30a07a8')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:ascent-atmosphere')
    test.assertEqual(item['inspected_source_blob'], 'cd18fa34afb790f159dc6b7e9630075f375bf20e')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:filament-procedural-lamp')
    test.assertEqual(item['inspected_source_blob'], '54d8edbec9396b370f80527052479c5e1313f72b')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:trace-reference-object')
    test.assertEqual(item['inspected_source_blob'], 'edb7ee2e9fc7db6ca990764d3e4d289974f0241b')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:tare-model-weight')
    test.assertEqual(item['inspected_source_blob'], '57507b50b0ee7aa9991c1ed319b63e10c4a42fe7')
    test.assertEqual(item['role'], 'technique_study')
    for name, blob, role in (
        ('hawser-gesture-sheet', '975c7f7181400a375ff8b9a92643d9debeca245d', 'interaction_study'),
        ('relay-shared-continuity', 'e12338067e67c576de9c0c3a61867b5e34e618c6', 'interaction_study'),
        ('overture-timeline-scene', '9982748c2eaef4b5875ccc6bc972a5296021bf56', 'technique_study'),
        ('reversal-interruption-bench', 'd9ead5fc38b947590a521b50a4f8f52eb436b4b0', 'technique_study'),
    ):
        item = after['records'].pop('praxis:examples:' + name)
        test.assertEqual(item['inspected_source_blob'], blob)
        test.assertEqual(item['role'], role)
    item = after['records'].pop('praxis:examples:wake-particle-trails')
    test.assertEqual(item['inspected_source_blob'], 'c1376ce5ce60188169f8beabc830a07124c5ec82')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:tidebell-generative-soundscape')
    test.assertEqual(item['inspected_source_blob'], 'ededdbf82862d1b480d8353b57f309733c87e4e5')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:detent-interface-sounds')
    test.assertEqual(item['inspected_source_blob'], '8390c7817f15d7585cc50aa09c254ffc36d2ba22')
    test.assertEqual(item['role'], 'interaction_study')
    item = after['records'].pop('praxis:examples:pressing-audio-print')
    test.assertEqual(item['inspected_source_blob'], 'f754247cd6a3cecea021f3eca89495c6d60275e0')
    test.assertEqual(item['role'], 'graphics_study')
    for cid, blob, expected in (
        ('praxis:examples:cadence-text-motion', '7fc1d30bb4ea808b08f205bccbc624772a2d0af8', 'technique_study'),
        ('praxis:examples:elastic-variable-type', 'e948c224eada69d9eb63decd296e447842ade6b8', 'interaction_study'),
        ('praxis:examples:slipstream-text-flow', '500b696f573f2c51ab2889b8d9f52c9b070fe140', 'interaction_study'),
        ('praxis:examples:monolith-lettering', 'a01804f4e578649c07bb9a568cb4ffc6804ab973', 'graphics_study'),
        ('praxis:examples:folio-editorial', '79b5e097cbc4b0117a66998b5a6fd9abf996f776', 'page_layout'),
    ):
        item = after['records'].pop(cid)
        test.assertEqual(item['inspected_source_blob'], blob)
        test.assertEqual(item['role'], expected)
    for cid, blob in kits.items():
        item = after['records'].pop(cid)
        test.assertEqual(item['inspected_source_blob'], blob)
        test.assertEqual(item['role'], 'complete_composition' if ':templates:' in cid else 'interaction_study')
    item = after['records'].pop('praxis:examples:heft-rigid-bodies')
    test.assertEqual(item['inspected_source_blob'], 'a45ea5048fab2c7309b8f5fdea2d742f7d3ca3a3')
    test.assertEqual(item['role'], 'interaction_study')
    item = after['records'].pop('praxis:examples:tether-balanced-mobile')
    test.assertEqual(item['inspected_source_blob'], '0188122fa46f3a63d83e6fb1501cb84c4fc263f7')
    test.assertEqual(item['role'], 'interaction_study')
    item = after['records'].pop('praxis:examples:atrium-walkable-gallery')
    test.assertEqual(item['inspected_source_blob'], '5c8d87ee2fb1bb1e296c34280f7d112e1826d4c2')
    test.assertEqual(item['role'], 'complete_composition')
    item = after['records'].pop('praxis:examples:orion-living-face')
    test.assertEqual(item['inspected_source_blob'], 'eb1b4238af227f8f016d303727a0b8bdba149ff7')
    test.assertEqual(item['role'], 'interaction_study')
    item = after['records'].pop('praxis:examples:beacon-island-diorama')
    test.assertEqual(item['inspected_source_blob'], '2f32ceb8081e86252c4307744598dbdf873e7887')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:examples:outbound-star-flight')
    test.assertEqual(item['inspected_source_blob'], '29114f10ab44cf4d00ee8231531a7089b734b2b1')
    test.assertEqual(item['role'], 'graphics_study')
    item = after['records'].pop('praxis:templates:adit-descent')
    test.assertEqual(item['inspected_source_blob'], '2db565d557eb8fff27522c96ab485e172732af11')
    test.assertEqual(item['role'], 'complete_composition')
    test.assertEqual(after, before)


class ArchiveSafety(unittest.TestCase):
    def test_path_guard(self):
        for name in ('../x', '/x', 'a/../b', 'a\\b', 'C:/x', '.git/config', 'a//b', 'a\0b'):
            with self.subTest(name=name), self.assertRaises(ValueError):
                p.safe_path(name)

    def test_duplicate_casefold_and_symlink_members_rejected(self):
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, 'w') as z:
            z.writestr('A.txt', 'first')
            z.writestr('a.txt', 'second')
        with self.assertRaises(ValueError):
            p.read_zip(stream.getvalue())
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, 'w') as z:
            entry = zipfile.ZipInfo('link')
            entry.create_system = 3
            entry.external_attr = 0o120777 << 16
            z.writestr(entry, '../target')
        with self.assertRaises(ValueError):
            p.read_zip(stream.getvalue())

    def test_corrupt_member_rejected(self):
        data = p.archive_bytes({'data': b'original payload'})
        corrupted = data.replace(b'original payload', b'altered! payload', 1)
        self.assertNotEqual(data, corrupted)
        with self.assertRaises(zipfile.BadZipFile):
            p.read_zip(corrupted)

    def test_snapshot_excludes_dirty_and_untracked_bytes(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            p.git(repo, 'init', '-q')
            (repo / 'tracked.txt').write_bytes(b'approved\n')
            p.git(repo, 'add', 'tracked.txt')
            p.git(repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture')
            (repo / 'tracked.txt').write_bytes(b'dirty\n')
            (repo / 'untracked.txt').write_bytes(b'not approved\n')
            _, _, files = p.snapshot(repo, 'HEAD')
            self.assertEqual(files, {'tracked.txt': b'approved\n'})


    def test_raw_snapshot_ignores_checkout_and_archive_filters(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            p.git(repo, 'init', '-q')
            p.git(repo, 'config', 'core.autocrlf', 'true')
            attrs = b'tracked.txt text eol=crlf\nomitted.txt export-ignore\n'
            (repo / '.gitattributes').write_bytes(attrs)
            for name in ('tracked.txt', 'duplicate.txt', 'omitted.txt'):
                (repo / name).write_bytes(b'approved\n')
            p.git(repo, 'add', '--all')
            p.git(repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'filtered fixture')
            (repo / 'tracked.txt').unlink()
            p.git(repo, 'checkout-index', '-a', '-f')
            self.assertEqual((repo / 'tracked.txt').read_bytes(), b'approved\r\n')
            filtered = p.read_zip(p.git(repo, 'archive', '--format=zip', 'HEAD'))
            self.assertNotIn('omitted.txt', filtered)
            self.assertEqual(filtered['tracked.txt'], b'approved\r\n')
            _, _, files = p.snapshot(repo, 'HEAD')
            self.assertEqual(files, {'.gitattributes': attrs, 'tracked.txt': b'approved\n',
                                     'duplicate.txt': b'approved\n', 'omitted.txt': b'approved\n'})


class CommittedPackageQualification(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            top = Path(p.git(ROOT, 'rev-parse', '--show-toplevel').decode().strip()).resolve()
        except subprocess.CalledProcessError:
            raise unittest.SkipTest('Commit-bound package tests require the Git checkout, not an extracted source snapshot')
        if top != ROOT:
            raise unittest.SkipTest('Commit-bound package tests require the Praxis Git checkout')
        cls.identity, cls.assets = p.package(ROOT, 'HEAD', candidate=True)
        cls.commit, cls.tree, cls.source = p.snapshot(ROOT, 'HEAD')
        cls.claude_name = next(k for k in cls.assets if k.endswith('.plugin'))
        cls.chatgpt_name = next(k for k in cls.assets if k.endswith('.zip'))
        cls.claude = p.read_zip(cls.assets[cls.claude_name])
        cls.chatgpt = p.read_zip(cls.assets[cls.chatgpt_name])

    def test_protected_source_and_skill_bodies(self):
        for path, sha in BASE_TREES.items():
            with self.subTest(path=path):
                if path == 'catalog':
                    assert_catalog_extension(self, ROOT, self.commit)
                elif path == 'research':
                    # Permit the explicitly authorized Creative Toolbox subtree only.
                    # Compare every original immediate tree entry (mode, name, object ID).
                    original = p.git(ROOT, 'ls-tree', '-z', sha).split(b'\0')
                    current = p.git(ROOT, 'ls-tree', '-z', self.commit + ':research').split(b'\0')
                    extension = b'\tv17-creative-toolbox'
                    allowed = [item for item in current if item.endswith(extension)]
                    self.assertLessEqual(len(allowed), 1)
                    self.assertTrue(all(item.startswith(b'040000 tree ') for item in allowed))
                    self.assertEqual([item for item in current if item not in allowed], original)
                else:
                    self.assertEqual(p.git(ROOT, 'rev-parse', self.commit + ':' + path).decode().strip(), sha)
        for skill, sha in BASE_SKILLS.items():
            data = self.source['skills/' + skill + '/SKILL.md']
            lines = data.splitlines(keepends=True)
            notes = [i for i, line in enumerate(lines) if line.startswith(b'> **Praxis resource root:**')]
            self.assertEqual(len(notes), 1, skill)
            i = notes[0]
            self.assertEqual(lines[i+1], b'\n')
            body = b''.join(lines[:i] + lines[i+2:])
            if skill != 'praxis':
                self.assertIn(b'8.12', body)
                self.assertNotIn(b'8.10.1', body)
            self.assertEqual(p.blob_sha(body), sha, skill)

    def test_exact_archive_inventory_and_identity(self):
        self.assertEqual(self.claude, self.source)
        self.assertEqual({k[len(p.PREFIX):]: v for k, v in self.chatgpt.items() if k.startswith(p.PREFIX)}, self.source)
        meta = json.loads(self.chatgpt['praxis/skills/praxis/references/PACKAGE-IDENTITY.json'])
        self.assertEqual(meta, self.identity)
        self.assertEqual(meta['source_commit'], self.commit)
        self.assertEqual(meta['source_git_tree_sha1'], self.tree)
        self.assertEqual(meta['source_file_count'], len(self.source))
        self.assertEqual(len(meta['source_files']), len(self.source))
        for row in meta['source_files']:
            data = self.source[row['path']]
            self.assertEqual((row['bytes'], row['git_blob_sha1'], row['sha256']), (len(data), p.blob_sha(data), p.digest(data)))
        self.assertEqual(meta['catalog_unique_records'], CURRENT_RECORDS)
        self.assertEqual(meta['illustrative_starter_records'], 9)
        self.assertEqual(meta['framework_version'], '8.12')
        self.assertEqual(len(meta['specialists']), 5)

    def test_two_builds_match_and_checksums_verify(self):
        _, again = p.package(ROOT, self.commit, candidate=True)
        self.assertEqual(self.assets, again)
        for name in (self.claude_name, self.chatgpt_name):
            self.assertIn('-candidate-' + self.commit[:12], name)
            self.assertIn(p.digest(self.assets[name]) + '  ' + name, self.assets['SHA256SUMS.txt'].decode())
            with zipfile.ZipFile(io.BytesIO(self.assets[name])) as z:
                self.assertEqual(z.namelist(), sorted(z.namelist()))
                self.assertTrue(all(i.date_time == (1980, 1, 1, 0, 0, 0) and i.compress_type == zipfile.ZIP_STORED for i in z.infolist()))

    def test_manifest_versions_and_discovery_boundary(self):
        claude = json.loads(self.claude['.claude-plugin/plugin.json'])
        market = json.loads(self.claude['.claude-plugin/marketplace.json'])
        chat = json.loads(self.chatgpt['praxis/plugin.json'])
        self.assertEqual(claude['version'], p.source_version(self.source))
        self.assertIsNone(self.identity['source_release'])
        self.assertEqual(claude['version'], market['plugins'][0]['version'])
        self.assertEqual(claude['version'], chat['version'])
        self.assertEqual(market['plugins'][0]['source'], './')
        self.assertEqual({k for k in self.chatgpt if k.startswith('praxis/skills/') and len(k.split('/')) == 4 and k.endswith('/SKILL.md')}, {'praxis/skills/praxis/SKILL.md'})
        self.assertEqual(len([k for k in self.claude if k.startswith('skills/') and len(k.split('/')) == 3 and k.endswith('/SKILL.md')]), 6)
        for name in ('praxis/mcp.json', 'praxis/.app.json'):
            self.assertNotIn(name, self.chatgpt)
        self.assertIn(b'allow_implicit_invocation: false', self.chatgpt['praxis/skills/praxis/agents/openai.yaml'])
        self.assertIn(self.commit.encode(), self.chatgpt['praxis/skills/praxis/SKILL.md'])

    def test_openai_package_installs_in_codex_and_keeps_one_upload_root(self):
        market = json.loads(self.chatgpt['praxis/.agents/plugins/marketplace.json'])
        self.assertEqual((market['name'], [row['name'] for row in market['plugins']]), ('praxis', ['praxis']))
        self.assertEqual(market['plugins'][0]['source'], {'source': 'local', 'path': './'})
        self.assertEqual({name.split('/')[0] for name in self.chatgpt}, {'praxis'})
        self.assertIn('praxis/plugin.json', self.chatgpt)

    def test_untagged_commit_not_a_release(self):
        with self.assertRaisesRegex(ValueError, 'exact matching version tag'):
            p.package(ROOT, self.commit)

    def test_framework_and_real_lookup_from_both_extracted_roots(self):
        observations = []
        for name, files, prefix in [('Claude', self.claude, ''), ('ChatGPT', self.chatgpt, p.PREFIX)]:
            with self.subTest(host=name), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                for path, data in files.items():
                    target = root / path
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(data)
                checkout = root / prefix
                result = subprocess.run([sys.executable, str(checkout / 'scripts/praxis_context.py'), '--task', 'ui-build', '--chapter', '14', '--request', 'Build a financial dashboard with clear data tables', '--platform', 'web'], cwd=checkout, capture_output=True, check=True, timeout=90)
                payload = json.loads(result.stdout)
                self.assertEqual(payload['framework_version'], '8.12')
                self.assertEqual(payload['status'], 'consult')
                specialist = payload['specialists'][0]
                self.assertEqual(specialist['lookup_status'], 'completed')
                refs = specialist['lookup']['references']
                self.assertTrue(0 < len(refs) <= 3)
                observations.append([x['catalog_id'] for x in refs])
        self.assertEqual(observations[0], observations[1])
        print('Packaged lookup (both source roots):', observations[0])


if __name__ == '__main__':
    unittest.main()
