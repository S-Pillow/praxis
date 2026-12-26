"""Template vocabulary evidence is distinct from standalone implementations."""
import json
import subprocess
import sys
import unittest

from scripts.search_catalog import ROOT, load_catalog, load_advisory_links, rank_entries


class TemplateVocabularyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads((ROOT / 'docs/V17-TEMPLATE-VOCABULARY.json').read_text(encoding='utf-8'))
        cls.rows = load_catalog()
        cls.index = {e['catalog_id']: e for e in cls.rows}
        cls.links = load_advisory_links()

    def test_template_identity_evidence_and_exact_metadata(self):
        records = self.manifest['records']
        self.assertEqual(len(records), 9)
        self.assertEqual(len({r['catalog_id'] for r in records}), 9)
        self.assertEqual(sum(len(r['after']['keywords']) - len(r['before']['keywords'])
                             for r in records), 33)
        examples = json.loads((ROOT / 'docs/V17-VOCABULARY-PILOT.json').read_text(encoding='utf-8'))
        self.assertEqual(set(self.links),
                         {e['catalog_id'] for e in examples['records'] if 'advisory_cross_references' in e}
                         | {r['catalog_id'] for r in records})
        for r in records:
            with self.subTest(cid=r['catalog_id']):
                row = self.index[r['catalog_id']]
                ex = self.index[r['example_id']]
                self.assertEqual(row['entry_type'], 'template')
                self.assertEqual(ex['entry_type'], 'example')
                self.assertEqual(row['source_ref'], self.manifest['upstream_commit'])
                self.assertEqual(ex['source_ref'], row['source_ref'])
                self.assertEqual(row['source_path_or_key'], r['recipe_path'])
                self.assertEqual(row['redistribution_status'], 'reference_only')
                self.assertEqual({k: row[k] for k in r['after']}, r['after'])
                self.assertEqual(r['after']['related_entry_ids'],
                                 r['before']['related_entry_ids'] + [r['example_id']])
                self.assertIn('not standalone template implementation', row['review_notes'])
                for key in ('recipe_blob_sha1', 'example_blob_sha1'):
                    self.assertRegex(r[key], r'^[0-9a-f]{40}$')
                self.assertTrue(r['recipe_lines'] and r['example_lines'])
                link = self.links[r['catalog_id']]
                self.assertEqual(link['source_repo'], row['source_repo'])
                self.assertEqual(link['source_ref'], row['source_ref'])
                self.assertEqual(link['implementation_path'], r['example_path'])
                self.assertEqual(link['implementation_blob_sha1'], r['example_blob_sha1'])
                self.assertEqual(link['limitations'], r['limitations'])
                self.assertIn('no standalone template implementation verified', link['source_observation'])
                self.assertEqual(link['cards'], self.links.get(ex['catalog_id'], {}).get('cards', []))

    def test_template_specific_natural_language_discovery(self):
        for query, name in (
            ('nested card borders', 'web-prototype-taste-soft'),
            ('uneven bento grid', 'web-prototype-taste-editorial'),
            ('oversized numeral hero', 'web-prototype-taste-brutalist'),
            ('narrow reading column', 'blog-post'),
            ('strikethrough headline', 'magazine-poster'),
            ('metric cards with deltas', 'dashboard'),
            ('headline tracking animation', 'motion-frames'),
            ('animated Japanese lettering', 'sprite-animation'),
            ('gradient filled letters', 'html-ppt-obsidian-claude-gradient'),
        ):
            with self.subTest(query=query):
                matches = rank_entries(query, self.rows, entry_type='template', limit=5)
                self.assertIn('open-design:templates:' + name, [row['catalog_id'] for _, row in matches])

    def test_exact_cli_discloses_recipe_and_example_boundary(self):
        cid = 'open-design:templates:html-ppt-obsidian-claude-gradient'
        result = subprocess.run([sys.executable, str(ROOT / 'scripts/search_catalog.py'),
                                 '--id', '--', cid], cwd=ROOT, capture_output=True, timeout=45)
        self.assertEqual(result.returncode, 0, result.stderr)
        row = json.loads(result.stdout.decode('ascii'))['results'][0]
        self.assertEqual(row['catalog_id'], cid)
        self.assertIn('open-design:examples:html-ppt-obsidian-claude-gradient', row['related_entry_ids'])
        self.assertIn('no standalone template implementation verified',
                      row['advisory_context']['source_observation'])
        self.assertIn('static gradient is not animated gradient',
                      row['advisory_context']['limitations'])


if __name__ == '__main__':
    unittest.main()
