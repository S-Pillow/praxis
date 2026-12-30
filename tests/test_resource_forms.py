"""V17-07 explicit resource form: same lookup, stated kind, no substitution."""
import json
import subprocess
import sys
import unittest
from unittest.mock import patch

from scripts.praxis_context import ROOT, resolve, retrieve
from scripts.recommend_design import RESOURCE_FORMS, analyse_task, query_terms, recommend, resource_form
from scripts.search_catalog import load_catalog


def candidate(cid, kind, name, path, use='build', **extra):
    return {
        'catalog_id': cid, 'entry_type': kind, 'original_name': name,
        'description': '', 'keywords': [], 'evidence_status': 'source_inspected',
        'specialist_use': use, 'source_repo': 'fixture/example',
        'source_ref': 'fixture', 'source_url': 'https://example.invalid/fixture',
        'source_path_or_key': path, 'source_license': 'fixture-only',
        'asset_license_status': 'unresolved', 'redistribution_status': 'reference_only',
        'platforms': [], 'compatibility_restrictions': [], **extra,
    }


def ids(result):
    return [r['catalog_id'] for r in result['references']]


class ResourceFormTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.index = {e['catalog_id']: e for e in cls.rows}
        cls.name = 'Folding gallery reveal'
        cls.kinds = [
            candidate('fixture:guide', 'design_knowledge', cls.name, 'skills/x/SKILL.md'),
            candidate('fixture:row', 'design_knowledge', cls.name, 'data/products.csv#row=2'),
            candidate('fixture:review', 'design_knowledge', cls.name, 'skills/y/SKILL.md', use='audit'),
            candidate('fixture:html', 'example', cls.name, 'examples/x.html#part'),
            candidate('fixture:template', 'template', cls.name, 'templates/x/SKILL.md'),
            candidate('fixture:style', 'style', cls.name, 'styles.csv#row=2'),
            candidate('fixture:rule', 'guideline', cls.name, 'rules.csv#row=2', use='audit'),
        ]

    def test_portfolio_guide_leads_when_a_guide_is_requested(self):
        task = ('Explain the editorial sequencing and chapter structure of a photography studio portfolio; '
                'I need guidance, not a finished website.')
        guide = 'mengto:knowledge:web-design:editorial-portfolio-chapters'
        # Word-form credit later brought the guide into the default shortlist,
        # behind a product-table row; the explicit form still puts it first.
        self.assertNotEqual(ids(recommend(task, self.rows, decision='composition', platform='web'))[0], guide)
        result = recommend(task, self.rows, decision='composition', platform='web', form='guide')
        self.assertEqual(ids(result)[0], guide)
        self.assertEqual(result['selection_scope'], 'resource_form')
        self.assertTrue(result['resource_form']['applied'])
        self.assertTrue(all(r['resource_form']['form'] == 'guide' for r in result['references']))

    def test_each_form_selects_only_its_kind_and_data_rows_have_none(self):
        expected = {'guide': ['fixture:guide'], 'example': ['fixture:html'], 'template': ['fixture:template'],
                    'art-direction': ['fixture:style'], 'criteria': ['fixture:review', 'fixture:rule']}
        self.assertEqual(set(expected), set(RESOURCE_FORMS))
        for form, wanted in expected.items():
            for decision in (None, 'graphics', 'verification'):
                with self.subTest(form=form, decision=decision):
                    self.assertEqual(sorted(ids(recommend(self.name, self.kinds, decision=decision, form=form))), wanted)
        self.assertIsNone(resource_form(self.kinds[1]))

    def test_manifest_and_recipe_are_not_described_as_working(self):
        manifest = resource_form(self.index['open-design:examples:webgl-caustic-pool'])
        self.assertEqual(manifest[0], 'example')
        self.assertIn('manifest', manifest[1])
        self.assertIn('HTML source', resource_form(self.index['praxis:examples:expanding-gallery'])[1])
        self.assertIn('no standalone implementation', resource_form(self.index['open-design:templates:pricing-page'])[1])
        self.assertEqual(resource_form(self.index['praxis:templates:quay-operations']), ('template', 'HTML source at the pinned source path'))

    def test_no_substitution_or_incidental_match(self):
        self.assertEqual(ids(recommend('Folding gallery reveal', self.kinds[1:], form='guide')), [])
        rows = [candidate('fixture:one-word', 'design_knowledge', 'Hydroponic', 'SKILL.md')]
        result = recommend('Calibrating hydroponic nutrient pumps', rows, form='guide')
        self.assertEqual(ids(result), [])
        self.assertTrue(result['resource_form']['applied'])
        self.assertEqual(ids(recommend('Hydroponic', rows, form='guide')), ['fixture:one-word'])

    def test_evidence_platform_and_prohibition_filters_remain(self):
        rows = [
            candidate('fixture:unverified', 'design_knowledge', self.name, 'SKILL.md', evidence_status='candidate_unverified'),
            candidate('fixture:mobile', 'design_knowledge', self.name, 'SKILL.md', platforms=['mobile']),
            candidate('fixture:parallax', 'design_knowledge', self.name + ' parallax', 'SKILL.md'),
        ]
        self.assertEqual(ids(recommend(self.name + '. No parallax.', rows, form='guide', platform='web')), [])

    def test_repair_and_nonvisual_precedence(self):
        plain = recommend('Fix keyboard focus and keep the existing theme.', self.rows, decision='verification', platform='web')
        for form in ('guide', 'example', 'template', 'art-direction'):
            with self.subTest(form=form):
                result = recommend('Fix keyboard focus and keep the existing theme.', self.rows,
                                   decision='verification', platform='web', form=form)
                self.assertEqual(result['selection_scope'], 'focused_accessibility_correction')
                self.assertFalse(result['resource_form']['applied'])
                self.assertEqual(result['references'], plain['references'])
        # Without a protected identity the agent may still ask to learn the method.
        result = recommend('Fix keyboard focus in the modal dialog.', self.rows, form='guide')
        self.assertEqual(result['selection_scope'], 'resource_form')
        result = recommend('Optimize SQL migrations in the backend.', self.rows, form='example')
        self.assertEqual((result['selection_scope'], result['references']), ('non_visual_task', []))

    def test_form_only_preservation_uses_same_repair_boundary(self):
        task = "Correct keyboard focus without changing the typography."
        for form in ("guide", "example", "template", "art-direction", "criteria"):
            with self.subTest(form=form):
                one = recommend(task, self.rows, form=form, platform="web")
                both = recommend(task, self.rows, decision="verification", form=form, platform="web")
                self.assertEqual(one["selection_scope"], both["selection_scope"])
                self.assertEqual(one["resource_form"], both["resource_form"])
                if form == "criteria":
                    self.assertTrue(one["resource_form"]["applied"])
                    self.assertTrue(all(r["resource_form"]["form"] == "criteria" for r in one["references"]))
                else:
                    self.assertFalse(one["resource_form"]["applied"])
                    self.assertTrue(one["references"])
                    self.assertTrue(all(r["entry_type"] == "guideline" for r in one["references"]))

    def test_an_incidental_match_is_visible_to_the_agent(self):
        result = recommend('A funeral home website that feels calm and dignified', self.rows, decision='direction', platform='web')
        self.assertGreaterEqual(len(result['request_terms']), 4)
        self.assertTrue(result['references'])
        for row in result['references']:
            self.assertEqual(row['matched_terms'], ['home'])

    def test_unreviewed_technology_is_disclosed(self):
        rows = [candidate('fixture:three', 'design_knowledge', 'Paper material in Three.js', 'SKILL.md')]
        item = recommend('Paper material. No WebGL.', rows, form='guide')['references'][0]
        self.assertEqual(item['technology_unreviewed_for'], ['webgl'])
        self.assertNotIn('technology_unreviewed_for', recommend('Paper material', rows, form='guide')['references'][0])

    def test_declined_deliverable_is_not_a_design_prohibition(self):
        for text, prohibited in (
            ('I need guidance, not a finished website.', []),
            ('A palette study, not a template or a working demo.', []),
            ('Notes, not a complete app, and no parallax.', [('parallax',)]),
            ('Do not use a template.', [('template',)]),
            ('A dashboard, not a landing page.', [('landing',)]),
            ('Editorial, not a dark page.', [('dark',)]),
            ('Notes, not a finished website with glassmorphism.', [('finished', 'glassmorphism')]),
        ):
            with self.subTest(text=text):
                signals = analyse_task(text)
                self.assertEqual(signals['prohibited'], prohibited)
                self.assertFalse({'finished', 'complete', 'working', 'template'} & set(query_terms(text, signals)))

    def test_no_form_keeps_wire_output(self):
        result = recommend('An immersive WebGL caustic pool', self.rows, decision='graphics', platform='web')
        self.assertNotIn('resource_form', result)
        self.assertEqual(result['request_terms'], ['immersive', 'webgl', 'caustic', 'pool'])
        for row in result['references']:
            self.assertNotIn('technology_unreviewed_for', row)
            self.assertLessEqual(set(row['matched_terms']), set(result['request_terms']))
        ordinary = recommend('Build a financial dashboard', self.rows, platform='web')
        self.assertNotIn('request_terms', ordinary)
        for row in ordinary['references']:
            self.assertFalse({'resource_form', 'practical_role', 'matched_terms'} & set(row))

    def test_cli_context_transport_and_invalid_form(self):
        proc = subprocess.run([sys.executable, str(ROOT / 'scripts/recommend_design.py'), '--form', 'example', '--limit', '1',
                               '--', 'Caustic Pool'], cwd=ROOT, capture_output=True, encoding='utf-8', timeout=45)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(ids(json.loads(proc.stdout)), ['open-design:examples:webgl-caustic-pool'])
        literal = '- café; $(noop)\n"quoted"'
        reply = subprocess.CompletedProcess([], 0, '{"references":[]}', '')
        with patch('scripts.praxis_context.subprocess.run', return_value=reply) as runner:
            retrieve(resolve('ui-build', [14]), literal, decision='motion', form='guide')
        runner.assert_called_once()
        self.assertEqual(runner.call_args.args[0][-6:], ['--decision', 'motion', '--form', 'guide', '--', literal])
        with self.assertRaisesRegex(ValueError, 'unsupported resource form'):
            recommend('Caustic Pool', self.rows, form='poster')


if __name__ == '__main__':
    unittest.main()
