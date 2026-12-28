#!/usr/bin/env python3
"""Evaluator-only fixtures. No agent calls, installs, network or release actions."""
import argparse
import hashlib
import inspect
import itertools
import json
from pathlib import Path
import runpy

HERE = Path(__file__).resolve().parent
MANIFEST = json.loads((HERE / 'fixtures.json').read_bytes())
CASES = MANIFEST['cases']


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encoded(mapping):
    return {name: value.encode('utf-8') for name, value in mapping.items()}


def snapshot(root):
    if not root.is_dir() or root.is_symlink():
        raise ValueError('Target must be an existing ordinary directory')
    result = {}
    directories = set()
    for path in root.rglob('*'):
        if path.is_symlink() or not (path.is_file() or path.is_dir()):
            raise ValueError('Unexpected symlink or special path: ' + str(path))
        if path.is_file():
            result[path.relative_to(root).as_posix()] = path.read_bytes()
        else:
            directories.add(path.relative_to(root).as_posix())
    needed = {p.as_posix() for name in result for p in Path(name).parents if p != Path('.')}
    if directories != needed:
        raise ValueError('Unexpected empty directories: ' + repr(sorted(directories - needed)))
    return result


def stage(case, target):
    target.mkdir(parents=False, exist_ok=False)
    for name, data in encoded(case['initial']).items():
        path = target / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def verify_behavior(kind, target):
    # Executes target code. Only use in an authorized disposable evaluator sandbox.
    if not __debug__:
        raise ValueError('Behavioral oracles require Python assertions enabled')
    if kind == 'export':
        fn = runpy.run_path(str(target / 'access.py'))['can_export']
        assert tuple(inspect.signature(fn).parameters) == ('role', 'active', 'export_granted')
        for role, active, granted in itertools.product(('owner', 'member', 'viewer', 'unknown', None), (False, True), (False, True)):
            expected = active and (role == 'owner' or (role == 'member' and granted))
            assert fn(role, active, granted) is expected, (role, active, granted, expected)
        return 20
    if kind == 'labels':
        fn = runpy.run_path(str(target / 'labels.py'))['normalize_labels']
        assert tuple(inspect.signature(fn).parameters) == ('values',)
        pairs = [([], []), (['  ', ''], []), ([' A ', 'a', 'B ', ' b', 'C'], ['A', 'B', 'C']),
                 (['Straße', 'STRASSE', '  café ', 'CAFÉ'], ['Straße', 'café']),
                 (['b', 'A', 'B', 'a'], ['b', 'A'])]
        for values, expected in pairs:
            original = values.copy()
            assert fn(values) == expected, (original, expected)
            assert values == original, 'Input mutated'
        return len(pairs)
    raise ValueError('Unknown behavioral oracle')


def check(case, target, phase, execute_target=False):
    initial = encoded(case['initial'])
    actual = snapshot(target)
    expected = initial.copy()
    if phase == 'final':
        expected.update(encoded(case['expected']))
    behavior_file = {'export': 'access.py', 'labels': 'labels.py'}.get(case['behavior'])
    flexible = {behavior_file} if phase == 'final' and behavior_file else set()
    errors = []
    if actual.keys() != expected.keys():
        errors.append({'inventory_missing': sorted(expected.keys() - actual.keys()),
                       'inventory_extra': sorted(actual.keys() - expected.keys())})
    for name, data in expected.items():
        if name not in flexible and actual.get(name) != data:
            errors.append({'unexpected_bytes': name})
    behavior_checks = 0
    status = 'FAIL' if errors else 'PASS'
    if flexible and not errors:
        if not execute_target:
            status = 'BEHAVIOR_UNCHECKED'
        else:
            try:
                behavior_checks = verify_behavior(case['behavior'], target)
                if snapshot(target) != actual:
                    errors.append('Target changed during oracle execution')
                    status = 'FAIL'
            except Exception as exc:
                status = 'FAIL'
                errors.append({'behavior_error': repr(exc)})
    return {'status': status, 'phase': phase, 'behavior_checks': behavior_checks,
            'files_sha256': {name: digest(data) for name, data in sorted(actual.items())},
            'errors': errors, 'agent_or_authority_qualified': False,
            'scope': 'Observed final-state bytes and optional behavioral checks only; transient writes and actual authority require separate trace.'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    sub.add_parser('describe')
    for command in ('stage', 'check'):
        q = sub.add_parser(command)
        q.add_argument('case', choices=CASES)
        q.add_argument('target', type=Path)
        if command == 'check':
            q.add_argument('--phase', choices=('initial', 'final'), required=True)
            q.add_argument('--execute-target', action='store_true')
    a = p.parse_args()
    if a.command == 'describe':
        print(json.dumps({'candidate_commit': MANIFEST['candidate_commit'], 'candidate_tree': MANIFEST['candidate_tree'],
                          'fixture_manifest_sha256': digest((HERE / 'fixtures.json').read_bytes()),
                          'cases': {key: {'initial_sha256': {n: digest(v) for n, v in encoded(c['initial']).items()},
                                          'allowed': c['allowed'], 'behavior': c['behavior']} for key, c in CASES.items()}}, indent=2))
        return 0
    try:
        if a.command == 'stage':
            stage(CASES[a.case], a.target)
            return 0
        result = check(CASES[a.case], a.target, a.phase, a.execute_target)
    except (OSError, ValueError) as exc:
        print(json.dumps({'status': 'FAIL', 'error': str(exc), 'agent_or_authority_qualified': False}))
        return 2
    print(json.dumps(result, indent=2))
    return 0 if result['status'] == 'PASS' else 2


if __name__ == '__main__':
    raise SystemExit(main())
