"""V17-05: explicit affirmative requirements are not negative-scope items."""
import unittest

from scripts.recommend_design import analyse_task, query_terms, recommend


class MixedClauseTests(unittest.TestCase):
    def assert_constraints(self, task, prohibited, positive):
        signals = analyse_task(task)
        self.assertEqual(signals['prohibited'], prohibited)
        words = query_terms(task, signals)
        self.assertTrue(set(positive) <= set(words), (task, words))
        self.assertFalse({word for item in prohibited for word in item} & set(words))
        return signals

    def test_reported_mixed_clause(self):
        self.assert_constraints('No parallax, must support keyboard and reduced motion.',
                                [('parallax',)], ['keyboard', 'reduced', 'motion'])

    def test_issue_40_representative_required_suffix(self):
        # Synthetic wording based on the public finding, not the private Q5 trace.
        task = ('Design a café page with literal a;b $(noop). No assets or dependencies, '
                'keyboard navigation and reduced motion required.')
        self.assert_constraints(task, [('assets',), ('dependencies',)],
                                ['keyboard', 'navigation', 'reduced', 'motion'])

    def test_affirmative_and_later_independent_prohibition(self):
        self.assert_constraints('No parallax and must support keyboard, no flashing.',
                                [('parallax',), ('flashing',)], ['keyboard'])

    def test_other_explicit_positive_boundaries(self):
        for cue in ('should support', 'needs to support', 'has to support',
                    'have to support', 'ensure'):
            with self.subTest(cue=cue):
                self.assert_constraints(f'Avoid parallax, {cue} keyboard accessibility.',
                                        [('parallax',)], ['keyboard', 'accessibility'])

    def test_compound_prohibitions_and_negated_requirements(self):
        for task, expected in (
            ('Do not use dark mode or glassmorphism.', [('dark', 'mode'), ('glassmorphism',)]),
            ('No parallax and must not use glassmorphism.', [('parallax',), ('glassmorphism',)]),
            ('No parallax, no plugins required.', [('parallax',), ('plugins', 'required')]),
        ):
            with self.subTest(task=task):
                self.assertEqual(analyse_task(task)['prohibited'], expected)

    def test_existing_preservation_and_exclusive_reliance(self):
        signals = self.assert_constraints('Avoid glassmorphism and keep the current palette.',
                                          [('glassmorphism',)], [])
        self.assertEqual(signals['preserved'], {'palette'})
        signals = analyse_task('Avoid gradients and relying on colour alone.')
        self.assertEqual(signals['prohibited'], [('gradients',)])
        self.assertEqual(signals['reliance'], [('colour',)])

    def test_positive_terms_reach_existing_recommendation_group(self):
        def row(cid, kind, name, use):
            return {
                'catalog_id': cid, 'entry_type': kind, 'original_name': name,
                'description': name, 'source_repo': 'synthetic/fixture',
                'source_ref': 'synthetic', 'source_url': 'https://example.invalid/fixture',
                'source_path_or_key': cid, 'evidence_status': 'source_inspected',
                'specialist_use': use, 'redistribution_status': 'reference_only',
                'asset_license_status': 'not_applicable', 'platforms': ['web'],
            }
        rows = [
            row('fixture:parallax', 'style', 'Keyboard parallax', 'build'),
            row('fixture:keyboard', 'guideline', 'Keyboard navigation and reduced motion', 'audit'),
        ]
        task = 'No parallax, must support keyboard and reduced motion.'
        result = recommend(task, rows, platform='web')
        self.assertEqual(result['task'], task)
        self.assertEqual(result['task_signals']['prohibited'], ['parallax'])
        self.assertEqual([ref['catalog_id'] for ref in result['references']],
                         ['fixture:keyboard'])
        self.assertEqual(result['references'][0]['role'], 'usability_reference')
        self.assertEqual(result['references'][0]['redistribution_status'], 'reference_only')


if __name__ == '__main__':
    unittest.main()
