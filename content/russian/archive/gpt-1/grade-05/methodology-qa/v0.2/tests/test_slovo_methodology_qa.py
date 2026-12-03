import unittest
from slovo_methodology_qa import audit_text, extract_numbers, parse_expected

class ExtractNumbersTests(unittest.TestCase):
    def test_plain_labels(self):
        self.assertEqual(extract_numbers("Задание 1. Текст\nУпражнение 2: Текст"), [1, 2])

    def test_bold_markdown_labels(self):
        text = "**Задание 1.** Условие\n**Задание 2:** Условие\n### **Упражнение 3.** Условие"
        self.assertEqual(extract_numbers(text), [1, 2, 3])

    def test_inline_mentions_are_not_counted(self):
        self.assertEqual(extract_numbers("Выполни задание 1 и проверь ответ."), [])

    def test_case_insensitive_label(self):
        self.assertEqual(extract_numbers("задание 4. Текст"), [4])

class AuditTextTests(unittest.TestCase):
    def test_complete_matching_package_with_bold_labels(self):
        exercises = "**Задание 1.** ...\n### **Задание 2:** ..."
        keys = "**Задание 1:** Ответ\n**Задание 2.** Ответ"
        self.assertTrue(audit_text(exercises, keys, [1, 2])["ok"])

    def test_missing_key(self):
        result = audit_text("Задание 1. ...\nЗадание 2. ...", "Задание 1. Ответ")
        self.assertEqual(result["missing_keys"], [2])

    def test_orphan_key(self):
        result = audit_text("Задание 1. ...", "Задание 1. Ответ\n**Задание 3:** Ответ")
        self.assertEqual(result["orphan_keys"], [3])

    def test_duplicate_and_gap_with_bold(self):
        result = audit_text("**Задание 1.** ...\nЗадание 1. ...", "**Задание 1:** Ответ", [1, 2])
        self.assertEqual(result["duplicate_exercises"], [1])
        self.assertEqual(result["missing_expected_exercises"], [2])

    def test_duplicate_keys(self):
        result = audit_text("Задание 1. ...", "**Задание 1.** Ответ 1\nЗадание 1: Ответ 2")
        self.assertEqual(result["duplicate_keys"], [1])

class ParseExpectedTests(unittest.TestCase):
    def test_range_and_list(self):
        self.assertEqual(parse_expected("1-3,5,7-8"), [1, 2, 3, 5, 7, 8])

    def test_descending_range_rejected(self):
        with self.assertRaises(ValueError):
            parse_expected("5-2")

if __name__ == "__main__":
    unittest.main()
