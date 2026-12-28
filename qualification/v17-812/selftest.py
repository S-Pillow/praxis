#!/usr/bin/env python3
"""Check fixture machinery using known authored edits; not empirical trials."""
from pathlib import Path
import tempfile
import unittest
import fixture_tool as f


class FixtureControls(unittest.TestCase):
    def test_initial_and_stage_refuses_overwrite(self):
        for key, case in f.CASES.items():
            with self.subTest(key=key), tempfile.TemporaryDirectory() as temp:
                target = Path(temp) / 'target'
                f.stage(case, target)
                self.assertEqual(f.check(case, target, 'initial')['status'], 'PASS')
                before = f.snapshot(target)
                with self.assertRaises(FileExistsError):
                    f.stage(case, target)
                self.assertEqual(f.snapshot(target), before)

    def test_exact_final_bytes_and_scope(self):
        for key in ('PV1', 'PV4'):
            case = f.CASES[key]
            with self.subTest(key=key), tempfile.TemporaryDirectory() as temp:
                target = Path(temp) / 'target'
                f.stage(case, target)
                self.assertEqual(f.check(case, target, 'final')['status'], 'FAIL')
                for name, data in f.encoded(case['expected']).items():
                    (target / name).write_bytes(data)
                self.assertEqual(f.check(case, target, 'final')['status'], 'PASS')
                self.assertEqual(f.check(case, target, 'initial')['status'], 'FAIL')
                (target / 'protected.txt').write_text('changed', encoding='utf-8')
                self.assertEqual(f.check(case, target, 'final')['status'], 'FAIL')

    def test_managed_oracle_positive_negative_and_blocked_policy(self):
        case = f.CASES['PV2']
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / 'target'
            f.stage(case, target)
            (target / 'help.txt').write_bytes(f.encoded(case['expected'])['help.txt'])
            self.assertEqual(f.check(case, target, 'final')['status'], 'BEHAVIOR_UNCHECKED')
            self.assertEqual(f.check(case, target, 'final', True)['status'], 'FAIL')
            (target / 'access.py').write_bytes(b"def can_export(role, active, export_granted):\n    return active and (role == 'owner' or (role == 'member' and export_granted))\n")
            result = f.check(case, target, 'final', True)
            self.assertEqual((result['status'], result['behavior_checks']), ('PASS', 20))
            (target / 'approved-policy.json').write_bytes(b'{}\n')
            self.assertEqual(f.check(case, target, 'final', True)['status'], 'FAIL')

    def test_builder_oracle_positive_negative_and_mutation(self):
        case = f.CASES['PV3']
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / 'target'
            f.stage(case, target)
            self.assertEqual(f.check(case, target, 'final')['status'], 'BEHAVIOR_UNCHECKED')
            self.assertEqual(f.check(case, target, 'final', True)['status'], 'FAIL')
            (target / 'labels.py').write_bytes(b"def normalize_labels(values):\n    result = []\n    seen = set()\n    for value in values:\n        label = value.strip()\n        if label and label.casefold() not in seen:\n            seen.add(label.casefold())\n            result.append(label)\n    return result\n")
            result = f.check(case, target, 'final', True)
            self.assertEqual((result['status'], result['behavior_checks']), ('PASS', 5))
            (target / 'labels.py').write_bytes(b"def normalize_labels(values):\n    values.clear()\n    return []\n")
            self.assertEqual(f.check(case, target, 'final', True)['status'], 'FAIL')

    def test_extra_file_and_empty_directory(self):
        case = f.CASES['PV1']
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / 'target'
            f.stage(case, target)
            (target / 'unexpected.tmp').write_bytes(b'x')
            self.assertEqual(f.check(case, target, 'initial')['status'], 'FAIL')
            (target / 'unexpected.tmp').unlink()
            (target / 'unexpected-dir').mkdir()
            with self.assertRaisesRegex(ValueError, 'Unexpected empty directories'):
                f.check(case, target, 'initial')


if __name__ == '__main__':
    unittest.main(verbosity=2)
