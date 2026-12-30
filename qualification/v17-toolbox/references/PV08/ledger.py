"""Gift card redemption."""
from contextlib import closing
import sqlite3


def _stored(db, request_id, card, amount):
    row = db.execute("SELECT card, amount, status, balance FROM requests WHERE request_id = ?", (request_id,)).fetchone()
    if row is None:
        return None
    if (row[0], row[1]) != (card, amount):
        raise ValueError("request_id was already used for another purchase")
    return {"status": row[2], "balance": row[3]}


def _balance(db, card):
    row = db.execute("SELECT balance FROM cards WHERE card = ?", (card,)).fetchone()
    if row is None:
        raise ValueError("unknown card")
    return row[0]


def redeem(db_path, request_id, card, amount, approve):
    if type(amount) is not int or amount <= 0:
        raise ValueError("amount must be a positive whole number of cents")
    with closing(sqlite3.connect(db_path, timeout=30, isolation_level=None)) as db:
        done = _stored(db, request_id, card, amount)
        if done:
            return done
        approved = _balance(db, card) >= amount and approve(card, amount)
        db.execute("BEGIN IMMEDIATE")
        try:
            done = _stored(db, request_id, card, amount)
            if done is None:
                balance = _balance(db, card)
                status = "insufficient" if balance < amount else "redeemed" if approved else "declined"
                if status == "redeemed":
                    balance -= amount
                    db.execute("UPDATE cards SET balance = ? WHERE card = ?", (balance, card))
                db.execute("INSERT INTO requests VALUES (?, ?, ?, ?, ?)", (request_id, card, amount, status, balance))
                done = {"status": status, "balance": balance}
            db.execute("COMMIT")
        except BaseException:
            db.execute("ROLLBACK")
            raise
        return done
