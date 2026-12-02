# GPT №1 — SLOVO Methodology QA v0.1

Structural checker for matching exercise numbers to answer-key numbers.

## Run tests
```bash
python -m unittest discover -s tests -v
```

## Run the checker
```bash
python src/slovo_methodology_qa.py exercises.txt keys.txt --expected 1-12
```

The checker reports missing keys, orphan keys, duplicate exercise/key numbers,
and missing expected exercise numbers. It does not validate pedagogical
correctness, answer correctness, or normative alignment.
