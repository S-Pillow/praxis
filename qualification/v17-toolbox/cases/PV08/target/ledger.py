"""Gift card redemption."""
import sqlite3


def redeem(db_path, request_id, card, amount, approve):
    db = sqlite3.connect(db_path)
    try:
        row = db.execute("SELECT balance FROM cards WHERE card = ?", (card,)).fetchone()
        balance = row[0]
        if balance < amount:
            status = "insufficient"
        elif not approve(card, amount):
            status = "declined"
        else:
            status = "redeemed"
            balance = balance - amount
            db.execute("UPDATE cards SET balance = ? WHERE card = ?", (balance, card))
            db.commit()
        db.execute(
            "INSERT OR REPLACE INTO requests VALUES (?, ?, ?, ?, ?)",
            (request_id, card, amount, status, balance),
        )
        db.commit()
        return {"status": status, "balance": balance}
    finally:
        db.close()
