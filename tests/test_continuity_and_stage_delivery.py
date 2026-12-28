"""V17-02/03: staged reading, reuse of held text, and continuity examples."""
import json
from pathlib import Path
import re
import subprocess
import sys
import unittest

from scripts import framework_delivery as d

ROOT = Path(__file__).resolve().parents[1]


def lines(plan):
    return {n for a, b in plan.ranges for n in range(a, b + 1)}


class HeldTextTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.p = d.Projection.load(ROOT / 'framework/references')
        cls.pre = d.make_plan(cls.p, 'prerequisites', baseline='12', chapter21='inactive')
        cls.treat = d.make_plan(cls.p, 'treatment', baseline='12', role='direct')
        cls.kw = dict(baseline='12', role='direct', treatment='managed', change_verification=True)
        cls.full = d.make_plan(cls.p, 'route', **cls.kw)

    def test_held_route_loses_no_rule_and_repeats_none(self):
        held = d.make_plan(self.p, 'route', held=[self.pre.id, self.treat.id], **self.kw)
        earlier = lines(self.pre) | lines(self.treat)
        self.assertFalse(lines(held) & earlier)
        self.assertEqual(lines(held) | (lines(self.full) & earlier), lines(self.full))
        omitted = {n for a, b in held.omitted for n in range(a, b + 1)}
        self.assertEqual(omitted, lines(self.full) & earlier)
        self.assertLess(len(held.pages), len(self.full.pages))
        self.assertTrue(all(len(held.output(i)) <= d.MAX_OUTPUT for i in range(1, len(held.pages) + 1)))
        summary = held.summary()
        self.assertEqual(summary['held_plan_ids'], (self.pre.id, self.treat.id))
        self.assertFalse(summary['authority_or_read_receipt'])
        self.assertIn('context loss', summary['held_text_note'])

    def test_ordinary_identities_and_summary_are_unchanged(self):
        self.assertEqual(self.full.id, d.make_plan(self.p, 'route', held=[], **self.kw).id)
        self.assertNotIn('held_plan_ids', self.full.summary())

    def test_every_canonical_role_can_hold_its_own_plans(self):
        for role, groups in (('direct', ['platform']), ('prompt-agent', ['orchestration']),
                             ('prompt-agent', ['platform', 'orchestration'])):
            pre = d.make_plan(self.p, 'prerequisites', baseline='11', chapter21='active')
            treat = d.make_plan(self.p, 'treatment', baseline='11', role=role, groups=groups)
            plan = d.make_plan(self.p, 'route', baseline='11', role=role, groups=groups, treatment='managed',
                               held=[pre.id, treat.id])
            self.assertFalse(lines(plan) & (lines(pre) | lines(treat)))

    def test_unknown_stale_or_misplaced_held_plans_are_rejected(self):
        prior_v811 = 'cd829ae8a4d5e71f9f21c2c53ef5b5cf2d80955da586f7813990ac2820bfff25'
        for held in (['0' * 64], [prior_v811], [self.full.id], [self.pre.id, self.pre.id]):
            with self.subTest(held=held), self.assertRaises(ValueError):
                d.make_plan(self.p, 'route', held=held, **self.kw)
        with self.assertRaises(ValueError):
            d.make_plan(self.p, 'prerequisites', baseline='12', chapter21='inactive', held=[self.pre.id])
        with self.assertRaises(ValueError):
            d.make_plan(self.p, 'treatment', baseline='12', role='direct', held=[self.pre.id])
        broken = d.Projection(self.p.lines, None, 'canonical-fallback-index-unavailable')
        with self.assertRaises(ValueError):
            d.make_plan(broken, 'route', held=[self.pre.id], **self.kw)

    def test_documented_command_sequence_and_recovery(self):
        def run(*args, stdin=None):
            return subprocess.run([sys.executable, '-B', str(ROOT / 'scripts/framework_delivery.py'), *args,
                                   '--projection', str(ROOT / 'framework/references')],
                                  input=stdin, capture_output=True, timeout=60)

        def plan(*args):
            proc = run('plan', *args)
            self.assertEqual(proc.returncode, 0, proc.stderr)
            return json.loads(proc.stdout)
        pre = plan('--stage', 'prerequisites', '--baseline', '12', '--chapter21', 'inactive')
        self.assertEqual(run('locator').returncode, 0)
        treat = plan('--stage', 'treatment', '--baseline', '12', '--role', 'direct')
        route = ['--stage', 'route', '--baseline', '12', '--role', 'direct', '--treatment', 'managed',
                 '--change-verification', '--held', pre['plan_id'], '--held', treat['plan_id']]
        summary = plan(*route)
        first = run('page', *route, '--plan-id', summary['plan_id'], '--page', '1')
        self.assertEqual(first.returncode, 0, first.stderr)
        self.assertTrue(first.stdout.startswith(b'BEGIN AIPF 8.12'))
        seen = json.dumps([{'page': 1, 'raw_hex': first.stdout.hex()}]).encode()
        recovered = json.loads(run('recover', *route, '--plan-id', summary['plan_id'], stdin=seen).stdout)
        self.assertEqual((recovered['verified_ordered_prefix'], recovered['next_page']), (1, 2))
        # The route without held text is a different plan and cannot be mixed in.
        self.assertNotEqual(run('page', *route[:-4], '--plan-id', summary['plan_id'], '--page', '1').returncode, 0)


class ContinuityGuidanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = (ROOT / 'skills/praxis/references/continuity.md').read_text(encoding='utf-8')
        cls.entry = (ROOT / 'skills/praxis/SKILL.md').read_text(encoding='utf-8')
        cls.canonical = (ROOT / 'framework/references/canonical.md').read_text(encoding='utf-8')

    def test_entry_teaches_the_stages_the_helper_supports(self):
        section = self.entry.split('### Read by stage, once')[1].split('\n## ')[0]
        for option in re.findall(r'`(--[\w-]+)', section):
            self.assertIn("'" + option + "'", (ROOT / 'scripts/framework_delivery.py').read_text(encoding='utf-8'))
        order = [section.index(s) for s in ('--stage prerequisites', '`locator`', '--stage treatment', '--stage route')]
        self.assertEqual(order, sorted(order))
        self.assertIn('before observing the target', section)
        self.assertIn('Omit `--held` after any context loss', section)
        self.assertIn('skills/praxis/references/continuity.md', section)

    def test_access_vocabulary_matches_canonical_preflight(self):
        rule = next(l for l in self.canonical.splitlines() if l.startswith('Preflight access status.'))
        for status in ('existing-target-confirmed', 'creation-scope-confirmed', 'unconfirmed', 'blocked', 'n-a'):
            self.assertIn(status, rule)
            self.assertIn('`' + status + '`', self.text)
        self.assertIn('Required access that is unconfirmed or blocked makes preflight NOT READY', rule)
        table = [l for l in self.text.splitlines() if l.startswith('|') and ('| `unconfirmed` |' in l or '| `blocked` |' in l)]
        self.assertEqual(len(table), 2)
        self.assertTrue(all('NOT READY' in row for row in table))
        conditions = next(l for l in self.canonical.splitlines() if l.startswith('Preflight readiness.'))
        self.assertIn('none depends on an unresolved owner decision, missing permission, or unresolved discovery result', conditions)

    def test_named_canonical_conditions_exist(self):
        for name in ('Easy reversal', 'No boundary expansion', 'Release boundary'):
            self.assertIn('• ' + name + '.', self.canonical)
            self.assertIn('*' + name + '*', self.text)
        self.assertIn('| Scoped stopping', self.canonical)

    def test_links_resolve(self):
        base = ROOT / 'skills/praxis/references'
        payload = (base / 'builder-payload.md').read_text(encoding='utf-8')
        self.assertIn('(continuity.md#a-staged-workspace-is-not-builder-access)', payload)
        for source in (self.text, payload):
            for target, anchor in re.findall(r'\]\(([^)#:]+\.md)#([\w-]+)\)', source):
                content = (base / target).resolve().read_text(encoding='utf-8')
                slugs = {re.sub(r'[^\w -]', '', h.lower()).replace(' ', '-') for h in re.findall(r'(?m)^#+ (.+)$', content)}
                self.assertIn(anchor, slugs)


if __name__ == '__main__':
    unittest.main()
