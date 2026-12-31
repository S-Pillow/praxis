"""Original full-page composition evidence and discovery."""
import hashlib
import json
import unittest
from scripts.search_catalog import ROOT, load_catalog, lookup_id, rank_entries
from scripts.recommend_design import recommend


class LumenShowcaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.evidence = json.loads((ROOT / 'docs/V17-LUMEN-SHOWCASE-EVIDENCE.json').read_text(encoding='utf-8'))
        cls.row = lookup_id('praxis:examples:lumen-product-showcase', cls.rows)

    def test_pinned_complete_composition(self):
        e, row = self.evidence, self.row
        data = (ROOT / e['source_path']).read_bytes()
        self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(), e['source_blob_sha1'])
        self.assertEqual(row['source_ref'], e['source_commit'])
        self.assertEqual(row['source_repo'], 'S-Pillow/praxis')
        self.assertEqual(row['entry_type'], 'example')
        self.assertEqual(row['redistribution_status'], 'reference_only')
        self.assertEqual(row['upstream_dependencies'], [])
        self.assertEqual(row['platforms'], ['web'])
        self.assertTrue(set(row['related_entry_ids']) <= {r['catalog_id'] for r in self.rows})
        self.assertIn('praxis:styles:atmospheric-botanical-editorial', row['related_entry_ids'])
        for fragment in ('id="scene"', 'id="light"', 'id="details"', 'id="brightness"', '<noscript>', 'prefers-reduced-motion'):
            self.assertIn(fragment, data.decode())

    def test_full_composition_discovery(self):
        cid = self.row['catalog_id']
        for query, decision in (
            ('cinematic product showcase', 'composition'),
            ('live material and light preview', 'interaction'),
            ('sculptural product hero editorial product storytelling', 'composition'),
        ):
            with self.subTest(query=query):
                typed = rank_entries(query, self.rows, entry_type='example', limit=5)
                self.assertIn(cid, [row['catalog_id'] for _, row in typed])
                focused = recommend(query, self.rows, decision=decision, platform='web')
                self.assertIn(cid, [row['catalog_id'] for row in focused['references']])
                self.assertLessEqual(len(focused['references']), 3)

    def test_general_editorial_storytelling_is_not_an_exclusive_target(self):
        # Run 51910667162 recorded three competing editorial references for
        # this broad phrase. Preserve known-item direct discovery without
        # requiring any single showcase in a general three-result shortlist.
        query = 'editorial product storytelling'
        typed = rank_entries(query, self.rows, entry_type='example', limit=5)
        self.assertIn(self.row['catalog_id'], [r['catalog_id'] for _, r in typed])
        focused = recommend(query, self.rows, decision='composition', platform='web')
        self.assertEqual(focused['selection_scope'], 'decision_focused')
        self.assertTrue(focused['references'])
        self.assertLessEqual(len(focused['references']), 3)


if __name__ == '__main__':
    unittest.main()
