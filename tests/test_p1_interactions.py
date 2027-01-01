"""P1 reference studies: provenance, known-target retrieval and exact deltas."""
import hashlib
import json
import unittest

from scripts.search_catalog import ROOT, load_catalog, rank_entries, lookup_id
from scripts.recommend_design import recommend


class P1InteractionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.evidence = json.loads((ROOT / 'docs/V17-P1-INTERACTION-EVIDENCE.json').read_text(encoding='utf-8'))

    def test_original_source_and_provenance(self):
        evidence = self.evidence
        data = (ROOT / evidence['source_path']).read_bytes()
        # Windows checkout text conversion must not alter the canonical HTML.
        self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(),
                         evidence['source_blob_sha1'])
        ids = {row['catalog_id'] for row in self.rows}
        expressive = json.loads((ROOT / 'docs/V17-EXPRESSIVE-EVIDENCE.json').read_text(encoding='utf-8'))
        self.assertTrue(set(evidence['new_ids']).isdisjoint(expressive['new_ids']))
        self.assertEqual(set(evidence['new_ids']) | set(expressive['new_ids']) | {'praxis:examples:orion-living-face', 'praxis:examples:beacon-island-diorama', 'praxis:examples:outbound-star-flight', 'praxis:examples:cumulus-volumetric-clouds', 'praxis:examples:nave-light-shafts', 'praxis:examples:meld-distance-sculpture', 'praxis:examples:seachange-environment-transition', 'praxis:examples:hawser-gesture-sheet', 'praxis:examples:relay-shared-continuity', 'praxis:examples:overture-timeline-scene', 'praxis:examples:reversal-interruption-bench', 'praxis:examples:heft-rigid-bodies', 'praxis:examples:tether-balanced-mobile', 'praxis:examples:atrium-walkable-gallery', 'praxis:examples:tare-model-weight', 'praxis:examples:tactile-controls', 'praxis:examples:working-parts', 'praxis:examples:cadence-text-motion', 'praxis:examples:elastic-variable-type', 'praxis:examples:slipstream-text-flow', 'praxis:examples:monolith-lettering', 'praxis:examples:folio-editorial', 'praxis:examples:tidebell-generative-soundscape', 'praxis:examples:detent-interface-sounds', 'praxis:examples:pressing-audio-print', 'praxis:examples:filament-procedural-lamp', 'praxis:examples:trace-reference-object', 'praxis:examples:doorway-portal', 'praxis:examples:glasswork-refraction', 'praxis:examples:ascent-atmosphere', 'praxis:examples:landscape-motion-optional', 'praxis:examples:carve-boolean-solid', 'praxis:examples:wake-particle-trails', 'praxis:examples:lumen-product-showcase', 'praxis:examples:offset-creative-portfolio', 'praxis:examples:noctiluca-observatory', 'praxis:examples:undertow-current-field', 'praxis:examples:prism-optical-matter', 'praxis:examples:vesper-living-atmosphere', 'praxis:examples:mercury-liquid-surface', 'praxis:examples:aurora-kinetic-typography', 'praxis:examples:forma-geometry-of-light', 'praxis:examples:nebula-order-within-chaos', 'praxis:examples:solstice-field-experience', 'praxis:examples:section-geometric-cutaway'},
                         {i for i in ids if i.startswith('praxis:examples:')})
        for cid in evidence['new_ids']:
            row = lookup_id(cid, self.rows)
            self.assertEqual(row['source_ref'], evidence['source_commit'])
            self.assertEqual(row['source_repo'], 'S-Pillow/praxis')
            self.assertEqual(row['entry_type'], 'example')
            self.assertEqual(row['redistribution_status'], 'reference_only')
            self.assertEqual(row['platforms'], ['web'])
            self.assertTrue(set(row['related_entry_ids']) <= ids)
            self.assertIn(evidence['source_path'], row['preview_reference'])
            self.assertIn('id="' + row['preview_reference'].split('#')[1] + '"', data.decode())
            self.assertIn('Local Chromium', row['review_notes'])

    def test_p1_open_gap_queries_now_find_actual_examples(self):
        for query, cid, decision in (
            ('show the image caption when I point at it', 'praxis:examples:caption-reveal', 'interaction'),
            ('letters slide up out of a clipping box', 'praxis:examples:masked-glyph', 'motion'),
            ('button moves toward the pointer and springs back', 'praxis:examples:magnetic-control', 'interaction'),
        ):
            with self.subTest(cid=cid):
                matches = rank_entries(query, self.rows, entry_type='example', limit=5)
                self.assertIn(cid, [row['catalog_id'] for _, row in matches])
                focused = recommend(query, self.rows, platform='web', decision=decision)
                self.assertIn(cid, [row['catalog_id'] for row in focused['references']])
                self.assertLessEqual(len(focused['references']), 3)

    def test_source_backed_aliases_preserve_original_motion_rows(self):
        archived = json.loads((ROOT / 'tests/fixtures/retrieval-catalog-v16/entries/uupm-motion.json').read_bytes())
        current = json.loads((ROOT / 'catalog/entries/uupm-motion.json').read_bytes())
        original = {row['catalog_id']: row for row in archived}
        delta = {row['catalog_id']: row for row in self.evidence['motion_metadata_delta']}
        self.assertEqual(set(delta), {'uupm:motion:3', 'uupm:motion:7'})
        for row in current:
            before = original[row['catalog_id']]
            if row['catalog_id'] in delta:
                d = delta[row['catalog_id']]
                self.assertEqual(set(d['after']), {'keywords', 'related_entry_ids'})
                self.assertEqual({k: before[k] for k in d['before']}, d['before'])
                self.assertEqual(row, {**before, **d['after']})
            else:
                self.assertEqual(row, before)
        for query, cid in (('button follows the pointer','uupm:motion:3'),
                           ('cards enter one after another','uupm:motion:7')):
            hits = rank_entries(query, self.rows, entry_type='motion_preset', limit=5)
            self.assertIn(cid, [row['catalog_id'] for _, row in hits])


if __name__ == '__main__':
    unittest.main()
