"""V17 route navigation: mechanical transport, not agent competence."""
from pathlib import Path
import json
import subprocess
import sys
import unittest
from scripts import framework_delivery as d

ROOT = Path(__file__).resolve().parents[1]


class RouteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.p = d.Projection.load(ROOT / 'framework/references')

    def route(self, **kw):
        return d.make_plan(self.p, 'route', **{
            'baseline': '12', 'role': 'direct', 'treatment': 'compact', **kw})

    def lines(self, plan):
        return [n for a, b in plan.ranges for n in range(a, b+1)]

    def test_legacy_startup_identity_unchanged(self):
        p = d.make_plan(self.p, 'prerequisites', baseline='12', chapter21='inactive')
        self.assertEqual(p.ranges, self.p.ranges('prerequisites', '12', 'inactive'))

    def test_treatment_stage(self):
        p = d.make_plan(self.p, 'treatment', baseline='12', role='direct', batch=True)
        self.assertEqual(p.ranges, ((463,473),(474,499),(518,561)))
        self.assertFalse(p.summary()['authority_or_read_receipt'])

    def test_direct_route_and_dedup(self):
        p = self.route(views=['s7', 's7/row/Negative-action verification', 's5.4'])
        lines = self.lines(p)
        self.assertEqual(len(lines), len(set(lines)))
        for a,b in [(614,639),(345,371),(500,517),(1256,1281),(1282,1305),(1306,1334),(1347,1362)]:
            self.assertTrue(set(range(a,b+1)) <= set(lines))
        self.assertFalse(set(range(1116,1256)) & set(lines))
        self.assertTrue(all(len(p.output(i)) <= d.MAX_OUTPUT for i in range(1,len(p.pages)+1)))

    def test_selected_chapter21_groups(self):
        direct = set(self.lines(self.route(groups=['platform'])))
        self.assertTrue(set(range(1120,1140)) <= direct)
        self.assertTrue(set(range(1222,1226)) <= direct)
        self.assertFalse(set(range(1140,1216)) & direct)
        self.assertFalse(set(range(1226,1234)) & direct)
        prompt = set(self.lines(self.route(role='prompt-agent', groups=['orchestration'], treatment='managed')))
        self.assertTrue(set(range(1140,1216)) <= prompt)
        self.assertTrue(set(range(1226,1230)) <= prompt)
        self.assertFalse(set(range(1222,1226)) & prompt)
        self.assertFalse(set(range(1230,1234)) & prompt)

    def test_conflicting_route_inputs(self):
        for kw in ({'role':'builder'}, {'role':'prompt-agent'}, {'groups':['orchestration']},
                   {'chapters':['11']}, {'views':['paths/11-new-application']},
                   {'views':['ch21.2']}, {'visual':True}, {'views':['unknown']}):
            with self.subTest(kw=kw), self.assertRaises(ValueError):
                self.route(**kw)

    def test_fallback_and_identity(self):
        with self.assertRaises(ValueError):
            d.make_plan(d.Projection(self.p.lines, None, 'canonical-fallback-index-unavailable'),
                        'route', baseline='12', role='direct', treatment='compact')
        self.assertNotEqual(self.route().id, self.route(treatment='managed').id)
        self.assertNotEqual(self.route().id, self.route(max_output=4096).id)

    def test_precise_recovery(self):
        p = self.route()
        raw = [(n,p.output(n)) for n in range(1,len(p.pages)+1)]
        self.assertTrue(d.diagnose_pages(p,raw)['transport_complete'])
        for records, reason in (([raw[0],raw[2]],'out_of_order'),
                                ([raw[0],(2,raw[1][1][:-1])],'invalid_bytes'),
                                ([raw[0],raw[0]],'duplicate'),
                                ([raw[0],(2,self.route(treatment='managed').output(2))],'invalid_bytes')):
            result = d.diagnose_pages(p,records)
            self.assertEqual(result['next_page'],2)
            self.assertIn(reason,[x['reason'] for x in result['issues']])
            self.assertFalse(result['transport_complete'])
            self.assertFalse(result['model_attention_or_authority_established'])

    def test_recover_cli(self):
        p = self.route()
        args = [sys.executable, str(ROOT/'scripts/framework_delivery.py'), 'recover',
                '--projection', str(ROOT/'framework/references'), '--stage','route',
                '--baseline','12','--role','direct','--treatment','compact','--plan-id',p.id]
        result = subprocess.run(args,input=json.dumps([{'page':1,'raw_hex':p.output(1).hex()}]).encode(),
                                capture_output=True,check=True)
        self.assertEqual(json.loads(result.stdout)['next_page'],2)


if __name__ == '__main__':
    unittest.main()
