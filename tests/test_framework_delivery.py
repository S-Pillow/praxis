"""Candidate-only CORE-05 transport tests; no model-behavior claim."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest

from scripts import framework_delivery as d

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'scripts/framework_delivery.py'
# Independent exact line oracle from v8.12 entry step 2, not helper constants.
STEP2_REQUIRED = set(range(138, 208)) | set(range(285, 345)) | set(range(614, 640)) | {
    93, 106, 216, 217, 226, 228, 230, 349, 350,
}


def digest(b):
    return hashlib.sha256(b).hexdigest()


def read_frames(frames, lines):
    """Independent parser/checker, asserts raw source bytes for every segment."""
    seen = []
    for raw in frames:
        first, body = raw.split(b'\n', 1)
        body, end = body.rsplit(b'\nEND AIPF ', 1)
        body += b'\n'
        assert first.split(b'body_sha256=')[1].decode() == digest(body)
        assert end.strip() == b' '.join(first.split()[4:6])
        while body:
            head, body = body.split(b'\n', 1)
            match = re.fullmatch(rb'RANGE (\d+)-(\d+) bytes=(\d+) sha256=([0-9a-f]{64})', head)
            assert match, head
            a, b, n = map(int, match.groups()[:3])
            data, body = body[:n], body[n:]
            assert data == b''.join(lines[a-1:b])
            assert digest(data).encode() == match.group(4)
            seen.extend(range(a, b+1))
    return seen


class DeliveryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.original = ROOT / 'framework/references'
        cls.canonical = (cls.original / 'canonical.md').read_bytes()
        cls.lines = cls.canonical.splitlines(keepends=True)

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / 'projection'
        shutil.copytree(self.original, self.root)

    def plan(self, **kwargs):
        return d.make_plan(d.Projection.load(self.root), 'prerequisites',
                           **{'baseline': '12', 'chapter21': 'inactive', **kwargs})

    def frames(self, plan):
        return [plan.output(i) for i in range(1, len(plan.pages)+1)]

    def args(self, stage='prerequisites'):
        args = ['--projection', str(self.root), '--stage', stage]
        if stage == 'prerequisites':
            args += ['--baseline', '12', '--chapter21', 'inactive']
        return args

    def cli(self, command, *args, input=None, env=None):
        return subprocess.run([sys.executable, '-I', '-S', '-B', str(SCRIPT), command, *args],
                              input=input, capture_output=True, cwd=self.temp.name, env=env)

    def test_exact_prerequisites_and_order(self):
        p = self.plan()
        self.assertEqual(p.mode, 'selective-verified')
        frames = self.frames(p)
        seen = read_frames(frames, self.lines)
        self.assertTrue(STEP2_REQUIRED.issubset(seen))
        self.assertEqual(seen[:42], list(range(1, 43)))
        self.assertLess(seen.index(458), seen.index(93))
        self.assertEqual(seen.count(106), 1)
        self.assertEqual(seen[seen.index(285):seen.index(302)+1], list(range(285,303)))
        self.assertLess(seen.index(302), seen.index(614))
        self.assertIn(b'Material implementation selection check.', b''.join(frames))
        self.assertIn(self.lines[105], b''.join(frames))
        self.assertTrue(all(len(x) <= 8192 for x in frames))
        self.assertTrue(p.check(b''.join(frames))['transport_complete'])
        self.assertFalse(p.summary()['authority_or_read_receipt'])

    def test_unknown_route_and_capability_are_conservative(self):
        p = self.plan(baseline='unknown', chapter21='unknown', bypass=True)
        seen = set(read_frames(self.frames(p), self.lines))
        for a,b in [(590,639), (1120,1139), (562,589)]:
            self.assertTrue(set(range(a,b+1)) <= seen)

    def test_explicit_chapter21_for_direct_platform_or_distinct_builder(self):
        p = self.plan(chapter21='active')
        self.assertTrue(set(range(1120,1140)) <= set(read_frames(self.frames(p), self.lines)))

    def test_missing_preliminary_route_fails(self):
        with self.assertRaises(ValueError):
            d.make_plan(d.Projection.load(self.root), 'prerequisites')

    def test_corrupt_partition_full_core_fallback(self):
        f = self.root / 'core/sections-5-10.md'
        f.write_bytes(f.read_bytes()[:-20])
        before = f.read_bytes()
        p = self.plan()
        self.assertEqual(p.mode, 'canonical-fallback-partition-unavailable')
        seen = read_frames(self.frames(p), self.lines)
        self.assertTrue(set(range(59,590)) <= set(seen))
        self.assertTrue(STEP2_REQUIRED <= set(seen))
        self.assertEqual(f.read_bytes(), before)

    def test_missing_partition_fallback(self):
        (self.root / 'core/sections-1-4.md').unlink()
        self.assertEqual(self.plan().mode, 'canonical-fallback-partition-unavailable')

    def test_untrusted_index_fallback_and_no_view_access(self):
        f = self.root / 'manifest.json'
        m = json.loads(f.read_bytes())
        m['views']['s2']['first_line'] += 1
        f.write_text(json.dumps(m), encoding='utf-8')
        p = self.plan()
        self.assertEqual(p.mode, 'canonical-fallback-index-unavailable')
        self.assertTrue(set(range(59,590)) <= set(read_frames(self.frames(p), self.lines)))
        with self.assertRaises(ValueError):
            d.make_plan(d.Projection.load(self.root), 'rules', views=['s2'])

    def test_missing_index_full_fallback(self):
        (self.root / 'manifest.json').unlink()
        p = d.make_plan(d.Projection.load(self.root), 'full', max_output=4096)
        self.assertEqual(read_frames(self.frames(p), self.lines), list(range(1,1456)))
        self.assertTrue(all(len(x) <= 4096 for x in self.frames(p)))

    def test_missing_or_corrupt_canonical_blocks(self):
        f = self.root / 'canonical.md'
        f.write_bytes(self.canonical[:-1])
        for missing in (False, True):
            if missing:
                f.unlink()
            r = self.cli('plan', *self.args())
            self.assertEqual(r.returncode, 2)
            self.assertEqual(r.stdout, b'')
            self.assertIn(b'DELIVERY BLOCKED', r.stderr)

    def test_wrong_version_or_mixed_partition_never_delivers_wrong_text(self):
        active = (ROOT / 'tests/fixtures/core05-delivery/v810-core.fixture').read_bytes()
        self.assertEqual(d.sha(active), '93f178acf1357947e8764dbf02cb1d9b0ebb96a4eda35f531ac4231a4f802b3e')
        (self.root / 'core/sections-5-10.md').write_bytes(active)
        p = self.plan()
        self.assertNotEqual(p.mode, 'selective-verified')
        self.assertTrue(STEP2_REQUIRED <= set(read_frames(self.frames(p), self.lines)))
        (self.root / 'canonical.md').write_bytes(active)
        with self.assertRaises(ValueError):
            self.plan()

    def test_complete_views_and_unknown_or_duplicate_rejection(self):
        m = json.loads((self.root / 'manifest.json').read_bytes())
        projection = d.Projection.load(self.root)
        for name, rec in {**m['partitions'], **m['views']}.items():
            with self.subTest(name=name):
                p = d.make_plan(projection, 'rules', views=[name], max_output=4096)
                self.assertEqual(read_frames(self.frames(p), self.lines),
                                 list(range(rec['first_line'], rec['last_line']+1)))
        for views in (['not-a-view'], ['s2','s2'], []):
            with self.assertRaises(ValueError):
                d.make_plan(projection, 'rules', views=views)

    def test_truncation_drop_reorder_and_content_change(self):
        p = self.plan()
        pages = self.frames(p)
        complete = b''.join(pages)
        for bad in (complete[:-1], b''.join(pages[1:]),
                    pages[1]+pages[0]+b''.join(pages[2:]), pages[0]+complete,
                    complete.replace(b'Reuse valid baselines', b'Reuse bad baselines', 1),
                    pages[0][:100]+pages[0][-100:]+b''.join(pages[1:]),
                    complete+b'\n'):
            with self.subTest(length=len(bad)):
                with self.assertRaises(ValueError):
                    p.check(bad)
        self.assertTrue(p.check(complete)['transport_complete'])

    def test_individual_page_contract_and_aggregate_rejection(self):
        p = self.plan()
        pages = self.frames(p)
        self.assertGreaterEqual(len(pages), 10)
        for i, raw in enumerate(pages, 1):
            result = p.check_page(i, raw)
            self.assertTrue(result['transport_page_complete'])
            self.assertFalse(result['model_attention_or_authority_established'])
        for bad in (b'', pages[9][:-1], pages[9][100:], pages[8],
                    pages[9]+pages[10], pages[9][:100]+pages[9][-100:],
                    pages[9].replace(p.id.encode(), b'0'*64)):
            with self.subTest(length=len(bad)), self.assertRaises(ValueError):
                p.check_page(10, bad)
        for missing in (pages[:9]+pages[10:], pages[:9]+[pages[8]]+pages[10:]):
            with self.assertRaises(ValueError):
                p.check(b''.join(missing))
        self.assertTrue(p.check(b''.join(pages))['transport_complete'])

    def test_actual_cli_page_check(self):
        p = self.plan()
        args = (*self.args(), '--plan-id', p.id, '--page', '10')
        raw = p.output(10)
        for observed, expected in ((raw, 0), (raw[:-1], 2),
                                   (p.output(9), 2), (raw+p.output(11), 2)):
            r = self.cli('check-page', *args, input=observed)
            self.assertEqual(r.returncode, expected, r.stderr)
            if expected == 0:
                self.assertTrue(json.loads(r.stdout)['transport_page_complete'])
            else:
                self.assertEqual(r.stdout, b'')
        smaller = self.plan(max_output=4096)
        self.assertNotEqual(smaller.id, p.id)
        with self.assertRaises(ValueError):
            smaller.check_page(1, p.output(1))

    def test_changed_projection_mode_blocks_prior_plan(self):
        p = self.plan()
        (self.root / 'core/sections-5-10.md').unlink()
        result = self.cli('page', *self.args(), '--plan-id', p.id, '--page', '1')
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, b'')
        self.assertIn(b'Plan identity changed', result.stderr)

    def test_actual_cli_ascii_host_and_exact_order_check(self):
        env = dict(os.environ, PYTHONIOENCODING='cp1252', PYTHONUTF8='0')
        plan = self.cli('plan', *self.args(), env=env)
        self.assertEqual(plan.returncode, 0, plan.stderr)
        summary = json.loads(plan.stdout)
        pages = []
        for i in range(1, summary['pages']+1):
            r = self.cli('page', *self.args(), '--plan-id', summary['plan_id'], '--page', str(i), env=env)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertLessEqual(len(r.stdout), 8192)
            pages.append(r.stdout)
        self.assertTrue(STEP2_REQUIRED <= set(read_frames(pages, self.lines)))
        for observed, expected in ((b''.join(pages),0), (b''.join(pages)[:-8],2)):
            r = self.cli('check', *self.args(), '--plan-id', summary['plan_id'], input=observed, env=env)
            self.assertEqual(r.returncode, expected, r.stderr)
            if expected == 0:
                self.assertTrue(json.loads(r.stdout)['transport_complete'])
        for page in ('0', str(summary['pages']+1)):
            r = self.cli('page', *self.args(), '--plan-id', summary['plan_id'], '--page', page)
            self.assertEqual(r.returncode, 2)
            self.assertEqual(r.stdout, b'')

    def test_no_files_written_and_wrong_plan_rejected(self):
        def inventory():
            return {str(p.relative_to(self.root)): digest(p.read_bytes())
                    for p in self.root.rglob('*') if p.is_file()}
        before = inventory()
        p = self.plan(max_output=4096)
        p.check(b''.join(self.frames(p)))
        self.assertEqual(before, inventory())
        self.assertEqual(self.cli('page', *self.args(), '--plan-id','0'*64,'--page','1').returncode, 2)

    def test_budget_bounds(self):
        for bad in (0, 4095, 8193):
            with self.assertRaises(ValueError):
                self.plan(max_output=bad)


if __name__ == '__main__':
    unittest.main()
