"""Expressive reference provenance and bounded discovery."""
import hashlib
import json
import unittest
from scripts.search_catalog import ROOT, load_catalog, lookup_id, rank_entries
from scripts.recommend_design import recommend


class ExpressiveReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.evidence = json.loads((ROOT / 'docs/V17-EXPRESSIVE-EVIDENCE.json').read_text(encoding='utf-8'))

    def test_pinned_original_source_and_relationships(self):
        e = self.evidence
        data = (ROOT / e['source_path']).read_bytes()
        revision = e['copy_revision']
        self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(),
                         revision['source_blob_sha1'])
        original = data.decode('utf-8')
        for edit in revision['changes']:
            self.assertEqual(original.count(edit['after']), 1)
            original = original.replace(edit['after'], edit['before'])
        old = original.encode('utf-8')
        self.assertEqual(hashlib.sha1(f'blob {len(old)}\0'.encode() + old).hexdigest(),
                         e['source_blob_sha1'])
        self.assertEqual(len(e['new_ids']), 3)
        ids = {row['catalog_id'] for row in self.rows}
        for cid in e['new_ids']:
            row = lookup_id(cid, self.rows)
            self.assertEqual(row['source_ref'], revision['source_commit'])
            self.assertEqual(row['source_repo'], 'S-Pillow/praxis')
            self.assertEqual(row['redistribution_status'], 'reference_only')
            self.assertEqual(row['platforms'], ['web'])
            self.assertEqual(row['upstream_dependencies'], [])
            self.assertTrue(set(row['related_entry_ids']) <= ids)
            self.assertIn('id="' + row['preview_reference'].split('#')[1] + '"', data.decode())
            self.assertIn('Local Chromium', row['review_notes'])

    def test_focused_and_typed_discovery(self):
        for query, name, decision in (
            ('scrambled letters resolve into words', 'text-scramble', 'motion'),
            ('color spreads from the pointer', 'directional-reveal', 'interaction'),
            ('tile grows into detail view', 'expanding-gallery', 'interaction'),
        ):
            with self.subTest(query=query):
                cid = 'praxis:examples:' + name
                typed = rank_entries(query, self.rows, entry_type='example', limit=5)
                self.assertIn(cid, [row['catalog_id'] for _, row in typed])
                focused = recommend(query, self.rows, decision=decision, platform='web')
                self.assertIn(cid, [row['catalog_id'] for row in focused['references']])
                self.assertLessEqual(len(focused['references']), 3)


if __name__ == '__main__':
    unittest.main()
