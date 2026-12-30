"""V17-07 decision-focused retrieval: one lookup, existing catalog and boundaries."""
from tests.current_catalog_contract import CURRENT_RECORDS
import json
import subprocess
import sys
import unittest
from unittest.mock import patch

from scripts.praxis_context import ROOT, resolve, retrieve
from scripts.recommend_design import (DECISION_TYPES, INCIDENTAL_WORDS, SUBJECT_WORDS, identity_evidence,
                                      named_subject, recommend, start_command)
from scripts.search_catalog import load_catalog


def candidate(cid, kind, name, use='build', **extra):
    return {
        'catalog_id': cid, 'entry_type': kind, 'original_name': name,
        'description': '', 'keywords': [], 'evidence_status': 'source_inspected',
        'specialist_use': use, 'source_repo': 'fixture/example',
        'source_ref': 'fixture', 'source_url': 'https://example.invalid/fixture',
        'source_path_or_key': cid, 'source_license': 'fixture-only',
        'asset_license_status': 'unresolved', 'redistribution_status': 'reference_only',
        'platforms': [], 'compatibility_restrictions': [], **extra,
    }


class DecisionFocusTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()

    def test_all_schema_types_have_a_decision_scope(self):
        schema = json.loads((ROOT / 'catalog/schema/entry.schema.json').read_text(encoding='utf-8'))
        self.assertEqual(set(schema['properties']['entry_type']['enum']),
                         {kind for kinds in DECISION_TYPES.values() for kind in kinds})

    def test_existing_caustic_pool_and_recovered_knowledge(self):
        for decision, task, cid in (
            ('graphics', 'An immersive WebGL caustic pool', 'open-design:examples:webgl-caustic-pool'),
            ('graphics', 'GLSL ray marching fluid simulation', 'open-design:skills:shader-dev'),
            ('composition', 'masthead pull quotes author byline related posts', 'open-design:templates:blog-post'),
        ):
            with self.subTest(decision=decision, cid=cid):
                result = recommend(task, self.rows, decision=decision, platform='web')
                self.assertEqual(result['selection_scope'], 'decision_focused')
                self.assertEqual(result['decision'], decision)
                self.assertEqual(result['catalog_records_searched'], CURRENT_RECORDS)
                self.assertLessEqual(len(result['references']), 3)
                ids = [row['catalog_id'] for row in result['references']]
                self.assertIn(cid, ids)
                row = result['references'][ids.index(cid)]
                self.assertEqual(row['evidence_status'], 'source_inspected')
                self.assertEqual(row['redistribution_status'], 'reference_only')
                self.assertIn(row['source_ref'], row['source_url'])

    def test_unfocused_build_names_working_samples_beside_its_shortlist(self):
        task = ('Build a website for a planetarium: a memorable 3D opening, a journey '
                'through the night sky as you scroll, show times and prices')
        result = recommend(task, self.rows, platform='web')
        samples = result['runnable_samples']
        self.assertEqual(samples[0]['catalog_id'], 'praxis:examples:outbound-star-flight')
        # A complete website template stays beside the single effect.
        self.assertEqual([s['catalog_id'] for s in samples[1:]], ['praxis:templates:adit-descent'])
        for sample in samples:
            self.assertTrue((ROOT / sample['open']).is_file(), sample['open'])
            self.assertGreaterEqual(len(sample['matched_terms']), 2)
        # The shortlist itself keeps its three places and never holds a sample.
        self.assertLessEqual(len(result['references']), 3)
        self.assertFalse({r['entry_type'] for r in result['references']} & {'example', 'template'})
        context = retrieve(resolve('ui-build', [14]), task, 'web')
        lookup = next(s['lookup'] for s in context['specialists'] if s.get('lookup'))
        self.assertEqual(lookup['runnable_samples'], samples)

    def test_plain_words_for_space_find_the_star_flight(self):
        def ids(task):
            return [s['catalog_id'] for s in recommend(task, self.rows, platform='web').get('runnable_samples', [])]
        for task in ('Build a website with a star field background', 'Build a page that takes people on a space journey',
                     'Build a site where you fly through the stars to the galaxy as you scroll',
                     'Add a night sky with constellations to the landing page',
                     'Make an outer space hero for an astronomy club website'):
            with self.subTest(task=task):
                self.assertEqual(ids(task)[:1], ['praxis:examples:outbound-star-flight'])
        for task in ('Build a five star hotel website', 'Build a review widget with star ratings',
                     'Build a landing page for a coworking space', 'Build a website for a Samsung Galaxy repair shop'):
            with self.subTest(task=task):
                self.assertNotIn('praxis:examples:outbound-star-flight', ids(task))

    def picks(self, task):
        return {r['role']: r['original_name'] for r in recommend(task, self.rows, platform='web')['references']}

    def test_subject_words_exist_in_the_catalog(self):
        kinds = ('theme', 'style', 'palette', 'font_pairing')
        known = {word for row in self.rows if row['entry_type'] in kinds for word in identity_evidence(row)}
        self.assertEqual({word for filed in SUBJECT_WORDS.values() for word in filed} - known, set())
        self.assertFalse(INCIDENTAL_WORDS & set(SUBJECT_WORDS))

    def test_subject_of_a_request_chooses_its_look(self):
        for task, palette, font in (
                ('Build a website for a planetarium. It must work on a phone, and you scroll through the night sky',
                 'Space Tech / Aerospace', 'Tech/HUD Mono'),
                ('Build a website for a law firm that needs to look trustworthy', 'Legal Services', 'Legal Professional'),
                ('Create a restaurant website with a menu and booking form', 'Restaurant/Food Service', 'Restaurant Menu'),
                ('Create a gym website with class times and membership prices', 'Fitness/Gym App', 'Sports/Fitness'),
                ('Create a website for a local football club', 'Sports Team/Club', 'Sports/Fitness')):
            with self.subTest(task=task):
                picks = self.picks(task)
                self.assertEqual((picks.get('palette'), picks.get('typography')), (palette, font))

    def test_everyday_words_choose_nothing(self):
        # "site" is not a building site, "you" is not Material You, and "open" is not a museum.
        self.assertEqual(self.picks('Build a site for people that shows how you work together'), {})
        self.assertNotIn('Formwork', self.picks('Create a site for a tennis coach').values())

    def test_words_with_several_meanings_need_their_phrase(self):
        for task in ('Landing page for a coworking space', 'Create a site for a parking space company',
                     'Build a review widget with star ratings', 'Build a website for a Samsung Galaxy repair shop',
                     'Create documentation for a component library', 'Build a drag and drop form builder',
                     'Make a website for a German software company', 'Build a product tour for new users'):
            with self.subTest(task=task):
                self.assertIsNone(named_subject(task, task.lower().split()))
                self.assertFalse({'Rim', 'Space Tech / Aerospace', 'Construction/Architecture',
                                  'Language Learning App', 'Travel/Tourism Agency'} & set(self.picks(task).values()))
        for task, palette in (('Make an outer space hero for a club website', 'Space Tech / Aerospace'),
                              ('A page where you fly through the stars to the galaxy', 'Space Tech / Aerospace'),
                              ('Create an app to learn Spanish words', 'Language Learning App')):
            with self.subTest(task=task):
                self.assertEqual(self.picks(task).get('palette'), palette)

    def test_main_subject_is_the_first_one_named(self):
        for task, subject in (("a children's hospital charity with games", 'charity'),
                              ('a site for a band with tour dates', 'band'),
                              ('a museum, then a cafe', 'museum'), ('a settings page', None)):
            with self.subTest(task=task):
                self.assertEqual(named_subject(task, task.replace("'s", '').replace(',', '').split()), subject)

    def test_working_samples_stay_out_where_they_do_not_belong(self):
        for task, options in (
                ('Create a settings page for a CRM', {}),
                ('Build a login form', {}),
                ('Rename the CSV export column header in the backend serializer.', {}),
                ('Audit the 3D scroll journey for keyboard access', {'mode': 'audit'}),
                ('Build an immersive 3D scroll journey', {'decision': 'graphics'})):
            with self.subTest(task=task):
                self.assertNotIn('runnable_samples', recommend(task, self.rows, **options))

    def test_typography_returns_samples_but_font_choices_stay_fonts(self):
        def ids(task):
            return [row['catalog_id'] for row in recommend(task, self.rows, decision='typography')['references']]
        for task, cid in (
            ('text travels along a curved path', 'praxis:examples:cadence-text-motion'),
            ('make a headline always fill the full width of the page', 'praxis:examples:elastic-variable-type'),
            ('variable font weight follows the mouse', 'praxis:examples:elastic-variable-type'),
            ('keep my fonts but animate the headline word by word', 'praxis:examples:cadence-text-motion'),
        ):
            with self.subTest(task=task):
                self.assertEqual(ids(task)[0], cid)
        kinds = {row['catalog_id']: row['entry_type'] for row in self.rows}
        for task in ('headline font for a music festival poster', 'retro display typeface',
                     'elegant serif and sans font pairing for a wedding site'):
            with self.subTest(task=task):
                found = [kinds[cid] for cid in ids(task)]
                self.assertIn('font_pairing', found)
                self.assertNotIn('example', found)

    def test_focused_motion_retains_prohibitions_and_rights(self):
        rows = [
            candidate('fixture:effect', 'example', 'Parallax hover reveal'),
            candidate('fixture:motion', 'motion_preset', 'Hover reveal'),
            candidate('fixture:unknown', 'motion_preset', 'Hover reveal', evidence_status='candidate_unverified'),
        ]
        result = recommend('Hover reveal. No parallax, must support keyboard and reduced motion.',
                           rows, decision='motion')
        self.assertEqual(result['task_signals']['prohibited'], ['parallax'])
        self.assertEqual([r['catalog_id'] for r in result['references']], ['fixture:motion'])
        self.assertEqual(result['references'][0]['asset_license_status'], 'unresolved')

    def test_no_generic_type_match_or_icon_flooding(self):
        rows = [
            candidate('fixture:resource', 'example', 'Unrelated composition', keywords=['examples']),
            candidate('uupm:icons:test', 'design_knowledge', 'Water ripple'),
            candidate('fixture:water', 'design_knowledge', 'Water ripple'),
        ]
        self.assertEqual(recommend('Find an example', rows, decision='graphics')['references'], [])
        self.assertEqual(recommend('zzzzunmatched', rows, decision='graphics')['references'], [])
        graphics = recommend('Water ripple', rows, decision='graphics')['references']
        self.assertEqual([r['catalog_id'] for r in graphics], ['fixture:water'])
        icons = recommend('Water ripple', rows, decision='icons')['references']
        self.assertEqual([r['catalog_id'] for r in icons], ['uupm:icons:test'])

    def test_platform_stack_mode_and_identity_boundaries(self):
        rows = [
            candidate('fixture:react', 'example', 'Water ripple', platforms=['React/Next.js']),
            candidate('fixture:mobile', 'example', 'Water ripple', platforms=['mobile']),
            candidate('fixture:neutral', 'example', 'Water ripple'),
        ]
        for platform in (None, 'web'):
            ids = [r['catalog_id'] for r in recommend('Water ripple', rows, decision='graphics',
                                                       platform=platform)['references']]
            self.assertIn('fixture:neutral', ids)
            self.assertNotIn('fixture:react', ids)
            if platform == 'web':
                self.assertNotIn('fixture:mobile', ids)
        ids = [r['catalog_id'] for r in recommend('React water ripple', rows, decision='graphics',
                                                   platform='web')['references']]
        self.assertIn('fixture:react', ids)
        self.assertEqual(recommend('Water ripple', rows, decision='graphics', mode='audit')['references'], [])
        identity = [candidate('fixture:theme', 'theme', 'Editorial style')]
        self.assertEqual(recommend('Keep current theme. Editorial style.', identity,
                                   decision='direction')['references'], [])

    def test_3d_counts_as_evidence_but_does_not_choose_the_look(self):
        names = lambda items: [r['original_name'] for r in items]
        # The last wording was written before the change and not tuned for.
        for task in ('3D text for a hero', '3D logo lettering for an intro'):
            self.assertIn('MONOLITH', names(recommend(task, self.rows, platform='web')['runnable_samples']), task)
            self.assertIn('MONOLITH', names(recommend(task, self.rows, platform='web', decision='typography')['references']), task)
        flat = recommend('gallery visitors can walk through', self.rows, platform='web')['references']
        solid = recommend('3D gallery visitors can walk through', self.rows, platform='web')['references']
        self.assertEqual(names(flat), names(solid))

    def test_ruling_out_3d_never_suggests_a_3d_sample(self):
        from scripts.recommend_design import load_technology_requirements
        technologies = load_technology_requirements()
        webgl = lambda i: any(t.startswith('webgl') for t in technologies.get(i, {}).get('technologies_present', ()))
        for task in ('Create large lettering for a hero, no 3D', 'Build a museum website with a gallery, without 3D',
                     'Build a scroll storytelling page. Do not use 3D.', 'Build a festival landing page, no 3D effects',
                     'Build a hero with glass refraction and light shafts, no 3D graphics',
                     'Landing page for a clinic without 3D or video', 'Build a non-3D hero with large lettering',
                     'Large hero lettering, flat rather than 3D', 'Large hero lettering, no three-dimensional effects',
                     'Night sky website but skip the 3D stuff', 'Museum gallery page, 3D is not allowed',
                     'Particles that follow the cursor, nothing three-dimensional',
                     "Lettering for a bakery, we don't want any 3D on the homepage",
                     'Large lettering, no 3D effects in the hero', 'Museum gallery site. The client hates 3D'):
            for options in ({}, {'decision': 'graphics'}):
                found = recommend(task, self.rows, platform='web', **options)
                shown = [s['catalog_id'] for s in found.get('runnable_samples', []) + found['references']]
                self.assertEqual([i for i in shown if webgl(i)], [], task)
                self.assertTrue(any('3d' in p for p in found['task_signals']['prohibited']), task)
        # Dropping the place keeps the next prohibition.
        found = recommend('Lettering for a bakery, no 3D on the homepage and no video', self.rows, platform='web')
        self.assertEqual(found['task_signals']['prohibited'], ['3d', 'video'])
        # Only 3D charts are ruled out here, and "not just" rules out nothing.
        for task in ('Create 3D lettering for a hero, no 3D charts', 'Create lettering for a hero, not just 3D',
                     'Create lettering for a hero, no 3D in the charts',
                     'Create 3D lettering for a hero, no 3D on the checkout page'):
            shown = recommend(task, self.rows, platform='web').get('runnable_samples', [])
            self.assertIn('praxis:examples:monolith-lettering', [s['catalog_id'] for s in shown], task)

    def test_each_named_sample_says_how_to_open_it(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location('starter', ROOT / 'catalog/examples/start.py')
        starter = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(starter)
        pages = starter.pages()
        for row in self.rows:
            page = str(row.get('preview_reference') or '')
            if row['redistribution_status'] == 'approved_for_bundle' and page.endswith('.html'):
                name = start_command(page).removeprefix('python catalog/examples/start.py ')
                self.assertEqual(starter.matches(pages, name), [name])
                self.assertEqual('catalog/examples/' + pages[name], page)

    def test_size_word_is_not_a_subject(self):
        for decision in ('typography', 'graphics'):
            found = recommend('big animated title', self.rows, platform='web', decision=decision)
            self.assertEqual(found['references'][0]['original_name'], 'CADENCE')
            self.assertNotIn('big', found['request_terms'])

    def test_nonvisual_and_accessibility_precedence(self):
        rows = [
            candidate('fixture:visual', 'example', 'Database migration'),
            candidate('fixture:focus', 'guideline', 'Keyboard focus', use='audit'),
        ]
        nonvisual = recommend('Database migration', rows, decision='graphics')
        self.assertEqual(nonvisual['selection_scope'], 'non_visual_task')
        self.assertEqual(nonvisual['references'], [])
        correction = recommend('Fix keyboard focus', rows, decision='graphics')
        self.assertEqual(correction['selection_scope'], 'focused_accessibility_correction')
        self.assertEqual([r['catalog_id'] for r in correction['references']], ['fixture:focus'])

    def test_context_actual_lookup_and_literal_transport(self):
        task = 'An immersive WebGL caustic pool'
        result = retrieve(resolve('ui-build', [14]), task, 'web', decision='graphics')
        lookup = result['specialists'][0]
        self.assertEqual(lookup['lookup_status'], 'completed')
        self.assertEqual(lookup['lookup']['task'], task)
        self.assertIn('open-design:examples:webgl-caustic-pool',
                      [r['catalog_id'] for r in lookup['lookup']['references']])
        literal = '- café; $(noop)\n"quoted"'
        reply = subprocess.CompletedProcess([], 0, '{"references":[]}', '')
        with patch('scripts.praxis_context.subprocess.run', return_value=reply) as runner:
            retrieve(resolve('ui-build', [14]), literal, decision='motion')
        runner.assert_called_once()
        argv = runner.call_args.args[0]
        self.assertEqual(argv[-4:], ['--decision', 'motion', '--', literal])
        self.assertNotIn('shell', runner.call_args.kwargs)

    def test_direct_cli_and_invalid_decision(self):
        script = ROOT / 'scripts/recommend_design.py'
        args = [sys.executable, str(script), '--decision', 'graphics', '--limit', '1',
                '--', 'Caustic Pool']
        proc = subprocess.run(args, cwd=ROOT, capture_output=True, encoding='utf-8', timeout=45)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        result = json.loads(proc.stdout)
        self.assertEqual([r['catalog_id'] for r in result['references']],
                         ['open-design:examples:webgl-caustic-pool'])
        with self.assertRaisesRegex(ValueError, 'unsupported decision'):
            recommend('Caustic Pool', self.rows, decision='invalid')


if __name__ == '__main__':
    unittest.main()
