"""Read-only validation of the populated AIPF Unified Design Catalog.

This verifies structure and provenance, NOT content quality, visual acceptance,
font/image licenses, legal clearance, or upstream asset rights.
"""
import hashlib
import json
import pathlib
import re
import unittest
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[1]
CATALOG = ROOT / "catalog" / "entries"
SCHEMA = json.loads((ROOT / "catalog/schema/entry.schema.json").read_text(encoding="utf-8"))
PINNED = {
    "S-Pillow/praxis": "bab0398e912062b7f24a7e4677d14a2dd9bf4eed",
    "Nutlope/hallmark": "04977e15f3dfd6ee4b74c887dac3eb52665d6c92",
    "nextlevelbuilder/ui-ux-pro-max-skill": "f2cc36555984fbfb08f1dca037da2467578f33d2",
    "feimacode/open-design-agent-kit": "1b3832c3452720f028a96b1bdab805ecc1aa3213",
    "pbakaus/impeccable": "d41d9860b0094dcb68030657da63461212835aaa",
    "MengTo/Skills": "3cc93458c4949c39a04e938ea7892a1d6d3d40bf",
}
from tests.current_catalog_contract import CURRENT_RECORDS, DATASET_COUNTS as EXPECTED_DATASET_COUNTS, APPROVED_BUNDLE_IDS
# starter.json deliberately excluded: illustrative, non-production examples
def load():
    data = []
    for filename, expected in EXPECTED_DATASET_COUNTS.items():
        path = CATALOG / filename
        rows = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(rows, list) or len(rows) != expected:
            raise AssertionError(f"{filename}: expected {expected}, got {len(rows)}")
        data.extend(rows)
    return data

class PopulatedCatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.entries = load()
        cls.by_id = {x["catalog_id"]: x for x in cls.entries}

    def test_source_inventory_count(self):
        self.assertEqual(len(self.entries), sum(EXPECTED_DATASET_COUNTS.values()))
        self.assertEqual(len(self.entries), CURRENT_RECORDS)
        self.assertEqual({p.name for p in CATALOG.glob('*.json')} - {'starter.json'}, set(EXPECTED_DATASET_COUNTS))

    def test_unique_ids_and_pinned_sources(self):
        self.assertEqual(len(self.by_id), len(self.entries))
        expressive_ids = {'praxis:examples:text-scramble', 'praxis:examples:directional-reveal',
                          'praxis:examples:expanding-gallery'}
        for x in self.entries:
            expected = ('bab0398e912062b7f24a7e4677d14a2dd9bf4eed' if x["catalog_id"] in expressive_ids
                        else PINNED[x["source_repo"]])
            if x["catalog_id"] == 'praxis:styles:atmospheric-botanical-editorial':
                expected = 'ad47a3d6cd0b3f3cfd49d59317ac17dbaabc5bd7'
            if x["catalog_id"] == 'praxis:examples:solstice-field-experience':
                expected = 'eb8967459b90e0370412f3580cda7399e58e0483'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:nebula-order-within-chaos':
                expected = '5b732413cd491dccc7c88a2bbe9c1d1a9bfae36b'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:forma-geometry-of-light':
                expected = 'e523838f78c3112be63e5e8a0bf881a4699ac0cf'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:aurora-kinetic-typography':
                expected = 'd690e283c0c2c5c08ca36e41f9e577abb805f395'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:mercury-liquid-surface':
                expected = 'b22ee5b14ca7c906dac8422541c684e112cd9eb3'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:vesper-living-atmosphere':
                expected = 'c681ccc8f9f6c51d0b3c8b648a80f4dd733eb623'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:prism-optical-matter':
                expected = 'f91f0ee5f74bc8396ada33225a16c2142e220963'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:undertow-current-field':
                expected = '0783da5dcbd30cce47018af7988a6c0156b411bb'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:noctiluca-observatory':
                expected = '7624d73819c58f97cee073314056c4a1e3378def'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:offset-creative-portfolio':
                expected = 'c0e24c78339e3c8526eecdae11b78d72c07d44c4'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:lumen-product-showcase':
                expected = 'bab0398e912062b7f24a7e4677d14a2dd9bf4eed'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:section-geometric-cutaway':
                expected = '55b0cb7576312ef0328321a49370d19b9947b1c5'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in {'praxis:examples:cadence-text-motion', 'praxis:examples:elastic-variable-type', 'praxis:examples:slipstream-text-flow', 'praxis:examples:monolith-lettering', 'praxis:examples:folio-editorial'}:
                expected = 'a324679a9c8871642e2bfd3c307833d697539d52'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"].startswith('praxis:templates:') or x["catalog_id"] in ('praxis:examples:tactile-controls', 'praxis:examples:working-parts'):
                expected = 'f40d331dccf97ce0e0259bfb4be0d5781960cf31'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:templates:adit-descent':
                expected = 'd30d214ed29668d95f1394cf04fba5b88fa6234a'
            if x["catalog_id"] == 'praxis:examples:outbound-star-flight':
                expected = '41bf22e638917e96590b37109bd252f624380046'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:orion-living-face':
                expected = '6c93c74085b5bb1b9183537f2bfa27d1303bfa11'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:beacon-island-diorama':
                expected = 'b6bb080567b63ee721c4ae10d0ded35fa390a00b'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in {'praxis:examples:heft-rigid-bodies', 'praxis:examples:tether-balanced-mobile', 'praxis:examples:atrium-walkable-gallery'}:
                expected = '5a2a3620bfa6805f19f2dd19e7479ff1a6c11a6c' if x["catalog_id"] == 'praxis:examples:atrium-walkable-gallery' else '6366ca6696ed86d61cbdfd06cf78525f13e8c122'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in {'praxis:examples:hawser-gesture-sheet', 'praxis:examples:relay-shared-continuity', 'praxis:examples:overture-timeline-scene', 'praxis:examples:reversal-interruption-bench'}:
                expected = '04199f36a6e19f2961a15d7127958f6011fcf79e'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:pressing-audio-print':
                expected = 'dd4c0bf17a85800bcf23e7225ab306ecb8ecd733'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:tidebell-generative-soundscape':
                expected = '92e0c12384493dba82d100bf1c8db9d8a006add0'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in {'praxis:examples:detent-interface-sounds'}:
                expected = '92e0c12384493dba82d100bf1c8db9d8a006add0'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:landscape-motion-optional':
                expected = 'bab0398e912062b7f24a7e4677d14a2dd9bf4eed'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in {'praxis:examples:carve-boolean-solid', 'praxis:examples:glasswork-refraction', 'praxis:examples:nave-light-shafts', 'praxis:examples:wake-particle-trails'}:
                expected = 'e11f14a639a3613e5cbe752002e1e56b679ec8c4'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in {'praxis:examples:cumulus-volumetric-clouds', 'praxis:examples:doorway-portal', 'praxis:examples:filament-procedural-lamp', 'praxis:examples:seachange-environment-transition'}:
                expected = '04199f36a6e19f2961a15d7127958f6011fcf79e'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] == 'praxis:examples:ascent-atmosphere':
                expected = 'bab0398e912062b7f24a7e4677d14a2dd9bf4eed'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in {'praxis:examples:tare-model-weight', 'praxis:examples:trace-reference-object', 'praxis:examples:meld-distance-sculpture'}:
                expected = 'ec63faa366748165f50cc5856e2db386fda73d6d'
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            if x["catalog_id"] in expressive_ids:
                self.assertEqual(x["source_repo"], "S-Pillow/praxis")
            self.assertEqual(x["source_ref"], expected, x["catalog_id"])
            self.assertIn(x["source_ref"], x["source_url"], x["catalog_id"])

    def test_required_fields_and_values(self):
        required = SCHEMA["required"]
        props = SCHEMA["properties"]
        for x in self.entries:
            self.assertTrue(set(required) <= set(x), x.get("catalog_id"))
            self.assertTrue(re.fullmatch(props["catalog_id"]["pattern"], x["catalog_id"]), x["catalog_id"])
            for field in ["entry_type","asset_license_status","redistribution_status","evidence_status","specialist_use"]:
                self.assertIn(x[field], props[field]["enum"], (x["catalog_id"],field))
            self.assertTrue(x["original_name"], x["catalog_id"])
            self.assertTrue(x["source_path_or_key"], x["catalog_id"])
            self.assertIn(x["source_repo"], x["source_url"])
            self.assertTrue(x["license_evidence_url"].startswith("https://github.com/"))

    def test_no_unreviewed_redistribution(self):
        self.assertEqual({x["catalog_id"] for x in self.entries if x["redistribution_status"] == "approved_for_bundle"},
                         APPROVED_BUNDLE_IDS)
        row = self.by_id['mengto:examples:threejs-landscape']
        self.assertEqual(row['preview_reference'], 'catalog/examples/mengto-landscape/index.html')
        self.assertEqual(row['source_ref'], '3cc93458c4949c39a04e938ea7892a1d6d3d40bf')
        self.assertEqual(row['asset_license_status'], 'not_applicable')
        for name in ('index.html', 'assets/three.min.js', 'LICENSE-MENGTO.txt', 'LICENSE-THREE.txt'):
            self.assertTrue((ROOT / 'catalog/examples/mengto-landscape/' / name).is_file())
        # The upstream original and its adaptation stay separate files and separate records.
        adaptation = self.by_id['praxis:examples:landscape-motion-optional']
        self.assertIn(row['catalog_id'], adaptation['related_entry_ids'])
        self.assertIn(adaptation['catalog_id'], row['related_entry_ids'])
        self.assertNotEqual(row['preview_reference'], adaptation['preview_reference'])
        original = (ROOT / row['preview_reference']).read_bytes()
        self.assertEqual(hashlib.sha1(b'blob %d\0' % len(original) + original).hexdigest(), '0596646ee26bf7bba7393023f1bd748d732c3023')
        self.assertFalse(list((ROOT / "catalog").rglob("*.ttf")), "bundled fonts not reviewed")
        self.assertFalse(list((ROOT / "catalog").rglob("*.webp")), "bundled image not reviewed")
        self.assertFalse(list((ROOT / "catalog").rglob("*.svg")), "bundled SVG not reviewed")

    def test_overlaps_preserve_both_source_entries(self):
        rel = json.loads((ROOT / "catalog/relations/overlaps.json").read_text(encoding="utf-8"))
        for r in rel:
            self.assertIn(r["left_id"], self.by_id)
            self.assertIn(r["right_id"], self.by_id)
            self.assertNotEqual(r["left_id"], r["right_id"])
            self.assertFalse(r["should_merge"])
            self.assertIn(r["review_status"], ["unreviewed", "source_compared", "candidate_explained"])

    def test_license_manifest_is_not_claimed_as_independent_verification(self):
        h = json.loads((ROOT / "catalog/provenance/hallmark-photo-manifest.json").read_text(encoding="utf-8"))
        m = json.loads((ROOT / "catalog/provenance/mengto-illustration-assets.json").read_text(encoding="utf-8"))
        self.assertEqual(len(h["items"]), 755)
        self.assertEqual(len(m["assets"]), 42)
        self.assertTrue(all(x["redistribution"] == "BLOCKED" for x in h["items"]))
        self.assertTrue(all(x["redistribution"] == "blocked_pending_review" for x in m["assets"]))

    def test_catalog_provenance_gaps_are_not_silenced(self):
        states = Counter(e["evidence_status"] for e in self.entries)
        self.assertGreater(states["source_inspected"], 0)
        self.assertGreater(states["candidate_unverified"], 0)
        # This is expected until source-level enrichment and license review are complete.

if __name__ == "__main__":
    unittest.main()
