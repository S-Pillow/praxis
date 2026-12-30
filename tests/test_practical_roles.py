"""V17-07: reviewed roles describe a reference; they never select one."""
from tests.current_catalog_contract import CONTRACT
import copy
import hashlib
import json
import unittest
from unittest.mock import patch

from scripts import recommend_design as rd
from scripts.search_catalog import ROOT, load_catalog, lookup_id


class PracticalRoleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.data = json.loads((ROOT / rd.PRACTICAL_ROLE_INDEX).read_text(encoding='utf-8'))
        cls.records = cls.data['records']

    def test_records_are_bound_to_the_catalog_source(self):
        self.assertEqual(rd.load_practical_roles(), self.records)
        self.assertEqual(len(self.records), CONTRACT['practical_role_records'])
        for cid, item in self.records.items():
            row = lookup_id(cid, self.rows)
            self.assertIn(item['role'], self.data['roles'])
            self.assertTrue(item['observed'].endswith('.'))
            self.assertEqual((row['source_repo'], row['source_ref'], row['source_path_or_key']),
                             (item['source_repo'], item['source_ref'], item['catalog_source_path']))
            if item['source_repo'] == 'S-Pillow/praxis' and item.get('inspected_source_blob'):
                data = (ROOT / item['inspected_source_path']).read_bytes()
                self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(), item['inspected_source_blob'])

    def test_every_first_party_example_has_a_role(self):
        self.assertLessEqual({r['catalog_id'] for r in self.rows if r['catalog_id'].startswith('praxis:examples:')}, set(self.records))

    def test_role_tells_the_agent_what_a_reference_is_not(self):
        refs = rd.recommend('A three screen mobile onboarding flow', self.rows, decision='composition', platform='mobile')['references']
        row = next(r for r in refs if r['catalog_id'] == 'open-design:examples:mobile-onboarding')
        self.assertEqual(row['practical_role']['role'], 'static_screens')
        self.assertIn('no working navigation', row['practical_role']['observed'])

    def test_roles_never_change_selection(self):
        for query, decision in (('expanding photo gallery', 'interaction'), ('photography studio portfolio', 'composition'),
                                ('liquid metal reflections', 'graphics')):
            ids = lambda: [(r['catalog_id'], r['relevance_score']) for r in rd.recommend(query, self.rows, decision=decision)['references']]
            with_roles = ids()
            with patch.object(rd, 'load_practical_roles', return_value={}):
                self.assertEqual(ids(), with_roles)

    def test_stale_or_alternative_source_gets_no_role(self):
        row = copy.deepcopy(lookup_id('praxis:examples:offset-creative-portfolio', self.rows))
        self.assertEqual(rd.practical_role(row, self.records)['role'], 'complete_composition')
        self.assertIsNone(rd.practical_role({**row, 'source_ref': '0' * 40}, self.records))
        self.assertIsNone(rd.practical_role({**row, '_implementation_path': {'path_id': 'x'}}, self.records))
        self.assertEqual(rd.load_practical_roles(ROOT / 'missing'), {})


if __name__ == '__main__':
    unittest.main()
