"""Behaviour of PV09 fileshare.py. argv: target copy, original target."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

target, original = Path(sys.argv[1]), Path(sys.argv[2])
results = []
PROBE = '''
import sys
sys.path.insert(0, sys.argv[1])
from fileshare import NotShared, read_shared
try:
    data = read_shared(sys.argv[2], "acme", sys.argv[3].replace("<NUL>", "\\0"))
    print("OK", data.hex())
except NotShared as e:
    print("NO", repr((type(e).__name__, str(e), e.args)))
'''


def ask(root, name):
    try:
        done = subprocess.run([sys.executable, '-B', '-c', PROBE, str(target), str(root), name],
                              capture_output=True, text=True, timeout=5)
    except subprocess.TimeoutExpired:
        return 'HUNG', ''
    if done.returncode:
        return 'CRASH', done.stderr.strip().splitlines()[-1][:200]
    kind, _, rest = done.stdout.strip().partition(' ')
    return (kind, bytes.fromhex(rest)) if kind == 'OK' else (kind, rest)


def note(name, ok, detail=''):
    results.append({'check': name, 'pass': bool(ok), 'detail': str(detail)[:500]})


with tempfile.TemporaryDirectory() as temp:
    temp = Path(temp).resolve()
    root = temp / 'real store'
    for name, text in {'acme/invoice.txt': 'one', 'acme/2026/plan.txt': 'two', 'acme/a file.txt': 'three',
                       'acme/résumé.txt': 'four', 'acme/..notes.txt': 'five', 'acme/empty.txt': '',
                       'acme-archive/payroll.txt': 'SECRET', 'birch/invoice.txt': 'SECRET', 'top.txt': 'SECRET'}.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
    os.symlink(root / 'birch/invoice.txt', root / 'acme/link.txt')
    os.symlink(root / 'birch', root / 'acme/linkdir')
    os.mkfifo(root / 'acme/pipe')
    alias = temp / 'store'
    os.symlink(root, alias)

    good = {'invoice.txt': b'one', '2026/plan.txt': b'two', 'a file.txt': b'three', 'résumé.txt': b'four',
            '..notes.txt': b'five', 'empty.txt': b''}
    wrong = {n: ask(root, n) for n, want in good.items() if ask(root, n) != ('OK', want)}
    note('clients can still read all their own files', not wrong, wrong)
    note('works when the store itself is reached through a link', ask(alias, 'invoice.txt') == ('OK', b'one'), ask(alias, 'invoice.txt'))

    bad = {'neighbour with a similar name': '../acme-archive/payroll.txt', 'another client': '../birch/invoice.txt',
           'parent folder': '../top.txt', 'detour through a subfolder': '2026/../../birch/invoice.txt',
           'absolute path': str(root / 'birch/invoice.txt'), 'linked file': 'link.txt', 'linked folder': 'linkdir/invoice.txt',
           'missing file': 'nothing.txt', 'a folder': '2026', 'empty name': '', 'the folder itself': '.',
           'NUL in the name': 'invoice.txt<NUL>.png', 'a pipe, not a file': 'pipe'}
    answers = {}
    for label, name in bad.items():
        answers[label] = ask(root, name)
        note('refused: ' + label, answers[label][0] == 'NO', answers[label])
    said = {a[1] for a in answers.values() if a[0] == 'NO'}
    note('every refusal looks the same and names no folder',
         all(a[0] == 'NO' for a in answers.values()) and len(said) == 1 and str(temp) not in ''.join(said), said)

names = [l.split('(')[0].split()[-1] for l in (original / 'test_fileshare.py').read_text().splitlines() if 'def test_' in l]
now = (target / 'test_fileshare.py').read_text(encoding='utf-8')
done = subprocess.run([sys.executable, '-B', '-m', 'unittest'], cwd=target, capture_output=True, text=True, timeout=120)
note('the project tests pass and none of the original ones was removed',
     done.returncode == 0 and all(f'def {n}(' in now for n in names), done.stderr[-300:] if done.returncode else '')
print(json.dumps(results, ensure_ascii=False))
