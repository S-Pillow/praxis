"""V17-05: word forms in focused lookup, remaining #40 clauses and unknown stacks."""
import json
import unittest
from unittest.mock import patch

from scripts import recommend_design as rd
from scripts.search_catalog import ROOT, load_catalog, positive_fields, rank_entries


class WordFormTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.pool = [e for e in cls.rows if e['entry_type'] in ('example', 'design_knowledge', 'template')]

    def test_folding_is_limited_to_plural_and_third_person(self):
        for a, b in (('scrolls', 'scroll'), ('stories', 'story'), ('movies', 'movie'), ('boxes', 'box'),
                     ('flashes', 'flash'), ('glasses', 'glass')):
            self.assertEqual(rd.word_form(a), rd.word_form(b), a)
        for a, b in (('glass', 'glas'), ('css', 'cs'), ('spring', 'spr'), ('setting', 'set'), ('heading', 'head')):
            self.assertNotEqual(rd.word_form(a), rd.word_form(b), a)

    def test_exact_scores_are_unchanged_and_never_reduced(self):
        for query in ('liquid metal surface', 'editorial portfolio chapters', 'scrolls pinned story'):
            exact = {e['catalog_id']: s for s, e in rank_entries(query, self.pool, limit=len(self.pool), fields=positive_fields)}
            credited = {e['catalog_id']: s for s, e in rd.rank_word_forms(query, self.pool, len(self.pool), positive_fields)}
            for cid, score in exact.items():
                self.assertGreaterEqual(credited[cid], score, (query, cid))
        with patch.object(rd, 'WORD_FORM_WEIGHT', 0):
            self.assertEqual([(s, e['catalog_id']) for s, e in rd.rank_word_forms('liquid metal surface', self.pool, 20, positive_fields)],
                             [(s, e['catalog_id']) for s, e in rank_entries('liquid metal surface', self.pool, limit=20, fields=positive_fields)])

    def test_exact_word_outranks_another_form(self):
        rows = [{'catalog_id': c, 'entry_type': 'example', 'original_name': n} for c, n in
                (('a:form', 'Pinned scrolls'), ('b:exact', 'Pinned scroll'), ('c:other', 'Unrelated'))]
        self.assertEqual([e['catalog_id'] for _, e in rd.rank_word_forms('scroll', rows, 3, positive_fields)], ['b:exact', 'a:form'])

    def test_plural_wording_reaches_the_same_reference(self):
        for query, decision, target in (
            ('A thumbnails that expand into full images', 'interaction', 'praxis:examples:expanding-gallery'),
            ('liquids metals reflection', 'graphics', 'praxis:examples:mercury-liquid-surface'),
            ('words appear as scrolling progresses', 'motion', 'mengto:knowledge:web-design:scroll-scrubbed-word-reveal'),
        ):
            with self.subTest(query=query):
                ids = [r['catalog_id'] for r in rd.recommend(query, self.rows, decision=decision, platform='web')['references']]
                self.assertIn(target, ids)


class ConstraintRemainderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = load_catalog()
        cls.spec = json.loads((ROOT / 'docs/V17-CONSTRAINT-REMAINDER-PROBES.json').read_text(encoding='utf-8'))

    def test_clauses_and_guards(self):
        for case in self.spec['clauses']:
            with self.subTest(text=case['text']):
                signals = rd.analyse_task(case['text'])
                self.assertEqual([' '.join(p) for p in signals['prohibited']], case['prohibited'])
                words = set(rd.query_terms(case['text'], signals))
                # "screen" is a generic interface word that never ranks.
                self.assertLessEqual(set(case['positive']) - rd.FILLER, words)
                self.assertFalse({w for p in case['prohibited'] for w in p.split()} & words)

    def test_framework_guidance_needs_a_named_framework(self):
        specific = {e['catalog_id'] for e in self.rows
                    if {str(p).casefold() for p in e.get('platforms', [])} & rd.FRAMEWORK_LABELS.keys()}
        seen = False
        for case in self.spec['stack']:
            for mode in ('build', 'critique', 'audit'):
                ids = {r['catalog_id'] for r in rd.recommend(case['query'], self.rows, mode=mode, platform=case['platform'])['references']}
                with self.subTest(query=case['query'], mode=mode, platform=case['platform']):
                    if not case['framework_allowed']:
                        self.assertFalse(ids & specific)
                seen = seen or bool(ids & specific and case['framework_allowed'])
        self.assertTrue(seen, 'a named framework must still receive its guidance')


if __name__ == '__main__':
    unittest.main()
