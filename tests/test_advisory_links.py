"""Runtime advisory links remain optional, source-bound and outside ranking."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from scripts.recommend_design import recommend
from scripts.search_catalog import ROOT, advisory_context, load_advisory_links, load_catalog


class AdvisoryLinkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.index = {e['catalog_id']: e for e in cls.rows}
        cls.links = load_advisory_links()
        cls.manifest = json.loads((ROOT / 'docs/V17-VOCABULARY-PILOT.json').read_text(encoding='utf-8'))

    def test_index_matches_reviewed_manifest_and_real_headings(self):
        expected = {e['catalog_id']: e for e in self.manifest['records']
                    if 'advisory_cross_references' in e}
        example_links = {cid: row for cid, row in self.links.items()
                         if cid.startswith('open-design:examples:')}
        self.assertEqual(set(example_links), set(expected))
        self.assertEqual(len(expected), 13)
        self.assertEqual(sum(len(e['cards']) for e in example_links.values()), 39)
        for cid, entry in example_links.items():
            with self.subTest(cid=cid):
                record = expected[cid]
                self.assertEqual(entry['source_repo'], self.index[cid]['source_repo'])
                self.assertEqual(entry['source_ref'], self.index[cid]['source_ref'])
                for actual, original in (('implementation_path', 'source_path'),
                                         ('implementation_blob_sha1', 'source_blob_sha1'),
                                         ('source_observation', 'finding'), ('limitations', 'limits')):
                    self.assertEqual(entry[actual], record[original])
                cards = record['advisory_cross_references']
                self.assertEqual([c['card_id'] for c in entry['cards']],
                                 cards['motion_cards'] + cards['capability_cards'])
                for card in entry['cards']:
                    expected_path = ('skills/aipf-ui-ux/references/motion-craft.md'
                                     if card['card_id'].startswith('UX-M')
                                     else 'knowledge/capabilities/motion-graphics.md')
                    self.assertEqual(card['resource_path'], expected_path)
                    self.assertIn('## ' + card['heading'],
                                  (ROOT / expected_path).read_text(encoding='utf-8').splitlines())
                self.assertIsNotNone(advisory_context(self.index[cid], self.links))

    def test_focused_ranking_unchanged_and_legacy_does_not_load_index(self):
        query = 'moving highlight across letters'
        with patch('scripts.recommend_design.load_advisory_links', return_value={}):
            baseline = recommend(query, self.rows, decision='motion', platform='web')
        actual = recommend(query, self.rows, decision='motion', platform='web')
        matching = next(e for e in actual['references']
                        if e['catalog_id'] == 'open-design:examples:frame-logo-outro')
        self.assertEqual([c['card_id'] for c in matching['advisory_context']['cards']],
                         ['UX-M02', 'UX-M05', 'CAP-G01'])
        for row in actual['references']:
            row.pop('advisory_context', None)
        self.assertEqual(actual, baseline)
        with patch('scripts.recommend_design.load_advisory_links', side_effect=AssertionError('legacy read')):
            recommend('financial dashboard', self.rows)
            self.assertEqual(recommend('qzxqpraxismissing123', self.rows, decision='motion')['references'], [])

    def test_missing_index_and_stale_identity_do_not_invent_links(self):
        with tempfile.TemporaryDirectory() as directory:
            self.assertEqual(load_advisory_links(directory), {})
        entry = self.index['open-design:examples:frame-logo-outro']
        for field, value in (('source_ref', 'stale'), ('source_repo', 'other/repo'),
                             ('evidence_status', 'reported_by_upstream'),
                             ('catalog_id', 'missing')):
            self.assertIsNone(advisory_context(dict(entry, **{field: value}), self.links))
        self.assertIsNone(advisory_context(entry, {}))

    def test_cli_exact_and_focused_expose_same_evidence(self):
        cid = 'open-design:examples:vfx-text-cursor'
        env = {**os.environ, 'PYTHONIOENCODING': 'cp1252'}
        def run(script, *args):
            result = subprocess.run([sys.executable, str(ROOT / 'scripts' / script), *args],
                                    cwd=ROOT, env=env, capture_output=True, timeout=45)
            self.assertEqual(result.returncode, 0, result.stderr)
            return json.loads(result.stdout.decode('ascii'))
        exact = run('search_catalog.py', '--id', '--', cid)['results'][0]
        focused = run('recommend_design.py', '--decision', 'motion', '--platform', 'web',
                      '--', 'neon caret glow')
        found = next(e for e in focused['references'] if e['catalog_id'] == cid)
        self.assertEqual(exact['advisory_context'], found['advisory_context'])
        self.assertIn('No word-by-word reveal', exact['advisory_context']['limitations'])
        self.assertEqual(exact['redistribution_status'], 'reference_only')


if __name__ == '__main__':
    unittest.main()
