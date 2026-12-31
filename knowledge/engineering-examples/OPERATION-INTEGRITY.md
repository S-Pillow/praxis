# Operation integrity — four worked failures

Conditional examples for state-changing work. They illustrate existing cards; they add no rule, gate or required pattern. Read one only when its question matches a real decision. Each block is plain Python 3.12 with no dependencies: it reproduces the failure, then shows one sufficient containment. Your stack, transaction model and approved behavior decide the actual mechanism.

| If this can happen | Read | Existing cards |
| --- | --- | --- |
| The user can change what is selected while a confirmation or request is pending | [Context](#context-changes-while-an-operation-is-pending) | A16, QA-D08, QA-D18 |
| A change fails but leaves something altered in memory | [Failed change](#a-failed-change-leaks-into-a-later-save) | A20, QA-D08, QA-D16 |
| Two separately ordered paths touch the same state | [Two queues](#two-correct-queues-break-one-shared-rule) | A16, QA-D09, QA-D18 |
| The change succeeds but something after it fails | [Multi-stage outcome](#the-change-committed-but-the-next-step-failed) | A17, A20, QA-D13, QA-D17 |

Skip all four for read-only work, or where the operation is synchronous, single-user and already inside one transaction.

## Context changes while an operation is pending

**Failure:** the dialog asks about one record and the action affects another. Capturing the ID is not enough: if the label still follows the live selection, the user approves something they were not shown.

**Containment:** freeze what was shown together with its target, act only on that, and stop visibly if the selection or the record moved.

```python
import json
import sqlite3


def fresh():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE item (id INTEGER PRIMARY KEY, name TEXT, version INTEGER)")
    db.executemany("INSERT INTO item VALUES (?, ?, 1)", [(1, "Draft"), (2, "Contract")])
    return db


def name(db, item):
    return db.execute("SELECT name FROM item WHERE id = ?", (item,)).fetchone()[0]


def left(db):
    return [row[0] for row in db.execute("SELECT name FROM item ORDER BY id")]


def live_target(db):
    selected = 1
    shown = name(db, selected)
    selected = 2  # the list refreshes or the user clicks elsewhere
    db.execute("DELETE FROM item WHERE id = ?", (selected,))
    return {"user_saw": shown, "remaining": left(db)}


def captured_id_only(db):
    selected = 1
    target = selected
    selected = 2
    shown = name(db, selected)  # the label still follows the live selection
    db.execute("DELETE FROM item WHERE id = ?", (target,))
    return {"user_saw": shown, "remaining": left(db)}


def frozen_operation(db, selection_moves=True, record_changes=False):
    selected = 1
    version = db.execute("SELECT version FROM item WHERE id = 1").fetchone()[0]
    pending = {"id": selected, "shown": name(db, selected), "version": version}
    if selection_moves:
        selected = 2
    if record_changes:
        db.execute("UPDATE item SET name = 'Signed draft', version = 2 WHERE id = 1")
    if selected != pending["id"]:
        return {"user_saw": pending["shown"], "outcome": "stopped: selection changed", "remaining": left(db)}
    done = db.execute("DELETE FROM item WHERE id = ? AND version = ?", (pending["id"], pending["version"])).rowcount
    return {"user_saw": pending["shown"], "outcome": "deleted" if done else "stopped: record changed", "remaining": left(db)}


print(json.dumps({
    "fault_live_target": live_target(fresh()),
    "fault_captured_id_only": captured_id_only(fresh()),
    "contained_selection_moved": frozen_operation(fresh()),
    "contained_record_changed": frozen_operation(fresh(), selection_moves=False, record_changes=True),
    "normal": frozen_operation(fresh(), selection_moves=False),
}))
```

**Check in your project:** displayed name, approved target, executed target and actual effect all agree, in both the moved and unmoved case. Blocking the rest of the interface while pending can also be sufficient.

## A failed change leaks into a later save

**Failure:** a change is applied in memory, storing it fails, and the error is reported honestly. Then an unrelated, valid save writes the whole object, and the rejected change becomes permanent.

**Containment:** change a copy and adopt it only after it is stored. If the unsaved value must stay visible, keep it as an explicit pending value outside the object that saves.

```python
import json
import tempfile
from pathlib import Path


class Store:
    def __init__(self, path):
        self.path = path
        self.reject_next = False

    def write(self, record):
        if self.reject_next:
            self.reject_next = False
            raise OSError("storage unavailable")
        self.path.write_text(json.dumps(record), encoding="utf-8")

    def read(self):
        return json.loads(self.path.read_text(encoding="utf-8"))


def leaking(store, record):
    store.reject_next = True
    try:
        record["price"] = 1  # changed before it is known to be stored
        store.write(record)
        first = "saved"
    except OSError:
        first = "failed"
    in_memory = record["price"]
    record["title"] = "New title"  # unrelated, legitimate edit
    store.write(record)
    return {"price_change": first, "memory_after_failure": in_memory, "stored": store.read()}


def contained(store, record):
    def save(current, **changes):
        proposed = {**current, **changes}
        store.write(proposed)
        return proposed

    store.reject_next = True
    try:
        record = save(record, price=1)
        first = "saved"
    except OSError:
        first = "failed"
    in_memory = record["price"]
    record = save(record, title="New title")
    return {"price_change": first, "memory_after_failure": in_memory, "stored": store.read()}


with tempfile.TemporaryDirectory() as folder:
    results = {}
    for label, run in (("fault", leaking), ("contained", contained)):
        store = Store(Path(folder) / (label + ".json"))
        original = {"title": "Old title", "price": 100}
        store.write(original)
        results[label] = run(store, dict(original))
print(json.dumps(results))
```

**Check in your project:** inspect state immediately after the failure, then perform a *different successful* operation and inspect storage. A test that stops at the error message cannot see this defect.

## Two correct queues break one shared rule

**Failure:** refunds run one at a time and purchases run one at a time, so each path looks safe. Both read the balance before either writes, and the account goes below zero.

**Containment:** enforce the rule where the shared state changes. Here that is a conditional update; a transaction with suitable isolation, or one owner for the balance, may fit better. Do not add a global lock by default.

```python
import json
import sqlite3
import tempfile
import threading
from pathlib import Path


def run(path, conditional):
    setup = sqlite3.connect(path)
    setup.execute("CREATE TABLE account (id INTEGER PRIMARY KEY, balance INTEGER)")
    setup.execute("INSERT INTO account VALUES (1, 100)")
    setup.commit()
    both_have_read = threading.Barrier(2, timeout=10)
    outcomes = {}

    def spend(queue, amount):
        db = sqlite3.connect(path, timeout=10, isolation_level=None)
        balance = db.execute("SELECT balance FROM account WHERE id = 1").fetchone()[0]
        both_have_read.wait()  # force the interleaving that production hits occasionally
        if balance < amount:
            outcomes[queue] = "declined"
        elif conditional:
            changed = db.execute("UPDATE account SET balance = balance - ? WHERE id = 1 AND balance >= ?",
                                 (amount, amount)).rowcount
            outcomes[queue] = "spent" if changed else "declined"
        else:
            db.execute("UPDATE account SET balance = balance - ? WHERE id = 1", (amount,))
            outcomes[queue] = "spent"
        db.close()

    workers = [threading.Thread(target=spend, args=(queue, 80)) for queue in ("purchases", "refunds")]
    for worker in workers:
        worker.start()
    for worker in workers:
        worker.join()
    final = setup.execute("SELECT balance FROM account WHERE id = 1").fetchone()[0]
    setup.close()
    return {"outcomes": sorted(outcomes.values()), "balance": final}


with tempfile.TemporaryDirectory() as folder:
    print(json.dumps({
        "fault": run(Path(folder) / "fault.db", conditional=False),
        "contained": run(Path(folder) / "contained.db", conditional=True),
    }))
```

**Check in your project:** name the shared rule, then force the harmful order instead of waiting for it. Testing each queue alone proves nothing about the rule they share.

## The change committed but the next step failed

**Failure:** the order is stored, then refreshing the screen fails. The user is told the order failed, tries again, and gets two.

**Containment:** report the committed effect separately from what failed after it, and give each intended operation a key so a retry finds the first result. When it is genuinely unknown whether the change committed, say so and look it up by key. Do not guess either way.

```python
import json
import sqlite3


def fresh():
    db = sqlite3.connect(":memory:", isolation_level=None)
    db.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, operation TEXT UNIQUE, item TEXT)")
    return db


def refresh_screen(works):
    if not works:
        raise RuntimeError("refresh failed")


def count(db):
    return db.execute("SELECT COUNT(*) FROM orders").fetchone()[0]


def misleading(db):
    def submit(refresh_works):
        try:
            db.execute("INSERT INTO orders (item) VALUES ('desk')")
            refresh_screen(refresh_works)
            return "ordered"
        except RuntimeError:
            return "order failed"  # untrue: it is already stored

    first = submit(False)
    return {"first": first, "retry": submit(True), "orders": count(db)}


def truthful(db):
    def submit(operation, item, refresh_works, reply_lost=False):
        known = db.execute("SELECT item FROM orders WHERE operation = ?", (operation,)).fetchone()
        if known and known[0] != item:
            return {"order": "rejected: key already used for another order"}
        if not known:
            db.execute("INSERT INTO orders (operation, item) VALUES (?, ?)", (operation, item))
            if reply_lost:
                return {"order": "unknown", "next": "look up by operation key"}
        try:
            refresh_screen(refresh_works)
            return {"order": "stored", "screen": "current"}
        except RuntimeError:
            return {"order": "stored", "screen": "refresh failed"}

    return {
        "first": submit("op-1", "desk", False),
        "retry": submit("op-1", "desk", True),
        "different_order_same_key": submit("op-1", "chair", True),
        "reply_lost": submit("op-2", "lamp", True, reply_lost=True),
        "after_lookup": submit("op-2", "lamp", True),
        "orders": count(db),
    }


print(json.dumps({"fault": misleading(fresh()), "contained": truthful(fresh())}))
```

**Check in your project:** fail the step *after* the commit, then retry, and count the business effects. Also check the message the user actually sees.

## Limits

Original synthetic examples, no upstream content. They show that a failure structure is real and one way to contain it; they do not certify a framework, database isolation level, distributed system or user interface. Derived from generalized reports in [#38](https://github.com/S-Pillow/praxis/issues/38). Preserve the failing case as a regression in your own project before correcting it, following QA-D21.
