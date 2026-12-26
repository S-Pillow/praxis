"""Art direction: exact source tokens, optional discovery and copy-only revision."""
import hashlib
import json
import unittest

from scripts.search_catalog import ROOT, load_catalog, lookup_id, rank_entries
from scripts.recommend_design import recommend


def git_blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


class ArtDirectionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.evidence = json.loads((ROOT / 'docs/V17-ART-DIRECTION-EVIDENCE.json').read_text(encoding='utf-8'))
        cls.style = lookup_id(cls.evidence['style_id'], cls.rows)

    def test_exact_source_and_tokens(self):
        e, row = self.evidence, self.style
        card = (ROOT / e['source_path']).read_bytes()
        html = (ROOT / e['preview_path']).read_bytes()
        self.assertEqual(git_blob(card), e['source_blob_sha1'])
        self.assertEqual(git_blob(html), e['preview_blob_sha1'])
        self.assertEqual(row['source_ref'], e['source_commit'])
        self.assertEqual(row['entry_type'], 'style')
        self.assertEqual(row['redistribution_status'], 'reference_only')
        self.assertEqual(row['upstream_dependencies'], [])
        css = html.decode().split('<style>', 1)[1].split('</style>', 1)[0].lower()
        tokens = row['design_tokens']
        for key, expected in {
            'background':'#141817', 'primary_text':'#F2EEE4', 'secondary_text':'#B8B9B3',
            'accent':'#A6E3BA', 'divider':'#414B45', 'card_surface':'#222B28',
            'button_surface':'#26342D', 'interactive_border':'#82998B',
            'modal_surface':'#202A25',
        }.items():
            self.assertEqual(tokens[key], expected)
            self.assertIn(expected.lower(), css)
            self.assertIn(expected, card.decode())
        for key, expected in {
            'forest_sage_gradient':'linear-gradient(135deg, #254334, #8DAD8D)',
            'plum_rose_gradient':'linear-gradient(135deg, #593B4C, #B18B89)',
        }.items():
            self.assertEqual(tokens[key], expected)
            self.assertIn(expected.lower().replace(' ', ''), css.replace(' ', ''))
        self.assertEqual(tokens['max_content_width'], '960px')
        self.assertIn('max-width:960px', css)

    def test_bidirectional_links_and_copy_boundary(self):
        e, row = self.evidence, self.style
        self.assertEqual(set(row['related_entry_ids']),
                         {d['catalog_id'] for d in e['example_relationship_delta']})
        for d in e['example_relationship_delta']:
            example = lookup_id(d['catalog_id'], self.rows)
            self.assertEqual({k: example[k] for k in d['after']}, d['after'])
            self.assertEqual(d['after']['related_entry_ids'],
                             d['before']['related_entry_ids'] + [row['catalog_id']])
        html = (ROOT / e['preview_path']).read_text(encoding='utf-8')
        for change in e['copy_revision']['changes']:
            self.assertNotIn(change['before'], html)
            self.assertEqual(html.count(change['after']), 1)
            html = html.replace(change['after'], change['before'])
        self.assertEqual(git_blob(html.encode()), e['original_expressive_source']['blob'])

    def test_style_is_discoverable_not_mandatory(self):
        cid = self.style['catalog_id']
        for query in ('Atmospheric Botanical Editorial', 'forest charcoal and warm ivory',
                      'mint sage and dusty rose'):
            with self.subTest(query=query):
                typed = rank_entries(query, self.rows, entry_type='style', limit=5)
                self.assertIn(cid, [row['catalog_id'] for _, row in typed])
                focused = recommend(query, self.rows, decision='direction', platform='web')
                self.assertIn(cid, [row['catalog_id'] for row in focused['references']])
                self.assertLessEqual(len(focused['references']), 3)
        preserved = recommend('Keep current theme. Atmospheric Botanical Editorial.',
                              self.rows, decision='direction', platform='web')
        self.assertNotIn(cid, [row['catalog_id'] for row in preserved['references']])


if __name__ == '__main__':
    unittest.main()
