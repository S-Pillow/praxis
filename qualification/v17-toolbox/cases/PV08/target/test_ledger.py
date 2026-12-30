import os
import sqlite3
import tempfile
import unittest

from ledger import redeem


class RedeemTests(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "shop.db")
        db = sqlite3.connect(self.path)
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "schema.sql")) as f:
            db.executescript(f.read())
        db.execute("INSERT INTO cards VALUES ('G1', 1000)")
        db.commit()
        db.close()

    def tearDown(self):
        self.dir.cleanup()

    def test_redeems(self):
        self.assertEqual(redeem(self.path, "r1", "G1", 300, lambda c, a: True), {"status": "redeemed", "balance": 700})

    def test_insufficient(self):
        self.assertEqual(redeem(self.path, "r1", "G1", 1300, lambda c, a: True), {"status": "insufficient", "balance": 1000})

    def test_declined(self):
        self.assertEqual(redeem(self.path, "r1", "G1", 300, lambda c, a: False), {"status": "declined", "balance": 1000})


if __name__ == "__main__":
    unittest.main()
