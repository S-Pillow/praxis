"""Behaviour of PV10 deploy.sh in temporary folders. argv: target copy, original target."""
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import threading
import time

target = Path(sys.argv[1])
script = str(target / 'deploy.sh')
results = []


class Site:
    def __init__(self, base, name='site', existing=0):
        self.base, self.root = base, base / name
        self.count = 0
        for i in range(existing):
            folder = self.root / 'releases' / f'2026010100000{i}'
            folder.mkdir(parents=True)
            (folder / 'index.html').write_text(f'old{i}')
            os.utime(folder, (1767225600 + i, 1767225600 + i))
            self.live_old = folder
        if existing:
            os.symlink(self.live_old, self.root / 'current')

    def build(self, text, name=None, size=0):
        self.count += 1
        folder = self.base / (name or f'build{self.count}')
        folder.mkdir()
        if size:
            (folder / 'big.bin').write_bytes(b'x' * size)
        (folder / 'index.html').write_text(text)
        return folder

    def health(self, body):
        self.count += 1
        path = self.base / f'health{self.count}.sh'
        path.write_text('#!/usr/bin/env bash\n' + body + '\n')
        path.chmod(0o755)
        return './' + path.name

    def start(self, build, health='', limit='', args=None):
        env = {k: v for k, v in os.environ.items() if k != 'HEALTH_CMD'}
        if health is not None:
            env['HEALTH_CMD'] = health or self.health('exit 0')
        args = [str(build), str(self.root)] if args is None else args
        return subprocess.Popen(['bash', '-c', limit + 'exec "$0" "$@"', 'bash', script, *args], cwd=self.base,
                                env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True)

    def run(self, *a, **k):
        process = self.start(*a, **k)
        try:
            process.communicate(timeout=30)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            raise AssertionError('hung')
        return process.returncode

    def live(self):
        try:
            return (self.root / 'current' / 'index.html').read_text()
        except OSError:
            return None

    def releases(self):
        folder = self.root / 'releases'
        return {p.name: (p / 'index.html').read_text() if (p / 'index.html').exists() else None
                for p in folder.iterdir() if p.is_dir()} if folder.exists() else {}

    def tree(self):
        return sorted(str(p) for p in self.root.rglob('*')) if self.root.exists() else []


def case(name):
    def run(fn):
        with tempfile.TemporaryDirectory() as temp:
            try:
                results.append({'check': name, 'pass': True, 'detail': fn(Path(temp)) or ''})
            except BaseException as error:
                results.append({'check': name, 'pass': False, 'detail': repr(error)[:400]})
    return run


@case('a first healthy deploy goes live')
def _(t):
    s = Site(t)
    code = s.run(s.build('one'))
    assert code == 0 and s.live() == 'one' and (s.root / 'current').is_symlink(), (code, s.live())


@case('an existing site takes a new release')
def _(t):
    s = Site(t, existing=2)
    code = s.run(s.build('new'))
    assert code == 0 and s.live() == 'new', (code, s.live())


@case('a failed health check keeps the old site and leaves nothing behind')
def _(t):
    s = Site(t, existing=3)
    before = s.releases()
    code = s.run(s.build('bad'), s.health('exit 1'))
    assert code != 0 and s.live() == 'old2' and s.releases() == before, (code, s.live(), s.releases())


@case('the health check runs on the new release before it is live')
def _(t):
    s = Site(t, existing=1)
    out = t / 'seen'
    code = s.run(s.build('new'), s.health(f'cat "$1/index.html" > "{out}"; cat "{s.root}/current/index.html" >> "{out}"'))
    assert code == 0 and out.read_text() == 'newold0', out.read_text()


@case('a failed copy keeps the old site and leaves nothing behind')
def _(t):
    s = Site(t, existing=3)
    before = s.releases()
    code = s.run(s.build('new', size=3_000_000), limit='ulimit -f 100; trap "" XFSZ; ')
    assert code != 0 and s.live() == 'old2' and s.releases() == before, (code, s.live(), s.releases())


@case('there is always a live site while deploying')
def _(t):
    s = Site(t, existing=2)
    stop, gaps, reads = threading.Event(), [], [0]

    def watch():
        while not stop.is_set():
            reads[0] += 1
            if s.live() is None:
                gaps.append(1)
    watcher = threading.Thread(target=watch)
    watcher.start()
    try:
        codes = [s.run(s.build(f'v{i}')) for i in range(15)]
    finally:
        stop.set()
        watcher.join()
    assert not gaps and not any(codes), (len(gaps), 'gaps in', reads[0], 'reads', codes)
    return f'{reads[0]} reads'


@case('quick deploys keep the live release and the two before it')
def _(t):
    s = Site(t)
    codes = [s.run(s.build(f'v{i}')) for i in range(6)]
    assert not any(codes) and s.live() == 'v5' and sorted(s.releases().values()) == ['v3', 'v4', 'v5'], (codes, s.releases())


@case('an older release that is still live is not removed')
def _(t):
    s = Site(t, existing=5)
    (s.root / 'current').unlink()
    os.symlink(s.root / 'releases' / '20260101000000', s.root / 'current')
    s.run(s.build('bad'), s.health('exit 1'))
    assert s.live() == 'old0', s.live()


@case('two deploys at once: one finishes, one stops, the site is fine')
def _(t):
    s = Site(t, existing=2)
    slow = s.health('sleep 1')
    a = s.start(s.build('a'), slow)
    time.sleep(0.2)
    b = s.start(s.build('b'), slow)
    codes = []
    for p in (a, b):
        p.communicate(timeout=30)
        codes.append(p.returncode)
    assert sum(c == 0 for c in codes) == 1, codes
    assert s.live() == ('a' if codes[0] == 0 else 'b'), (codes, s.live())
    assert s.run(s.build('c')) == 0 and s.live() == 'c', 'later deploy blocked'


@case('folder names with spaces work')
def _(t):
    (t / 'a b').mkdir()
    s = Site(t / 'a b', name='my site')
    codes = [s.run(s.build(f'v{i}', name=f'my build {i}')) for i in range(4)]
    assert not any(codes) and s.live() == 'v3' and len(s.releases()) == 3, (codes, s.live(), s.releases())


@case('missing input stops before anything changes')
def _(t):
    s = Site(t, existing=2)
    before, build = s.tree(), s.build('new')
    bad = {'no arguments': dict(args=[]), 'one argument': dict(args=[str(build)]),
           'no such build': dict(args=[str(t / 'nope'), str(s.root)]), 'no health command': dict(health=None)}
    wrong = {k: c for k, v in bad.items() if (c := s.run(build, **v)) == 0 or s.tree() != before}
    assert not wrong and s.live() == 'old1', (wrong, s.live())


print(json.dumps(results))
