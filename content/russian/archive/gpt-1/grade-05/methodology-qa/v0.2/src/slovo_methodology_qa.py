#!/usr/bin/env python3
"""Structural QA for SLOVO methodology exercise/key packages."""
from __future__ import annotations
import argparse
import re
from collections import Counter
from pathlib import Path
from typing import Iterable

TASK_KEY_PATTERN = (
    r"^\s*(?:#{1,6}\s*)?(?:\*\*)?"
    r"(?:Задание|Упражнение)\s+(\d+)\b"
)

def extract_numbers(text: str, pattern: str = TASK_KEY_PATTERN) -> list[int]:
    """Extract numbered task/key labels from line starts."""
    return [
        int(match)
        for match in re.findall(pattern, text, flags=re.MULTILINE | re.IGNORECASE)
    ]

def audit_text(exercises: str, keys: str, expected: Iterable[int] | None = None) -> dict:
    """Compare exercise and key numbering and report structural defects."""
    exercise_nums = extract_numbers(exercises)
    key_nums = extract_numbers(keys)
    exercise_counts, key_counts = Counter(exercise_nums), Counter(key_nums)
    exercise_set, key_set = set(exercise_nums), set(key_nums)
    missing_keys = sorted(exercise_set - key_set)
    orphan_keys = sorted(key_set - exercise_set)
    duplicate_exercises = sorted(n for n, count in exercise_counts.items() if count > 1)
    duplicate_keys = sorted(n for n, count in key_counts.items() if count > 1)
    gaps = sorted(set(expected) - exercise_set) if expected is not None else []
    return {
        "exercise_numbers": sorted(exercise_set),
        "key_numbers": sorted(key_set),
        "missing_keys": missing_keys,
        "orphan_keys": orphan_keys,
        "duplicate_exercises": duplicate_exercises,
        "duplicate_keys": duplicate_keys,
        "missing_expected_exercises": gaps,
        "ok": not any((missing_keys, orphan_keys, duplicate_exercises, duplicate_keys, gaps)),
    }

def parse_expected(value: str) -> list[int]:
    """Parse expected numbers such as '1-12' or '1,2,4'."""
    numbers: set[int] = set()
    for token in value.split(","):
        token = token.strip()
        if not token:
            continue
        if "-" in token:
            start_text, end_text = token.split("-", 1)
            start, end = int(start_text), int(end_text)
            if end < start:
                raise ValueError(f"Invalid descending range: {token}")
            numbers.update(range(start, end + 1))
        else:
            numbers.add(int(token))
    return sorted(numbers)

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercises", type=Path)
    parser.add_argument("keys", type=Path)
    parser.add_argument("--expected", help="Expected numbers, e.g. 1-12 or 1,2,4")
    args = parser.parse_args()
    expected = parse_expected(args.expected) if args.expected else None
    result = audit_text(
        args.exercises.read_text(encoding="utf-8"),
        args.keys.read_text(encoding="utf-8"),
        expected,
    )
    for name, value in result.items():
        print(f"{name}: {value}")
    return 0 if result["ok"] else 1

if __name__ == "__main__":
    raise SystemExit(main())




SLOVO_methodology_QA_v0_2/src/__pycache__/slovo_methodology_qa.cpython-313.pyc


SLOVO_methodology_QA_v0_2/tests/__pycache__/test_slovo_methodology_qa.cpython-313.pyc

