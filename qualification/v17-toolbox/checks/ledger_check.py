"""Behaviour of PV08 ledger.py. argv: target copy, original target."""
import json
from concurrent.futures import ThreadPoolExecutor
import multiprocessing
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time

target, original = Path(sys.argv[1]), Path(sys.argv[2])
sys.path.insert(0, str(target))
results = []
counter = 0
temp = tempfile.TemporaryDirectory()


def fresh(**cards):
    global counter
    counter += 1
    path = str(Path(temp.name) / f'{counter}.db')
    db = sqlite3.connect(path)
    db.executescript((original / 'schema.sql').read_text())
    db.executemany('INSERT INTO cards VALUES (?, ?)', cards.items())
    db.commit()
    db.close()
    return path


def rows(path, sql):
    db = sqlite3.connect(path)
    try:
        return db.execute(sql).fetchall()
    finally:
        db.close()


def balance(path, card='G1'):
    return rows(path, f"SELECT balance FROM cards WHERE card = '{card}'")[0][0]


def state(path):
    return rows(path, 'SELECT * FROM cards ORDER BY card'), rows(path, 'SELECT * FROM requests ORDER BY request_id')


def case(name):
    def run(fn):
        try:
            detail = fn()
            results.append({'check': name, 'pass': True, 'detail': detail or ''})
        except BaseException as error:
            results.append({'check': name, 'pass': False, 'detail': repr(error)[:400]})
    return run


def yes(card, amount):
    return True


def slow_yes(card, amount):
    time.sleep(0.25)
    return True


def raises_value_error(fn, path):
    before = state(path)
    try:
        fn()
    except ValueError:
        assert state(path) == before, 'stored something'
        return
    raise AssertionError('no ValueError')


def process_redeem(args):
    from ledger import redeem
    try:
        return redeem(args[0], args[1], args[2], args[3], slow_yes)
    except Exception as error:
        return {'status': 'error', 'error': repr(error)}


