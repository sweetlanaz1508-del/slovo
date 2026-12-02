# SLOVO methodology QA v0.2

- Supports plain task labels and Markdown-bold labels such as `**Задание 1.**` and `**Задание 1:**`.
- Supports Markdown heading prefixes such as `### **Упражнение 2.**`.
- Checks missing keys, orphan keys, duplicate task/key numbers and expected-number gaps.
- Validates descending ranges in `--expected`.

Run:
```bash
python src/slovo_methodology_qa.py exercises.md keys.md --expected 1-12
```

Tests:
```bash
python -m unittest discover -s tests -v
```
