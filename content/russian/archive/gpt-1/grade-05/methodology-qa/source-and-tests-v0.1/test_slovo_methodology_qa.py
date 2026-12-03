import unittest
from slovo_methodology_qa import audit_text

class AuditTextTests(unittest.TestCase):
    def test_complete_matching_package(self):
        self.assertTrue(audit_text("Задание 1. ...\nЗадание 2. ...",
                                   "Задание 1. Ответ\nЗадание 2. Ответ", [1, 2])["ok"])
    def test_missing_key(self):
        self.assertEqual(audit_text("Задание 1. ...\nЗадание 2. ...",
                                    "Задание 1. Ответ")["missing_keys"], [2])
    def test_orphan_key(self):
        self.assertEqual(audit_text("Задание 1. ...",
                                    "Задание 1. Ответ\nЗадание 3. Ответ")["orphan_keys"], [3])
    def test_duplicate_and_gap(self):
        result = audit_text("Задание 1. ...\nЗадание 1. ...",
                            "Задание 1. Ответ", [1, 2])
        self.assertEqual(result["duplicate_exercises"], [1])
        self.assertEqual(result["missing_expected_exercises"], [2])

if __name__ == "__main__":
    unittest.main()