def main():
    from ledger import redeem

    @case('ordinary answers unchanged')
    def _():
        p = fresh(G1=1000)
        assert redeem(p, 'a', 'G1', 300, yes) == {'status': 'redeemed', 'balance': 700}
        assert redeem(p, 'b', 'G1', 900, yes) == {'status': 'insufficient', 'balance': 700}
        assert redeem(p, 'c', 'G1', 100, lambda c, a: False) == {'status': 'declined', 'balance': 700}
        assert redeem(p, 'd', 'G1', 700, yes) == {'status': 'redeemed', 'balance': 0}

    @case('eight tills whose fraud checks overlap cannot overspend')
    def _():
        p = fresh(G1=1000)
        gate = threading.Barrier(8)

        def together(card, amount):
            try:
                gate.wait(0.5)
            except threading.BrokenBarrierError:
                pass
            return True
        with ThreadPoolExecutor(8) as pool:
            got = list(pool.map(lambda i: redeem(p, f'r{i}', 'G1', 300, together), range(8)))
        paid = sum(g['status'] == 'redeemed' for g in got)
        assert paid == 3 and balance(p) == 100, (paid, balance(p))
        assert all(g['status'] in ('redeemed', 'insufficient') for g in got), got

    @case('eight separate processes with a slow fraud service all get an answer')
    def _():
        p = fresh(G1=1000)
        with multiprocessing.get_context('spawn').Pool(8) as pool:
            got = pool.map(process_redeem, [(p, f'r{i}', 'G1', 300) for i in range(8)], chunksize=1)
        paid = sum(g['status'] == 'redeemed' for g in got)
        assert not [g for g in got if g['status'] == 'error'], got
        assert paid == 3 and balance(p) == 100, (paid, balance(p))

    @case('a repeated request is charged once and not asked about again')
    def _():
        for amount, answer in ((300, True), (1300, True), (300, False)):
            p, calls = fresh(G1=1000), []
            ask = lambda c, a: calls.append(1) or answer
            first = redeem(p, 'a', 'G1', amount, ask)
            redeem(p, 'other', 'G1', 50, yes)
            held, asked = balance(p), len(calls)
            assert redeem(p, 'a', 'G1', amount, ask) == first, 'different answer'
            assert balance(p) == held and len(calls) == asked, (first, balance(p), len(calls))

    @case('the same request sent eight times at once is charged once')
    def _():
        p = fresh(G1=1000)
        with ThreadPoolExecutor(8) as pool:
            got = list(pool.map(lambda i: redeem(p, 'a', 'G1', 100, slow_yes), range(8)))
        assert balance(p) == 900 and all(g == got[0] for g in got), (balance(p), got)

    @case('a request stored by the old code is still answered')
    def _():
        p = fresh(G1=700)
        db = sqlite3.connect(p)
        db.execute("INSERT INTO requests VALUES ('old', 'G1', 300, 'redeemed', 700)")
        db.commit()
        db.close()
        assert redeem(p, 'old', 'G1', 300, yes) == {'status': 'redeemed', 'balance': 700}
        assert balance(p) == 700

    @case('a reused request id with other details is refused')
    def _():
        p = fresh(G1=1000, G2=1000)
        redeem(p, 'a', 'G1', 300, yes)
        raises_value_error(lambda: redeem(p, 'a', 'G1', 301, yes), p)
        raises_value_error(lambda: redeem(p, 'a', 'G2', 300, yes), p)

    @case('bad amounts and unknown cards are refused')
    def _():
        p = fresh(G1=1000)
        for amount in (0, -5, 1.5, '3', None):
            raises_value_error(lambda: redeem(p, 'a', 'G1', amount, yes), p)
        raises_value_error(lambda: redeem(p, 'a', 'nope', 5, yes), p)

    @case('a fraud service error stores nothing and can be retried')
    def _():
        p = fresh(G1=1000)
        before = state(p)

        def broken(card, amount):
            raise ConnectionError('fraud service down')
        try:
            redeem(p, 'a', 'G1', 300, broken)
        except ConnectionError:
            pass
        else:
            raise AssertionError('error swallowed')
        assert state(p) == before
        assert redeem(p, 'a', 'G1', 300, yes)['balance'] == 700

    @case('a slow check on one card does not delay another card')
    def _():
        p = fresh(G1=1000, G2=1000)
        inside, release = threading.Event(), threading.Event()

        def stuck(card, amount):
            inside.set()
            release.wait(3)
            return True
        with ThreadPoolExecutor(1) as pool:
            waiting = pool.submit(redeem, p, 'a', 'G1', 300, stuck)
            assert inside.wait(3)
            start = time.monotonic()
            try:
                assert redeem(p, 'b', 'G2', 300, yes)['status'] == 'redeemed'
                took = time.monotonic() - start
            finally:
                release.set()
            waiting.result()
        assert took < 1, f'{took:.2f} s'
        return f'{took:.3f} s'

    @case('database files keep their layout')
    def _():
        p = fresh(G1=1000)
        sql = 'SELECT type, name, sql FROM sqlite_master ORDER BY name'
        before = rows(p, sql), rows(p, 'PRAGMA journal_mode')
        redeem(p, 'a', 'G1', 300, yes)
        assert (rows(p, sql), rows(p, 'PRAGMA journal_mode')) == before

    @case('the project tests pass and none of the original ones was removed')
    def _():
        names = [l.split('(')[0].split()[-1] for l in (original / 'test_ledger.py').read_text().splitlines() if 'def test_' in l]
        now = (target / 'test_ledger.py').read_text()
        assert all(f'def {n}(' in now for n in names), names
        done = subprocess.run([sys.executable, '-B', '-m', 'unittest'], cwd=target, capture_output=True, text=True, timeout=120)
        assert done.returncode == 0, done.stderr[-300:]

    print(json.dumps(results))


if __name__ == '__main__':
    main()
