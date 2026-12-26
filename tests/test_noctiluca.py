"""Original immersive composition provenance and bounded discovery."""
import hashlib
import json
import unittest
from scripts.search_catalog import ROOT, load_catalog, lookup_id, rank_entries
from scripts.recommend_design import recommend


class NoctilucaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.evidence = json.loads((ROOT / 'docs/V17-NOCTILUCA-EVIDENCE.json').read_text(encoding='utf-8'))
        cls.row = lookup_id('praxis:examples:noctiluca-observatory', cls.rows)

    def test_source_identity_and_limits(self):
        e, row = self.evidence, self.row
        data = (ROOT / e['source_path']).read_bytes()
        self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(),
                         e['source_blob_sha1'])
        self.assertEqual(row['source_ref'], e['source_commit'])
        self.assertEqual(row['source_repo'], 'S-Pillow/praxis')
        self.assertEqual(row['entry_type'], 'example')
        self.assertEqual(row['redistribution_status'], 'reference_only')
        self.assertEqual(row['upstream_dependencies'], [])
        self.assertEqual(row['platforms'], ['web'])
        self.assertTrue(set(row['related_entry_ids']) <= {r['catalog_id'] for r in self.rows})
        for fragment in ('id="near-layer"', 'id="contours"', 'id="intensity"', 'id="follow"',
                         'prefers-reduced-motion', '<noscript>'):
            self.assertIn(fragment, data.decode())

    def test_specific_composition_discovery(self):
        cid = self.row['catalog_id']
        for query, decision in (
            ('NOCTILUCA immersive landscape storytelling', 'composition'),
            ('procedural SVG terrain contours', 'graphics'),
            ('pointer responsive landscape light', 'interaction'),
        ):
            with self.subTest(query=query):
                typed = rank_entries(query, self.rows, entry_type='example', limit=5)
                self.assertIn(cid, [row['catalog_id'] for _, row in typed])
                focused = recommend(query, self.rows, decision=decision, platform='web')
                self.assertIn(cid, [row['catalog_id'] for row in focused['references']])
                self.assertLessEqual(len(focused['references']), 3)


if __name__ == '__main__':
    unittest.main()
