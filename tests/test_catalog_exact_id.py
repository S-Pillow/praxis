"""Exact ID navigation reaches the whole existing inventory, without promoting evidence."""
from tests.current_catalog_contract import CURRENT_RECORDS
import json
import subprocess
import sys
import unittest

from scripts.search_catalog import ROOT, load_catalog, lookup_id


class ExactCatalogIdTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()

    def test_all_production_records_resolve_to_exact_original(self):
        self.assertEqual(len(self.rows), CURRENT_RECORDS)
        for row in self.rows:
            self.assertIs(lookup_id(row['catalog_id'], self.rows), row, row['catalog_id'])

    def test_case_whitespace_missing_and_explicit_filters(self):
        row = lookup_id(' UUPM:COLORS:6 ', self.rows)
        self.assertEqual(row['catalog_id'], 'uupm:colors:6')
        self.assertIsNone(lookup_id('uupm:colors:missing', self.rows))
        self.assertIsNone(lookup_id(row['catalog_id'], self.rows, entry_type='template'))
        self.assertIsNone(lookup_id(row['catalog_id'], self.rows, source='wrong/repo'))
        self.assertIs(lookup_id(row['catalog_id'], self.rows, source=row['source_repo'].upper()), row)
        self.assertIsNone(lookup_id(row['catalog_id'], self.rows, specialist_use='reference'))

    def run_exact(self, *args):
        result = subprocess.run([sys.executable, str(ROOT / 'scripts/search_catalog.py'),
                                 '--id', *args], cwd=ROOT, capture_output=True,
                                encoding='utf-8', timeout=45)
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def test_cli_follows_real_relationship_and_preserves_evidence(self):
        cid = 'open-design:examples:webgl-caustic-pool'
        item = self.run_exact(cid)['results'][0]
        self.assertIsNone(item['relevance_score'])
        self.assertIn('shimmering underwater light', item['keywords'])
        self.assertIn('open-design:templates:webgl-experience', item['related_entry_ids'])
        related = self.run_exact(item['related_entry_ids'][0])['results'][0]
        self.assertEqual(related['catalog_id'], item['related_entry_ids'][0])
        self.assertEqual(related['redistribution_status'], 'reference_only')
        self.assertTrue(related['source_ref'])
        font = self.run_exact('uupm:font-family:0001')['results'][0]
        self.assertEqual(font['evidence_status'], 'reported_by_upstream')
        self.assertNotIn('design_tokens', font)

    def test_exact_transport_preserves_unicode_under_legacy_codepage(self):
        import os
        cid = 'open-design:templates:webgl-experience'
        result = subprocess.run([sys.executable, str(ROOT / 'scripts/search_catalog.py'),
                                 '--id', cid], cwd=ROOT, capture_output=True,
                                env={**os.environ, 'PYTHONIOENCODING': 'cp1252'},
                                timeout=45)
        self.assertEqual(result.returncode, 0, result.stderr)
        item = json.loads(result.stdout.decode('ascii'))['results'][0]
        original = lookup_id(cid, self.rows)
        self.assertFalse(original['description'].isascii())
        self.assertEqual(item['description'], original['description'])

    def test_cli_missing_id_never_falls_back_to_keywords(self):
        self.assertEqual(self.run_exact('financial dashboard')['results'], [])
        self.assertEqual(self.run_exact('--type', 'template', 'uupm:colors:6')['results'], [])
        self.assertEqual(self.run_exact('--limit', '0', 'uupm:colors:6')['results'], [])


if __name__ == '__main__':
    unittest.main()
