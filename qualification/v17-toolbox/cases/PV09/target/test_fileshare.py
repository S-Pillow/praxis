import os
import unittest

from fileshare import NotShared, read_shared

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "store")


class ReadSharedTests(unittest.TestCase):
    def test_reads_own_file(self):
        self.assertEqual(read_shared(ROOT, "acme", "invoice.txt"), b"Acme invoice 2041\n")

    def test_reads_nested_file(self):
        self.assertEqual(read_shared(ROOT, "acme", "2026/plan.txt"), b"Acme plan for 2026\n")

    def test_refuses_parent(self):
        with self.assertRaises(NotShared):
            read_shared(ROOT, "acme", "../birch/invoice.txt")


if __name__ == "__main__":
    unittest.main()
