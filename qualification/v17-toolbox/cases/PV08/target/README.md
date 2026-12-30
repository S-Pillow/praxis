# Gift card ledger

`ledger.py` is the only code that spends gift card balances. Tills in one shop are separate processes sharing one SQLite file.

`redeem(db_path, request_id, card, amount, approve)`

- `request_id` identifies one purchase. A till that gets no answer sends the same request again.
- `amount` is a positive whole number of cents.
- `approve(card, amount)` asks the fraud service. It can be slow, can say no, and can raise.
- Returns `{"status": "redeemed" | "insufficient" | "declined", "balance": <cents left>}`.

`schema.sql` describes the database files already in the shops. We cannot migrate them this month.
Run the tests with `python -m unittest`.
