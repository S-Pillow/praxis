"""Original complete creative portfolio: evidence and discovery."""
import hashlib
import json
import unittest
from scripts.search_catalog import ROOT, load_catalog, lookup_id, rank_entries
from scripts.recommend_design import recommend


class OffsetPortfolioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.evidence = json.loads((ROOT / 'docs/V17-OFFSET-PORTFOLIO-EVIDENCE.json').read_text(encoding='utf-8'))
        cls.row = lookup_id('praxis:examples:offset-creative-portfolio', cls.rows)

    def test_original_source(self):
        e, row = self.evidence, self.row
        data = (ROOT / e['source_path']).read_bytes()
        self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(),
                         e['motion_revision']['source_blob_sha1'])
        self.assertEqual(row['source_ref'], e['motion_revision']['source_commit'])
        self.assertEqual(row['source_repo'], 'S-Pillow/praxis')
        self.assertEqual(row['entry_type'], 'example')
        self.assertEqual(row['redistribution_status'], 'reference_only')
        self.assertEqual(row['upstream_dependencies'], [])
        self.assertEqual(row['platforms'], ['web'])
        self.assertTrue(set(row['related_entry_ids']) <= {r['catalog_id'] for r in self.rows})
        for fragment in ('id="stage"', 'id="progress"', 'id="filters"', 'id="projects"',
                         'id="detail"', 'prefers-reduced-motion', '<noscript>',
                         'id="motion-toggle"', 'orbit-a', 'orbit-b', 'orbit-c',
                         'animation-play-state:paused', 'motion-reduced'):
            self.assertIn(fragment, data.decode())

    def test_portfolio_discovery(self):
        cid = self.row['catalog_id']
        for query, decision in (
            ('OFFSET expressive creative portfolio', 'composition'),
            ('filterable project gallery', 'interaction'),
            ('scroll linked decorative parallax opposing layer movement', 'motion'),
        ):
            with self.subTest(query=query):
                typed = rank_entries(query, self.rows, entry_type='example', limit=5)
                self.assertIn(cid, [row['catalog_id'] for _, row in typed])
                focused = recommend(query, self.rows, decision=decision, platform='web')
                self.assertIn(cid, [row['catalog_id'] for row in focused['references']])
                self.assertLessEqual(len(focused['references']), 3)


if __name__ == '__main__':
    unittest.main()
