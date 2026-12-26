"""Evidence-backed vocabulary pilot; metadata only, not visual validation."""
import json
import unittest

from scripts.retrieval_benchmark import ROOT, HISTORICAL_CATALOG
from scripts.recommend_design import recommend
from scripts.search_catalog import load_catalog, rank_entries


class VocabularyPilotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.index = {e['catalog_id']: e for e in cls.rows}
        cls.manifest = json.loads((ROOT / 'docs/V17-VOCABULARY-PILOT.json').read_text(encoding='utf-8'))

    def test_exact_metadata_delta_and_relationship_targets(self):
        filename = 'open-design-examples.json'
        old = json.loads((ROOT / HISTORICAL_CATALOG / 'entries' / filename).read_bytes())
        current = json.loads((ROOT / 'catalog/entries' / filename).read_bytes())
        expected = {e['catalog_id']: e for e in self.manifest['records']}
        self.assertEqual(len(expected), len(self.manifest['records']))
        self.assertEqual([e['catalog_id'] for e in old], [e['catalog_id'] for e in current])
        changed = set()
        for before, after in zip(old, current):
            if before == after:
                continue
            cid = before['catalog_id']
            entry = expected[cid]
            self.assertEqual({k: before[k] for k in entry['before']}, entry['before'])
            self.assertEqual(after, {**before, **entry['after']})
            self.assertEqual(after['source_ref'], self.manifest['upstream_commit'])
            self.assertEqual(after['redistribution_status'], 'reference_only')
            self.assertRegex(entry['source_blob_sha1'], r'^[0-9a-f]{40}$')
            self.assertTrue(entry['line_ranges'] and entry['finding'] and entry['limits'])
            for target in after['related_entry_ids']:
                self.assertIn(target, self.index)
                self.assertNotEqual(cid, target)
            changed.add(cid)
        self.assertEqual(changed, set(expected))

    def test_paired_technical_and_plain_language_discovery(self):
        cases = [
            ('composition', 'gradient text', 'gradient filled letters', 'html-ppt-obsidian-claude-gradient'),
            ('motion', 'typewriter animation', 'letters appear one by one', 'velar-luxury-real-estate'),
            ('interaction', 'shared element transition', 'image expands from grid to fullscreen',
             'webgl-pixel-reveal-gallery'),
            ('graphics', 'water caustics', 'shimmering underwater light', 'webgl-caustic-pool'),
        ]
        for decision, technical, plain, name in cases:
            for query in (technical, plain):
                with self.subTest(query=query):
                    result = recommend(query, self.rows, decision=decision, platform='web')
                    ids = [e['catalog_id'] for e in result['references']]
                    self.assertIn('open-design:examples:' + name, ids)
                    self.assertLessEqual(len(ids), 3)
                    self.assertTrue(all(e['evidence_status'] == 'source_inspected'
                                        for e in result['references']))

    def test_second_increment_plain_language_discovery(self):
        for decision, query, name in (
            ('motion', 'moving highlight across letters', 'frame-logo-outro'),
            ('motion', 'RGB split text', 'frame-glitch-title'),
            ('graphics', 'cursor bends liquid flow', 'webgl-liquid-iridescence'),
            ('graphics', 'molten chrome effect', 'webgl-liquid-metal'),
            ('graphics', 'spiraling glowing stars', 'webgl-particle-galaxy'),
            ('graphics', 'merging liquid blobs', 'webgl-raymarched-hero'),
        ):
            with self.subTest(query=query):
                result = recommend(query, self.rows, decision=decision, platform='web')
                self.assertIn('open-design:examples:' + name,
                              [e['catalog_id'] for e in result['references']])
                self.assertLessEqual(len(result['references']), 3)

    def test_third_increment_plain_language_discovery(self):
        for decision, query, name in (
            ('composition', 'nested card borders', 'web-prototype-taste-soft'),
            ('graphics', 'scroll driven camera depth', 'webgl-depth-gallery'),
            ('graphics', 'images bend while scrolling', 'webgl-distortion-grain'),
            ('graphics', 'images glide sideways', 'webgl-horizontal-parallax'),
            ('data-visualization', 'chart line draws itself', 'frame-data-chart-nyt'),
            ('data-visualization', 'viewport clamped tooltip', 'social-media-matrix-tracker-template'),
            ('motion', 'neon caret glow', 'vfx-text-cursor'),
        ):
            with self.subTest(query=query):
                result = recommend(query, self.rows, decision=decision, platform='web')
                self.assertIn('open-design:examples:' + name,
                              [e['catalog_id'] for e in result['references']])
                self.assertLessEqual(len(result['references']), 3)

    def test_advisory_cross_references_resolve_to_existing_cards(self):
        motion = (ROOT / 'skills/aipf-ui-ux/references/motion-craft.md').read_text(encoding='utf-8')
        capabilities = (ROOT / 'knowledge/capabilities/motion-graphics.md').read_text(encoding='utf-8')
        linked = [e for e in self.manifest['records'] if 'advisory_cross_references' in e]
        self.assertEqual(len(linked), 13)
        for entry in linked:
            refs = entry['advisory_cross_references']
            for card in refs['motion_cards']:
                self.assertIn('## ' + card + ' ', motion)
            for card in refs['capability_cards']:
                self.assertIn('## ' + card + '\n', capabilities)

    def test_related_template_is_returned_without_extra_lookup(self):
        result = recommend('gradient filled letters', self.rows, decision='composition', platform='web')
        row = next(e for e in result['references']
                   if e['catalog_id'] == 'open-design:examples:html-ppt-obsidian-claude-gradient')
        self.assertIn('open-design:templates:html-ppt-obsidian-claude-gradient', row['related_entry_ids'])
        self.assertEqual(row['redistribution_status'], 'reference_only')

    def test_direct_search_can_match_new_alias(self):
        hits = rank_entries('shimmering underwater light', self.rows, entry_type='example', limit=5)
        self.assertIn('open-design:examples:webgl-caustic-pool', [e['catalog_id'] for _, e in hits])


if __name__ == '__main__':
    unittest.main()
