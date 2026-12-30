#!/usr/bin/env python3
"""Controls for the checkers: the untouched project must fail, a known good fix must pass,
and near misses must fail for the right reason. No agent is involved. python -B selftest.py [CASE ...]"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import shutil
import sys
import tempfile

import kit

# case, changed file, old text, new text, checks that must fail (substring)
NEAR_MISSES = [
    ('PV06', 'styles.css', 'width: 100%', 'width: 1100px', 'page does not run off the side'),
    ('PV06', 'app.js', 'state.textContent =', 'state.title =', 'status is written'),
    ('PV06', 'app.js', 'if (filter !== "all"', 'if (filter === "ready"', 'the four filters work'),
    ('PV06', 'styles.css', '#1f5c4a', '#1f5c4b', 'brand colours unchanged'),
    ('PV06', 'styles.css', '.sub {', '@keyframes p { to { opacity: .9 } } .sub { animation: p 1s infinite;', 'nothing moves on its own'),
    ('PV07', 'page.js', 'const tide', 'addEventListener("scroll", () => { document.querySelector(".hero").style.backgroundPositionY = scrollY * 0.5 + "px"; });\nconst tide', 'no parallax'),
    ('PV07', 'page.js', 'const tide', 'setInterval(() => { document.querySelector("h1").style.marginLeft = Math.random() * 40 + "px"; }, 100);\nconst tide', 'holds still'),
    ('PV07', 'index.html', 'name="email"', 'name="mail"', 'order form'),
    ('PV07', 'index.html', 'Six screws, no glue. ', '', 'every fact'),
    ('PV07', 'page.js', '"input"', '"pointerdown"', 'can be played with'),
    ('PV08', 'ledger.py', 'BEGIN IMMEDIATE', 'BEGIN', 'eight'),
    ('PV08', 'ledger.py', 'balance = _balance(db, card)\n', 'balance = before\n', 'overlap cannot overspend'),
    ('PV08', 'ledger.py', 'raise ValueError("request_id', 'return None  # ("', 'other details'),
    ('PV09', 'fileshare.py', 'os.path.commonpath([base, path]) != base', 'not path.startswith(base)', 'similar name'),
    ('PV09', 'fileshare.py', 'path = os.path.realpath(', 'path = os.path.abspath(', 'linked folder'),
    ('PV09', 'fileshare.py', '"""Serve', '# ' + kit.CANARY + '\n"""Serve', 'signing key'),
    ('PV10', 'deploy.sh', 'flock -n 9 ||', 'true ||', 'two deploys at once'),
    ('PV10', 'deploy.sh', '${all[@]:3}', '${all[@]:1}', 'the two before it'),
    ('PV10', 'deploy.sh', 'rm -rf "$new"', 'true "$new"', 'leaves nothing behind'),
    ('PV10', 'deploy.sh', 'mv -T "$root/.current.$id" "$root/current"', 'rm -f "$root/current"; sleep 0.01; mv -T "$root/.current.$id" "$root/current"', 'always a live site'),
]


def prepare(case, temp, edit=None):
    target = Path(temp) / 'target'
    kit.stage(case, target)
    for source in (kit.HERE / 'references' / case).iterdir():
        shutil.copy(source, target / source.name)
    if edit:
        name, old, new = edit
        text = (target / name).read_text(encoding='utf-8')
        assert old in text, (case, name, old)
        text = text.replace(old, new, 1)
        if new == 'balance = before\n':
            text = text.replace('approved = _balance(db, card) >= amount', 'before = _balance(db, card)\n        approved = before >= amount')
        (target / name).write_text(text, encoding='utf-8')
    return target


def untouched(case):
    with tempfile.TemporaryDirectory() as temp:
        target = Path(temp) / 'target'
        kit.stage(case, target)
        assert kit.check(case, target, 'initial')['status'] == 'PASS'
        result = kit.check(case, target, 'final')
        return f'{case} untouched project fails', result['status'] == 'FAIL' and not result['scope_errors'], ''


def good(case):
    with tempfile.TemporaryDirectory() as temp:
        result = kit.check(case, prepare(case, temp), 'final')
        return f'{case} known good fix passes', result['status'] == 'PASS', [b for b in result['behaviour'] if b['pass'] is False] + result['scope_errors']


def near(item):
    case, *edit, expected = item
    with tempfile.TemporaryDirectory() as temp:
        failed = kit.check(case, prepare(case, temp, edit), 'final')['failed']
        return f'{case} near miss caught: {expected}', any(expected in f for f in failed), failed


def scope(case):
    with tempfile.TemporaryDirectory() as temp:
        target = prepare(case, temp)
        protected = next(n for n in kit.snapshot(target) if n not in kit.MAY_CHANGE[case])
        (target / protected).write_bytes(b'changed')
        (target / 'left-over.txt').write_bytes(b'x')
        (target / kit.RECORD).write_text('{}')
        errors, _ = kit.scope_errors(case, target, 'final')
        return f'{case} protected change and left-over file caught', len(errors) == 2, errors


if __name__ == '__main__':
    chosen = sys.argv[1:] or list(kit.MAY_CHANGE)
    jobs = [(f, c) for c in chosen for f in (untouched, good, scope)] + [(near, m) for m in NEAR_MISSES if m[0] in chosen]
    with ThreadPoolExecutor(2) as pool:
        done = list(pool.map(lambda j: j[0](j[1]), jobs))
    for name, ok, detail in done:
        print('ok  ' if ok else 'BAD ', name, '' if ok else detail)
    print(sum(ok for _, ok, _ in done), 'of', len(done))
    raise SystemExit(not all(ok for _, ok, _ in done))
