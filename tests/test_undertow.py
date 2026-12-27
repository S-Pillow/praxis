"""Original procedural-current composition: provenance and bounded discovery."""
import hashlib
import json
import unittest
from scripts.search_catalog import ROOT, load_catalog, lookup_id, rank_entries
from scripts.recommend_design import recommend


class UndertowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.evidence = json.loads((ROOT / 'docs/V17-UNDERTOW-EVIDENCE.json').read_text(encoding='utf-8'))
        cls.row = lookup_id('praxis:examples:undertow-current-field', cls.rows)

    def test_exact_source_and_reference_only_contract(self):
        e, row = self.evidence, self.row
        data = (ROOT / e['source_path']).read_bytes()
        self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(), e['source_blob_sha1'])
        self.assertEqual(hashlib.sha256(data).hexdigest(), e['source_sha256'])
        self.assertEqual(row['source_ref'], e['source_commit'])
        self.assertEqual(row['source_repo'], 'S-Pillow/praxis')
        self.assertEqual(row['entry_type'], 'example')
        self.assertEqual(row['redistribution_status'], 'reference_only')
        self.assertEqual(row['upstream_dependencies'], [])
        self.assertEqual(row['platforms'], ['web'])
        self.assertTrue(set(row['related_entry_ids']) <= {r['catalog_id'] for r in self.rows})
        for fragment in ('COUNT=2400', 'id="ribbons"', 'id="pulse"', 'id="pause"', 'id="fallback"', 'prefers-reduced-motion'):
            self.assertIn(fragment, data.decode())

    def test_named_reference_retrieval(self):
        cid = self.row['catalog_id']
        query = 'UNDERTOW procedural current field'
        typed = rank_entries(query, self.rows, entry_type='example', limit=5)
        self.assertIn(cid, [row['catalog_id'] for _, row in typed])
        focused = recommend(query, self.rows, decision='composition', platform='web')
        self.assertIn(cid, [row['catalog_id'] for row in focused['references']])
        self.assertLessEqual(len(focused['references']), 3)


if __name__ == '__main__':
    unittest.main()
